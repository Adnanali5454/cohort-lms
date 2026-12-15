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
import { notifyOrgMentors, NOTIFICATION_TYPES } from '@/app/lib/notifications'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const status = searchParams.get('status')
    const type = searchParams.get('type')
    const search = searchParams.get('search')

    const where = {
      organizationId,
      ...(status && { status: status as 'draft' | 'active' | 'archived' }),
      ...(type && { type: type as 'live' | 'hybrid' | 'recorded' }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
    }

    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              cohorts: true,
              modules: true,
              placements: true,
            },
          },
        },
      }),
      prisma.course.count({ where }),
    ])

    return successResponse(
      paginatedResponse(
        courses.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          duration: c.duration,
          type: c.type,
          status: c.status,
          thumbnailUrl: c.thumbnailUrl,
          moduleCount: c._count.modules,
          cohortCount: c._count.cohorts,
          totalLearners: c.totalLearners,
          completionRate: c.completionRate,
          avgRating: c.avgRating,
          placementsCount: c._count.placements,
          createdAt: c.createdAt,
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

    const { title, description, duration, type, status, thumbnailUrl, modules } = body

    if (!title) {
      return errorResponse('Title is required')
    }

    // Create course with modules in a transaction
    const courseId = await prisma.$transaction(async (tx) => {
      // Create the course
      const newCourse = await tx.course.create({
        data: {
          title,
          description: description || null,
          duration: duration || '12 weeks',
          type: type || 'live',
          status: status || 'draft',
          thumbnailUrl: thumbnailUrl || null,
          organizationId,
          moduleCount: modules?.length || 0,
        },
      })

      // Create modules if provided
      if (modules && Array.isArray(modules) && modules.length > 0) {
        await tx.module.createMany({
          data: modules.map((m: { title: string; description?: string; order?: number }, index: number) => ({
            courseId: newCourse.id,
            title: m.title,
            description: m.description || null,
            order: m.order ?? index + 1,
          })),
        })
      }

      return newCourse.id
    })

    // Fetch the complete course with modules
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        modules: {
          orderBy: { order: 'asc' },
        },
      },
    })

    if (!course) {
      return errorResponse('Failed to create course', 500)
    }

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.COURSE_CREATED,
      entityType: ENTITY_TYPES.COURSE,
      entityId: course.id,
      description: `Created course "${course.title}"`,
    })

    // Notify all mentors in the organization about the new course
    await notifyOrgMentors(
      organizationId,
      NOTIFICATION_TYPES.NEW_COURSE,
      'New Course Available',
      `A new course "${course.title}" has been created and is available for cohort assignments.`,
      { courseId: course.id, courseName: course.title }
    )

    return successResponse(course, 201)
  })
}
