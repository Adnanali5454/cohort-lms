/**
 * GET /api/cron/recompute-attendance-stats
 *
 * Recomputes the denormalized attendance counters from the source-of-truth
 * AttendanceRecord rows:
 *   - LiveSession.attendeeCount  (drifted from blind increments / unenrolls)
 *   - Cohort.attendanceRate      (only ever set by a manual admin PATCH)
 *
 * Run once to backfill historical drift, then on a schedule (e.g. nightly) as
 * a safety net. Attendance mutations already recompute inline, so this is
 * belt-and-braces rather than the primary path.
 *
 * Authorization: Authorization: Bearer <CRON_SECRET>
 */

import { NextRequest, NextResponse } from 'next/server'
import { recomputeAllAttendanceStats } from '@/app/lib/attendance-stats'

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  const authHeader = request.headers.get('authorization')

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { sessions, cohorts } = await recomputeAllAttendanceStats()

  return NextResponse.json({
    message: `Recomputed attendance stats for ${sessions} session(s) and ${cohorts} cohort(s)`,
    sessions,
    cohorts,
  })
}
