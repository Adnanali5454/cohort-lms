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

// GET /api/cohorts/[id]/learners - Get learners in a cohort
export async function GET(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor', 'super_admin'])
    const { id } = await params

    const cohort = await prisma.cohort.findUnique({
      where: { id },
      select: { organizationId: true, mentorId: true },
    })

    if (!cohort) {
      return notFoundResponse('Cohort')
    }

    // Check access
    if (session.user.role !== 'super_admin') {
      if (cohort.organizationId !== session.user.organizationId) {
        return notFoundResponse('Cohort')
      }
      if (session.user.role === 'mentor' && cohort.mentorId !== session.user.id) {
        return notFoundResponse('Cohort')
      }
    }

    const learners = await prisma.cohortLearner.findMany({
      where: { cohortId: id },
      include: {
        learner: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            status: true,
            lastLogin: true,
          },
        },
      },
      orderBy: { enrolledAt: 'asc' },
    })

    return successResponse(learners)
  })
}

// POST /api/cohorts/[id]/learners - Enroll learner(s) in a cohort
export async function POST(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { id } = await params
    const body = await request.json()

    const { learnerIds } = body // Can be single ID or array

    if (!learnerIds) {
      return errorResponse('learnerIds is required')
    }

    const cohort = await prisma.cohort.findUnique({
      where: { id },
      select: { organizationId: true },
    })

    if (!cohort) {
      return notFoundResponse('Cohort')
    }

    // Check organization access
    if (
      session.user.role !== 'super_admin' &&
      cohort.organizationId !== session.user.organizationId
    ) {
      return notFoundResponse('Cohort')
    }

    const ids = Array.isArray(learnerIds) ? learnerIds : [learnerIds]

    // Verify all learners exist and belong to the organization
    const learners = await prisma.user.findMany({
      where: {
        id: { in: ids },
        role: 'learner',
        organizationId: cohort.organizationId,
      },
    })

    if (learners.length !== ids.length) {
      return errorResponse('One or more learners not found or not in this organization')
    }

    // Create enrollments (skip duplicates)
    const enrollments = await prisma.cohortLearner.createMany({
      data: ids.map((learnerId: string) => ({
        cohortId: id,
        learnerId,
      })),
      skipDuplicates: true,
    })

    // Update cohort learner count
    const currentCount = await prisma.cohortLearner.count({
      where: { cohortId: id },
    })

    await prisma.cohort.update({
      where: { id },
      data: { learnerCount: currentCount },
    })

    return successResponse({ enrolled: enrollments.count }, 201)
  })
}

// DELETE /api/cohorts/[id]/learners - Remove learner from cohort
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const learnerId = searchParams.get('learnerId')

    if (!learnerId) {
      return errorResponse('learnerId query parameter is required')
    }

    const cohort = await prisma.cohort.findUnique({
      where: { id },
      select: { organizationId: true },
    })

    if (!cohort) {
      return notFoundResponse('Cohort')
    }

    // Check organization access
    if (
      session.user.role !== 'super_admin' &&
      cohort.organizationId !== session.user.organizationId
    ) {
      return notFoundResponse('Cohort')
    }

    await prisma.cohortLearner.delete({
      where: {
        cohortId_learnerId: {
          cohortId: id,
          learnerId,
        },
      },
    })

    // Update cohort learner count
    const currentCount = await prisma.cohortLearner.count({
      where: { cohortId: id },
    })

    await prisma.cohort.update({
      where: { id },
      data: { learnerCount: currentCount },
    })

    return successResponse({ message: 'Learner removed from cohort' })
  })
}
