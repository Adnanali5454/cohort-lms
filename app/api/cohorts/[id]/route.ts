import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  notFoundResponse,
  requireRole,
  requireOrganization,
  withApiHandler,
} from '@/app/lib/api-utils'

type RouteParams = { params: Promise<{ id: string }> }

// GET /api/cohorts/[id] - Get cohort by ID
export async function GET(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireOrganization()
    const { id } = await params

    const cohort = await prisma.cohort.findUnique({
      where: { id },
      include: {
        course: {
          select: { id: true, title: true, description: true, type: true, duration: true },
        },
        mentor: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
        learners: {
          include: {
            learner: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
        },
        liveSessions: {
          orderBy: { scheduledAt: 'asc' },
        },
        assignments: {
          orderBy: { dueDate: 'asc' },
        },
        announcements: {
          orderBy: { createdAt: 'desc' },
          include: {
            author: { select: { id: true, name: true } },
          },
        },
      },
    })

    if (!cohort) {
      return notFoundResponse('Cohort')
    }

    // Check organization access for non-super_admin
    if (
      session.user.role !== 'super_admin' &&
      cohort.organizationId !== session.user.organizationId
    ) {
      return notFoundResponse('Cohort')
    }

    // Mentors can only see their own cohorts
    if (session.user.role === 'mentor' && cohort.mentorId !== session.user.id) {
      return notFoundResponse('Cohort')
    }

    return successResponse(cohort)
  })
}

// PATCH /api/cohorts/[id] - Update cohort
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor', 'super_admin'])
    const { id } = await params
    const body = await request.json()

    const existingCohort = await prisma.cohort.findUnique({
      where: { id },
    })

    if (!existingCohort) {
      return notFoundResponse('Cohort')
    }

    // Check organization access for non-super_admin
    if (
      session.user.role !== 'super_admin' &&
      existingCohort.organizationId !== session.user.organizationId
    ) {
      return notFoundResponse('Cohort')
    }

    // Prepare update data
    let updateData: Record<string, unknown> = { ...body }

    // Mentors can only update their own cohorts and only certain fields
    if (session.user.role === 'mentor') {
      if (existingCohort.mentorId !== session.user.id) {
        return notFoundResponse('Cohort')
      }
      // Mentors can only update analytics fields
      const allowedFields = ['avgProgress', 'avgScore', 'completionRate', 'attendanceRate', 'activeLearnersCount', 'atRiskLearnersCount']
      const filteredBody: Record<string, unknown> = {}
      for (const field of allowedFields) {
        if (body[field] !== undefined) {
          filteredBody[field] = body[field]
        }
      }
      updateData = filteredBody
    }

    // Convert date strings to Date objects
    if (updateData.startDate) updateData.startDate = new Date(updateData.startDate as string)
    if (updateData.endDate) updateData.endDate = new Date(updateData.endDate as string)

    const cohort = await prisma.cohort.update({
      where: { id },
      data: updateData,
      include: {
        course: { select: { id: true, title: true } },
        mentor: { select: { id: true, name: true } },
      },
    })

    return successResponse(cohort)
  })
}

// DELETE /api/cohorts/[id] - Delete cohort (admin only)
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { id } = await params

    const existingCohort = await prisma.cohort.findUnique({
      where: { id },
    })

    if (!existingCohort) {
      return notFoundResponse('Cohort')
    }

    // Check organization access for non-super_admin
    if (
      session.user.role !== 'super_admin' &&
      existingCohort.organizationId !== session.user.organizationId
    ) {
      return notFoundResponse('Cohort')
    }

    await prisma.cohort.delete({
      where: { id },
    })

    // Update course's activeCohorts count
    await prisma.course.update({
      where: { id: existingCohort.courseId },
      data: { activeCohorts: { decrement: 1 } },
    })

    return successResponse({ message: 'Cohort deleted successfully' })
  })
}
