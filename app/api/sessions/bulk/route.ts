/**
 * POST /api/sessions/bulk
 *
 * Bulk-create live sessions from rows uploaded via the XLSX template
 * (BulkSessionModal). Workflow:
 *
 *   1. Validate every row with the shared session-bulk-template validator.
 *      All-or-nothing — any invalid row rejects the whole batch.
 *   2. Verify all referenced cohorts exist AND the caller has access to each
 *      (mentor → must own the cohort; admin → must belong to their org).
 *      Same all-or-nothing rule applies.
 *   3. Sequentially create each session, reusing the single-create logic:
 *      Postgres advisory lock keyed on the fingerprint, dedupe lookup, and
 *      provider auto-gen (Google Meet / Zoom / Zoho).
 *   4. Return per-row results so the UI can show ✓/✗ per session.
 *
 * The pure-validation steps are fully transactional; the create loop is
 * best-effort because external provider APIs can't be rolled back if the
 * 4th row fails after the 3rd succeeded. The UI surfaces both outcomes.
 */

import { NextRequest } from 'next/server'
import { createHash } from 'crypto'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  requireRole,
  withApiHandler,
} from '@/app/lib/api-utils'
import {
  createGoogleMeetEvent,
  isGoogleMeetConfigured,
} from '@/app/lib/google-meet'
import { createZoomMeeting, isZoomConfigured } from '@/app/lib/zoom'
import { createZohoMeeting, isZohoConfigured } from '@/app/lib/zoho-meeting'
import { buildSessionCreatedEmailHtml } from '@/app/lib/email'
import { sendMailchimpHTMLEmails } from '@/app/lib/mailchimp'
import {
  notifyCohortLearners,
  NOTIFICATION_TYPES,
} from '@/app/lib/notifications'
import {
  validateRows,
  type RawBulkRow,
  type ValidatedBulkRow,
  type MeetingProvider,
} from '@/app/lib/session-bulk-template'

// ── Helpers (kept in sync with app/api/sessions/route.ts) ───────────────────

function sessionCreateLockKey(fingerprint: string): bigint {
  const buf = createHash('sha256').update(fingerprint).digest()
  // BigInt literals (0n, 1n) need ES2020+, but tsconfig targets ES2017,
  // so use BigInt(...) calls instead.
  let n = BigInt(0)
  const EIGHT = BigInt(8)
  const SIXTY_THREE = BigInt(63)
  const TWO_TO_64 = BigInt(1) << BigInt(64)
  for (let i = 0; i < 8; i++) n = (n << EIGHT) | BigInt(buf[i])
  if (n & (BigInt(1) << SIXTY_THREE)) n = n - TWO_TO_64
  return n
}

interface MeetingGenResult {
  meetingLink?: string
  googleEventId?: string
  googleMeetId?: string
  googleMeetSpaceName?: string | null
  googleOrganizerEmail?: string
  resolvedProvider?: string
  zoomMeetingId?: string
  zoomMeetingPassword?: string
  zohoMeetingId?: string
  error?: string
}

