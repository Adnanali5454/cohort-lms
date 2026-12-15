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

// GET /api/courses/[id] - Get course by ID
export async function GET(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireOrganization()
    const { id } = await params

    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        modules: {
          orderBy: { order: 'asc' },
          include: {
            contents: {
              orderBy: { order: 'asc' },
            },
          },
        },
        cohorts: {
          orderBy: { startDate: 'desc' },
          include: {
            mentor: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
            _count: {
              select: { learners: true, liveSessions: true, assignments: true },
            },
          },
        },
        _count: {
          select: { cohorts: true, modules: true, placements: true },
        },
      },
    })

    if (!course) {
      return notFoundResponse('Course')
    }

    // Check organization access for non-super_admin
    if (
      session.user.role !== 'super_admin' &&
      course.organizationId !== session.user.organizationId
    ) {
      return notFoundResponse('Course')
    }

    return successResponse(course)
  })
}

// PATCH /api/courses/[id] - Update course
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { id } = await params
    const body = await request.json()

    const existingCourse = await prisma.course.findUnique({
      where: { id },
    })

    if (!existingCourse) {
      return notFoundResponse('Course')
    }

    // Check organization access for non-super_admin
    if (
      session.user.role !== 'super_admin' &&
      existingCourse.organizationId !== session.user.organizationId
    ) {
      return notFoundResponse('Course')
    }

    const course = await prisma.course.update({
      where: { id },
      data: body,
    })

    return successResponse(course)
  })
}

// DELETE /api/courses/[id] - Delete course
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { id } = await params

    const existingCourse = await prisma.course.findUnique({
      where: { id },
    })

    if (!existingCourse) {
      return notFoundResponse('Course')
    }

    // Check organization access for non-super_admin
    if (
      session.user.role !== 'super_admin' &&
      existingCourse.organizationId !== session.user.organizationId
    ) {
      return notFoundResponse('Course')
    }

    await prisma.course.delete({
      where: { id },
    })

    return successResponse({ message: 'Course deleted successfully' })
  })
}
