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

// PATCH /api/teaching-deck/materials/[id] - Update a teaching material. Admin or Mentor.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params
    const body = await request.json()
    const { title, type, url, duration, fileSize, mimeType, isDownloadable, order } = body

    const material = await prisma.teachingMaterial.findUnique({
      where: { id },
      include: { section: { select: { organizationId: true } } },
    })
    if (!material) return notFoundResponse('Teaching material')
    if (material.section.organizationId !== organizationId) {
      return forbiddenResponse('Teaching material does not belong to your organization')
    }

    if (title !== undefined && !title.trim()) {
      return errorResponse('Title cannot be empty')
    }

    const updated = await prisma.teachingMaterial.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(type !== undefined && { type }),
        ...(url !== undefined && { url: url || null }),
        ...(duration !== undefined && { duration: duration || null }),
        ...(fileSize !== undefined && { fileSize: fileSize || null }),
        ...(mimeType !== undefined && { mimeType: mimeType || null }),
        ...(isDownloadable !== undefined && { isDownloadable }),
        ...(order !== undefined && { order }),
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.TEACHING_MATERIAL_UPDATED,
      entityType: ENTITY_TYPES.TEACHING_MATERIAL,
      entityId: id,
      description: `Updated teaching material "${updated.title}"`,
    })

    return successResponse(updated)
  })
}

// DELETE /api/teaching-deck/materials/[id] - Delete a teaching material. Admin only (BT-341).
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const material = await prisma.teachingMaterial.findUnique({
      where: { id },
      include: { section: { select: { organizationId: true } } },
    })
    if (!material) return notFoundResponse('Teaching material')
    if (material.section.organizationId !== organizationId) {
      return forbiddenResponse('Teaching material does not belong to your organization')
    }

    await prisma.teachingMaterial.delete({ where: { id } })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.TEACHING_MATERIAL_DELETED,
      entityType: ENTITY_TYPES.TEACHING_MATERIAL,
      entityId: id,
      description: `Deleted teaching material "${material.title}"`,
    })

    return successResponse({ message: 'Teaching material deleted successfully' })
  })
}
