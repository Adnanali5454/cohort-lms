import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

async function isLearnerInMentorCohorts(mentorId: string, learnerId: string): Promise<boolean> {
  const cohorts = await prisma.cohort.findMany({
    where: { mentorId },
    select: { id: true },
  })
  if (cohorts.length === 0) return false
  const enrollment = await prisma.cohortLearner.findFirst({
    where: { cohortId: { in: cohorts.map((c) => c.id) }, learnerId },
    select: { id: true },
  })
  return enrollment !== null
}

/**
 * POST /api/mentor/ai/conversations/[id]/reply
 * Same as admin reply but scoped to the mentor's own cohort learners.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor'])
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

    if (!(await isLearnerInMentorCohorts(session.user.id, conversation.userId))) {
      return errorResponse('Conversation not found', 404)
    }

    if (conversation.status === 'resolved') {
      return errorResponse('Conversation is already resolved', 409)
    }

    if (conversation.assignedToId && conversation.assignedToId !== session.user.id) {
      return errorResponse(
        `This conversation is being handled by ${conversation.assignedToName || 'another team member'}.`,
        409
      )
    }

    const senderName = session.user.name || session.user.email || 'Mentor'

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
          needsAction: false,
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
