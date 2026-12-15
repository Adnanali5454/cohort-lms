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

// GET /api/admin/modules/[id] - Get a specific module
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const module = await prisma.module.findUnique({
      where: { id },
      include: {
        course: {
          select: { organizationId: true },
        },
        contents: {
          orderBy: { order: 'asc' },
        },
      },
    })

    if (!module) {
      return notFoundResponse('Module')
    }

    if (module.course.organizationId !== organizationId) {
      return forbiddenResponse('Module does not belong to your organization')
    }

    return successResponse(module)
  })
}

// PATCH /api/admin/modules/[id] - Update a module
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

    const module = await prisma.module.findUnique({
      where: { id },
      include: {
        course: {
          select: { organizationId: true, title: true },
        },
      },
    })

    if (!module) {
      return notFoundResponse('Module')
    }

    if (module.course.organizationId !== organizationId) {
      return forbiddenResponse('Module does not belong to your organization')
    }

    const { title, description, duration, order } = body

    const updatedModule = await prisma.module.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(duration !== undefined && { duration }),
        ...(order !== undefined && { order }),
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.MODULE_UPDATED,
      entityType: ENTITY_TYPES.MODULE,
      entityId: id,
      description: `Updated module "${updatedModule.title}" in course "${module.course.title}"`,
    })

    return successResponse(updatedModule)
  })
}

// DELETE /api/admin/modules/[id] - Delete a module
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const module = await prisma.module.findUnique({
      where: { id },
      include: {
        course: {
          select: { id: true, organizationId: true, title: true },
        },
      },
    })

    if (!module) {
      return notFoundResponse('Module')
    }

    if (module.course.organizationId !== organizationId) {
      return forbiddenResponse('Module does not belong to your organization')
    }

    await prisma.module.delete({ where: { id } })

    // Update course module count
    await prisma.course.update({
      where: { id: module.course.id },
      data: { moduleCount: { decrement: 1 } },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.MODULE_DELETED,
      entityType: ENTITY_TYPES.MODULE,
      entityId: id,
      description: `Deleted module "${module.title}" from course "${module.course.title}"`,
    })

    return successResponse({ message: 'Module deleted successfully' })
  })
}
