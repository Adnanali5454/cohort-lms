import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

// GET /api/admin/ai/conversations/[id]
// Read-only thread view for admin inbox. Org-scoped.
export async function GET(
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
          },
        },
      },
    })

    if (!conversation || conversation.organizationId !== organizationId) {
      return errorResponse('Conversation not found', 404)
    }

    const learner = await prisma.user.findUnique({
      where: { id: conversation.userId },
      select: { id: true, name: true, email: true, role: true },
    })

    return successResponse({
      id: conversation.id,
      title: conversation.title || 'Conversation',
      status: conversation.status,
      mode: conversation.mode,
      assignedToId: conversation.assignedToId,
      assignedToName: conversation.assignedToName,
      needsAction: conversation.needsAction,
      escalationReason: conversation.escalationReason,
      closedAt: conversation.closedAt?.toISOString() ?? null,
      closedBy: conversation.closedBy,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
      learner,
      messages: conversation.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        senderId: m.senderId,
        senderName: m.senderName,
        createdAt: m.createdAt.toISOString(),
      })),
    })
  })
}
