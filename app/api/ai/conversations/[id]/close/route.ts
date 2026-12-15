import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireAuth,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

/**
 * POST /api/ai/conversations/[id]/close
 *
 * Learner-initiated close. Marks the conversation as resolved so a new chat
 * can be started. Idempotent — closing an already-closed conversation is a
 * no-op.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id
    const { id: conversationId } = await params

    const conversation = await prisma.aIConversation.findUnique({
      where: { id: conversationId },
    })

    if (!conversation) {
      return errorResponse('Conversation not found', 404)
    }

    if (conversation.userId !== userId) {
      return errorResponse('Access denied', 403)
    }

    if (conversation.status === 'resolved') {
      return successResponse({
        id: conversation.id,
        status: 'resolved',
        closedAt: conversation.closedAt?.toISOString() ?? null,
        alreadyClosed: true,
      })
    }

    const updated = await prisma.aIConversation.update({
      where: { id: conversationId },
      data: {
        status: 'resolved',
        closedAt: new Date(),
        closedBy: 'learner',
      },
    })

    return successResponse({
      id: updated.id,
      status: updated.status,
      closedAt: updated.closedAt?.toISOString() ?? null,
      alreadyClosed: false,
    })
  })
}
