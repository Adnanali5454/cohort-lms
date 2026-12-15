import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const mentorId = session.user.id
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const status = searchParams.get('status')

    const where = {
      mentorId,
      ...(status && { status: status as 'upcoming' | 'active' | 'completed' | 'archived' }),
    }

    const [cohorts, total] = await Promise.all([
      prisma.cohort.findMany({
        where,
        skip,
        take: limit,
        orderBy: { startDate: 'desc' },
        include: {
          course: {
            select: { id: true, title: true, thumbnailUrl: true },
          },
          _count: {
            select: { learners: true, assignments: true, liveSessions: true },
          },
        },
      }),
      prisma.cohort.count({ where }),
    ])

    return successResponse(
      paginatedResponse(
        cohorts.map((cohort) => ({
          id: cohort.id,
          name: cohort.name,
          course: cohort.course,
          status: cohort.status,
          startDate: cohort.startDate,
          endDate: cohort.endDate,
          learnerCount: cohort._count.learners,
          assignmentCount: cohort._count.assignments,
          sessionCount: cohort._count.liveSessions,
          avgProgress: cohort.avgProgress,
          avgScore: cohort.avgScore,
          attendanceRate: cohort.attendanceRate,
        })),
        total,
        page,
        limit
      )
    )
  })
}
