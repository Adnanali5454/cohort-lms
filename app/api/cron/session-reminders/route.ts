/**
 * GET /api/cron/session-reminders
 *
 * Sends a "starting in 1 hour" reminder email to every learner enrolled in
 * sessions that are scheduled 55–65 minutes from now and have not yet had a
 * reminder sent (reminderSent = false).
 *
 * This endpoint is designed to be called by an external cron scheduler every
 * 5–10 minutes.  It is protected by a shared secret:
 *
 *   Authorization: Bearer <CRON_SECRET>
 *
 * Wiring examples
 * ───────────────
 * Vercel Cron (vercel.json):
 *   { "crons": [{ "path": "/api/cron/session-reminders", "schedule": "*\/5 * * * *" }] }
 *   Vercel automatically sets the Authorization header from CRON_SECRET.
 *
 * Any other cron service / curl:
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://your-domain/api/cron/session-reminders
 */

import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import { buildSessionReminderEmailHtml } from '@/app/lib/email'
import { sendMailchimpHTMLEmails } from '@/app/lib/mailchimp'

export async function GET(request: NextRequest) {
  // ── Auth ───────────────────────────────────────────────────────────
  const cronSecret = process.env.CRON_SECRET
  const authHeader = request.headers.get('authorization')

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // ── Find sessions starting in 55–65 minutes ────────────────────────
  const now = new Date()
  const windowStart = new Date(now.getTime() + 55 * 60 * 1000)
  const windowEnd = new Date(now.getTime() + 65 * 60 * 1000)

  const sessions = await prisma.liveSession.findMany({
    where: {
      status: 'scheduled',
      reminderSent: false,
      scheduledAt: {
        gte: windowStart,
        lte: windowEnd,
      },
    },
    include: {
      sessionCohorts: {
        include: {
          cohort: {
            select: {
              id: true,
              name: true,
              organizationId: true,
              organization: { select: { name: true } },
              learners: {
                select: {
                  learner: { select: { id: true, name: true, email: true } },
                },
              },
            },
          },
        },
      },
      // legacy single-cohort support
      cohort: {
        select: {
          id: true,
          name: true,
          organizationId: true,
          organization: { select: { name: true } },
          learners: {
            select: {
              learner: { select: { id: true, name: true, email: true } },
            },
          },
        },
      },
      mentor: {
        select: { id: true, name: true, email: true },
      },
      learner: {
        select: { id: true, name: true, email: true },
      },
      organization: {
        select: { name: true },
      },
    },
  })

  if (sessions.length === 0) {
    return NextResponse.json({ processed: 0, message: 'No sessions due for reminders' })
  }

  let totalEmailsSent = 0
  let sessionsProcessed = 0

  for (const session of sessions) {
    try {
      if (session.sessionType === 'review') {
        const organizationName = session.organization?.name || 'Your Organization'
        const emailPayloads = []

        if (session.learner) {
          emailPayloads.push({
            name: session.learner.name,
            email: session.learner.email,
            html: buildSessionReminderEmailHtml({
              learnerName: session.learner.name,
              sessionTitle: session.title,
              scheduledAt: session.scheduledAt,
              durationMinutes: session.duration,
              meetingProvider: session.meetingProvider,
              cohortNames: ['Review Session'],
              organizationName,
              sessionsUrl: `${(process.env.NEXTAUTH_URL || '').replace(/\/$/, '')}/learner/sessions?sessionType=review`,
            }),
          })
        }

        if (session.mentor) {
          emailPayloads.push({
            name: session.mentor.name,
            email: session.mentor.email,
            html: buildSessionReminderEmailHtml({
              learnerName: session.mentor.name,
              sessionTitle: session.title,
              scheduledAt: session.scheduledAt,
              durationMinutes: session.duration,
              meetingProvider: session.meetingProvider,
              cohortNames: ['Review Session'],
              organizationName,
              sessionsUrl: `${(process.env.NEXTAUTH_URL || '').replace(/\/$/, '')}/mentor/sessions?sessionType=review`,
            }),
          })
        }

        if (emailPayloads.length > 0) {
          await sendMailchimpHTMLEmails(
            emailPayloads,
            `Reminder: "${session.title}" starts in 1 hour — Cohort LMS`
          )
          totalEmailsSent += emailPayloads.length
        }

        // Mark reminder as sent
        await prisma.liveSession.update({
          where: { id: session.id },
          data: { reminderSent: true },
        })
        sessionsProcessed++
      } else {
        // Collect cohorts from both the multi-cohort join table and the legacy field
        const cohortMap = new Map<
          string,
          { name: string; orgName: string; learners: { name: string; email: string }[] }
        >()

        for (const sc of session.sessionCohorts) {
          const c = sc.cohort
          cohortMap.set(c.id, {
            name: c.name,
            orgName: c.organization.name,
            learners: c.learners.map((cl) => cl.learner),
          })
        }

        // Include legacy cohort if not already covered
        if (session.cohort && !cohortMap.has(session.cohort.id)) {
          const c = session.cohort
          cohortMap.set(c.id, {
            name: c.name,
            orgName: c.organization.name,
            learners: c.learners.map((cl) => cl.learner),
          })
        }

        const cohortEntries = Array.from(cohortMap.values())
        const cohortNames = cohortEntries.map((c) => c.name)
        const organizationName = cohortEntries[0]?.orgName || 'Your Organization'

        // Deduplicate learners across cohorts
        const seen = new Set<string>()
        const uniqueLearners = cohortEntries
          .flatMap((c) => c.learners)
          .filter((l) => {
            if (seen.has(l.email)) return false
            seen.add(l.email)
            return true
          })

        if (uniqueLearners.length === 0) {
          // Mark reminder sent even if no learners — nothing to send
          await prisma.liveSession.update({
            where: { id: session.id },
            data: { reminderSent: true },
          })
          sessionsProcessed++
          continue
        }

        // CTA in the reminder points learners back to the LMS so they must
        // click the in-LMS Join button — that is the only path that records
        // attendance. The raw meeting URL is intentionally omitted.
        const sessionsUrl = `${(process.env.NEXTAUTH_URL || '').replace(/\/$/, '')}/learner/sessions`
        const emailPayloads = uniqueLearners.map((learner) => ({
          name: learner.name,
          email: learner.email,
          html: buildSessionReminderEmailHtml({
            learnerName: learner.name,
            sessionTitle: session.title,
            scheduledAt: session.scheduledAt,
            durationMinutes: session.duration,
            meetingProvider: session.meetingProvider,
            cohortNames,
            organizationName,
            sessionsUrl,
          }),
        }))

        await sendMailchimpHTMLEmails(
          emailPayloads,
          `Reminder: "${session.title}" starts in 1 hour — Cohort LMS`
        )

        // Mark reminder as sent so this session is not processed again
        await prisma.liveSession.update({
          where: { id: session.id },
          data: { reminderSent: true },
        })

        totalEmailsSent += uniqueLearners.length
        sessionsProcessed++
      }
    } catch (err) {
      console.error(`Failed to send reminders for session ${session.id}:`, err)
      // Continue to next session — don't let one failure block others
    }
  }

  return NextResponse.json({
    processed: sessionsProcessed,
    emailsSent: totalEmailsSent,
  })
}
