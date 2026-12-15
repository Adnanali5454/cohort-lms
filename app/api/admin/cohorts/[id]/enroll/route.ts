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
import { createNotification, bulkNotify, NOTIFICATION_TYPES } from '@/app/lib/notifications'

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

    let { learnerIds } = body
    const { email } = body

    // Support enrolling by email (single) or by learnerIds (array)
    if (email && (!learnerIds || !Array.isArray(learnerIds) || learnerIds.length === 0)) {
      const learner = await prisma.user.findFirst({
        where: { email, organizationId, role: 'learner', status: 'active' },
        select: { id: true },
      })
      if (!learner) {
        return errorResponse('No active learner found with this email in your organization')
      }
      learnerIds = [learner.id]
    }

    if (!learnerIds || !Array.isArray(learnerIds) || learnerIds.length === 0) {
      return errorResponse('Either email or learnerIds array is required')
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

    // Verify all learners belong to the organization
    const learners = await prisma.user.findMany({
      where: {
        id: { in: learnerIds },
        organizationId,
        role: 'learner',
        status: 'active',
      },
      select: { id: true, name: true },
    })

    if (learners.length !== learnerIds.length) {
      return errorResponse('Some learner IDs are invalid or not learners')
    }

    // Check for existing enrollments
    const existingEnrollments = await prisma.cohortLearner.findMany({
      where: {
        cohortId: id,
        learnerId: { in: learnerIds },
      },
      select: { learnerId: true },
    })

    const existingIds = new Set(existingEnrollments.map((e) => e.learnerId))
    const newLearnerIds = learnerIds.filter(
      (learnerId: string) => !existingIds.has(learnerId)
    )

    if (newLearnerIds.length === 0) {
      return errorResponse('All specified learners are already enrolled')
    }

    // Create enrollments
    await prisma.cohortLearner.createMany({
      data: newLearnerIds.map((learnerId: string) => ({
        cohortId: id,
        learnerId,
        progress: 0,
        score: 0,
        status: 'on_track',
      })),
    })

    // Update cohort learner count
    await prisma.cohort.update({
      where: { id },
      data: {
        learnerCount: { increment: newLearnerIds.length },
      },
    })

    // Update course total learners
    await prisma.course.update({
      where: { id: cohort.courseId },
      data: {
        totalLearners: { increment: newLearnerIds.length },
      },
    })

    // Log audit
    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.LEARNER_ENROLLED,
      entityType: ENTITY_TYPES.COHORT,
      entityId: id,
      description: `Enrolled ${newLearnerIds.length} learners in cohort "${cohort.name}"`,
      metadata: { learnerIds: newLearnerIds },
    })

    // Notify enrolled learners
    await bulkNotify({
      userIds: newLearnerIds,
      type: NOTIFICATION_TYPES.ENROLLMENT_CONFIRMED,
      title: 'Enrollment Confirmed',
      message: `You have been enrolled in "${cohort.name}" for the course "${cohort.course.title}".`,
      metadata: { cohortId: id },
    })

    return successResponse({
      message: `Successfully enrolled ${newLearnerIds.length} learners`,
      enrolledCount: newLearnerIds.length,
      skippedCount: existingIds.size,
    })
  })
}
