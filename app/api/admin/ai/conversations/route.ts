import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'

// GET /api/admin/ai/conversations
// List all learner AI conversations in the admin's organization.
// Action-required first, then open, then resolved. Within each, newest first.
export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    const organizationId = session.user.organizationId
    if (!organizationId) return errorResponse('Organization required', 400)

    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)
    const statusFilter = searchParams.get('status')
    const needsActionFilter = searchParams.get('needsAction')

    const where: Record<string, unknown> = { organizationId }
    if (statusFilter === 'open' || statusFilter === 'resolved') {
      where.status = statusFilter
    }
    if (needsActionFilter === 'true') {
      where.needsAction = true
    }

    const [conversations, total] = await Promise.all([
      prisma.aIConversation.findMany({
        where,
        skip,
        take: limit,
        orderBy: [
          { needsAction: 'desc' },
          { status: 'asc' }, // 'open' < 'resolved' alphabetically — open shows first
          { updatedAt: 'desc' },
        ],
        include: {
          messages: {
            take: 1,
            orderBy: { createdAt: 'asc' },
            select: { content: true },
          },
          _count: { select: { messages: true } },
        },
      }),
      prisma.aIConversation.count({ where }),
    ])

    // Hydrate learner info from User table (no relation in schema)
    const userIds = Array.from(new Set(conversations.map((c) => c.userId)))
    const users = userIds.length
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, name: true, email: true, role: true },
        })
      : []
    const userMap = new Map(users.map((u) => [u.id, u]))

    const formatted = conversations.map((conv) => {
      const u = userMap.get(conv.userId)
      return {
        id: conv.id,
        title: conv.title || 'New Conversation',
        preview: conv.messages[0]?.content.slice(0, 120) || '',
        status: conv.status,
        needsAction: conv.needsAction,
        escalationReason: conv.escalationReason,
        closedAt: conv.closedAt?.toISOString() ?? null,
        closedBy: conv.closedBy,
        createdAt: conv.createdAt.toISOString(),
        updatedAt: conv.updatedAt.toISOString(),
        messageCount: conv._count.messages,
        learner: u ? { id: u.id, name: u.name, email: u.email, role: u.role } : null,
      }
    })

    return successResponse(paginatedResponse(formatted, total, page, limit))
  })
}
