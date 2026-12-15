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

// POST /api/teaching-deck/sections/[id]/materials - Add a material to a section. Admin or Mentor.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params
    const body = await request.json()
    const { title, type, url, duration, fileSize, mimeType, isDownloadable } = body

    if (!title || !title.trim()) {
      return errorResponse('Title is required')
    }

    const sectionRow = await prisma.teachingSection.findUnique({
      where: { id },
      include: { _count: { select: { materials: true } } },
    })
    if (!sectionRow) return notFoundResponse('Teaching section')
    if (sectionRow.organizationId !== organizationId) {
      return forbiddenResponse('Teaching section does not belong to your organization')
    }

    const material = await prisma.teachingMaterial.create({
      data: {
        sectionId: id,
        title: title.trim(),
        type: type || 'link',
        url: url || null,
        duration: duration || null,
        fileSize: fileSize || null,
        mimeType: mimeType || null,
        order: sectionRow._count.materials + 1,
        isDownloadable: isDownloadable !== undefined ? isDownloadable : true,
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.TEACHING_MATERIAL_CREATED,
      entityType: ENTITY_TYPES.TEACHING_MATERIAL,
      entityId: material.id,
      description: `Added teaching material "${material.title}" to section "${sectionRow.title}"`,
    })

    return successResponse(material, 201)
  })
}