async function autoGenerateMeeting(opts: {
  provider: MeetingProvider
  title: string
  description: string | null
  scheduledAt: Date
  durationMinutes: number
  organizerEmail: string
  organizationId: string | null
  // Attendees only used by Google Meet (it can include them on the calendar event)
  mentor: { name: string | null; email: string } | null
  learners: { name: string; email: string }[]
}): Promise<MeetingGenResult> {
  const result: MeetingGenResult = {}

  if (opts.provider === 'zoom' && isZoomConfigured()) {
    try {
      const zoom = await createZoomMeeting({
        topic: opts.title,
        startTime: opts.scheduledAt,
        durationMinutes: opts.durationMinutes,
        agenda: opts.description || `Live session for ${opts.title}`,
      })
      result.meetingLink = zoom.joinUrl
      result.zoomMeetingId = zoom.meetingId
      result.zoomMeetingPassword = zoom.password
      result.resolvedProvider = 'zoom'
    } catch (err) {
      result.error = err instanceof Error ? err.message : 'Zoom meeting creation failed'
    }
    return result
  }

  if (opts.provider === 'zoho' && opts.organizationId && (await isZohoConfigured(opts.organizationId))) {
    try {
      const zoho = await createZohoMeeting(
        {
          topic: opts.title,
          startTime: opts.scheduledAt,
          durationMinutes: opts.durationMinutes,
          agenda: opts.description || `Live session for ${opts.title}`,
        },
        opts.organizationId
      )
      result.meetingLink = zoho.joinUrl
      result.zohoMeetingId = zoho.meetingId
      result.resolvedProvider = 'zoho'
    } catch (err) {
      result.error = err instanceof Error ? err.message : 'Zoho meeting creation failed'
    }
    return result
  }

  if (opts.provider === 'google_meet' && isGoogleMeetConfigured()) {
    try {
      const organizerEmail =
        process.env.GOOGLE_CALENDAR_DELEGATED_EMAIL || opts.organizerEmail
      if (!organizerEmail) {
        result.error = 'No organizer email available for Google Meet'
        return result
      }
      const attendees = [
        ...(opts.mentor?.email
          ? [
              {
                email: opts.mentor.email,
                // displayName is required (string); fall back to email when name is null
                displayName: opts.mentor.name || opts.mentor.email,
                role: 'organizer' as const,
              },
            ]
          : []),
        ...opts.learners.map((l) => ({
          email: l.email,
          displayName: l.name,
          role: 'attendee' as const,
        })),
      ]
      const meet = await createGoogleMeetEvent({
        title: opts.title,
        description: opts.description || `Live session for ${opts.title}`,
        startTime: opts.scheduledAt,
        durationMinutes: opts.durationMinutes,
        organizerEmail,
        attendees,
        sendNotifications: false,
      })
      result.meetingLink = meet.meetingLink
      result.googleEventId = meet.eventId
      result.googleMeetId = meet.meetingId
      result.googleMeetSpaceName = meet.spaceName
      result.googleOrganizerEmail = organizerEmail
      result.resolvedProvider = 'google_meet'
    } catch (err) {
      result.error = err instanceof Error ? err.message : 'Google Meet creation failed'
    }
    return result
  }

  // Provider is custom, or auto-gen provider isn't configured for this org.
  return result
}

// ── Handler ─────────────────────────────────────────────────────────────────

interface BulkSuccess {
  rowNumber: number
  sessionId: string
  title: string
  meetingLink: string | null
  warning?: string
}
interface BulkFailure {
  rowNumber: number
  title: string
  error: string
}

export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor', 'super_admin'])
    const body = await request.json()

    const rawRows = Array.isArray(body?.rows) ? (body.rows as RawBulkRow[]) : null
    if (!rawRows) {
      return errorResponse('Request body must include a "rows" array.')
    }

    // ── Step 1: row-level validation (all-or-nothing) ────────────────────
    const validation = validateRows(rawRows)
    if (!validation.ok) {
      return errorResponse(
        JSON.stringify({ kind: 'validation', errors: validation.errors }),
        400
      )
    }
    const rows = validation.rows

    // ── Step 2: cohort existence + access (all-or-nothing) ───────────────
    const allCohortIds = Array.from(new Set(rows.flatMap((r) => r.cohortIds)))
    const cohorts = await prisma.cohort.findMany({
      where: { id: { in: allCohortIds } },
      select: { id: true, organizationId: true, mentorId: true, name: true },
    })
    const cohortMap = new Map(cohorts.map((c) => [c.id, c]))

    const accessErrors: { row: number; message: string }[] = []
    for (const row of rows) {
      for (const cId of row.cohortIds) {
        const cohort = cohortMap.get(cId)
        if (!cohort) {
          accessErrors.push({
            row: row.rowNumber,
            message: `Cohort ID "${cId}" not found.`,
          })
          continue
        }
        if (session.user.role !== 'super_admin') {
          if (cohort.organizationId !== session.user.organizationId) {
            accessErrors.push({
              row: row.rowNumber,
              message: `Cohort "${cohort.name}" is not in your organization.`,
            })
          }
          if (session.user.role === 'mentor' && cohort.mentorId !== session.user.id) {
            accessErrors.push({
              row: row.rowNumber,
              message: `You can only schedule sessions for cohorts you mentor (cohort: "${cohort.name}").`,
            })
          }
        }
      }
    }
    if (accessErrors.length > 0) {
      return errorResponse(
        JSON.stringify({ kind: 'access', errors: accessErrors }),
        400
      )
    }

    // ── Step 3: create each session sequentially ─────────────────────────
    const created: BulkSuccess[] = []
    const failures: BulkFailure[] = []

    for (const row of rows) {
      try {
        const session_ = await createOneSession(row, {
          userId: session.user.id,
          userEmail: session.user.email || '',
          userRole: session.user.role,
          organizationId: session.user.organizationId,
        })
        created.push({
          rowNumber: row.rowNumber,
          sessionId: session_.id,
          title: session_.title,
          meetingLink: session_.meetingLink,
          warning: session_.warning,
        })
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error'
        console.error(
          `[Bulk sessions] Row ${row.rowNumber} ("${row.title}") failed:`,
          err
        )
        failures.push({ rowNumber: row.rowNumber, title: row.title, error: msg })
      }
    }

    return successResponse({ created, failures, total: rows.length }, 200)
  })
}

