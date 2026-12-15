import { NextRequest } from 'next/server'
import { createHash } from 'crypto'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  requireRole,
  requireOrganization,
  getPaginationParams,
  paginatedResponse,
  withApiHandler,
} from '@/app/lib/api-utils'
import {
  createGoogleMeetEvent,
  isGoogleMeetConfigured,
  isImpersonableHost,
} from '@/app/lib/google-meet'
import {
  createZoomMeeting,
  isZoomConfigured,
} from '@/app/lib/zoom'
import {
  createZohoMeeting,
  isZohoConfigured,
} from '@/app/lib/zoho-meeting'
import { buildSessionCreatedEmailHtml, sendReviewSessionStatusEmail } from '@/app/lib/email'
import { sendMailchimpHTMLEmails } from '@/app/lib/mailchimp'
import { notifyCohortLearners, NOTIFICATION_TYPES, createNotification } from '@/app/lib/notifications'
import { autoCompletePastSessions } from '@/app/lib/session-sync'

// GET /api/sessions - List live sessions
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireOrganization()

    // Best-effort: flip any scheduled/in_progress sessions whose end time is
    // already in the past to "completed". Throttled internally so frequent
    // page loads do not hammer the DB.
    await autoCompletePastSessions(prisma)

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '100', 10)))
    const skip = (page - 1) * limit

    const cohortId = searchParams.get('cohortId')
    const status = searchParams.get('status')
    const upcoming = searchParams.get('upcoming')
    const mentorId = searchParams.get('mentorId')
    const fromParam = searchParams.get('from')
    const toParam = searchParams.get('to')
    const sessionType = searchParams.get('sessionType') || 'cohort'
    const isRequestedByStudent = searchParams.get('isRequestedByStudent')

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let where: Record<string, any> = { sessionType }

    // For learners querying a specific mentor's review-session calendar
    // (to know which 30-min slots are already taken before they book),
    // we let the query through but return a minimal busy-times projection
    // — no PII from other learners' rows.
    const learnerQueryingMentor =
      sessionType === 'review' &&
      session.user.role === 'learner' &&
      mentorId &&
      mentorId !== session.user.id

    if (sessionType === 'review') {
      if (session.user.role === 'learner') {
        if (learnerQueryingMentor) {
          // Verify the learner is enrolled in a cohort assigned to this mentor
          // before exposing the mentor's calendar.
          const enrollment = await prisma.cohortLearner.findFirst({
            where: {
              learnerId: session.user.id,
              cohort: { mentorId: mentorId! },
            },
            select: { id: true },
          })
          if (!enrollment) {
            return errorResponse('Mentor not accessible', 403)
          }
          where.mentorId = mentorId
          // 'requested' status doesn't block a slot — only confirmed
          // bookings do. Multiple learners may have parallel pending
          // requests for the same time slot; the mentor picks one to
          // approve and rejects/postpones the rest.
          where.status = { in: ['scheduled', 'in_progress', 'postponed'] }
        } else {
          where.learnerId = session.user.id
        }
      } else if (session.user.role === 'mentor') {
        where.mentorId = session.user.id
      } else if (session.user.role === 'admin' && session.user.organizationId) {
        where.organizationId = session.user.organizationId
        if (mentorId) where.mentorId = mentorId
        const learnerId = searchParams.get('learnerId')
        if (learnerId) where.learnerId = learnerId
      } else if (session.user.role === 'super_admin') {
        const queryOrgId = searchParams.get('organizationId') || session.user.organizationId
        if (queryOrgId) where.organizationId = queryOrgId
        if (mentorId) where.mentorId = mentorId
        const learnerId = searchParams.get('learnerId')
        if (learnerId) where.learnerId = learnerId
      }

      if (status) {
        where.status = status
      }

      if (isRequestedByStudent === 'true') {
        where.isRequestedByStudent = true
      } else if (isRequestedByStudent === 'false') {
        where.isRequestedByStudent = false
      }

      if (upcoming === 'true') {
        where.scheduledAt = { gte: new Date() }
        if (!status) {
          where.status = { in: ['scheduled', 'requested', 'postponed'] }
        }
      }

      if (fromParam || toParam) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const scheduledRange: any = {}
        if (fromParam) {
          const d = new Date(fromParam)
          if (!isNaN(d.getTime())) scheduledRange.gte = d
        }
        if (toParam) {
          const d = new Date(toParam)
          if (!isNaN(d.getTime())) {
            if (toParam.length === 10) {
              scheduledRange.lte = new Date(toParam + 'T23:59:59.999Z')
            } else {
              scheduledRange.lte = d
            }
          }
        }
        where.scheduledAt = scheduledRange
      }
    } else {
      // Build org/role-scoped cohort IDs
      let scopedCohortIds: string[] | null = null

      if (session.user.role === 'learner') {
        const enrollments = await prisma.cohortLearner.findMany({
          where: { learnerId: session.user.id },
          select: { cohortId: true },
        })
        scopedCohortIds = enrollments.map((e) => e.cohortId)
      } else if (session.user.role === 'mentor') {
        const mentorCohorts = await prisma.cohort.findMany({
          where: { mentorId: session.user.id },
          select: { id: true },
        })
        scopedCohortIds = mentorCohorts.map((c) => c.id)
      } else if (session.user.role === 'admin' && session.user.organizationId) {
        const orgCohorts = await prisma.cohort.findMany({
          where: { organizationId: session.user.organizationId },
          select: { id: true },
        })
        scopedCohortIds = orgCohorts.map((c) => c.id)
      }

      if (mentorId || fromParam || toParam) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const whereConditions: any[] = []

        if (cohortId) {
          whereConditions.push({
            OR: [
              { sessionCohorts: { some: { cohortId } } },
              { cohortId },
            ],
          })
        } else if (scopedCohortIds !== null) {
          if (scopedCohortIds.length === 0) {
            return successResponse(paginatedResponse([], 0, page, limit))
          }
          whereConditions.push({
            OR: [
              { sessionCohorts: { some: { cohortId: { in: scopedCohortIds } } } },
              { cohortId: { in: scopedCohortIds } },
            ],
          })
        }

        if (status) {
          whereConditions.push({ status })
        }
        if (upcoming === 'true') {
          whereConditions.push({
            scheduledAt: { gte: new Date() },
            status: 'scheduled',
          })
        }

        if (mentorId) {
          whereConditions.push({
            OR: [
              { cohort: { mentorId } },
              { sessionCohorts: { some: { cohort: { mentorId } } } },
            ],
          })
        }

        if (fromParam || toParam) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const scheduledRange: any = {}
          if (fromParam) {
            const d = new Date(fromParam)
            if (!isNaN(d.getTime())) scheduledRange.gte = d
          }
          if (toParam) {
            const d = new Date(toParam)
            if (!isNaN(d.getTime())) {
              if (toParam.length === 10) {
                scheduledRange.lte = new Date(toParam + 'T23:59:59.999Z')
              } else {
                scheduledRange.lte = d
              }
            }
          }
          whereConditions.push({ scheduledAt: scheduledRange })
        }

        where = { ...where, AND: whereConditions }
      } else {
        if (cohortId) {
          where.OR = [
            { sessionCohorts: { some: { cohortId } } },
            { cohortId },
          ]
        } else if (scopedCohortIds !== null) {
          if (scopedCohortIds.length === 0) {
            return successResponse(paginatedResponse([], 0, page, limit))
          }
          where.OR = [
            { sessionCohorts: { some: { cohortId: { in: scopedCohortIds } } } },
            { cohortId: { in: scopedCohortIds } },
          ]
        }

        if (status) where.status = status
        if (upcoming === 'true') {
          where.scheduledAt = { gte: new Date() }
          where.status = 'scheduled'
        }
      }
    }

    // Minimal projection for the "learner looking at someone else's mentor
    // schedule to compute available slots" case — no PII, just times.
    if (learnerQueryingMentor) {
      const busySessions = await prisma.liveSession.findMany({
        where,
        select: {
          id: true,
          scheduledAt: true,
          duration: true,
          status: true,
        },
        orderBy: { scheduledAt: 'asc' },
      })
      return successResponse(paginatedResponse(busySessions, busySessions.length, page, limit))
    }

    const [sessions, total, statusGroups] = await Promise.all([
      prisma.liveSession.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scheduledAt: 'desc' },
        include: {
          cohort: {
            select: {
              id: true,
              name: true,
              course: { select: { id: true, title: true } },
              mentor: { select: { id: true, name: true } },
              _count: { select: { learners: true } },
            },
          },
          sessionCohorts: {
            include: {
              cohort: {
                select: {
                  id: true,
                  name: true,
                  course: { select: { id: true, title: true } },
                  mentor: { select: { id: true, name: true } },
                  _count: { select: { learners: true } },
                },
              },
            },
          },
          invitees: {
            select: { id: true, email: true, name: true },
          },
          mentor: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
          learner: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
      }),
      prisma.liveSession.count({ where }),
      // Real per-status counts across the ENTIRE filtered set (not just the
      // current page), so admin stat cards reflect all sessions rather than
      // the capped/paginated slice.
      prisma.liveSession.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
      }),
    ])

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const statusCounts = statusGroups.reduce((acc: Record<string, number>, g: any) => {
      acc[g.status] = g._count._all
      return acc
    }, {} as Record<string, number>)

    return successResponse({
      ...paginatedResponse(sessions, total, page, limit),
      statusCounts,
    })
  })
}

