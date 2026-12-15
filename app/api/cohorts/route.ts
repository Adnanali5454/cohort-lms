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

// GET /api/cohorts - List cohorts
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireOrganization()
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const status = searchParams.get('status')
    const courseId = searchParams.get('courseId')
    const mentorId = searchParams.get('mentorId')

    const where: Record<string, unknown> = {}

    // Super admin can see all cohorts, others see only their org's cohorts
    if (session.user.role !== 'super_admin') {
      where.organizationId = session.user.organizationId
    }

    // Mentors can only see their own cohorts
    if (session.user.role === 'mentor') {
      where.mentorId = session.user.id
    } else if (mentorId) {
      where.mentorId = mentorId
    }

    if (status) where.status = status
    if (courseId) where.courseId = courseId

    const [cohorts, total] = await Promise.all([
      prisma.cohort.findMany({
        where,
        skip,
        take: limit,
        orderBy: { startDate: 'desc' },
        include: {
          course: {
            select: { id: true, title: true, type: true },
          },
          mentor: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
          _count: {
            select: { learners: true, liveSessions: true, assignments: true, announcements: true },
          },
        },
      }),
      prisma.cohort.count({ where }),
    ])

    return successResponse(paginatedResponse(cohorts, total, page, limit))
  })
}

// POST /api/cohorts - Create a new cohort (admin only)
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const body = await request.json()

    const { name, courseId, mentorId, startDate, endDate, status, organizationId } = body

    if (!name || !courseId || !startDate || !endDate) {
      return errorResponse('Name, courseId, startDate, and endDate are required')
    }

    // Determine organization ID
    let cohortOrgId = organizationId
    if (session.user.role !== 'super_admin') {
      cohortOrgId = session.user.organizationId
    }

    if (!cohortOrgId) {
      return errorResponse('Organization ID is required')
    }

    // Verify course belongs to the organization
    const course = await prisma.course.findFirst({
      where: { id: courseId, organizationId: cohortOrgId },
    })

    if (!course) {
      return errorResponse('Course not found in this organization')
    }

    const cohort = await prisma.cohort.create({
      data: {
        name,
        courseId,
        mentorId,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        status: status || 'upcoming',
        organizationId: cohortOrgId,
      },
      include: {
        course: { select: { id: true, title: true } },
        mentor: { select: { id: true, name: true } },
      },
    })

    // Update course's activeCohorts count
    await prisma.course.update({
      where: { id: courseId },
      data: { activeCohorts: { increment: 1 } },
    })

    return successResponse(cohort, 201)
  })
}
