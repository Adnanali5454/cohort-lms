import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  canAccessCohort,
  successResponse,
  notFoundResponse,
  forbiddenResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const status = searchParams.get('status') // 'pending_review', 'graded', or null for all

    // Verify assignment exists and mentor has access
    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        cohort: {
          select: { mentorId: true, organizationId: true },
        },
      },
    })

    if (!assignment) {
      return notFoundResponse('Assignment')
    }

    if (
      !canAccessCohort(session.user, assignment.cohort)
    ) {
      return forbiddenResponse('You are not assigned to this cohort')
    }

    const where = {
      assignmentId: id,
      ...(status && { status: status as 'pending_review' | 'graded' }),
    }

    const [submissions, total] = await Promise.all([
      prisma.submission.findMany({
        where,
        skip,
        take: limit,
        orderBy: { submittedAt: 'desc' },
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
      }),
      prisma.submission.count({ where }),
    ])

    return successResponse(
      paginatedResponse(
        submissions.map((s) => ({
          id: s.id,
          learner: s.learner,
          content: s.content,
          fileUrl: s.fileUrl,
          submittedAt: s.submittedAt,
          status: s.status,
          score: s.score,
          feedback: s.feedback,
          gradedAt: s.gradedAt,
          maxScore: assignment.maxScore,
        })),
        total,
        page,
        limit
      )
    )
  })
}
