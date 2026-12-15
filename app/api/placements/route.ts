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

// GET /api/placements - List placements
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireOrganization()
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const courseId = searchParams.get('courseId')

    const where: Record<string, unknown> = {}

    // Filter by organization
    if (session.user.role !== 'super_admin') {
      where.course = { organizationId: session.user.organizationId }
    }

    if (courseId) where.courseId = courseId

    const [placements, total] = await Promise.all([
      prisma.placement.findMany({
        where,
        skip,
        take: limit,
        orderBy: { placementDate: 'desc' },
        include: {
          user: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
          course: {
            select: { id: true, title: true },
          },
        },
      }),
      prisma.placement.count({ where }),
    ])

    return successResponse(paginatedResponse(placements, total, page, limit))
  })
}

// POST /api/placements - Record a new placement (admin only)
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const body = await request.json()

    const { userId, courseId, cohortName, company, role, ctc, placementDate } = body

    if (!userId || !courseId || !company || !role || !placementDate) {
      return errorResponse('userId, courseId, company, role, and placementDate are required')
    }

    // Verify user and course belong to same organization
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { organizationId: true },
    })

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { organizationId: true },
    })

    if (!user || !course) {
      return errorResponse('User or course not found')
    }

    if (session.user.role !== 'super_admin') {
      if (user.organizationId !== session.user.organizationId ||
          course.organizationId !== session.user.organizationId) {
        return errorResponse('User or course not found')
      }
    }

    const placement = await prisma.placement.create({
      data: {
        userId,
        courseId,
        cohortName: cohortName || '',
        company,
        role,
        ctc,
        placementDate: new Date(placementDate),
      },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
        course: {
          select: { id: true, title: true },
        },
      },
    })

    return successResponse(placement, 201)
  })
}

// DELETE /api/placements - Delete placement
export async function DELETE(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return errorResponse('id query parameter is required')
    }

    const placement = await prisma.placement.findUnique({
      where: { id },
      include: {
        course: { select: { organizationId: true } },
      },
    })

    if (!placement) {
      return errorResponse('Placement not found', 404)
    }

    if (
      session.user.role !== 'super_admin' &&
      placement.course.organizationId !== session.user.organizationId
    ) {
      return errorResponse('Placement not found', 404)
    }

    await prisma.placement.delete({
      where: { id },
    })

    return successResponse({ message: 'Placement deleted successfully' })
  })
}
