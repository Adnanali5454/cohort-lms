import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  notFoundResponse,
  requireRole,
  requireOrganization,
  withApiHandler,
} from '@/app/lib/api-utils'

type RouteParams = { params: Promise<{ id: string }> }

// GET /api/assignments/[id] - Get assignment by ID
export async function GET(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireOrganization()
    const { id } = await params

    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        cohort: {
          select: {
            id: true,
            name: true,
            organizationId: true,
            mentorId: true,
            course: { select: { id: true, title: true, organizationId: true } },
          },
        },
        course: {
          select: {
            id: true,
            title: true,
            organizationId: true,
          },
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

    // Check organization access
    const assignmentOrgId = assignment.cohort?.organizationId ?? assignment.course?.organizationId
    if (
      session.user.role !== 'super_admin' &&
      assignmentOrgId !== session.user.organizationId
    ) {
      return notFoundResponse('Assignment')
    }

    // Learners can only see their own submissions
    if (session.user.role === 'learner') {
      assignment.submissions = assignment.submissions.filter(
        (s) => s.learnerId === session.user.id
      )
    }

    return successResponse(assignment)
  })
}

// PATCH /api/assignments/[id] - Update assignment
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor', 'super_admin'])
    const { id } = await params
    const body = await request.json()

    const existingAssignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        cohort: {
          select: { organizationId: true, mentorId: true },
        },
        course: {
          select: { organizationId: true },
        },
      },
    })

    if (!existingAssignment) {
      return notFoundResponse('Assignment')
    }

    // Check access
    if (session.user.role !== 'super_admin') {
      if ((existingAssignment.cohort?.organizationId ?? existingAssignment.course?.organizationId) !== session.user.organizationId) {
        return notFoundResponse('Assignment')
      }
      if (session.user.role === 'mentor' && existingAssignment.cohort?.mentorId !== session.user.id) {
        return notFoundResponse('Assignment')
      }
    }

    // Convert date string to Date object
    if (body.dueDate) body.dueDate = new Date(body.dueDate)

    const assignment = await prisma.assignment.update({
      where: { id },
      data: body,
    })

    return successResponse(assignment)
  })
}

// DELETE /api/assignments/[id] - Delete assignment
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor', 'super_admin'])
    const { id } = await params

    const existingAssignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        cohort: {
          select: { organizationId: true, mentorId: true },
        },
        course: {
          select: { organizationId: true },
        },
      },
    })

    if (!existingAssignment) {
      return notFoundResponse('Assignment')
    }

    // Check access
    if (session.user.role !== 'super_admin') {
      if ((existingAssignment.cohort?.organizationId ?? existingAssignment.course?.organizationId) !== session.user.organizationId) {
        return notFoundResponse('Assignment')
      }
      if (session.user.role === 'mentor' && existingAssignment.cohort?.mentorId !== session.user.id) {
        return notFoundResponse('Assignment')
      }
    }

    await prisma.assignment.delete({
      where: { id },
    })

    return successResponse({ message: 'Assignment deleted successfully' })
  })
}
