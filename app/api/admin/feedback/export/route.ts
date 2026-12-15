/**
 * GET /api/admin/feedback/export
 *
 * Exports session feedback as CSV (one row per feedback submission).
 *
 * Columns:
 *   Learner Name | Email | Cohort | Session | Submitted On (IST date)
 *   followed by one column per question + a final "Suggestions" column.
 *
 * Filters (query string):
 *   - cohortId  optional — only feedback whose author is enrolled in this cohort
 *   - from      optional — ISO date/datetime, inclusive lower bound on createdAt
 *   - to        optional — ISO date/datetime, inclusive upper bound on createdAt
 *   - type      optional — 'session' (default) or 'course'. Right now only
 *                          session feedback ships with questions/answers.
 *
 * Admin-only; results are scoped to the admin's organization.
 */

import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  requireRole,
  requireOrganization,
  errorResponse,
  type ApiError,
} from '@/app/lib/api-utils'

// Match the questions presented in SessionFeedbackModal so the CSV column
// headers read like the questions the learner actually saw.
const SESSION_QUESTIONS: { key: string; label: string }[] = [
  {
    key: 'npsClass',
    label:
      'How likely are you to recommend this UI/UX Design class to a friend or colleague?',
  },
  {
    key: 'npsLms',
    label:
      'How likely are you to recommend the learning experience on this platform (LMS, sessions, support)?',
  },
  {
    key: 'facultyApproachable',
    label: 'How approachable was the faculty when you needed help?',
  },
  {
    key: 'mentorClarity',
    label:
      'How clearly did the mentor explain the concepts in today’s session?',
  },
]

/** Escape a single CSV field per RFC 4180. */
function csvEscape(input: unknown): string {
  if (input === null || input === undefined) return ''
  const s = String(input)
  if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

/** Format date as "DD MMM YYYY" in Asia/Kolkata for CSV readability. */
function formatDateIST(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireRole(['admin'])
    await requireOrganization()
    const organizationId = session.user.organizationId!

    const { searchParams } = new URL(request.url)
    const cohortId = searchParams.get('cohortId') || undefined
    const fromParam = searchParams.get('from')
    const toParam = searchParams.get('to')
    const type = (searchParams.get('type') || 'session') as 'session' | 'course'

    // Parse and validate dates. "from" defaults to the start of the day,
    // "to" defaults to the end of the day so a user picking 2025-11-01 → 2025-11-01
    // captures the entire 1st of November.
    let from: Date | undefined
    let to: Date | undefined
    if (fromParam) {
      const parsed = new Date(fromParam)
      if (isNaN(parsed.getTime())) return errorResponse('Invalid "from" date')
      from = parsed
    }
    if (toParam) {
      const parsed = new Date(toParam)
      if (isNaN(parsed.getTime())) return errorResponse('Invalid "to" date')
      // If the caller passed a bare date (YYYY-MM-DD), bump to end of day.
      if (/^\d{4}-\d{2}-\d{2}$/.test(toParam)) {
        parsed.setHours(23, 59, 59, 999)
      }
      to = parsed
    }

    if (from && to && from.getTime() > to.getTime()) {
      return errorResponse('"from" must be on or before "to"')
    }

    // If a cohort filter is provided, verify it belongs to the admin's org.
    if (cohortId) {
      const cohort = await prisma.cohort.findUnique({
        where: { id: cohortId },
        select: { organizationId: true },
      })
      if (!cohort || cohort.organizationId !== organizationId) {
        return errorResponse('Cohort not found', 404)
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = {
      type,
      user: {
        organizationId,
        ...(cohortId && {
          enrollments: { some: { cohortId } },
        }),
      },
    }
    if (from || to) {
      where.createdAt = {}
      if (from) where.createdAt.gte = from
      if (to) where.createdAt.lte = to
    }

    const feedbacks = await prisma.feedback.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            enrollments: {
              where: { cohort: { organizationId } },
              select: {
                cohort: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    })

    // Pre-fetch session titles in one query
    const sessionIds = Array.from(
      new Set(feedbacks.filter((f) => f.type === 'session').map((f) => f.targetId))
    )
    const sessionsById = new Map<string, string>()
    if (sessionIds.length > 0) {
      const sessions = await prisma.liveSession.findMany({
        where: { id: { in: sessionIds } },
        select: { id: true, title: true },
      })
      for (const s of sessions) sessionsById.set(s.id, s.title)
    }

    // Build CSV header
    const headers = [
      'Learner Name',
      'Email',
      'Cohort',
      'Session',
      'Submitted On',
      ...SESSION_QUESTIONS.map((q) => q.label),
      'Suggestions',
      'Overall Comment',
    ]

    const rows: string[] = [headers.map(csvEscape).join(',')]

    for (const f of feedbacks) {
      // Cohort: when a cohortId filter is active, match that specific cohort
      // from the learner's enrollments; otherwise show all the learner's
      // org-scoped cohorts (rare, but unambiguous).
      const enrollments = f.user.enrollments || []
      let cohortName = ''
      if (cohortId) {
        const match = enrollments.find((e) => e.cohort.id === cohortId)
        cohortName = match?.cohort.name || ''
      } else {
        cohortName = enrollments.map((e) => e.cohort.name).join('; ')
      }

      const sessionTitle =
        f.type === 'session' ? sessionsById.get(f.targetId) || '' : ''

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const answers: Record<string, any> = (f.answers as Record<string, unknown>) || {}

      const row = [
        f.user.name,
        f.user.email,
        cohortName,
        sessionTitle,
        formatDateIST(f.createdAt),
        ...SESSION_QUESTIONS.map((q) => {
          const v = answers[q.key]
          if (v === undefined || v === null || v === '') return ''
          return String(v)
        }),
        answers.suggestions ? String(answers.suggestions) : '',
        f.comment || '',
      ]

      rows.push(row.map(csvEscape).join(','))
    }

    // Filename — embed filters so downloaded files don't all collide
    const today = new Date()
    const stamp = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`
    const filename = `feedback-${stamp}.csv`

    // Prepend UTF-8 BOM so Excel renders accented chars correctly
    const csv = '﻿' + rows.join('\r\n') + '\r\n'

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    // requireRole / requireOrganization throw ApiError-shaped objects;
    // anything else is an unexpected failure.
    if (
      typeof err === 'object' &&
      err !== null &&
      'status' in err &&
      'error' in err
    ) {
      const e = err as ApiError
      return errorResponse(e.error, e.status)
    }
    console.error('feedback export failed:', err)
    return errorResponse('Failed to export feedback', 500)
  }
}
