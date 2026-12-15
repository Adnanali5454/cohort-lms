import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  requireAuth,
  requireOrganization,
  getPaginationParams,
  paginatedResponse,
  withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/submissions - List submissions
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireOrganization()
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const assignmentId = searchParams.get('assignmentId')
    const status = searchParams.get('status')
    const learnerId = searchParams.get('learnerId')

    const where: Record<string, unknown> = {
      assignment: {
        cohort: {},
      },
    }

    // Filter by organization
    if (session.user.role !== 'super_admin') {
      ((where.assignment as Record<string, unknown>).cohort as Record<string, unknown>).organizationId = session.user.organizationId
    }

    // Mentors see only their cohort submissions
    if (session.user.role === 'mentor') {
      ((where.assignment as Record<string, unknown>).cohort as Record<string, unknown>).mentorId = session.user.id
    }

    // Learners see only their own submissions
    if (session.user.role === 'learner') {
      where.learnerId = session.user.id
    }

    if (assignmentId) where.assignmentId = assignmentId
    if (status) where.status = status
    if (learnerId && session.user.role !== 'learner') where.learnerId = learnerId

    const [submissions, total] = await Promise.all([
      prisma.submission.findMany({
        where,
        skip,
        take: limit,
        orderBy: { submittedAt: 'desc' },
        include: {
          assignment: {
            select: {
              id: true,
              title: true,
              maxScore: true,
              cohort: { select: { id: true, name: true } },
            },
          },
          learner: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
      }),
      prisma.submission.count({ where }),
    ])

    return successResponse(paginatedResponse(submissions, total, page, limit))
  })
}

// POST /api/submissions - Create a new submission (learner)
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const body = await request.json()

    const { assignmentId, content, fileUrl } = body

    if (!assignmentId) {
      return errorResponse('assignmentId is required')
    }

    if (!content && !fileUrl) {
      return errorResponse('Either content or fileUrl is required')
    }

    // Verify assignment exists
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: {
        cohort: {
          select: { organizationId: true },
        },
      },
    })

    if (!assignment) {
      return errorResponse('Assignment not found')
    }

    // Verify learner is enrolled in the cohort (or any cohort for course-based assignments)
    const enrollment = assignment.cohortId
      ? await prisma.cohortLearner.findUnique({
          where: {
            cohortId_learnerId: {
              cohortId: assignment.cohortId,
              learnerId: session.user.id,
            },
          },
        })
      : await prisma.cohortLearner.findFirst({
          where: {
            learnerId: session.user.id,
            ...(assignment.courseId
              ? { cohort: { courseId: assignment.courseId } }
              : {}),
          },
        })

    if (!enrollment && session.user.role === 'learner') {
      return errorResponse('You are not enrolled in this cohort')
    }

    // Check if submission already exists
    const existingSubmission = await prisma.submission.findUnique({
      where: {
        assignmentId_learnerId: {
          assignmentId,
          learnerId: session.user.id,
        },
      },
    })

    if (existingSubmission) {
      // Update existing submission
      const submission = await prisma.submission.update({
        where: { id: existingSubmission.id },
        data: {
          content,
          fileUrl,
          submittedAt: new Date(),
          status: 'pending_review',
          score: null,
          feedback: null,
          gradedAt: null,
          gradedBy: null,
        },
      })
      return successResponse(submission)
    }

    // Create new submission
    const submission = await prisma.submission.create({
      data: {
        assignmentId,
        learnerId: session.user.id,
        content,
        fileUrl,
      },
    })

    // Update assignment submission count
    await prisma.assignment.update({
      where: { id: assignmentId },
      data: { submissionsCount: { increment: 1 } },
    })

    return successResponse(submission, 201)
  })
}
