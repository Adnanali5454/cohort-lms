/**
 * Denormalized attendance-stat maintenance.
 *
 * Two counters are stored rather than computed on every read:
 *   - `LiveSession.attendeeCount` — number of learners present at a session
 *   - `Cohort.attendanceRate`     — cohort-wide attended-slots / total-slots %
 *
 * Historically these drifted: `attendeeCount` was incremented on join without
 * an enrollment check and never decremented on unenroll, and `attendanceRate`
 * was only ever written by a manual admin PATCH (so it sat at its seeded/zero
 * value forever). The helpers here recompute both from the source of truth
 * (AttendanceRecord rows) and are called whenever attendance changes, plus from
 * a maintenance cron for a one-time/nightly backfill.
 */

import prisma from './prisma'
import { HELD_SESSION_STATUSES, sessionInCohorts, sessionCohortIds } from './attendance'

/** Recompute a session's `attendeeCount` from its actual AttendanceRecord rows. */
export async function recomputeSessionAttendeeCount(sessionId: string): Promise<void> {
  const count = await prisma.attendanceRecord.count({ where: { sessionId } })
  await prisma.liveSession.update({
    where: { id: sessionId },
    data: { attendeeCount: count },
  })
}

/**
 * Recompute a cohort's `attendanceRate` — attended slots over total slots,
 * where a "slot" is (held session × enrolled learner). Matches the live
 * computation in the mentor analytics endpoints.
 */
export async function recomputeCohortAttendanceRate(cohortId: string): Promise<void> {
  const [heldSessions, enrolled] = await Promise.all([
    prisma.liveSession.findMany({
      where: { status: { in: HELD_SESSION_STATUSES }, ...sessionInCohorts([cohortId]) },
      select: { id: true },
    }),
    prisma.cohortLearner.findMany({ where: { cohortId }, select: { learnerId: true } }),
  ])

  let rate = 0
  const slots = heldSessions.length * enrolled.length
  if (slots > 0) {
    const present = await prisma.attendanceRecord.count({
      where: {
        sessionId: { in: heldSessions.map((s) => s.id) },
        learnerId: { in: enrolled.map((e) => e.learnerId) },
      },
    })
    rate = (present / slots) * 100
  }

  await prisma.cohort.update({
    where: { id: cohortId },
    data: { attendanceRate: rate },
  })
}

/**
 * After an attendance change on a session, refresh the session's attendeeCount
 * and the attendanceRate of every cohort the session is attached to (legacy
 * cohortId + SessionCohort junction). Best-effort: never throws, so a stats
 * refresh failure can't break the attendance write that triggered it.
 */
export async function recomputeStatsForSession(sessionId: string): Promise<void> {
  try {
    const s = await prisma.liveSession.findUnique({
      where: { id: sessionId },
      select: { id: true, cohortId: true, sessionCohorts: { select: { cohortId: true } } },
    })
    if (!s) return
    await recomputeSessionAttendeeCount(sessionId)
    for (const cid of sessionCohortIds(s)) {
      await recomputeCohortAttendanceRate(cid)
    }
  } catch (err) {
    console.error(`recomputeStatsForSession failed for ${sessionId}:`, err)
  }
}

/**
 * Full backfill — recompute `attendeeCount` for every session and
 * `attendanceRate` for every cohort. Used by the maintenance cron to correct
 * historical drift. Returns the number of sessions and cohorts processed.
 */
export async function recomputeAllAttendanceStats(): Promise<{
  sessions: number
  cohorts: number
}> {
  const [sessions, cohorts] = await Promise.all([
    prisma.liveSession.findMany({ select: { id: true } }),
    prisma.cohort.findMany({ select: { id: true } }),
  ])

  // Sequential to keep DB load predictable; these run from a cron, not a request.
  for (const s of sessions) {
    await recomputeSessionAttendeeCount(s.id)
  }
  for (const c of cohorts) {
    await recomputeCohortAttendanceRate(c.id)
  }

  return { sessions: sessions.length, cohorts: cohorts.length }
}
