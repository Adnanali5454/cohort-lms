/**
 * GET /api/cron/fetch-meet-recordings
 *
 * Finds completed Google Meet sessions that have a Meet space attached but
 * haven't had a recording URL pulled in yet, and writes the recording URL
 * onto `LiveSession.recordingUrl`.
 *
 * Only sessions created via the Meet REST API path (i.e. with
 * `googleMeetSpaceName` populated) are processed. Legacy sessions that used
 * the Calendar `conferenceData.createRequest` path don't have a space name
 * and aren't auto-fetched — admins can still pull those manually via the
 * existing Drive-scan flow if needed.
 *
 * Authorization
 * ─────────────
 *   Authorization: Bearer <CRON_SECRET>
 *
 * Suggested schedule: every 15 minutes. Google takes 1–10 minutes after
 * the meeting ends to finish producing the recording, so checking too
 * often just wastes API quota.
 */

import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  fetchMeetRecordingsViaApi,
  isGoogleMeetConfigured,
  makeRecordingShareable,
} from '@/app/lib/google-meet'

// Don't try to fetch indefinitely — if a recording hasn't shown up within
// this window after a session ended, give up so we don't keep hammering
// the API for sessions that were never recorded (e.g. nobody hit Record).
const MAX_AGE_DAYS = 7
// Skip sessions whose end time is less than this many minutes ago — gives
// Google time to finish processing the recording before our first attempt.
const MIN_AGE_MINUTES = 5
// Don't process more than this many in a single run; protects API quota
// and keeps the cron tick fast.
const BATCH_LIMIT = 25

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  const authHeader = request.headers.get('authorization')

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!isGoogleMeetConfigured()) {
    return NextResponse.json({
      processed: 0,
      message: 'Google Meet not configured — skipping recording fetch.',
    })
  }

  const now = new Date()
  const maxAge = new Date(now.getTime() - MAX_AGE_DAYS * 24 * 60 * 60 * 1000)
  const minAge = new Date(now.getTime() - MIN_AGE_MINUTES * 60 * 1000)

  // Candidates: completed sessions, with a Meet space, no recording yet,
  // ended at least MIN_AGE_MINUTES ago and at most MAX_AGE_DAYS ago.
  // (We can't filter on scheduledAt + duration directly in Prisma; we
  // approximate via scheduledAt + treat duration loosely. Most sessions
  // are 60–90 min so the MIN_AGE_MINUTES floor handles the lower bound
  // well enough.)
  const candidates = await prisma.liveSession.findMany({
    where: {
      meetingProvider: 'google_meet',
      googleMeetSpaceName: { not: null },
      recordingUrl: null,
      recordingsFetched: false,
      scheduledAt: { gte: maxAge, lte: minAge },
    },
    select: {
      id: true,
      title: true,
      googleMeetSpaceName: true,
      googleOrganizerEmail: true,
    },
    take: BATCH_LIMIT,
    orderBy: { scheduledAt: 'desc' },
  })

  let updated = 0
  let stillEmpty = 0
  const errors: { id: string; error: string }[] = []

  for (const session of candidates) {
    if (!session.googleMeetSpaceName) continue
    const organizerEmail =
      session.googleOrganizerEmail ||
      process.env.GOOGLE_CALENDAR_DELEGATED_EMAIL ||
      ''
    if (!organizerEmail) {
      errors.push({ id: session.id, error: 'No organizer email available' })
      continue
    }

    try {
      const recordings = await fetchMeetRecordingsViaApi(
        session.googleMeetSpaceName,
        organizerEmail
      )

      if (recordings.length === 0) {
        // No recording yet — leave it for the next cron tick.
        stillEmpty++
        continue
      }

      // Use the first recording's URL (Google produces one per meeting
      // unless multiple recordings were started/stopped). Stash the rest
      // in recordingMetadata for future surfacing. Spread into plain
      // objects so the JSON column accepts the value.
      const primary = recordings[0]
      // Make the file viewable by anyone with the link so learners aren't
      // blocked by Drive permissions (best-effort; falls back to the raw URL
      // when the drive scope isn't delegated yet).
      const shareableUrl = primary.id
        ? await makeRecordingShareable(primary.id, organizerEmail)
        : null
      const additional = recordings.slice(1).map((r) => ({
        id: r.id,
        name: r.name,
        url: r.url,
        createdTime: r.createdTime,
      }))
      await prisma.liveSession.update({
        where: { id: session.id },
        data: {
          recordingUrl: shareableUrl || primary.url,
          recordingsFetched: true,
          recordingsFetchedAt: new Date(),
          recordingMetadata: additional.length > 0 ? { additional } : undefined,
        },
      })
      updated++
      console.log(
        `✓ Recording fetched for session "${session.title}" (${session.id}): ${primary.url}`
      )
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      console.error(`Recording fetch failed for session ${session.id}:`, message)
      errors.push({ id: session.id, error: message })
      // Leave recordingsFetched=false so next tick retries — unless the
      // session is past MAX_AGE_DAYS, in which case the WHERE clause
      // will exclude it.
    }
  }

  return NextResponse.json({
    checked: candidates.length,
    updated,
    stillEmpty,
    errorCount: errors.length,
    errors: errors.length > 0 ? errors : undefined,
  })
}
