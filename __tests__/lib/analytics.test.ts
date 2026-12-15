import { describe, it, expect, vi, beforeEach } from 'vitest'

// Isolated prisma mock — provides BOTH the default and `prisma` named
// exports because analytics.ts imports the named one. We use vi.hoisted
// so the mock object is available inside the (hoisted) vi.mock factory.
const { findMany, prismaMock } = vi.hoisted(() => {
  const findMany = vi.fn()
  const prismaMock = {
    feedback: { findMany },
    cohort: { findMany },
    liveSession: { findMany },
    cohortLearner: { findMany },
  }
  return { findMany, prismaMock }
})

vi.mock('@/app/lib/prisma', () => ({
  default: prismaMock,
  prisma: prismaMock,
}))

import {
  computeOrgNps,
  computeOrgCsat,
  computeOrgAttendance,
} from '@/app/lib/analytics'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('computeOrgNps', () => {
  it('returns zeroed result when there is no feedback', async () => {
    findMany.mockResolvedValueOnce([])
    const r = await computeOrgNps('org-1')
    expect(r).toEqual({
      npsScore: 0,
      total: 0,
      promoters: 0,
      passives: 0,
      detractors: 0,
      promoterPct: 0,
      passivePct: 0,
      detractorPct: 0,
    })
  })

  it('classifies scores into promoter / passive / detractor buckets', async () => {
    findMany.mockResolvedValueOnce([
      { answers: { npsClass: 10 } }, // promoter
      { answers: { npsClass: 9 } },  // promoter
      { answers: { npsClass: 8 } },  // promoter
      { answers: { npsClass: 7 } },  // passive
      { answers: { npsClass: 6 } },  // passive
      { answers: { npsClass: 5 } },  // passive
      { answers: { npsClass: 4 } },  // detractor
      { answers: { npsClass: 0 } },  // detractor
    ])
    const r = await computeOrgNps('org-1')
    expect(r.promoters).toBe(3)
    expect(r.passives).toBe(3)
    expect(r.detractors).toBe(2)
    expect(r.total).toBe(8)
  })

  it('returns the standard NPS score as promoter% − detractor%', async () => {
    // 4 promoters, 0 passive, 1 detractor => 80% − 20% = 60
    findMany.mockResolvedValueOnce([
      { answers: { npsClass: 10 } },
      { answers: { npsClass: 9 } },
      { answers: { npsClass: 9 } },
      { answers: { npsClass: 8 } },
      { answers: { npsClass: 0 } },
    ])
    const r = await computeOrgNps('org-1')
    expect(r.promoterPct).toBe(80)
    expect(r.detractorPct).toBe(20)
    expect(r.npsScore).toBe(60)
  })

  it('skips feedback rows where npsClass is not a number', async () => {
    findMany.mockResolvedValueOnce([
      { answers: { npsClass: 10 } },
      { answers: null },
      { answers: {} },
      { answers: { npsClass: 'huh' } },
    ])
    const r = await computeOrgNps('org-1')
    expect(r.total).toBe(1)
    expect(r.promoters).toBe(1)
  })

  it('passes a createdAt filter to prisma when a range is provided', async () => {
    findMany.mockResolvedValueOnce([])
    await computeOrgNps('org-1', { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) })
    const callArg = findMany.mock.calls[0][0]
    expect(callArg.where.createdAt).toBeDefined()
    expect(callArg.where.createdAt.gte).toBeInstanceOf(Date)
    // The since date should be roughly 30 days ago (within a generous tolerance).
    const sinceMs = callArg.where.createdAt.gte.getTime()
    const expectedMs = Date.now() - 30 * 24 * 60 * 60 * 1000
    expect(Math.abs(sinceMs - expectedMs)).toBeLessThan(60_000) // <60s skew
  })

  it('does NOT pass a createdAt filter when windowDays is omitted', async () => {
    findMany.mockResolvedValueOnce([])
    await computeOrgNps('org-1')
    const callArg = findMany.mock.calls[0][0]
    expect(callArg.where.createdAt).toBeUndefined()
  })
})

