import { NextResponse } from 'next/server'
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
import { createNotification, NOTIFICATION_TYPES } from '@/app/lib/notifications'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params
    const body = await request.json()

    const { mentorId } = body

    if (!mentorId) {
      return errorResponse('Mentor ID is required')
    }

    // Get cohort
    const cohort = await prisma.cohort.findUnique({
      where: { id },
      include: {
        course: { select: { title: true } },
      },
    })

    if (!cohort) {
      return notFoundResponse('Cohort')
    }

    if (cohort.organizationId !== organizationId) {
      return forbiddenResponse('Cohort does not belong to your organization')
    }

    // Verify mentor
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
    })

    if (!mentor) {
      return notFoundResponse('Mentor')
    }

    if (mentor.organizationId !== organizationId) {
      return forbiddenResponse('Mentor does not belong to your organization')
    }

    if (!['mentor', 'admin'].includes(mentor.role)) {
      return errorResponse('User is not a mentor')
    }

    const previousMentorId = cohort.mentorId

    // Update cohort
    const updatedCohort = await prisma.cohort.update({
      where: { id },
      data: { mentorId },
      include: {
        mentor: { select: { id: true, name: true, email: true } },
        course: { select: { title: true } },
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.MENTOR_ASSIGNED,
      entityType: ENTITY_TYPES.COHORT,
      entityId: id,
      description: `Assigned mentor ${mentor.name} to cohort "${cohort.name}"`,
      metadata: { previousMentorId, newMentorId: mentorId },
    })

    // Notify the new mentor
    await createNotification({
      userId: mentorId,
      type: NOTIFICATION_TYPES.COHORT_ASSIGNED,
      title: 'New Cohort Assignment',
      message: `You have been assigned as the mentor for "${cohort.name}" (${cohort.course.title}).`,
      metadata: { cohortId: id },
    })

    return successResponse(updatedCohort)
  })
}
