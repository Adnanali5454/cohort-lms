/**
 * GET /api/cron/auto-complete-sessions
 *
 * Flips any session whose end time (scheduledAt + duration minutes) is in the
 * past from `scheduled` or `in_progress` to `completed`. `cancelled` rows are
 * never touched.
 *
 * Why this exists: mentors / admins often forget to click "Start" and
 * "Complete". The UI derives the effective status client-side (see
 * `app/lib/session-status.ts`), but downstream code that queries by
 * `status = 'completed'` (attendance prompts, feedback prompts, etc.) still
 * benefits from a real DB value. This endpoint keeps the DB in sync.
 *
 * Authorization
 * ─────────────
 *   Authorization: Bearer <CRON_SECRET>
 *
 * Suggested schedule: every 5 minutes.
 */

import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import { autoCompletePastSessions } from '@/app/lib/session-sync'

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  const authHeader = request.headers.get('authorization')

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const updatedCount = await autoCompletePastSessions(prisma)

  return NextResponse.json({
    processed: updatedCount,
    message:
      updatedCount === 0
        ? 'No stale sessions to complete'
        : `Marked ${updatedCount} session(s) as completed`,
  })
}