describe('computeOrgCsat', () => {
  it('returns 0 for no feedback', async () => {
    findMany.mockResolvedValueOnce([])
    const r = await computeOrgCsat('org-1')
    expect(r).toEqual({ csatScore: 0, totalResponses: 0 })
  })

  it('averages across the four scored questions', async () => {
    findMany.mockResolvedValueOnce([
      {
        answers: {
          npsClass: 10,
          npsLms: 8,
          facultyApproachable: 9,
          mentorClarity: 7,
        },
      },
    ])
    const r = await computeOrgCsat('org-1')
    // (10+8+9+7) / 4 = 8.5
    expect(r.csatScore).toBe(8.5)
    expect(r.totalResponses).toBe(1)
  })

  it('ignores zero or missing scores', async () => {
    findMany.mockResolvedValueOnce([
      {
        answers: {
          npsClass: 10,
          npsLms: 0,            // ignored
          facultyApproachable: 8,
          // mentorClarity missing
        },
      },
    ])
    const r = await computeOrgCsat('org-1')
    // (10 + 8) / 2 = 9
    expect(r.csatScore).toBe(9)
    expect(r.totalResponses).toBe(1)
  })

  it('one-decimal-rounds the final CSAT score', async () => {
    // sum = 6+7+7+7 = 27, /4 = 6.75 → rounded to 6.8
    findMany.mockResolvedValueOnce([
      {
        answers: {
          npsClass: 6,
          npsLms: 7,
          facultyApproachable: 7,
          mentorClarity: 7,
        },
      },
    ])
    const r = await computeOrgCsat('org-1')
    expect(r.csatScore).toBe(6.8)
  })
})

describe('computeOrgAttendance', () => {
  it('returns zeroed result when the org has no cohorts', async () => {
    // First findMany call → cohort.findMany returns [] => early return.
    findMany.mockResolvedValueOnce([])
    const r = await computeOrgAttendance('org-1')
    expect(r).toEqual({
      averageAttendanceRate: 0,
      totalPresent: 0,
      totalAbsent: 0,
      totalSessions: 0,
    })
    // Only one findMany call — short-circuited before liveSession query.
    expect(findMany).toHaveBeenCalledTimes(1)
  })

  it('computes attendance across a session with legacy cohortId', async () => {
    // cohort.findMany → 1 cohort
    findMany.mockResolvedValueOnce([{ id: 'cohort-A' }])
    // liveSession.findMany → 1 session, 2 attended out of 3 enrolled
    findMany.mockResolvedValueOnce([
      {
        id: 'sess-1',
        cohortId: 'cohort-A',
        sessionCohorts: [],
        attendance: [{ learnerId: 'L1' }, { learnerId: 'L2' }],
      },
    ])
    // cohortLearner.findMany → 3 learners enrolled
    findMany.mockResolvedValueOnce([
      { cohortId: 'cohort-A', learnerId: 'L1' },
      { cohortId: 'cohort-A', learnerId: 'L2' },
      { cohortId: 'cohort-A', learnerId: 'L3' },
    ])

    const r = await computeOrgAttendance('org-1')
    expect(r.totalPresent).toBe(2)
    expect(r.totalAbsent).toBe(1)
    expect(r.averageAttendanceRate).toBe(67) // round(2/3 * 100)
    expect(r.totalSessions).toBe(1)
  })

  it('deduplicates learners across multi-cohort sessions', async () => {
    findMany.mockResolvedValueOnce([{ id: 'A' }, { id: 'B' }])
    findMany.mockResolvedValueOnce([
      {
        id: 'sess-1',
        cohortId: null,
        sessionCohorts: [{ cohortId: 'A' }, { cohortId: 'B' }],
        attendance: [{ learnerId: 'L1' }],
      },
    ])
    findMany.mockResolvedValueOnce([
      { cohortId: 'A', learnerId: 'L1' },
      { cohortId: 'B', learnerId: 'L1' }, // same learner in both cohorts
      { cohortId: 'B', learnerId: 'L2' },
    ])

    const r = await computeOrgAttendance('org-1')
    // L1 deduped → present once. L2 absent. Total slots: 2.
    expect(r.totalPresent).toBe(1)
    expect(r.totalAbsent).toBe(1)
    expect(r.averageAttendanceRate).toBe(50)
  })

  it('applies the scheduledAt window when a range is provided', async () => {
    findMany.mockResolvedValueOnce([{ id: 'A' }])
    findMany.mockResolvedValueOnce([]) // sessions
    await computeOrgAttendance('org-1', { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) })
    const sessionsCall = findMany.mock.calls[1][0]
    expect(sessionsCall.where.scheduledAt).toBeDefined()
    expect(sessionsCall.where.scheduledAt.gte).toBeInstanceOf(Date)
  })
})
