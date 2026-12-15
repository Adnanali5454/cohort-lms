import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import { checkApiKey, successResponse, errorResponse } from '@/app/lib/api-utils'

/** IST is UTC+05:30; cohort months are reported in local business time. */
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000

/**
 * Resolve a `month` query value to a [start, end) UTC range covering that
 * calendar month in IST. Accepts `YYYY-MM`, or `current` for the month we are
 * in right now. Returns null when the value cannot be parsed.
 */
function monthRange(value: string): { gte: Date; lt: Date } | null {
  let year: number
  let monthIndex: number

  if (value.toLowerCase() === 'current') {
    const nowIst = new Date(Date.now() + IST_OFFSET_MS)
    year = nowIst.getUTCFullYear()
    monthIndex = nowIst.getUTCMonth()
  } else {
    const match = value.match(/^(\d{4})-(\d{2})$/)
    if (!match) return null
    year = Number(match[1])
    monthIndex = Number(match[2]) - 1
    if (monthIndex < 0 || monthIndex > 11) return null
  }

  // Midnight IST on the 1st == 18:30 UTC on the last day of the prior month.
  const gte = new Date(Date.UTC(year, monthIndex, 1) - IST_OFFSET_MS)
  const lt = new Date(Date.UTC(year, monthIndex + 1, 1) - IST_OFFSET_MS)
  return { gte, lt }
}

/**
 * GET /api/integrations/cohorts
 *
 * Machine-to-machine endpoint (API-key auth) that returns cohort-wise details
 * for daily reporting (e.g. a Teams post). One row per cohort with the batch
 * name, mentor, and learner count.
 *
 * Auth
 * ────
 *   x-api-key: <LMS_API_KEY>          (or)
 *   Authorization: Bearer <LMS_API_KEY>
 *
 * Optional query params
 * ─────────────────────
 *   orgSlug=<slug>      — limit to one organization
 *   status=<status>     — limit to one CohortStatus (e.g. active, upcoming)
 *   month=YYYY-MM       — only cohorts whose startDate falls in that month (IST)
 *   month=current       — same, for the month the request is made in
 *
 * Unknown params are rejected rather than ignored, so a typo surfaces as a 400
 * instead of silently returning every cohort.
 */
const ALLOWED_PARAMS = new Set(['orgSlug', 'status', 'month'])

export async function GET(request: NextRequest) {
  if (!checkApiKey(request)) {
    return errorResponse('Unauthorized', 401)
  }

  const { searchParams } = new URL(request.url)

  const unknown = [...searchParams.keys()].filter((k) => !ALLOWED_PARAMS.has(k))
  if (unknown.length) {
    return errorResponse(
      `Unknown query param(s): ${unknown.join(', ')}. Supported: ${[...ALLOWED_PARAMS].join(', ')}`,
      400
    )
  }

  const orgSlug = searchParams.get('orgSlug')?.trim() || undefined
  const status = searchParams.get('status')?.trim() || undefined
  const month = searchParams.get('month')?.trim() || undefined

  let range: { gte: Date; lt: Date } | undefined
  if (month) {
    const parsed = monthRange(month)
    if (!parsed) {
      return errorResponse(
        `Invalid month "${month}". Expected YYYY-MM (e.g. 2026-08) or "current".`,
        400
      )
    }
    range = parsed
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {}
  if (orgSlug) where.organization = { slug: orgSlug }
  if (status) where.status = status
  if (range) where.startDate = { gte: range.gte, lt: range.lt }

  const cohorts = await prisma.cohort.findMany({
    where,
    select: {
      id: true,
      name: true,
      status: true,
      startDate: true,
      endDate: true,
      course: { select: { title: true } },
      mentor: { select: { name: true, email: true } },
      organization: { select: { name: true, slug: true } },
      _count: { select: { learners: true } },
    },
    orderBy: [{ organization: { name: 'asc' } }, { name: 'asc' }],
  })

  const rows = cohorts.map((c) => ({
    batchName: c.name,
    mentor: c.mentor?.name ?? 'Unassigned',
    mentorEmail: c.mentor?.email ?? null,
    learnersCount: c._count.learners,
    course: c.course?.title ?? null,
    status: c.status,
    organization: c.organization?.name ?? null,
    startDate: c.startDate.toISOString(),
    endDate: c.endDate.toISOString(),
  }))

  return successResponse({
    generatedAt: new Date().toISOString(),
    month: month ?? null,
    count: rows.length,
    cohorts: rows,
  })
}
