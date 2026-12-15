import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
  notFoundResponse,
  forbiddenResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const { id } = await params

    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        cohort: {
          select: {
            id: true,
            name: true,
            mentorId: true,
            organizationId: true,
            _count: { select: { learners: true } },
          },
        },
        course: {
          select: { id: true, title: true, organizationId: true },
        },
        submissions: {
          include: {
            learner: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
          orderBy: { submittedAt: 'desc' },
        },
      },
    })

    if (!assignment) {
      return notFoundResponse('Assignment')
    }

    // Cohort-based assignment: check mentor access
    if (assignment.cohort) {
      if (
        assignment.cohort.mentorId !== session.user.id &&
        session.user.role !== 'admin'
      ) {
        return forbiddenResponse('You are not assigned to this cohort')
      }
    } else if (session.user.role !== 'admin') {
      // Course-based assignments are admin-only
      return forbiddenResponse('Access denied')
    }

    return successResponse({
      ...assignment,
      totalLearners: assignment.cohort?._count.learners ?? 0,
      pendingCount: assignment.submissions.filter(
        (s) => s.status === 'pending_review'
      ).length,
      gradedCount: assignment.submissions.filter(
        (s) => s.status === 'graded'
      ).length,
    })
  })
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const { id } = await params
    const body = await request.json()

    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        cohort: { select: { mentorId: true, organizationId: true } },
        course: { select: { organizationId: true } },
      },
    })

    if (!assignment) {
      return notFoundResponse('Assignment')
    }

    if (assignment.cohort) {
      if (assignment.cohort.mentorId !== session.user.id && session.user.role !== 'admin') {
        return forbiddenResponse('You are not assigned to this cohort')
      }
    } else if (session.user.role !== 'admin') {
      return forbiddenResponse('Access denied')
    }

    const organizationId = assignment.cohort?.organizationId ?? assignment.course?.organizationId ?? session.user.organizationId!

    const { title, description, dueDate, maxScore, submissionType, attachmentUrls } = body

    const updatedAssignment = await prisma.assignment.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(dueDate && { dueDate: new Date(dueDate) }),
        ...(maxScore && { maxScore }),
        ...(submissionType && { submissionType }),
        ...(Array.isArray(attachmentUrls) && { attachmentUrls }),
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.ASSIGNMENT_UPDATED,
      entityType: ENTITY_TYPES.ASSIGNMENT,
      entityId: id,
      description: `Updated assignment "${updatedAssignment.title}"`,
    })

    return successResponse(updatedAssignment)
  })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const { id } = await params

    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        cohort: { select: { mentorId: true, organizationId: true } },
        course: { select: { organizationId: true } },
      },
    })

    if (!assignment) {
      return notFoundResponse('Assignment')
    }

    if (assignment.cohort) {
      if (assignment.cohort.mentorId !== session.user.id && session.user.role !== 'admin') {
        return forbiddenResponse('You are not assigned to this cohort')
      }
    } else if (session.user.role !== 'admin') {
      return forbiddenResponse('Access denied')
    }

    const organizationId = assignment.cohort?.organizationId ?? assignment.course?.organizationId ?? session.user.organizationId!

    await prisma.assignment.delete({ where: { id } })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.ASSIGNMENT_DELETED,
      entityType: ENTITY_TYPES.ASSIGNMENT,
      entityId: id,
      description: `Deleted assignment "${assignment.title}"`,
    })

    return successResponse({ message: 'Assignment deleted successfully' })
  })
}
