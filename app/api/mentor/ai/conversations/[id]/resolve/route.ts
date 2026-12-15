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

// POST /api/mentor/ai/conversations/[id]/resolve
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor'])
    const organizationId = session.user.organizationId
    if (!organizationId) return errorResponse('Organization required', 400)

    const { id } = await params

    const conversation = await prisma.aIConversation.findUnique({
      where: { id },
    })

    if (!conversation || conversation.organizationId !== organizationId) {
      return errorResponse('Conversation not found', 404)
    }

    if (!(await isLearnerInMentorCohorts(session.user.id, conversation.userId))) {
      return errorResponse('Conversation not found', 404)
    }

    const updated = await prisma.aIConversation.update({
      where: { id },
      data: {
        status: 'resolved',
        needsAction: false,
        closedAt: conversation.closedAt ?? new Date(),
        closedBy: 'mentor',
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