// Build a deterministic signed 64-bit key for pg_advisory_lock, derived from
// (creator, sorted cohort ids, scheduledAt, title). Two concurrent POSTs with
// the same fingerprint serialize on the lock; the second one then finds the
// existing row via the dedupe query below and returns it instead of creating
// a new external meeting (Zoho/Zoom/Google) and DB row.
function sessionCreateLockKey(fingerprint: string): bigint {
  const buf = createHash('sha256').update(fingerprint).digest()
  // BigInt literals (0n, 1n) need ES2020+, but tsconfig targets ES2017 —
  // use BigInt(...) calls instead.
  let n = BigInt(0)
  const EIGHT = BigInt(8)
  const SIXTY_THREE = BigInt(63)
  const TWO_TO_64 = BigInt(1) << BigInt(64)
  for (let i = 0; i < 8; i++) n = (n << EIGHT) | BigInt(buf[i])
  // Postgres bigint is signed int64 — convert unsigned 64-bit hash slice to signed.
  if (n & (BigInt(1) << SIXTY_THREE)) n = n - TWO_TO_64
  return n
}

// POST /api/sessions - Create a new live session (mentor, admin, or learner request)
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor', 'super_admin', 'learner'])
    const body = await request.json()

    const {
      cohortId,     // backward compat: single cohort
      cohortIds,    // new: array of cohort IDs
      title,
      description,
      scheduledAt,
      duration,
      meetingLink,
      meetingProvider, // 'google_meet' | 'zoom' | 'custom'
      invitees,     // optional: [{email, name?}]
      sendScheduleEmail, // optional: defaults to true
      sendReminder,      // optional: defaults to true
      sessionType = 'cohort',
      mentorId,
      learnerId,
    } = body

    // Email opt-in flags — default to true if not provided (preserves prior behavior)
    const wantScheduleEmail = sendScheduleEmail !== false
    const wantReminderEmail = sendReminder !== false

    const finalLearnerId = session.user.role === 'learner' ? session.user.id : learnerId
    const isRequestedByStudent = session.user.role === 'learner'
    // Respect the duration the client sent (slot length). Default to 60 only
    // when nothing is passed. The old hard-coded 60 for review sessions was
    // wrong — slots can be 30/45/60+ minutes.
    const finalDuration = duration || 60

    if (session.user.role === 'learner' && sessionType !== 'review') {
      return errorResponse('Learners can only request review sessions', 403)
    }

    if (sessionType === 'review') {
      if (!mentorId) {
        return errorResponse('Mentor ID is required for review sessions', 400)
      }

      // Same-day requests not allowed — learner must request for tomorrow onwards.
      // Mentors/admins editing existing sessions are exempt (they may need to
      // schedule a same-day slot in edge cases).
      if (session.user.role === 'learner') {
        const requested = new Date(scheduledAt)
        const tomorrow = new Date()
        tomorrow.setHours(0, 0, 0, 0)
        tomorrow.setDate(tomorrow.getDate() + 1)
        if (requested.getTime() < tomorrow.getTime()) {
          return errorResponse(
            'Review sessions must be requested for tomorrow or later.',
            400
          )
        }

        // Prevent the same learner from queuing up multiple active review
        // sessions with the same mentor. They must wait for the previous one
        // to be completed/cancelled/rejected before requesting another.
        const activeExisting = await prisma.liveSession.findFirst({
          where: {
            sessionType: 'review',
            learnerId: finalLearnerId,
            mentorId,
            status: { in: ['requested', 'scheduled', 'in_progress', 'postponed'] },
          },
          select: { id: true, status: true },
        })
        if (activeExisting) {
          return errorResponse(
            'You already have an active review session with this mentor. Wait for it to finish before requesting another.',
            409
          )
        }
      }

      if (session.user.role === 'learner') {
        // Verify mentor is assigned to a cohort that the learner is in
        const cohortEnrollment = await prisma.cohortLearner.findFirst({
          where: {
            learnerId: finalLearnerId,
            cohort: {
              mentorId: mentorId,
              ...(session.user.organizationId ? { organizationId: session.user.organizationId } : {}),
            },
          },
          select: {
            cohortId: true,
          },
        })
        if (!cohortEnrollment) {
          return errorResponse('Selected mentor is not assigned to any of your cohorts', 400)
        }
      } else {
        if (!finalLearnerId) {
          return errorResponse('Learner ID is required for review sessions', 400)
        }
        // Verify mentor and learner exist in correct roles and organization
        const users = await prisma.user.findMany({
          where: {
            id: { in: [mentorId, finalLearnerId] },
            organizationId: session.user.role !== 'super_admin' ? session.user.organizationId : undefined,
          },
          select: { id: true, role: true },
        })
        if (users.length !== 2) {
          return errorResponse('Selected mentor or learner not found or not in your organization', 400)
        }
        const hasMentor = users.some((u) => u.role === 'mentor')
        const hasLearner = users.some((u) => u.role === 'learner')
        if (!hasMentor || !hasLearner) {
          return errorResponse('Selected users must have correct mentor and learner roles', 400)
        }
      }
    } else {
      // Cohort session checks
      const resolvedCohortIds: string[] = cohortIds?.length
        ? cohortIds
        : cohortId
          ? [cohortId]
          : []

      if (resolvedCohortIds.length === 0 || !title || !scheduledAt) {
        return errorResponse('At least one cohort, title, and scheduledAt are required', 400)
      }

      // Verify all cohorts exist and user has access
      const cohorts = await prisma.cohort.findMany({
        where: { id: { in: resolvedCohortIds } },
        select: { id: true, organizationId: true, mentorId: true },
      })

      if (cohorts.length !== resolvedCohortIds.length) {
        return errorResponse('One or more cohorts not found', 400)
      }

      // Check access
      for (const cohort of cohorts) {
        if (session.user.role !== 'super_admin') {
          if (cohort.organizationId !== session.user.organizationId) {
            return errorResponse('One or more cohorts not found', 400)
          }
          if (session.user.role === 'mentor' && cohort.mentorId !== session.user.id) {
            return errorResponse('You can only create sessions for your own cohorts', 403)
          }
        }
      }
    }

    if (!title || !scheduledAt) {
      return errorResponse('Title and scheduledAt are required', 400)
    }

    const status = isRequestedByStudent ? 'requested' : 'scheduled'

    // ── Idempotency: prevent duplicate session + duplicate external meeting ──
    const dedupeFingerprint = sessionType === 'review'
      ? [
          session.user.id,
          mentorId,
          finalLearnerId,
          new Date(scheduledAt).toISOString(),
          String(title).trim(),
        ].join('|')
      : [
          session.user.id,
          (cohortIds || (cohortId ? [cohortId] : [])).slice().sort().join(','),
          new Date(scheduledAt).toISOString(),
          String(title).trim(),
        ].join('|')

    const lockKey = sessionCreateLockKey(dedupeFingerprint)
    await prisma.$executeRaw`SELECT pg_advisory_lock(${lockKey})`

    try {
      const dedupeWindowMs = 60_000
      const existingDup = await prisma.liveSession.findFirst({
        where: sessionType === 'review'
          ? {
              title,
              scheduledAt: new Date(scheduledAt),
              createdAt: { gte: new Date(Date.now() - dedupeWindowMs) },
              sessionType: 'review',
              mentorId,
              learnerId: finalLearnerId,
            }
          : {
              title,
              scheduledAt: new Date(scheduledAt),
              createdAt: { gte: new Date(Date.now() - dedupeWindowMs) },
              sessionType: 'cohort',
              OR: [
                { cohortId: { in: cohortIds || (cohortId ? [cohortId] : []) } },
                { sessionCohorts: { some: { cohortId: { in: cohortIds || (cohortId ? [cohortId] : []) } } } },
              ],
            },
        include: {
          cohort: { select: { id: true, name: true } },
          sessionCohorts: {
            include: {
              cohort: {
                select: {
                  id: true,
                  name: true,
                  course: { select: { id: true, title: true } },
                  mentor: { select: { id: true, name: true } },
                },
              },
            },
          },
          invitees: { select: { id: true, email: true, name: true } },
          mentor: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
          learner: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
      })
      if (existingDup) {
        console.log(
          `[Sessions POST] Dedupe hit — returning existing session ${existingDup.id} (skipped external meeting create)`
        )
        return successResponse(existingDup, 200)
      }

      // Auto-generate meeting link based on provider
      let meetingData: {
        meetingLink?: string
        googleEventId?: string
        googleMeetId?: string
        googleMeetSpaceName?: string | null
        googleOrganizerEmail?: string
        resolvedProvider?: string
        zoomMeetingId?: string
        zoomMeetingPassword?: string
        zohoMeetingId?: string
        autoGenError?: string
      } = {}

      // Determine which provider to auto-generate for
      const requestedProvider = meetingProvider || null
      const orgId = session.user.organizationId

      // Force-record mode: when enabled, every scheduled session is provisioned
      // as an auto-recording Google Meet — overriding any pasted link or other
      // provider — so recordings are guaranteed. Only meaningful when Google
      // Meet is configured; opt-in via env so orgs that rely on Zoom/Zoho or
      // custom links aren't affected unless they turn it on.
      const forceMeetRecording =
        status === 'scheduled' &&
        isGoogleMeetConfigured() &&
        process.env.FORCE_GOOGLE_MEET_RECORDING === 'true'

      const shouldAutoGenZoom =
        !forceMeetRecording && status === 'scheduled' && requestedProvider === 'zoom' && isZoomConfigured() && !meetingLink
      const shouldAutoGenZoho =
        !forceMeetRecording && status === 'scheduled' && requestedProvider === 'zoho' && (await isZohoConfigured(orgId)) && !meetingLink
      const shouldAutoGenGoogleMeet =
        forceMeetRecording ||
        (status === 'scheduled' && (requestedProvider === 'google_meet' || !requestedProvider) &&
          isGoogleMeetConfigured() &&
          !meetingLink)

      if (shouldAutoGenZoom) {
        try {
          const zoomDetails = await createZoomMeeting({
            topic: title,
            startTime: new Date(scheduledAt),
            durationMinutes: finalDuration,
            agenda: description || `Live session for ${title}`,
          })

          meetingData = {
            meetingLink: zoomDetails.joinUrl,
            zoomMeetingId: zoomDetails.meetingId,
            zoomMeetingPassword: zoomDetails.password,
            resolvedProvider: 'zoom',
          }

          console.log(
            `✓ Zoom meeting auto-generated for session "${title}": ${zoomDetails.joinUrl}`
          )
        } catch (error) {
          console.error('Failed to auto-generate Zoom meeting:', error)
          meetingData.autoGenError = error instanceof Error ? error.message : 'Zoom meeting generation failed'
        }
      } else if (shouldAutoGenZoho) {
        try {
          const zohoDetails = await createZohoMeeting(
            {
              topic: title,
              startTime: new Date(scheduledAt),
              durationMinutes: finalDuration,
              agenda: description || `Live session for ${title}`,
            },
            orgId!
          )

          meetingData = {
            meetingLink: zohoDetails.joinUrl,
            zohoMeetingId: zohoDetails.meetingId,
            resolvedProvider: 'zoho',
          }

          console.log(
            `✓ Zoho Meeting auto-generated for session "${title}": ${zohoDetails.joinUrl}`
          )
        } catch (error) {
          console.error('Failed to auto-generate Zoho meeting:', error)
          meetingData.autoGenError = error instanceof Error ? error.message : 'Zoho meeting generation failed'
        }
      } else if (shouldAutoGenGoogleMeet) {
        try {
          // Resolve the session's mentor + attendee list first. When the mentor
          // is on our Workspace domain we make THEM the Meet host (organizer) so
          // auto-recording starts the moment they join; otherwise we fall back
          // to the shared delegated account.
          let mentorEmail: string | null = null
          let attendees: { email: string; displayName: string; role: 'organizer' | 'attendee' }[] = []

          if (sessionType === 'review') {
            const mentorUser = await prisma.user.findUnique({
              where: { id: mentorId! },
              select: { name: true, email: true },
            })
            const learnerUser = await prisma.user.findUnique({
              where: { id: finalLearnerId! },
              select: { name: true, email: true },
            })
            mentorEmail = mentorUser?.email ?? null

            if (mentorUser && mentorUser.email) {
              attendees.push({
                email: mentorUser.email,
                displayName: mentorUser.name || '',
                role: 'organizer',
              })
            }
            if (learnerUser && learnerUser.email) {
              attendees.push({
                email: learnerUser.email,
                displayName: learnerUser.name || '',
                role: 'attendee',
              })
            }
          } else {
            const resolvedCohortIds = cohortIds?.length ? cohortIds : cohortId ? [cohortId] : []
            const firstCohort = await prisma.cohort.findUnique({
              where: { id: resolvedCohortIds[0] },
              select: { mentorId: true },
            })
            const mentor = firstCohort?.mentorId
              ? await prisma.user.findUnique({
                  where: { id: firstCohort.mentorId },
                  select: { name: true, email: true },
                })
              : null
            mentorEmail = mentor?.email ?? null

            const learnerEnrollments = await prisma.cohortLearner.findMany({
              where: { cohortId: { in: resolvedCohortIds } },
              include: {
                learner: {
                  select: { email: true, name: true },
                },
              },
            })

            attendees = [
              ...(mentor?.email
                ? [
                    {
                      email: mentor.email,
                      displayName: mentor.name || '',
                      role: 'organizer' as const,
                    },
                  ]
                : []),
              ...learnerEnrollments.map((enrollment) => ({
                email: enrollment.learner.email,
                displayName: enrollment.learner.name || '',
                role: 'attendee' as const,
              })),
              ...(invitees || []).map((inv: { email: string; name?: string }) => ({
                email: inv.email,
                displayName: inv.name || inv.email,
                role: 'attendee' as const,
              })),
            ]
          }

          // Host selection: the mentor's own Workspace email when we can
          // impersonate its domain (domain-wide delegation) — this makes the
          // mentor the meeting host so Google auto-records once they join.
          // Otherwise fall back to the shared delegated account.
          const mentorIsHost = isImpersonableHost(mentorEmail)
          const fallbackOrganizer =
            process.env.GOOGLE_CALENDAR_DELEGATED_EMAIL || session.user.email || ''
          const organizerEmail = mentorIsHost ? mentorEmail! : fallbackOrganizer

          if (!organizerEmail) {
            console.warn('No organizer email available for Google Meet creation')
          } else {
            const meetingDetails = await createGoogleMeetEvent({
              title,
              description: description || `Live session for ${title}`,
              startTime: new Date(scheduledAt),
              durationMinutes: finalDuration,
              organizerEmail,
              attendees,
              sendNotifications: Array.isArray(invitees) && invitees.length > 0,
            })

            meetingData = {
              meetingLink: meetingDetails.meetingLink,
              googleEventId: meetingDetails.eventId,
              googleMeetId: meetingDetails.meetingId,
              googleMeetSpaceName: meetingDetails.spaceName,
              googleOrganizerEmail: organizerEmail,
              resolvedProvider: 'google_meet',
            }

            console.log(
              `✓ Google Meet auto-generated for "${title}" — host=${organizerEmail}` +
                `${mentorIsHost ? ' (mentor)' : ' (shared delegated)'}: ${meetingDetails.meetingLink}`
            )
          }
        } catch (error) {
          console.error('Failed to auto-generate Google Meet link:', error)
          meetingData.autoGenError = error instanceof Error ? error.message : 'Google Meet link generation failed'
        }
      }

      let liveSession: any

      if (sessionType === 'review') {
        // For review sessions we ignore whatever title the client sent and
        // store a neutral placeholder. The proper title is derived at render
        // time so each side can show the relevant counter-party name:
        //   learner view → "Review session with <mentorName>"
        //   mentor view  → "Review session with <studentName>"
        liveSession = await prisma.liveSession.create({
          data: {
            title: 'Review session',
            description,
            scheduledAt: new Date(scheduledAt),
            duration: finalDuration,
            meetingLink: meetingData.meetingLink || meetingLink,
            meetingProvider: isRequestedByStudent
              ? 'google_meet'
              : (meetingData.resolvedProvider || meetingProvider || (meetingLink ? 'custom' : null)),
            googleEventId: meetingData.googleEventId,
            googleMeetId: meetingData.googleMeetId,
            googleMeetSpaceName: meetingData.googleMeetSpaceName ?? null,
            googleOrganizerEmail: meetingData.googleOrganizerEmail,
            zoomMeetingId: meetingData.zoomMeetingId,
            zoomMeetingPassword: meetingData.zoomMeetingPassword,
            zohoMeetingId: meetingData.zohoMeetingId,
            status,
            sendReminder: wantReminderEmail,
            reminderSent: !wantReminderEmail,
            sessionType,
            isRequestedByStudent,
            mentorId,
            learnerId: finalLearnerId,
            organizationId: session.user.organizationId,
          },
          include: {
            mentor: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
            learner: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
        })

        // Include the requested time (not just the date) so the mentor sees
        // exactly what slot the learner picked. IST matches the learner's view.
        const sessionDateLabel = new Date(scheduledAt).toLocaleString('en-IN', {
          weekday: 'short', day: 'numeric', month: 'short',
          hour: '2-digit', minute: '2-digit', hour12: true,
          timeZone: 'Asia/Kolkata',
        })

        // Notification: send in-app notification to the mentor
        if (status === 'requested' && mentorId) {
          await createNotification({
            userId: mentorId,
            type: NOTIFICATION_TYPES.NEW_SESSION_SCHEDULED,
            title: 'Review Session Requested',
            message: `${session.user.name || 'A student'} has requested a review session for ${sessionDateLabel}.`,
            metadata: { sessionId: liveSession.id },
          }).catch((err: unknown) => console.error('Failed to send review session request notification to mentor:', err))
        }

        if (status === 'scheduled' && finalLearnerId) {
          // Send scheduled email to learner immediately
          (async () => {
            try {
              const org = session.user.organizationId
                ? await prisma.organization.findUnique({
                    where: { id: session.user.organizationId },
                    select: { name: true },
                  })
                : null
              const organizationName = org?.name || 'Your Organization'

              const learner = await prisma.user.findUnique({
                where: { id: finalLearnerId },
                select: { name: true, email: true },
              })

              if (learner) {
                const sessionsUrl = `${(process.env.NEXTAUTH_URL || '').replace(/\/$/, '')}/learner/sessions?tab=review`
                await sendReviewSessionStatusEmail({
                  learnerName: learner.name,
                  learnerEmail: learner.email,
                  sessionTitle: 'Review Session',
                  scheduledAt: liveSession.scheduledAt,
                  durationMinutes: liveSession.duration,
                  status: 'approved',
                  statusNote: liveSession.statusNote || undefined,
                  meetingLink: liveSession.meetingLink || undefined,
                  meetingProvider: liveSession.meetingProvider || undefined,
                  organizationName,
                  sessionsUrl,
                })
              }
            } catch (err) {
              console.error('Failed to send scheduled review session email:', err)
            }
          })()
        }
      } else {
        const resolvedCohortIds = cohortIds?.length ? cohortIds : cohortId ? [cohortId] : []
        liveSession = await prisma.liveSession.create({
          data: {
            cohortId: resolvedCohortIds[0],
            title,
            description,
            scheduledAt: new Date(scheduledAt),
            duration: finalDuration,
            meetingLink: meetingData.meetingLink || meetingLink,
            meetingProvider: meetingData.resolvedProvider || meetingProvider || (meetingLink ? 'custom' : null),
            googleEventId: meetingData.googleEventId,
            googleMeetId: meetingData.googleMeetId,
            googleMeetSpaceName: meetingData.googleMeetSpaceName ?? null,
            googleOrganizerEmail: meetingData.googleOrganizerEmail,
            zoomMeetingId: meetingData.zoomMeetingId,
            zoomMeetingPassword: meetingData.zoomMeetingPassword,
            zohoMeetingId: meetingData.zohoMeetingId,
            status: 'scheduled',
            sendReminder: wantReminderEmail,
            reminderSent: !wantReminderEmail,
            sessionCohorts: {
              create: resolvedCohortIds.map((cId: string) => ({ cohortId: cId })),
            },
            ...(invitees?.length && {
              invitees: {
                create: invitees.map((inv: { email: string; name?: string }) => ({
                  email: inv.email,
                  name: inv.name || null,
                })),
              },
            }),
          },
          include: {
            cohort: {
              select: { id: true, name: true },
            },
            sessionCohorts: {
              include: {
                cohort: {
                  select: {
                    id: true,
                    name: true,
                    course: { select: { id: true, title: true } },
                    mentor: { select: { id: true, name: true } },
                  },
                },
              },
            },
            invitees: {
              select: { id: true, email: true, name: true },
            },
          },
        })

        const sessionDateLabel = new Date(scheduledAt).toLocaleDateString('en-US', {
          weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
        })

        Promise.allSettled(
          resolvedCohortIds.map((cId: string) =>
            notifyCohortLearners(
              cId,
              NOTIFICATION_TYPES.NEW_SESSION_SCHEDULED,
              'New Session Scheduled',
              `"${title}" has been scheduled for ${sessionDateLabel}${liveSession.meetingLink ? '. Join link is ready.' : '.'}`,
              { sessionId: liveSession.id }
            )
          )
        ).catch((err) => console.error('Failed to send session in-app notifications:', err))

        if (wantScheduleEmail) {
          try {
            const org = session.user.organizationId
              ? await prisma.organization.findUnique({
                  where: { id: session.user.organizationId },
                  select: { name: true },
                })
              : null
            const organizationName = org?.name || 'Your Organization'
            const cohortNames = liveSession.sessionCohorts.map((sc: any) => sc.cohort.name)

            const enrollments = await prisma.cohortLearner.findMany({
              where: { cohortId: { in: resolvedCohortIds } },
              include: {
                learner: { select: { name: true, email: true } },
              },
            })

            const seen = new Set<string>()
            const uniqueLearners = enrollments
              .map((e) => e.learner)
              .filter((l) => {
                if (seen.has(l.email)) return false
                seen.add(l.email)
                return true
              })

            const dateStr = liveSession.scheduledAt.toLocaleDateString('en-IN', {
              weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'Asia/Kolkata',
            })
            const sessionsUrl = `${(process.env.NEXTAUTH_URL || '').replace(/\/$/, '')}/learner/sessions`
            const emailPayloads = uniqueLearners.map((learner) => ({
              name: learner.name,
              email: learner.email,
              html: buildSessionCreatedEmailHtml({
                learnerName: learner.name,
                sessionTitle: liveSession.title,
                scheduledAt: liveSession.scheduledAt,
                durationMinutes: liveSession.duration,
                meetingProvider: liveSession.meetingProvider,
                cohortNames,
                organizationName,
                sessionsUrl,
              }),
            }))

            sendMailchimpHTMLEmails(
              emailPayloads,
              `Live Session: ${liveSession.title} — ${dateStr} — Cohort LMS`
            ).catch((err) => console.error('Failed to send session created emails:', err))
          } catch (err) {
            console.error('Failed to prepare session created emails:', err)
          }
        }
      }

      if (meetingData.autoGenError && !liveSession.meetingLink) {
        return successResponse(
          { ...liveSession, warning: `Meeting link not generated: ${meetingData.autoGenError}` },
          201
        )
      }

      return successResponse(liveSession, 201)
    } finally {
      try {
        await prisma.$executeRaw`SELECT pg_advisory_unlock(${lockKey})`
      } catch (err) {
        console.error('[Sessions POST] Failed to release advisory lock:', err)
      }
    }
  })
}
