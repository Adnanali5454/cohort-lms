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

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const cohort = await prisma.cohort.findUnique({
      where: { id },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            description: true,
            duration: true,
            type: true,
          },
        },
        mentor: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
        learners: {
          include: {
            learner: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: { enrolledAt: 'desc' },
        },
        assignments: {
          orderBy: { dueDate: 'asc' },
        },
        liveSessions: {
          orderBy: { scheduledAt: 'asc' },
        },
        announcements: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    })

    if (!cohort) {
      return notFoundResponse('Cohort')
    }

    if (cohort.organizationId !== organizationId) {
      return forbiddenResponse('Cohort does not belong to your organization')
    }

    return successResponse({
      ...cohort,
      learners: cohort.learners.map((cl) => ({
        ...cl.learner,
        progress: cl.progress,
        score: cl.score,
        status: cl.status,
        enrolledAt: cl.enrolledAt,
      })),
    })
  })
}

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

    const cohort = await prisma.cohort.findUnique({
      where: { id },
    })

    if (!cohort) {
      return notFoundResponse('Cohort')
    }

    if (cohort.organizationId !== organizationId) {
      return forbiddenResponse('Cohort does not belong to your organization')
    }

    const { name, startDate, endDate, status, mentorId } = body

    // If changing mentor, verify the new mentor
    if (mentorId !== undefined && mentorId !== cohort.mentorId) {
      if (mentorId) {
        const mentor = await prisma.user.findUnique({
          where: { id: mentorId },
        })

        if (
          !mentor ||
          mentor.organizationId !== organizationId ||
          !['mentor', 'admin'].includes(mentor.role)
        ) {
          return errorResponse('Invalid mentor')
        }
      }
    }

    const previousStatus = cohort.status

    const updatedCohort = await prisma.cohort.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(startDate && { startDate: new Date(startDate) }),
        ...(endDate && { endDate: new Date(endDate) }),
        ...(status && { status }),
        ...(mentorId !== undefined && { mentorId: mentorId || null }),
      },
      include: {
        course: { select: { id: true, title: true } },
        mentor: { select: { id: true, name: true } },
      },
    })

    // Update course active cohorts count if status changed
    if (status && status !== previousStatus) {
      const increment =
        status === 'active' ? 1 : previousStatus === 'active' ? -1 : 0
      if (increment !== 0) {
        await prisma.course.update({
          where: { id: cohort.courseId },
          data: { activeCohorts: { increment } },
        })
      }
    }

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.COHORT_UPDATED,
      entityType: ENTITY_TYPES.COHORT,
      entityId: id,
      description: `Updated cohort "${updatedCohort.name}"`,
    })

    return successResponse(updatedCohort)
  })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const cohort = await prisma.cohort.findUnique({
      where: { id },
      include: {
        _count: { select: { learners: true } },
      },
    })

    if (!cohort) {
      return notFoundResponse('Cohort')
    }

    if (cohort.organizationId !== organizationId) {
      return forbiddenResponse('Cohort does not belong to your organization')
    }

    await prisma.$transaction(async (tx) => {
      await tx.cohortLearner.deleteMany({ where: { cohortId: id } })

      await tx.cohort.delete({ where: { id } })

      // Update course counts
      if (cohort.status === 'active') {
        await tx.course.update({
          where: { id: cohort.courseId },
          data: { activeCohorts: { decrement: 1 } },
        })
      }
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.COHORT_DELETED,
      entityType: ENTITY_TYPES.COHORT,
      entityId: id,
      description: `Deleted cohort "${cohort.name}" with ${cohort._count.learners} learner enrollment mapping(s)`,
    })

    return successResponse({ message: 'Cohort deleted successfully' })
  })
}
