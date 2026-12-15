import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

// POST /api/admin/ai/conversations/[id]/resolve
// Admin marks a conversation resolved + clears the action-required flag.
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    const organizationId = session.user.organizationId
    if (!organizationId) return errorResponse('Organization required', 400)

    const { id } = await params

    const conversation = await prisma.aIConversation.findUnique({
      where: { id },
    })

    if (!conversation || conversation.organizationId !== organizationId) {
      return errorResponse('Conversation not found', 404)
    }

    const updated = await prisma.aIConversation.update({
      where: { id },
      data: {
        status: 'resolved',
        needsAction: false,
        closedAt: conversation.closedAt ?? new Date(),
        closedBy: 'admin',
        resolvedById: session.user.id,
      },
    })

    return successResponse({
      id: updated.id,
      status: updated.status,
      needsAction: updated.needsAction,
      closedAt: updated.closedAt?.toISOString() ?? null,
      closedBy: updated.closedBy,
    })
  })
}
