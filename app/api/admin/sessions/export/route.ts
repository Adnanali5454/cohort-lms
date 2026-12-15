import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
} from '@/app/lib/api-utils'
import { buildCsv } from '@/app/lib/csv'

/**
 * GET /api/admin/sessions/export
 *
 * Returns a CSV of live sessions in the admin's organization, optionally
 * filtered by a scheduledAt date range.
 *
 * Query params:
 *   from — ISO date (inclusive). Optional.
 *   to   — ISO date (inclusive end-of-day is the caller's responsibility).
 *
 * Columns: Session Name, Date of Session, Taken By, Duration (minutes).
 *
 * Admin-only (per Kingshuk's correction on BT-256 — was originally
 * mounted under /api/mentor/ but should only be visible to admins).
 * Both legacy `cohortId` and the multi-cohort `SessionCohort` junction
 * are queried so historical sessions are not missed.
 */
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { searchParams } = new URL(request.url)
    const fromParam = searchParams.get('from')
    const toParam = searchParams.get('to')
    const mentorId = searchParams.get('mentorId')

    const scheduledAt: { gte?: Date; lte?: Date } = {}
    if (fromParam) {
      const d = new Date(fromParam)
      if (!isNaN(d.getTime())) scheduledAt.gte = d
    }
    if (toParam) {
      const d = new Date(toParam)
      if (!isNaN(d.getTime())) scheduledAt.lte = d
    }

    const orgCohortIds = (
      await prisma.cohort.findMany({
        where: { organizationId },
        select: { id: true },
      })
    ).map((c) => c.id)

    const sessions =
      orgCohortIds.length === 0
        ? []
        : await prisma.liveSession.findMany({
            where: {
              AND: [
                {
                  OR: [
                    { cohortId: { in: orgCohortIds } },
                    { sessionCohorts: { some: { cohortId: { in: orgCohortIds } } } },
                  ],
                },
                ...(Object.keys(scheduledAt).length > 0 ? [{ scheduledAt }] : []),
                ...(mentorId
                  ? [
                      {
                        OR: [
                          { cohort: { mentorId } },
                          { sessionCohorts: { some: { cohort: { mentorId } } } },
                        ],
                      },
                    ]
                  : []),
              ],
            },
            select: {
              id: true,
              title: true,
              scheduledAt: true,
              duration: true,
              cohort: {
                select: {
                  mentor: { select: { name: true } },
                },
              },
              sessionCohorts: {
                select: {
                  cohort: {
                    select: {
                      mentor: { select: { name: true } },
                    },
                  },
                },
              },
            },
            orderBy: { scheduledAt: 'desc' },
          })

    const rows = sessions.map((s) => {
      // Mentor = primary cohort's mentor, or first multi-cohort mentor.
      const mentorName =
        s.cohort?.mentor?.name ||
        s.sessionCohorts[0]?.cohort?.mentor?.name ||
        'Unassigned'

      const dateStr = s.scheduledAt.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Kolkata',
      })

      return {
        title: s.title,
        date: dateStr,
        takenBy: mentorName,
        duration: `${s.duration} min`,
      }
    })

    const csv = buildCsv(
      ['Session Name', 'Date of Session', 'Taken By', 'Duration'],
      rows.map((r) => [r.title, r.date, r.takenBy, r.duration])
    )

    const stamp = new Date().toISOString().slice(0, 10)
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="sessions-report-${stamp}.csv"`,
        'Cache-Control': 'no-store',
      },
    })
  })
}
