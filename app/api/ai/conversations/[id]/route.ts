import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireAuth,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

// GET /api/ai/conversations/[id] - Get conversation with messages
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id
    const { id: conversationId } = await params

    const conversation = await prisma.aIConversation.findUnique({
      where: { id: conversationId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            role: true,
            content: true,
            senderId: true,
            senderName: true,
            createdAt: true,
            metadata: true,
          },
        },
      },
    })

    if (!conversation) {
      return errorResponse('Conversation not found', 404)
    }

    if (conversation.userId !== userId) {
      return errorResponse('Access denied', 403)
    }

    return successResponse({
      id: conversation.id,
      title: conversation.title || 'New Conversation',
      status: conversation.status,
      mode: conversation.mode,
      assignedToName: conversation.assignedToName,
      needsAction: conversation.needsAction,
      escalationReason: conversation.escalationReason,
      closedAt: conversation.closedAt?.toISOString() ?? null,
      closedBy: conversation.closedBy,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
      messages: conversation.messages.map((msg) => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        senderName: msg.senderName,
        createdAt: msg.createdAt.toISOString(),
      })),
    })
  })
}

// PATCH /api/ai/conversations/[id] - Update conversation title
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id
    const { id: conversationId } = await params

    const body = await request.json()
    const { title } = body

    const conversation = await prisma.aIConversation.findUnique({
      where: { id: conversationId },
    })

    if (!conversation) {
      return errorResponse('Conversation not found', 404)
    }

    if (conversation.userId !== userId) {
      return errorResponse('Access denied', 403)
    }

    const updated = await prisma.aIConversation.update({
      where: { id: conversationId },
      data: { title },
    })

    return successResponse({
      id: updated.id,
      title: updated.title,
    })
  })
}

// DELETE /api/ai/conversations/[id] - Delete conversation
export async function DELETE(
  request: Request,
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

    await prisma.aIConversation.delete({
      where: { id: conversationId },
    })

    return successResponse({ message: 'Conversation deleted' })
  })
}
