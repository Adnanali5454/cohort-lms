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

// GET /api/courses - List courses
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireOrganization()
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const status = searchParams.get('status')
    const type = searchParams.get('type')
    const search = searchParams.get('search')

    const where: Record<string, unknown> = {}

    // Super admin can see all courses, others see only their org's courses
    if (session.user.role !== 'super_admin') {
      where.organizationId = session.user.organizationId
    } else if (searchParams.get('organizationId')) {
      where.organizationId = searchParams.get('organizationId')
    }

    if (status) where.status = status
    if (type) where.type = type
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { cohorts: true, modules: true },
          },
        },
      }),
      prisma.course.count({ where }),
    ])

    return successResponse(paginatedResponse(courses, total, page, limit))
  })
}

// POST /api/courses - Create a new course (admin only)
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const body = await request.json()

    const { title, description, duration, type, status, thumbnailUrl, organizationId } = body

    if (!title) {
      return errorResponse('Title is required')
    }

    // Determine organization ID
    let courseOrgId = organizationId
    if (session.user.role !== 'super_admin') {
      courseOrgId = session.user.organizationId
    }

    if (!courseOrgId) {
      return errorResponse('Organization ID is required')
    }

    const course = await prisma.course.create({
      data: {
        title,
        description,
        duration: duration || '12 weeks',
        type: type || 'live',
        status: status || 'draft',
        thumbnailUrl,
        organizationId: courseOrgId,
      },
    })

    return successResponse(course, 201)
  })
}
