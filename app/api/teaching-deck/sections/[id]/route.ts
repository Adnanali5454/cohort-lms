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

// PATCH /api/teaching-deck/sections/[id] - Update a teaching section. Admin or Mentor.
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
    const { title, description, order } = body

    const sectionRow = await prisma.teachingSection.findUnique({ where: { id } })
    if (!sectionRow) return notFoundResponse('Teaching section')
    if (sectionRow.organizationId !== organizationId) {
      return forbiddenResponse('Teaching section does not belong to your organization')
    }

    if (title !== undefined && !title.trim()) {
      return errorResponse('Title cannot be empty')
    }

    const updated = await prisma.teachingSection.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(description !== undefined && { description: description?.trim() || null }),
        ...(order !== undefined && { order }),
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.TEACHING_SECTION_UPDATED,
      entityType: ENTITY_TYPES.TEACHING_SECTION,
      entityId: id,
      description: `Updated teaching section "${updated.title}"`,
    })

    return successResponse(updated)
  })
}

// DELETE /api/teaching-deck/sections/[id] - Delete a teaching section. Admin only (BT-341).
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const sectionRow = await prisma.teachingSection.findUnique({ where: { id } })
    if (!sectionRow) return notFoundResponse('Teaching section')
    if (sectionRow.organizationId !== organizationId) {
      return forbiddenResponse('Teaching section does not belong to your organization')
    }

    // Cascade removes the section's materials (onDelete: Cascade).
    await prisma.teachingSection.delete({ where: { id } })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.TEACHING_SECTION_DELETED,
      entityType: ENTITY_TYPES.TEACHING_SECTION,
      entityId: id,
      description: `Deleted teaching section "${sectionRow.title}"`,
    })

    return successResponse({ message: 'Teaching section deleted successfully' })
  })
}
