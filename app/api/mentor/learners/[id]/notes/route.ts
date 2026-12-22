import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  canAccessCohort,
  successResponse,
  errorResponse,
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
    const { id: learnerId } = await params
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const cohortId = searchParams.get('cohortId')

    // Get mentor's cohorts
    const mentorCohorts = await prisma.cohort.findMany({
      where: { mentorId: session.user.id },
      select: { id: true },
    })
    const cohortIds = mentorCohorts.map((c) => c.id)

    // Build where clause - mentor can only see their own notes
    const where = {
      learnerId,
      mentorId: session.user.id,
      ...(cohortId
        ? { cohortId }
        : { cohortId: { in: cohortIds } }),
    }

    const [notes, total] = await Promise.all([
      prisma.mentorNote.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          cohort: {
            select: { id: true, name: true },
          },
        },
      }),
      prisma.mentorNote.count({ where }),
    ])

    return successResponse(paginatedResponse(notes, total, page, limit))
  })
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const { id: learnerId } = await params
    const body = await request.json()

    const { cohortId, content, isPrivate, flagType } = body

    if (!cohortId || !content) {
      return errorResponse('Cohort ID and content are required')
    }

    // Verify cohort belongs to mentor
    const cohort = await prisma.cohort.findUnique({
      where: { id: cohortId },
      select: { id: true, mentorId: true, organizationId: true },
    })

    if (!cohort) {
      return errorResponse('Cohort not found', 404)
    }

    if (!canAccessCohort(session.user, cohort)) {
      return forbiddenResponse('You are not assigned to this cohort')
    }

    // Verify learner is enrolled in the cohort
    const enrollment = await prisma.cohortLearner.findUnique({
      where: {
        cohortId_learnerId: {
          cohortId,
          learnerId,
        },
      },
    })

    if (!enrollment) {
      return errorResponse('Learner is not enrolled in this cohort')
    }

    // Validate flag type
    const validFlagTypes = ['at_risk', 'needs_support', 'excellent', null]
    if (flagType && !validFlagTypes.includes(flagType)) {
      return errorResponse('Invalid flag type')
    }

    const note = await prisma.mentorNote.create({
      data: {
        mentorId: session.user.id,
        learnerId,
        cohortId,
        content,
        isPrivate: isPrivate !== false, // default to true
        flagType: flagType || null,
      },
      include: {
        cohort: {
          select: { id: true, name: true },
        },
      },
    })

    // If flagging learner as at_risk, update their status
    if (flagType === 'at_risk') {
      await prisma.cohortLearner.update({
        where: {
          cohortId_learnerId: {
            cohortId,
            learnerId,
          },
        },
        data: { status: 'at_risk' },
      })
    }

    return successResponse(note, 201)
  })
}
