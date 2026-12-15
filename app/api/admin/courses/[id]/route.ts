import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
  notFoundResponse,
  forbiddenResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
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
          select: {
            id: true,
            name: true,
            status: true,
            startDate: true,
            endDate: true,
            learnerCount: true,
            mentor: {
              select: { id: true, name: true },
            },
          },
          orderBy: { startDate: 'desc' },
        },
        _count: {
          select: {
            placements: true,
          },
        },
      },
    })

    if (!course) {
      return notFoundResponse('Course')
    }

    if (course.organizationId !== organizationId) {
      return forbiddenResponse('Course does not belong to your organization')
    }

    return successResponse({
      ...course,
      placementsCount: course._count.placements,
    })
  })
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params
    const body = await request.json()

    const course = await prisma.course.findUnique({
      where: { id },
    })

    if (!course) {
      return notFoundResponse('Course')
    }

    if (course.organizationId !== organizationId) {
      return forbiddenResponse('Course does not belong to your organization')
    }

    const { title, description, duration, type, status, thumbnailUrl } = body

    const updatedCourse = await prisma.course.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(duration && { duration }),
        ...(type && { type }),
        ...(status && { status }),
        ...(thumbnailUrl !== undefined && { thumbnailUrl }),
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.COURSE_UPDATED,
      entityType: ENTITY_TYPES.COURSE,
      entityId: id,
      description: `Updated course "${updatedCourse.title}"`,
    })

    return successResponse(updatedCourse)
  })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        _count: {
          select: { cohorts: true },
        },
      },
    })

    if (!course) {
      return notFoundResponse('Course')
    }

    if (course.organizationId !== organizationId) {
      return forbiddenResponse('Course does not belong to your organization')
    }

    // Don't delete if there are active cohorts
    if (course._count.cohorts > 0) {
      return errorResponse(
        'Cannot delete course with existing cohorts. Archive it instead.'
      )
    }

    await prisma.course.delete({ where: { id } })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.COURSE_DELETED,
      entityType: ENTITY_TYPES.COURSE,
      entityId: id,
      description: `Deleted course "${course.title}"`,
    })

    return successResponse({ message: 'Course deleted successfully' })
  })
}
