/**
 * Canonical attendance helpers.
 *
 * Attendance was historically computed inconsistently across the app, producing
 * different percentages on different screens for the same learner. Two root
 * causes:
 *
 *   1. Multi-cohort sessions. A session created for cohorts [A, B, C] stores
 *      `liveSession.cohortId = A` (the first cohort) AND a `SessionCohort` row
 *      for every cohort (A, B, C). Any query that filters on `cohortId` alone
 *      therefore only "sees" the session for cohort A — learners and mentors in
 *      the secondary cohorts (B, C) silently lose the session from their
 *      numerator and denominator.
 *
 *   2. Denominator drift. Attendance % must be measured against sessions that
 *      have actually occurred. Counting `scheduled` / `postponed` (future)
 *      sessions deflates the percentage for everyone.
 *
 * Every surface that computes a learner's attendance % must:
 *   - match sessions via {@link sessionInCohorts} (legacy cohortId OR junction), and
 *   - count only {@link HELD_SESSION_STATUSES} in the denominator.
 */

import type { Prisma, SessionStatus } from '@prisma/client'

/**
 * Sessions that count toward an attendance denominator — i.e. sessions that
 * have actually been held. `scheduled`, `postponed`, `cancelled` and
 * `requested` sessions are excluded; a learner cannot have attended a session
 * that has not happened.
 */
export const HELD_SESSION_STATUSES: SessionStatus[] = ['completed']

/**
 * Prisma `where` fragment matching sessions attached to any of `cohortIds`,
 * via the legacy `cohortId` column OR the `SessionCohort` junction. Spread this
 * into a `liveSession` where clause.
 */
export function sessionInCohorts(cohortIds: string[]): Prisma.LiveSessionWhereInput {
  return {
    OR: [
      { cohortId: { in: cohortIds } },
      { sessionCohorts: { some: { cohortId: { in: cohortIds } } } },
    ],
  }
}

/** Convenience: a held session belonging to any of `cohortIds`. */
export function heldSessionInCohorts(cohortIds: string[]): Prisma.LiveSessionWhereInput {
  return {
    status: { in: HELD_SESSION_STATUSES },
    ...sessionInCohorts(cohortIds),
  }
}

/**
 * All distinct cohort ids a session is attached to (legacy `cohortId` plus every
 * `SessionCohort` row). Use this to attribute a session to the correct cohort(s)
 * when grouping — never rely on `cohortId` alone.
 */
export function sessionCohortIds(session: {
  cohortId: string | null
  sessionCohorts?: { cohortId: string }[]
}): string[] {
  const set = new Set<string>()
  if (session.cohortId) set.add(session.cohortId)
  for (const sc of session.sessionCohorts ?? []) set.add(sc.cohortId)
  return Array.from(set)
}

/** True when a session has actually been held (counts toward the denominator). */
export function isHeldSession(session: { status: SessionStatus }): boolean {
  return HELD_SESSION_STATUSES.includes(session.status)
}

/** Round a ratio to a whole-number percentage. Empty denominator → 100 (nothing to miss). */
export function attendancePercentage(attended: number, held: number): number {
  return held > 0 ? Math.round((attended / held) * 100) : 100
}
