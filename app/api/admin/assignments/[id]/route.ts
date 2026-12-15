import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
  notFoundResponse,
  forbiddenResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'

// GET /api/admin/assignments/[id]
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        cohort: {
          select: {
            id: true,
            name: true,
            organizationId: true,
            _count: { select: { learners: true } },
          },
        },
        course: { select: { id: true, title: true, organizationId: true } },
        submissions: {
          include: {
            learner: { select: { id: true, name: true, email: true, avatarUrl: true } },
          },
          orderBy: { submittedAt: 'desc' },
        },
      },
    })

    if (!assignment) return notFoundResponse('Assignment')

    // Verify the assignment belongs to this organization
    const assignmentOrgId =
      assignment.cohort?.organizationId ?? assignment.course?.organizationId
    if (assignmentOrgId !== organizationId) {
      return forbiddenResponse('Assignment does not belong to your organization')
    }

    return successResponse({
      ...assignment,
      totalLearners: assignment.cohort?._count.learners ?? 0,
      pendingCount: assignment.submissions.filter(s => s.status === 'pending_review').length,
      gradedCount: assignment.submissions.filter(s => s.status === 'graded').length,
    })
  })
}

// PATCH /api/admin/assignments/[id]
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params
    const body = await request.json()

    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        cohort: { select: { organizationId: true } },
        course: { select: { organizationId: true } },
      },
    })

    if (!assignment) return notFoundResponse('Assignment')

    const assignmentOrgId =
      assignment.cohort?.organizationId ?? assignment.course?.organizationId
    if (assignmentOrgId !== organizationId) {
      return forbiddenResponse('Assignment does not belong to your organization')
    }

    const { title, description, dueDate, maxScore, submissionType, attachmentUrls } = body

    const updated = await prisma.assignment.update({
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
      description: `Admin updated assignment "${updated.title}"`,
    })

    return successResponse(updated)
  })
}

// DELETE /api/admin/assignments/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        cohort: { select: { organizationId: true } },
        course: { select: { organizationId: true } },
      },
    })

    if (!assignment) return notFoundResponse('Assignment')

    const assignmentOrgId =
      assignment.cohort?.organizationId ?? assignment.course?.organizationId
    if (assignmentOrgId !== organizationId) {
      return forbiddenResponse('Assignment does not belong to your organization')
    }

    await prisma.assignment.delete({ where: { id } })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.ASSIGNMENT_DELETED,
      entityType: ENTITY_TYPES.ASSIGNMENT,
      entityId: id,
      description: `Admin deleted assignment "${assignment.title}"`,
    })

    return successResponse({ message: 'Assignment deleted successfully' })
  })
}
