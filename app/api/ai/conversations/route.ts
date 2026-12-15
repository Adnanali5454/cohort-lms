import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireAuth,
  successResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'

// GET /api/ai/conversations - List user's conversations
export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id

    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const [conversations, total] = await Promise.all([
      prisma.aIConversation.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          messages: {
            take: 1,
            orderBy: { createdAt: 'asc' },
            select: { content: true },
          },
          _count: { select: { messages: true } },
        },
      }),
      prisma.aIConversation.count({ where: { userId } }),
    ])

    const formattedConversations = conversations.map((conv) => ({
      id: conv.id,
      title: conv.title || 'New Conversation',
      preview: conv.messages[0]?.content.slice(0, 100) || '',
      status: conv.status,
      needsAction: conv.needsAction,
      closedAt: conv.closedAt?.toISOString() ?? null,
      createdAt: conv.createdAt.toISOString(),
      updatedAt: conv.updatedAt.toISOString(),
      messageCount: conv._count.messages,
    }))

    return successResponse(paginatedResponse(formattedConversations, total, page, limit))
  })
}

// POST /api/ai/conversations - Create new conversation
// Learners are limited to ONE open conversation at a time — if one already
// exists with status='open', return it instead of creating a new row.
export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id
    const role = session.user.role
    const organizationId = session.user.organizationId || null

    const body = await request.json().catch(() => ({}))
    const { title } = body

    if (role === 'learner') {
      const existing = await prisma.aIConversation.findFirst({
        where: { userId, status: 'open' },
        orderBy: { updatedAt: 'desc' },
      })
      if (existing) {
        return successResponse({
          id: existing.id,
          title: existing.title,
          createdAt: existing.createdAt.toISOString(),
          status: existing.status,
          reused: true,
        }, 200)
      }
    }

    const context = await buildUserContext(userId, role)

    const conversation = await prisma.aIConversation.create({
      data: {
        userId,
        organizationId,
        title: title || null,
        context: context as object,
      },
    })

    return successResponse({
      id: conversation.id,
      title: conversation.title,
      createdAt: conversation.createdAt.toISOString(),
      status: conversation.status,
      reused: false,
    }, 201)
  })
}

// Helper to build user context for AI
async function buildUserContext(userId: string, role: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      organization: { select: { name: true } },
    },
  })

  if (!user) return {}

  // Get learner's enrollment if learner
  let activeCohort: { id: string; name: string; course: { title: string } | null } | null = null
  let progress = 0

  if (role === 'learner') {
    const enrollment = await prisma.cohortLearner.findFirst({
      where: { learnerId: userId, status: 'active' },
      include: {
        cohort: {
          include: {
            course: { select: { title: true } },
          },
        },
      },
    })
    activeCohort = enrollment?.cohort || null
    progress = enrollment?.progress || 0
  }

  // Get pending submissions count for learners
  let pendingAssignments = 0
  if (role === 'learner') {
    pendingAssignments = await prisma.submission.count({
      where: {
        learnerId: userId,
        status: 'pending_review',
      },
    })
  }

  // Get upcoming session
  let upcomingSession: string | null = null
  if (activeCohort) {
    const nextSession = await prisma.liveSession.findFirst({
      where: {
        cohortId: activeCohort.id,
        scheduledAt: { gte: new Date() },
        status: 'scheduled',
      },
      orderBy: { scheduledAt: 'asc' },
      select: { title: true, scheduledAt: true },
    })
    if (nextSession) {
      upcomingSession = `${nextSession.title} on ${nextSession.scheduledAt.toLocaleDateString()}`
    }
  }

  // Get current module name if learner
  let currentModule: string | undefined
  if (role === 'learner') {
    const inProgressContent = await prisma.contentProgress.findFirst({
      where: {
        learnerId: userId,
        isCompleted: false,
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        content: {
          include: {
            module: { select: { title: true } },
          },
        },
      },
    })
    currentModule = inProgressContent?.content?.module?.title
  }

  return {
    userId: user.id,
    userName: user.name,
    role: user.role,
    organizationName: user.organization?.name,
    courseName: activeCohort?.course?.title,
    cohortName: activeCohort?.name,
    currentModule,
    progress: progress || 0,
    pendingAssignments,
    upcomingSession,
  }
}
