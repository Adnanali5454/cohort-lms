import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  requireRole,
  requireOrganization,
  getPaginationParams,
  paginatedResponse,
  withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/assignments - List assignments
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireOrganization()
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const cohortId = searchParams.get('cohortId')
    const pending = searchParams.get('pending')

    const where: Record<string, unknown> = {
      cohort: {},
    }

    // Filter by organization
    if (session.user.role !== 'super_admin') {
      (where.cohort as Record<string, unknown>).organizationId = session.user.organizationId
    }

    // Mentors see only their cohort assignments
    if (session.user.role === 'mentor') {
      (where.cohort as Record<string, unknown>).mentorId = session.user.id
    }

    // Learners see only assignments from their enrolled cohorts
    if (session.user.role === 'learner') {
      const enrollments = await prisma.cohortLearner.findMany({
        where: { learnerId: session.user.id },
        select: { cohortId: true },
      })
      where.cohortId = { in: enrollments.map((e) => e.cohortId) }
      delete where.cohort
    }

    if (cohortId) where.cohortId = cohortId
    if (pending === 'true') {
      where.dueDate = { gte: new Date() }
    }

    const [assignments, total] = await Promise.all([
      prisma.assignment.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ order: 'asc' }, { dueDate: 'asc' }],
        include: {
          cohort: {
            select: {
              id: true,
              name: true,
              course: { select: { id: true, title: true } },
            },
          },
          _count: {
            select: { submissions: true },
          },
        },
      }),
      prisma.assignment.count({ where }),
    ])

    return successResponse(paginatedResponse(assignments, total, page, limit))
  })
}

// POST /api/assignments - Create a new assignment (mentor or admin)
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor', 'super_admin'])
    const body = await request.json()

    const { cohortId, title, description, dueDate, maxScore, submissionType } = body

    if (!cohortId || !title || !dueDate) {
      return errorResponse('cohortId, title, and dueDate are required')
    }

    // Verify cohort exists and user has access
    const cohort = await prisma.cohort.findUnique({
      where: { id: cohortId },
      select: { organizationId: true, mentorId: true },
    })

    if (!cohort) {
      return errorResponse('Cohort not found')
    }

    if (session.user.role !== 'super_admin') {
      if (cohort.organizationId !== session.user.organizationId) {
        return errorResponse('Cohort not found')
      }
      if (session.user.role === 'mentor' && cohort.mentorId !== session.user.id) {
        return errorResponse('You can only create assignments for your own cohorts')
      }
    }

    const assignment = await prisma.assignment.create({
      data: {
        cohortId,
        title,
        description,
        dueDate: new Date(dueDate),
        maxScore: maxScore || 100,
        submissionType: submissionType || 'file',
      },
      include: {
        cohort: {
          select: { id: true, name: true },
        },
      },
    })

    return successResponse(assignment, 201)
  })
}
