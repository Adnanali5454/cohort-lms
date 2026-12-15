/**
 * GET /api/cron/sync-meet-attendance
 *
 * Reconciles attendance for recently-completed sessions against the real Google
 * Meet participant list (see app/lib/meet-attendance.ts). Strictly additive and
 * idempotent, and gated behind MEET_ATTENDANCE_SYNC_ENABLED (no-op when off).
 *
 * Suggested schedule: every 30-60 minutes.
 * Authorization: Authorization: Bearer <CRON_SECRET>
 */

import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import { syncMeetAttendanceForSession } from '@/app/lib/meet-attendance'

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  const authHeader = request.headers.get('authorization')

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (process.env.MEET_ATTENDANCE_SYNC_ENABLED !== 'true') {
    return NextResponse.json({
      enabled: false,
      message: 'Meet attendance sync is disabled (set MEET_ATTENDANCE_SYNC_ENABLED=true to enable)',
    })
  }

  // Completed sessions with a Meet space, ended within the last 24h.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const sessions = await prisma.liveSession.findMany({
    where: {
      status: 'completed',
      googleMeetSpaceName: { not: null },
      scheduledAt: { gte: since },
    },
    select: { id: true },
  })

  let created = 0
  let processed = 0
  for (const s of sessions) {
    const result = await syncMeetAttendanceForSession(s.id)
    if (!result.skipped) {
      processed++
      created += result.created
    }
  }

  return NextResponse.json({
    enabled: true,
    candidates: sessions.length,
    processed,
    recordsCreated: created,
  })
}
