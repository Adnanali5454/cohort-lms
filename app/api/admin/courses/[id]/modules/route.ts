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

// GET /api/admin/courses/[id]/modules - List modules for a course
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
      select: { organizationId: true },
    })

    if (!course) {
      return notFoundResponse('Course')
    }

    if (course.organizationId !== organizationId) {
      return forbiddenResponse('Course does not belong to your organization')
    }

    const modules = await prisma.module.findMany({
      where: { courseId: id },
      orderBy: { order: 'asc' },
      include: {
        contents: {
          orderBy: { order: 'asc' },
        },
      },
    })

    return successResponse(modules)
  })
}

// POST /api/admin/courses/[id]/modules - Add a module to a course
export async function POST(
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
      select: { organizationId: true, title: true },
    })

    if (!course) {
      return notFoundResponse('Course')
    }

    if (course.organizationId !== organizationId) {
      return forbiddenResponse('Course does not belong to your organization')
    }

    const { title, description, duration } = body

    if (!title) {
      return errorResponse('Module title is required')
    }

    // Get the current max order
    const maxOrderModule = await prisma.module.findFirst({
      where: { courseId: id },
      orderBy: { order: 'desc' },
      select: { order: true },
    })

    const newOrder = (maxOrderModule?.order ?? 0) + 1

    const module = await prisma.module.create({
      data: {
        courseId: id,
        title,
        description: description || null,
        duration: duration || null,
        order: newOrder,
      },
    })

    // Update course module count
    await prisma.course.update({
      where: { id },
      data: { moduleCount: { increment: 1 } },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.MODULE_CREATED,
      entityType: ENTITY_TYPES.MODULE,
      entityId: module.id,
      description: `Added module "${module.title}" to course "${course.title}"`,
    })

    return successResponse(module, 201)
  })
}

// PATCH /api/admin/courses/[id]/modules - Bulk update modules (for reordering)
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
      select: { organizationId: true },
    })

    if (!course) {
      return notFoundResponse('Course')
    }

    if (course.organizationId !== organizationId) {
      return forbiddenResponse('Course does not belong to your organization')
    }

    const { modules } = body

    if (!modules || !Array.isArray(modules)) {
      return errorResponse('Modules array is required')
    }

    // Update each module's order
    await prisma.$transaction(
      modules.map((m: { id: string; order: number }) =>
        prisma.module.update({
          where: { id: m.id },
          data: { order: m.order },
        })
      )
    )

    const updatedModules = await prisma.module.findMany({
      where: { courseId: id },
      orderBy: { order: 'asc' },
    })

    return successResponse(updatedModules)
  })
}
