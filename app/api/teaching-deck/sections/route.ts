import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'

// GET /api/teaching-deck/sections - List teaching sections (with materials) for the org
// Visible to Admin and Mentor only (BT-341).
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor'])
    await requireOrganization()

    const organizationId = session.user.organizationId!

    const sections = await prisma.teachingSection.findMany({
      where: { organizationId },
      orderBy: { order: 'asc' },
      include: {
        materials: { orderBy: { order: 'asc' } },
      },
    })

    return successResponse(sections)
  })
}

// POST /api/teaching-deck/sections - Create a teaching section. Admin or Mentor.
export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()
    const { title, description } = body

    if (!title || !title.trim()) {
      return errorResponse('Title is required')
    }

    const count = await prisma.teachingSection.count({ where: { organizationId } })

    const created = await prisma.teachingSection.create({
      data: {
        organizationId,
        title: title.trim(),
        description: description?.trim() || null,
        order: count + 1,
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.TEACHING_SECTION_CREATED,
      entityType: ENTITY_TYPES.TEACHING_SECTION,
      entityId: created.id,
      description: `Created teaching section "${created.title}"`,
    })

    return successResponse(created, 201)
  })
}
