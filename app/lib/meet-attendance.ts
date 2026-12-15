/**
 * Google Meet → AttendanceRecord reconciliation.
 *
 * Today attendance is only recorded when a learner taps the in-app Join button,
 * so anyone who opens the meeting from the calendar invite or a forwarded link
 * is wrongly marked absent. This module reconciles a completed session's
 * attendance against the real Meet participant list.
 *
 * SAFETY MODEL — this is strictly additive and idempotent:
 *   - it only CREATES records for enrolled learners not already recorded;
 *   - it never deletes, and never touches manually-overridden records;
 *   - Meet exposes only a display name (no email), so a participant is matched
 *     to a learner ONLY when exactly one enrolled learner has that name —
 *     ambiguous names are skipped rather than risk mis-attribution.
 *
 * Because name matching is heuristic, the whole path is gated behind
 * MEET_ATTENDANCE_SYNC_ENABLED and defaults OFF until validated on real
 * meetings. When disabled it is a no-op.
 */

import prisma from './prisma'
import { fetchMeetParticipants, isGoogleMeetConfigured } from './google-meet'
import { sessionCohortIds } from './attendance'
import { recomputeStatsForSession } from './attendance-stats'

export interface MeetAttendanceSyncResult {
  skipped: boolean
  reason?: string
  matched: number
  created: number
  ambiguous: number
  unmatched: number
}

function normalizeName(n: string): string {
  return n.toLowerCase().replace(/\s+/g, ' ').trim()
}

export async function syncMeetAttendanceForSession(
  sessionId: string
): Promise<MeetAttendanceSyncResult> {
  const base = { skipped: true, matched: 0, created: 0, ambiguous: 0, unmatched: 0 }

  if (process.env.MEET_ATTENDANCE_SYNC_ENABLED !== 'true') {
    return { ...base, reason: 'disabled' }
  }
  if (!isGoogleMeetConfigured()) {
    return { ...base, reason: 'google-meet-not-configured' }
  }

  const session = await prisma.liveSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      status: true,
      scheduledAt: true,
      googleMeetSpaceName: true,
      googleOrganizerEmail: true,
      cohortId: true,
      sessionCohorts: { select: { cohortId: true } },
      attendance: { select: { learnerId: true } },
    },
  })
  if (!session) return { ...base, reason: 'session-not-found' }
  if (session.status !== 'completed') return { ...base, reason: 'session-not-completed' }
  if (!session.googleMeetSpaceName || !session.googleOrganizerEmail) {
    return { ...base, reason: 'no-meet-space' }
  }

  // Enrolled learners across every cohort attached to this session.
  const cohortIds = sessionCohortIds(session)
  const enrolled = cohortIds.length
    ? await prisma.cohortLearner.findMany({
        where: { cohortId: { in: cohortIds } },
        select: { learner: { select: { id: true, name: true } } },
      })
    : []

  // Index learners by normalized name; a name shared by >1 learner is dropped so
  // we never attribute attendance to the wrong person.
  const learnersByName = new Map<string, string[]>()
  for (const e of enrolled) {
    const nm = normalizeName(e.learner.name || '')
    if (!nm) continue
    const list = learnersByName.get(nm) || []
    if (!list.includes(e.learner.id)) list.push(e.learner.id)
    learnersByName.set(nm, list)
  }

  const alreadyRecorded = new Set(session.attendance.map((a) => a.learnerId))

  let participants
  try {
    participants = await fetchMeetParticipants(
      session.googleMeetSpaceName,
      session.googleOrganizerEmail
    )
  } catch (err) {
    console.error(`syncMeetAttendanceForSession: fetch failed for ${sessionId}:`, err)
    return { ...base, reason: 'fetch-failed' }
  }

  let matched = 0
  let ambiguous = 0
  let unmatched = 0
  const toCreate: string[] = []

  for (const p of participants) {
    const nm = normalizeName(p.displayName || '')
    if (!nm) {
      unmatched++
      continue
    }
    const ids = learnersByName.get(nm)
    if (!ids || ids.length === 0) {
      unmatched++
      continue
    }
    if (ids.length > 1) {
      ambiguous++
      continue
    }
    matched++
    const learnerId = ids[0]
    if (!alreadyRecorded.has(learnerId) && !toCreate.includes(learnerId)) {
      toCreate.push(learnerId)
    }
  }

  for (const learnerId of toCreate) {
    try {
      await prisma.attendanceRecord.create({
        data: { sessionId, learnerId, joinedAt: session.scheduledAt },
      })
    } catch {
      // Unique (sessionId, learnerId) — already exists from a race; ignore.
    }
  }

  if (toCreate.length > 0) {
    await recomputeStatsForSession(sessionId)
  }

  return { skipped: false, matched, created: toCreate.length, ambiguous, unmatched }
}
