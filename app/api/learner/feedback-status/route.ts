import prisma from '@/app/lib/prisma'
import { withApiHandler, requireRole, successResponse } from '@/app/lib/api-utils'

// GET /api/learner/feedback-status
// Returns feedback status for completed sessions, plus the set of cohorts whose
// latest completed session is still awaiting feedback (BT-289: Join button
// gating depends only on the immediately previous session per cohort, not on
// every prior session).
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireRole(['learner'])
    const userId = session.user.id

    const cohortLearners = await prisma.cohortLearner.findMany({
      where: { learnerId: userId },
      select: { cohortId: true },
    })
    const cohortIds = cohortLearners.map((cl) => cl.cohortId)

    if (cohortIds.length === 0) {
      return successResponse({
        pendingSessionIds: [],
        submittedSessionIds: [],
        blockingCohortIds: [],
      })
    }

    const completedSessions = await prisma.liveSession.findMany({
      where: {
        status: 'completed',
        OR: [
          { cohortId: { in: cohortIds } },
          { sessionCohorts: { some: { cohortId: { in: cohortIds } } } },
          { learnerId: userId },
        ],
      },
      select: { id: true },
    })
    const completedIds = completedSessions.map((s) => s.id)
 
    if (completedIds.length === 0) {
      return successResponse({
        pendingSessionIds: [],
        submittedSessionIds: [],
        blockingCohortIds: [],
      })
    }
 
    const submitted = await prisma.feedback.findMany({
      where: {
        userId,
        type: 'session',
        targetId: { in: completedIds },
      },
      select: { targetId: true },
    })
    const submittedIdSet = new Set(submitted.map((f) => f.targetId))
    const submittedIds = Array.from(submittedIdSet)
    const pendingIds = completedIds.filter((id) => !submittedIdSet.has(id))
 
    // For each cohort, the Join button on future sessions is only blocked when
    // the *most recent* completed session for that cohort still lacks feedback.
    const blockingCohortIds: string[] = []
    for (const cohortId of cohortIds) {
      const latest = await prisma.liveSession.findFirst({
        where: {
          status: 'completed',
          sessionType: { not: 'review' },
          OR: [
            { cohortId },
            { sessionCohorts: { some: { cohortId } } },
          ],
        },
        orderBy: { scheduledAt: 'desc' },
        select: { id: true },
      })
      if (latest && !submittedIdSet.has(latest.id)) {
        blockingCohortIds.push(cohortId)
      }
    }

    return successResponse({
      pendingSessionIds: pendingIds,
      submittedSessionIds: submittedIds,
      blockingCohortIds,
    })
  })
}
