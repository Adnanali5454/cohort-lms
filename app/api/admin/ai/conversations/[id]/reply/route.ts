import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

/**
 * POST /api/admin/ai/conversations/[id]/reply
 *
 * Admin sends a human reply into the AI chat. First reply auto-assigns the
 * conversation to this admin and flips mode to 'human' (bot stops responding).
 * If already assigned to a different staff member, reply is rejected.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    const organizationId = session.user.organizationId
    if (!organizationId) return errorResponse('Organization required', 400)

    const { id } = await params
    const body = await request.json()
    const content = typeof body.content === 'string' ? body.content.trim() : ''
    if (!content) return errorResponse('Reply content is required')

    const conversation = await prisma.aIConversation.findUnique({ where: { id } })
    if (!conversation || conversation.organizationId !== organizationId) {
      return errorResponse('Conversation not found', 404)
    }

    if (conversation.status === 'resolved') {
      return errorResponse('Conversation is already resolved', 409)
    }

    // Assignment lock: if claimed by someone else, block.
    if (conversation.assignedToId && conversation.assignedToId !== session.user.id) {
      return errorResponse(
        `This conversation is being handled by ${conversation.assignedToName || 'another team member'}.`,
        409
      )
    }

    const senderName = session.user.name || session.user.email || 'Admin'

    const [message, updatedConv] = await Promise.all([
      prisma.aIMessage.create({
        data: {
          conversationId: id,
          role: 'staff',
          content,
          senderId: session.user.id,
          senderName,
        },
      }),
      prisma.aIConversation.update({
        where: { id },
        data: {
          mode: 'human',
          assignedToId: session.user.id,
          assignedToName: senderName,
          needsAction: false, // claiming = "I'm on it"
          updatedAt: new Date(),
        },
      }),
    ])

    return successResponse({
      message: {
        id: message.id,
        role: message.role,
        content: message.content,
        senderName: message.senderName,
        createdAt: message.createdAt.toISOString(),
      },
      conversation: {
        id: updatedConv.id,
        mode: updatedConv.mode,
        assignedToId: updatedConv.assignedToId,
        assignedToName: updatedConv.assignedToName,
        needsAction: updatedConv.needsAction,
      },
    }, 201)
  })
}