// ── Single-session create (mirrors POST /api/sessions, slimmer) ─────────────

async function createOneSession(
  row: ValidatedBulkRow,
  ctx: {
    userId: string
    userEmail: string
    userRole: string
    organizationId: string | null
  }
): Promise<{
  id: string
  title: string
  meetingLink: string | null
  warning?: string
}> {
  const scheduledAtDate = new Date(row.scheduledAt)

  // Advisory lock — same fingerprint shape as single-create so a bulk row
  // and a single-create with identical inputs serialize together.
  const fingerprint = [
    ctx.userId,
    row.cohortIds.slice().sort().join(','),
    scheduledAtDate.toISOString(),
    row.title.trim(),
  ].join('|')
  const lockKey = sessionCreateLockKey(fingerprint)
  await prisma.$executeRaw`SELECT pg_advisory_lock(${lockKey})`

  try {
    // Dedupe within 60s window
    const existing = await prisma.liveSession.findFirst({
      where: {
        title: row.title,
        scheduledAt: scheduledAtDate,
        createdAt: { gte: new Date(Date.now() - 60_000) },
        OR: [
          { cohortId: { in: row.cohortIds } },
          { sessionCohorts: { some: { cohortId: { in: row.cohortIds } } } },
        ],
      },
      select: { id: true, title: true, meetingLink: true },
    })
    if (existing) {
      return {
        id: existing.id,
        title: existing.title,
        meetingLink: existing.meetingLink,
        warning: 'Duplicate detected — returned existing session.',
      }
    }

    // Provider auto-gen (only when not custom + nothing manually provided)
    let meetingGen: MeetingGenResult = {}
    if (row.meetingProvider !== 'custom' && !row.meetingLink) {
      const firstCohort = await prisma.cohort.findUnique({
        where: { id: row.cohortIds[0] },
        select: { mentorId: true },
      })
      const mentor = firstCohort?.mentorId
        ? await prisma.user.findUnique({
            where: { id: firstCohort.mentorId },
            select: { name: true, email: true },
          })
        : null
      const enrollments = await prisma.cohortLearner.findMany({
        where: { cohortId: { in: row.cohortIds } },
        include: { learner: { select: { name: true, email: true } } },
      })

      meetingGen = await autoGenerateMeeting({
        provider: row.meetingProvider,
        title: row.title,
        description: row.description,
        scheduledAt: scheduledAtDate,
        durationMinutes: row.duration,
        organizerEmail: ctx.userEmail,
        organizationId: ctx.organizationId,
        mentor,
        learners: enrollments.map((e) => e.learner),
      })
    }

    const finalMeetingLink = meetingGen.meetingLink || row.meetingLink || null
    const finalProvider =
      meetingGen.resolvedProvider || row.meetingProvider

    // Insert the session
    const liveSession = await prisma.liveSession.create({
      data: {
        cohortId: row.cohortIds[0],
        title: row.title,
        description: row.description,
        scheduledAt: scheduledAtDate,
        duration: row.duration,
        meetingLink: finalMeetingLink,
        meetingProvider: finalProvider,
        googleEventId: meetingGen.googleEventId,
        googleMeetId: meetingGen.googleMeetId,
        googleMeetSpaceName: meetingGen.googleMeetSpaceName ?? null,
        googleOrganizerEmail: meetingGen.googleOrganizerEmail,
        zoomMeetingId: meetingGen.zoomMeetingId,
        zoomMeetingPassword: meetingGen.zoomMeetingPassword,
        zohoMeetingId: meetingGen.zohoMeetingId,
        status: 'scheduled',
        sendReminder: row.sendReminder,
        reminderSent: !row.sendReminder,
        sessionCohorts: {
          create: row.cohortIds.map((cId) => ({ cohortId: cId })),
        },
      },
      select: {
        id: true,
        title: true,
        meetingLink: true,
        meetingProvider: true,
        scheduledAt: true,
        duration: true,
      },
    })

    // In-app notifications (fire-and-forget — never blocks the response)
    const sessionDateLabel = scheduledAtDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    })
    Promise.allSettled(
      row.cohortIds.map((cId) =>
        notifyCohortLearners(
          cId,
          NOTIFICATION_TYPES.NEW_SESSION_SCHEDULED,
          'New Session Scheduled',
          `"${row.title}" has been scheduled for ${sessionDateLabel}${liveSession.meetingLink ? '. Join link is ready.' : '.'}`,
          { sessionId: liveSession.id }
        )
      )
    ).catch((err) =>
      console.error('[Bulk sessions] In-app notification dispatch failed:', err)
    )

    // Email blast (fire-and-forget; matches single-create behavior)
    if (row.sendScheduleEmail) {
      ;(async () => {
        try {
          const org = ctx.organizationId
            ? await prisma.organization.findUnique({
                where: { id: ctx.organizationId },
                select: { name: true },
              })
            : null
          const cohortNames = (
            await prisma.cohort.findMany({
              where: { id: { in: row.cohortIds } },
              select: { name: true },
            })
          ).map((c) => c.name)
          const enrollments = await prisma.cohortLearner.findMany({
            where: { cohortId: { in: row.cohortIds } },
            include: { learner: { select: { name: true, email: true } } },
          })
          const seen = new Set<string>()
          const uniqueLearners = enrollments
            .map((e) => e.learner)
            .filter((l) => {
              if (seen.has(l.email)) return false
              seen.add(l.email)
              return true
            })
          const sessionsUrl = `${(process.env.NEXTAUTH_URL || '').replace(/\/$/, '')}/learner/sessions`
          const dateStr = scheduledAtDate.toLocaleDateString('en-IN', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'Asia/Kolkata',
          })
          const payloads = uniqueLearners.map((learner) => ({
            name: learner.name,
            email: learner.email,
            html: buildSessionCreatedEmailHtml({
              learnerName: learner.name,
              sessionTitle: row.title,
              scheduledAt: scheduledAtDate,
              durationMinutes: row.duration,
              meetingProvider: finalProvider,
              cohortNames,
              organizationName: org?.name || 'Your Organization',
              sessionsUrl,
            }),
          }))
          await sendMailchimpHTMLEmails(
            payloads,
            `Live Session: ${row.title} — ${dateStr} — Cohort LMS`
          )
        } catch (err) {
          console.error('[Bulk sessions] Email blast failed for row', row.rowNumber, err)
        }
      })()
    }

    return {
      id: liveSession.id,
      title: liveSession.title,
      meetingLink: liveSession.meetingLink,
      warning: meetingGen.error && !finalMeetingLink ? meetingGen.error : undefined,
    }
  } finally {
    try {
      await prisma.$executeRaw`SELECT pg_advisory_unlock(${lockKey})`
    } catch (err) {
      console.error('[Bulk sessions] Failed to release advisory lock:', err)
    }
  }
}
