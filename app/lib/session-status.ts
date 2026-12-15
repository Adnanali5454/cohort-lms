/**
 * Session status helpers — derive the effective status of a LiveSession from
 * its scheduledAt + duration, regardless of what is stored in the DB.
 *
 * Why: mentors/admins do not always click "Start" and "Complete" on time, so a
 * session may sit in `scheduled` long after its real end time has passed. The
 * UI should treat any session whose end time is in the past as `completed`
 * (unless the row was explicitly `cancelled`), so the "Join" button hides and
 * the badge reads "Completed".
 *
 * This module is shared between the client (badges, join buttons) and the
 * server (cron + GET handlers that opportunistically sync stale rows).
 */

export type RawSessionStatus =
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'requested'
  | 'rejected'
  | 'postponed'

export interface SessionLike {
  scheduledAt: string | Date
  duration: number // minutes
  status: RawSessionStatus | string
}

/**
 * Returns the UNIX ms timestamp when a session starts.
 */
export function getSessionStartTime(session: { scheduledAt: string | Date }): number {
  return typeof session.scheduledAt === 'string'
    ? new Date(session.scheduledAt).getTime()
    : session.scheduledAt.getTime()
}

/**
 * Returns the UNIX ms timestamp when a session is considered ended:
 *   scheduledAt + duration (minutes) * 60s * 1000ms
 */
export function getSessionEndTime(session: { scheduledAt: string | Date; duration: number }): number {
  return getSessionStartTime(session) + (session.duration || 0) * 60 * 1000
}

/**
 * True when the session's end time is in the past, measured against `now`
 * (defaults to Date.now()).
 */
export function isSessionPastEnd(
  session: { scheduledAt: string | Date; duration: number },
  now: number = Date.now()
): boolean {
  return now >= getSessionEndTime(session)
}

/**
 * Returns the effective status for UX:
 *   - cancelled  → cancelled  (always wins, never auto-completes)
 *   - completed  → completed
 *   - rejected   → rejected
 *   - postponed  → postponed
 *   - requested  → requested
 *   - past end   → completed  (regardless of raw DB status)
 *   - otherwise  → the raw status (scheduled or in_progress)
 */
export function getDerivedSessionStatus(
  session: SessionLike,
  now: number = Date.now()
): RawSessionStatus {
  if (session.status === 'cancelled') return 'cancelled'
  if (session.status === 'completed') return 'completed'
  if (session.status === 'rejected') return 'rejected'
  if (session.status === 'postponed') return 'postponed'
  if (session.status === 'requested') return 'requested'
  if (isSessionPastEnd(session, now)) return 'completed'
  if (session.status === 'in_progress') return 'in_progress'
  return 'scheduled'
}

/**
 * Picks the single session a learner should see highlighted as "happening now /
 * up next" — see BT-341. A session that is live right now (started, not yet past
 * its end time) always wins; otherwise the soonest upcoming scheduled session is
 * chosen. Completed / cancelled / rejected / postponed / requested sessions are
 * never highlighted, so once today's session ends the highlight rolls forward to
 * the next one automatically.
 *
 * Returns the id of the session to highlight, or null when none qualifies.
 */
export function getHighlightSessionId<T extends SessionLike & { id: string }>(
  sessions: T[],
  now: number = Date.now()
): string | null {
  let live: { id: string; start: number } | null = null
  let upcoming: { id: string; start: number } | null = null

  for (const s of sessions) {
    const status = getDerivedSessionStatus(s, now)
    if (status !== 'scheduled' && status !== 'in_progress') continue

    const start = getSessionStartTime(s)
    const end = getSessionEndTime(s)

    if (now >= start && now < end) {
      if (!live || start < live.start) live = { id: s.id, start }
    } else if (start > now) {
      if (!upcoming || start < upcoming.start) upcoming = { id: s.id, start }
    }
  }

  return (live ?? upcoming)?.id ?? null
}

/**
 * Grace window after a session's scheduled end during which the "Join"
 * button stays visible. Sessions often run past their scheduled end time
 * (mentors run long, or learners join late), and disabling Join at the
 * exact scheduled end caused complaints — see BT-273.
 */
export const JOIN_BUTTON_GRACE_MS = 60 * 60 * 1000

/**
 * Whether a "Join" button should be visible for the given session.
 *
 * Temporarily always returns true — product wants learners to be able to
 * join any session at any time, regardless of scheduled time or status.
 * The time/status gating (cancelled/completed checks + grace window) is
 * preserved below behind an early return so it can be flipped back on
 * by deleting the `return true` line.
 */
export function canShowJoinButton(
  session: SessionLike,
  now: number = Date.now()
): boolean {
  return true
  // eslint-disable-next-line no-unreachable
  if (session.status === 'cancelled') return false
  if (session.status === 'completed') return false
  const endTime = getSessionEndTime(session)
  return now < endTime + JOIN_BUTTON_GRACE_MS
}
