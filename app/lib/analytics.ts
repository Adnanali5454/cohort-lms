/**
 * Organization-scoped analytics shared between the Admin Dashboard and
 * the Admin Reports section. Single source of truth for NPS / CSAT /
 * attendance math so the dashboard summary cards never drift from the
 * detailed Reports page.
 *
 * All three helpers accept an optional `windowDays` — when set, only
 * data created within the last N days (or, for attendance, sessions
 * scheduled within the last N days) is considered.
 */

import { prisma } from '@/app/lib/prisma'
import { HELD_SESSION_STATUSES } from '@/app/lib/attendance'

export interface NpsResult {
  npsScore: number
  total: number
  promoters: number
  passives: number
  detractors: number
  promoterPct: number
  passivePct: number
  detractorPct: number
}

export interface CsatResult {
  csatScore: number // 0–10 scale, one decimal
  totalResponses: number
}

export interface AttendanceResult {
  averageAttendanceRate: number // 0–100, rounded
  totalPresent: number
  totalAbsent: number
  totalSessions: number
}

export type DateRange = { gte?: Date; lte?: Date }

/** A date range covering the last N days from now (dashboard-style window). */
export function lastNDays(days: number): DateRange {
  return { gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) }
}

/** Normalize a range into a Prisma date filter, or undefined when empty. */
function toDateFilter(range: DateRange | undefined): DateRange | undefined {
  if (!range) return undefined
  const f: DateRange = {}
  if (range.gte) f.gte = range.gte
  if (range.lte) f.lte = range.lte
  return Object.keys(f).length > 0 ? f : undefined
}

/**
 * Compute the org's Net Promoter Score from session feedback.
 *
 * Treats `feedback.answers.npsClass` (0–10) as the NPS rating:
 *   - ≥8: promoter
 *   - 5–7: passive
 *   - <5: detractor
 *
 * Score = promoter% − detractor% (range −100…100).
 */
export async function computeOrgNps(
  organizationId: string,
  range?: DateRange
): Promise<NpsResult> {
  const createdAt = toDateFilter(range)

  const feedbacks = await prisma.feedback.findMany({
    where: {
      user: { organizationId },
      type: 'session',
      ...(createdAt && { createdAt }),
    },
    select: { answers: true },
  })

  let promoters = 0
  let passives = 0
  let detractors = 0

  for (const fb of feedbacks) {
    const score = (fb.answers as Record<string, number> | null)?.npsClass
    if (typeof score !== 'number') continue
    if (score >= 8) promoters++
    else if (score >= 5) passives++
    else detractors++
  }

  const total = promoters + passives + detractors
  const promoterPct = total > 0 ? Math.round((promoters / total) * 100) : 0
  const passivePct = total > 0 ? Math.round((passives / total) * 100) : 0
  const detractorPct = total > 0 ? Math.round((detractors / total) * 100) : 0

  return {
    npsScore: promoterPct - detractorPct,
    total,
    promoters,
    passives,
    detractors,
    promoterPct,
    passivePct,
    detractorPct,
  }
}

/**
 * Compute the org's CSAT score by averaging across the four scored
 * feedback questions (npsClass, npsLms, facultyApproachable,
 * mentorClarity). Scores ≤0 are ignored as missing responses.
 *
 * Returned on a 0–10 scale with one decimal, matching the Reports route.
 */
export async function computeOrgCsat(
  organizationId: string,
  range?: DateRange
): Promise<CsatResult> {
  const createdAt = toDateFilter(range)

  const feedbacks = await prisma.feedback.findMany({
    where: {
      user: { organizationId },
      type: 'session',
      ...(createdAt && { createdAt }),
    },
    select: { answers: true },
  })

  let ratingSum = 0
  let ratingCount = 0

  for (const fb of feedbacks) {
    const a = fb.answers
    if (!a || typeof a !== 'object' || Array.isArray(a)) continue
    const obj = a as Record<string, number>
    const scores = [obj.npsClass, obj.npsLms, obj.facultyApproachable, obj.mentorClarity]
    for (const s of scores) {
      if (typeof s === 'number' && s > 0) {
        ratingSum += s
        ratingCount++
      }
    }
  }

  return {
    csatScore: ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : 0,
    totalResponses: feedbacks.length,
  }
}

/**
 * Compute average attendance across all sessions in the org. For each
 * session×learner pair, the learner is either present (an
 * AttendanceRecord exists) or absent. The rate is total-present /
 * total-slots × 100.
 *
 * Supports both legacy `cohortId` and the multi-cohort `SessionCohort`
 * junction; learners are deduplicated per session.
 */
export async function computeOrgAttendance(
  organizationId: string,
  range?: DateRange
): Promise<AttendanceResult> {
  const scheduledAt = toDateFilter(range)

  const orgCohortIds = (
    await prisma.cohort.findMany({
      where: { organizationId },
      select: { id: true },
    })
  ).map((c) => c.id)

  if (orgCohortIds.length === 0) {
    return { averageAttendanceRate: 0, totalPresent: 0, totalAbsent: 0, totalSessions: 0 }
  }

  const sessions = await prisma.liveSession.findMany({
    where: {
      // Only held (completed) sessions count — a learner can't be "absent" from
      // a session that was never held (scheduled/postponed/requested/cancelled).
      status: { in: HELD_SESSION_STATUSES },
      OR: [
        { cohortId: { in: orgCohortIds } },
        { sessionCohorts: { some: { cohortId: { in: orgCohortIds } } } },
      ],
      ...(scheduledAt && { scheduledAt }),
    },
    select: {
      id: true,
      cohortId: true,
      sessionCohorts: { select: { cohortId: true } },
      attendance: { select: { learnerId: true } },
    },
  })

  // All cohorts touched by these sessions — fetch their learners once.
  const cohortIdSet = new Set<string>()
  for (const s of sessions) {
    if (s.cohortId) cohortIdSet.add(s.cohortId)
    s.sessionCohorts.forEach((sc) => cohortIdSet.add(sc.cohortId))
  }

  const cohortLearnersMap = new Map<string, string[]>()
  if (cohortIdSet.size > 0) {
    const enrollments = await prisma.cohortLearner.findMany({
      where: { cohortId: { in: Array.from(cohortIdSet) } },
      select: { cohortId: true, learnerId: true },
    })
    for (const e of enrollments) {
      const list = cohortLearnersMap.get(e.cohortId) ?? []
      list.push(e.learnerId)
      cohortLearnersMap.set(e.cohortId, list)
    }
  }

  let totalPresent = 0
  let totalAbsent = 0

  for (const s of sessions) {
    const attendedSet = new Set(s.attendance.map((a) => a.learnerId))

    // Cohorts associated with this session — prefer junction, fall back to legacy.
    const cohortIdsForSession =
      s.sessionCohorts.length > 0
        ? s.sessionCohorts.map((sc) => sc.cohortId)
        : s.cohortId
        ? [s.cohortId]
        : []

    // Deduplicate learners (same learner in multiple cohorts).
    const seen = new Set<string>()
    for (const cid of cohortIdsForSession) {
      const learners = cohortLearnersMap.get(cid) ?? []
      for (const lid of learners) {
        if (seen.has(lid)) continue
        seen.add(lid)
        if (attendedSet.has(lid)) totalPresent++
        else totalAbsent++
      }
    }
  }

  const totalSlots = totalPresent + totalAbsent

  return {
    averageAttendanceRate:
      totalSlots > 0 ? Math.round((totalPresent / totalSlots) * 100) : 0,
    totalPresent,
    totalAbsent,
    totalSessions: sessions.length,
  }
}
