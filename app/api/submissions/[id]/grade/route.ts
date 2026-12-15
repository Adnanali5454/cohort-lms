import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  requireRole,
  withApiHandler,
} from '@/app/lib/api-utils'

type RouteParams = { params: Promise<{ id: string }> }

// POST /api/submissions/[id]/grade - Grade a submission (mentor or admin)
export async function POST(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor', 'super_admin'])
    const { id } = await params
    const body = await request.json()

    const { score, feedback } = body

    if (score === undefined || score === null) {
      return errorResponse('score is required')
    }

    const submission = await prisma.submission.findUnique({
      where: { id },
      include: {
        assignment: {
          select: {
            id: true,
            maxScore: true,
            cohort: {
              select: { organizationId: true, mentorId: true },
            },
          },
        },
      },
    })

    if (!submission) {
      return notFoundResponse('Submission')
    }

    // Check organization access
    if (
      session.user.role !== 'super_admin' &&
      submission.assignment.cohort?.organizationId !== session.user.organizationId
    ) {
      return notFoundResponse('Submission')
    }

    // Mentors can only grade submissions in their cohorts
    if (
      session.user.role === 'mentor' &&
      submission.assignment.cohort?.mentorId !== session.user.id
    ) {
      return notFoundResponse('Submission')
    }

    // Validate score
    if (score < 0 || score > submission.assignment.maxScore) {
      return errorResponse(`Score must be between 0 and ${submission.assignment.maxScore}`)
    }

    const wasAlreadyGraded = submission.status === 'graded'

    const updatedSubmission = await prisma.submission.update({
      where: { id },
      data: {
        score,
        feedback,
        status: 'graded',
        gradedAt: new Date(),
        gradedBy: session.user.id,
      },
      include: {
        learner: {
          select: { id: true, name: true, email: true },
        },
        assignment: {
          select: { id: true, title: true },
        },
      },
    })

    // Update assignment graded count if this is a new grade
    if (!wasAlreadyGraded) {
      await prisma.assignment.update({
        where: { id: submission.assignmentId },
        data: { gradedCount: { increment: 1 } },
      })
    }

    // Create notification for learner
    await prisma.notification.create({
      data: {
        userId: submission.learnerId,
        type: 'grade',
        title: 'Assignment Graded',
        message: `Your submission for "${updatedSubmission.assignment.title}" has been graded. Score: ${score}/${submission.assignment.maxScore}`,
        metadata: {
          assignmentId: submission.assignmentId,
          submissionId: submission.id,
          score,
        },
      },
    })

    return successResponse(updatedSubmission)
  })
}
