import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

// PATCH /api/admin/ai-knowledge/[id] - Update an entry
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    const organizationId = session.user.organizationId
    if (!organizationId) return errorResponse('Organization required', 400)

    const { id } = await params
    const body = await request.json()

    const existing = await prisma.aIKnowledgeEntry.findUnique({ where: { id } })
    if (!existing || existing.organizationId !== organizationId) {
      return errorResponse('Knowledge entry not found', 404)
    }

    const updated = await prisma.aIKnowledgeEntry.update({
      where: { id },
      data: {
        ...(typeof body.question === 'string' ? { question: body.question.trim() } : {}),
        ...(typeof body.answer === 'string' ? { answer: body.answer.trim() } : {}),
        ...(body.category !== undefined ? { category: body.category?.trim() || null } : {}),
        ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
        ...(body.displayOrder !== undefined
          ? { displayOrder: typeof body.displayOrder === 'number' ? body.displayOrder : null }
          : {}),
      },
    })

    return successResponse({
      id: updated.id,
      question: updated.question,
      answer: updated.answer,
      category: updated.category,
      isActive: updated.isActive,
      displayOrder: updated.displayOrder,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    })
  })
}

// DELETE /api/admin/ai-knowledge/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    const organizationId = session.user.organizationId
    if (!organizationId) return errorResponse('Organization required', 400)

    const { id } = await params

    const existing = await prisma.aIKnowledgeEntry.findUnique({ where: { id } })
    if (!existing || existing.organizationId !== organizationId) {
      return errorResponse('Knowledge entry not found', 404)
    }

    await prisma.aIKnowledgeEntry.delete({ where: { id } })

    return successResponse({ message: 'Knowledge entry deleted' })
  })
}
