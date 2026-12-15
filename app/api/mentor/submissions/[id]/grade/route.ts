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
import { createNotification, NOTIFICATION_TYPES } from '@/app/lib/notifications'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const { id } = await params
    const body = await request.json()

    const { score, feedback } = body

    if (score === undefined || score === null) {
      return errorResponse('Score is required')
    }

    // Get submission with assignment and cohort info
    const submission = await prisma.submission.findUnique({
      where: { id },
      include: {
        assignment: {
          include: {
            cohort: {
              select: { mentorId: true, organizationId: true, name: true },
            },
          },
        },
        learner: {
          select: { id: true, name: true },
        },
      },
    })

    if (!submission) {
      return notFoundResponse('Submission')
    }

    if (
      submission.assignment.cohort?.mentorId !== session.user.id &&
      session.user.role !== 'admin'
    ) {
      return forbiddenResponse('You are not assigned to this cohort')
    }

    // Validate score
    if (score < 0 || score > submission.assignment.maxScore) {
      return errorResponse(
        `Score must be between 0 and ${submission.assignment.maxScore}`
      )
    }

    // Update submission
    const updatedSubmission = await prisma.submission.update({
      where: { id },
      data: {
        score,
        feedback: feedback || null,
        status: 'graded',
        gradedAt: new Date(),
        gradedBy: session.user.id,
      },
    })

    // Update assignment graded count
    await prisma.assignment.update({
      where: { id: submission.assignmentId },
      data: {
        gradedCount: {
          increment: submission.status === 'pending_review' ? 1 : 0,
        },
      },
    })

    // Update learner's cohort score (average of all graded submissions)
    const learnerSubmissions = await prisma.submission.findMany({
      where: {
        learnerId: submission.learnerId,
        ...(submission.assignment.cohortId
          ? { assignment: { cohortId: submission.assignment.cohortId } }
          : {}),
        status: 'graded',
      },
      include: {
        assignment: {
          select: { maxScore: true },
        },
      },
    })

    if (learnerSubmissions.length > 0) {
      const avgScore =
        learnerSubmissions.reduce((sum, s) => {
          const percentage = ((s.score || 0) / s.assignment.maxScore) * 100
          return sum + percentage
        }, 0) / learnerSubmissions.length

      await prisma.cohortLearner.updateMany({
        where: {
          ...(submission.assignment.cohortId
            ? { cohortId: submission.assignment.cohortId }
            : {}),
          learnerId: submission.learnerId,
        },
        data: {
          score: avgScore,
          status: avgScore < 50 ? 'at_risk' : avgScore > 80 ? 'ahead' : 'on_track',
        },
      })
    }

    // Log audit
    await logAudit({
      userId: session.user.id,
      organizationId: submission.assignment.cohort?.organizationId ?? session.user.organizationId!,
      action: AUDIT_ACTIONS.SUBMISSION_GRADED,
      entityType: ENTITY_TYPES.SUBMISSION,
      entityId: id,
      description: `Graded submission for "${submission.assignment.title}" - Score: ${score}/${submission.assignment.maxScore}`,
      metadata: { score, maxScore: submission.assignment.maxScore },
    })

    // Notify learner
    await createNotification({
      userId: submission.learnerId,
      type: NOTIFICATION_TYPES.SUBMISSION_GRADED,
      title: 'Assignment Graded',
      message: `Your submission for "${submission.assignment.title}" has been graded. Score: ${score}/${submission.assignment.maxScore}`,
      metadata: {
        submissionId: id,
        assignmentId: submission.assignmentId,
        score,
        maxScore: submission.assignment.maxScore,
      },
    })

    return successResponse({
      ...updatedSubmission,
      maxScore: submission.assignment.maxScore,
    })
  })
}
