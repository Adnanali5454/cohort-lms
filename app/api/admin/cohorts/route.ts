import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'
import { createNotification, NOTIFICATION_TYPES } from '@/app/lib/notifications'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const status = searchParams.get('status')
    const courseId = searchParams.get('courseId')
    const search = searchParams.get('search')

    const where = {
      organizationId,
      ...(status && { status: status as 'upcoming' | 'active' | 'completed' | 'archived' }),
      ...(courseId && { courseId }),
      ...(search && {
        name: { contains: search, mode: 'insensitive' as const },
      }),
    }

    const [cohorts, total] = await Promise.all([
      prisma.cohort.findMany({
        where,
        skip,
        take: limit,
        orderBy: { startDate: 'desc' },
        include: {
          course: {
            select: { id: true, title: true },
          },
          mentor: {
            select: { id: true, name: true, email: true },
          },
          _count: {
            select: {
              learners: true,
              assignments: true,
              liveSessions: true,
            },
          },
        },
      }),
      prisma.cohort.count({ where }),
    ])

    return successResponse(
      paginatedResponse(
        cohorts.map((c) => ({
          id: c.id,
          name: c.name,
          status: c.status,
          startDate: c.startDate,
          endDate: c.endDate,
          course: c.course,
          mentor: c.mentor,
          learnerCount: c._count.learners,
          assignmentCount: c._count.assignments,
          sessionCount: c._count.liveSessions,
          avgProgress: c.avgProgress,
          avgScore: c.avgScore,
          attendanceRate: c.attendanceRate,
          atRiskLearnersCount: c.atRiskLearnersCount,
        })),
        total,
        page,
        limit
      )
    )
  })
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()

    const { name, courseId, mentorId, startDate, endDate, status } = body

    if (!name || !courseId || !startDate || !endDate) {
      return errorResponse('Name, course, start date, and end date are required')
    }

    // Verify course belongs to organization
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    })

    if (!course || course.organizationId !== organizationId) {
      return errorResponse('Course not found')
    }

    // Verify mentor belongs to organization (if provided)
    if (mentorId) {
      const mentor = await prisma.user.findUnique({
        where: { id: mentorId },
      })

      if (
        !mentor ||
        mentor.organizationId !== organizationId ||
        !['mentor', 'admin'].includes(mentor.role)
      ) {
        return errorResponse('Invalid mentor')
      }
    }

    const cohort = await prisma.cohort.create({
      data: {
        name,
        courseId,
        mentorId: mentorId || null,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        status: status || 'upcoming',
        organizationId,
      },
      include: {
        course: { select: { title: true } },
        mentor: { select: { id: true, name: true } },
      },
    })

    // Update course's active cohorts count
    await prisma.course.update({
      where: { id: courseId },
      data: {
        activeCohorts: { increment: status === 'active' ? 1 : 0 },
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.COHORT_CREATED,
      entityType: ENTITY_TYPES.COHORT,
      entityId: cohort.id,
      description: `Created cohort "${cohort.name}" for course "${course.title}"`,
    })

    // Notify the mentor if one was assigned
    if (mentorId && cohort.mentor) {
      await createNotification({
        userId: mentorId,
        type: NOTIFICATION_TYPES.COHORT_ASSIGNED,
        title: 'New Cohort Assignment',
        message: `You have been assigned as the mentor for cohort "${cohort.name}" (${course.title}).`,
        metadata: {
          cohortId: cohort.id,
          cohortName: cohort.name,
          courseId: course.id,
          courseName: course.title,
        },
      })
    }

    return successResponse(cohort, 201)
  })
}
