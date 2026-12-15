import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  notFoundResponse,
  errorResponse,
  requireRole,
  requireOrganization,
  withApiHandler,
} from '@/app/lib/api-utils'
import { deleteZoomMeeting, updateZoomMeeting, isZoomConfigured, createZoomMeeting } from '@/app/lib/zoom'
import { deleteZohoMeeting, updateZohoMeeting, isZohoConfigured, createZohoMeeting } from '@/app/lib/zoho-meeting'
import { updateGoogleMeetEvent, isGoogleMeetConfigured, createGoogleMeetEvent } from '@/app/lib/google-meet'
import { notifyCohortLearners, NOTIFICATION_TYPES, createNotification } from '@/app/lib/notifications'
import { sendSessionUpdateEmail, sendReviewSessionStatusEmail } from '@/app/lib/email'

type RouteParams = { params: Promise<{ id: string }> }

// GET /api/sessions/[id] - Get session by ID
export async function GET(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireOrganization()
    const { id } = await params

    const liveSession = await prisma.liveSession.findUnique({
      where: { id },
      include: {
        cohort: {
          select: {
            id: true,
            name: true,
            organizationId: true,
            mentorId: true,
            course: { select: { id: true, title: true } },
            mentor: { select: { id: true, name: true, email: true } },
          },
        },
        sessionCohorts: {
          include: {
            cohort: {
              select: {
                id: true,
                name: true,
                organizationId: true,
                mentorId: true,
                course: { select: { id: true, title: true } },
                mentor: { select: { id: true, name: true } },
              },
            },
          },
        },
        invitees: {
          select: { id: true, email: true, name: true },
        },
        attendance: {
          include: {
            session: false,
          },
        },
        mentor: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
        learner: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    })

    if (!liveSession) {
      return notFoundResponse('Session')
    }

    // Check organization access
    if (session.user.role !== 'super_admin') {
      const orgId = session.user.organizationId

      if (liveSession.sessionType === 'review') {
        if (liveSession.organizationId !== orgId) {
          return notFoundResponse('Session')
        }
        if (session.user.role === 'learner' && liveSession.learnerId !== session.user.id) {
          return notFoundResponse('Session')
        }
        if (session.user.role === 'mentor' && liveSession.mentorId !== session.user.id) {
          return notFoundResponse('Session')
        }
      } else {
        const hasAccess =
          liveSession.cohort?.organizationId === orgId ||
          liveSession.sessionCohorts.some((sc) => sc.cohort.organizationId === orgId)

        if (!hasAccess) {
          return notFoundResponse('Session')
        }
      }
    }

    return successResponse(liveSession)
  })
}

// PATCH /api/sessions/[id] - Update session
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor', 'super_admin'])
    const { id } = await params
    const body = await request.json()

    const existingSession = await prisma.liveSession.findUnique({
      where: { id },
      include: {
        cohort: {
          select: { organizationId: true, mentorId: true },
        },
        sessionCohorts: {
          include: {
            cohort: {
              select: { organizationId: true, mentorId: true },
            },
          },
        },
      },
    })

    if (!existingSession) {
      return notFoundResponse('Session')
    }

    // Check access
    if (session.user.role !== 'super_admin') {
      const orgId = session.user.organizationId

      if (existingSession.sessionType === 'review') {
        if (existingSession.organizationId !== orgId) {
          return notFoundResponse('Session')
        }

        if (session.user.role === 'learner') {
          return errorResponse('Learners cannot edit review sessions', 403)
        }

        if (session.user.role === 'mentor') {
          if (existingSession.mentorId !== session.user.id) {
            return notFoundResponse('Session')
          }
          // Mentors of this review session can manage the lifecycle —
          // approve / reject / postpone / cancel / start / complete — plus
          // the meeting link if they want to override it. Anything outside
          // this list is rejected (e.g. they shouldn't edit learnerId or
          // organizationId).
          const allowedKeys = [
            'status',
            'statusNote',
            'scheduledAt',
            'duration',
            'description',
            'meetingLink',
            'meetingProvider',
            'sendReminder',
          ]
          const invalidKeys = Object.keys(body).filter(
            (k) => !allowedKeys.includes(k) && body[k] !== undefined
          )
          if (invalidKeys.length > 0) {
            return errorResponse(
              `Mentors cannot update: ${invalidKeys.join(', ')}`,
              403
            )
          }
        }
      } else {
        const hasAccess =
          existingSession.cohort?.organizationId === orgId ||
          existingSession.sessionCohorts.some((sc) => sc.cohort.organizationId === orgId)

        if (!hasAccess) {
          return notFoundResponse('Session')
        }

        if (session.user.role === 'mentor') {
          const isMentor =
            existingSession.cohort?.mentorId === session.user.id ||
            existingSession.sessionCohorts.some((sc) => sc.cohort.mentorId === session.user.id)
          if (!isMentor) {
            return notFoundResponse('Session')
          }
        }
      }
    }

    // Extract cohortIds, invitees and non-schema control fields from body to handle separately
    const { cohortIds, invitees, sendScheduleEmail, ...updateData } = body

    // Prevent changing sessionType
    delete updateData.sessionType

    // Force Google Meet for student-requested review sessions
    if (existingSession.sessionType === 'review' && existingSession.isRequestedByStudent) {
      updateData.meetingProvider = 'google_meet'
    }

    // Convert date string to Date object
    if (updateData.scheduledAt) updateData.scheduledAt = new Date(updateData.scheduledAt)

    type ProviderName = 'google' | 'zoom' | 'zoho'
    const providerWarnings: { provider: ProviderName; message: string }[] = []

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

    // Check if status changed
    const statusChanged =
      updateData.status !== undefined && updateData.status !== existingSession.status

    // Approving a review session (requested → scheduled) must not collide with
    // another already-confirmed session for the same mentor at the same time.
    // Multiple learners can have parallel pending requests; first one approved
    // wins, the rest get this 409 so the mentor knows to reject/postpone them.
    if (
      existingSession.sessionType === 'review' &&
      statusChanged &&
      updateData.status === 'scheduled' &&
      existingSession.status !== 'scheduled'
    ) {
      const newScheduledAt = updateData.scheduledAt
        ? new Date(updateData.scheduledAt as string)
        : existingSession.scheduledAt
      const newDuration = (updateData.duration as number | undefined) || existingSession.duration
      const newStart = new Date(newScheduledAt).getTime()
      const newEnd = newStart + newDuration * 60 * 1000

      // Pull every confirmed session for this mentor whose start time is
      // within a 1-day window of the candidate slot. (Realistically all
      // overlapping sessions will be within a few hours; a day-wide window
      // is comfortably generous and keeps the query cheap.) Then check
      // overlap in JS — Prisma can't compute scheduledAt + duration in SQL.
      const windowStart = new Date(newStart - 24 * 60 * 60 * 1000)
      const windowEnd = new Date(newEnd + 24 * 60 * 60 * 1000)
      const candidates = await prisma.liveSession.findMany({
        where: {
          id: { not: existingSession.id },
          sessionType: 'review',
          mentorId: existingSession.mentorId,
          status: { in: ['scheduled', 'in_progress', 'postponed'] },
          scheduledAt: { gte: windowStart, lte: windowEnd },
        },
        select: { id: true, scheduledAt: true, duration: true },
      })
      // Strict overlap (touching edges don't count; back-to-back is fine).
      const hasConflict = candidates.some((c) => {
        const otherStart = new Date(c.scheduledAt).getTime()
        const otherEnd = otherStart + c.duration * 60 * 1000
        return newStart < otherEnd && newEnd > otherStart
      })
      if (hasConflict) {
        return errorResponse(
          'This time slot already has an approved session with another learner. Postpone or reject this request, or pick a different time.',
          409
        )
      }
    }

    if (
      existingSession.sessionType === 'review' &&
      updateData.status === 'scheduled' &&
      !updateData.meetingLink &&
      !existingSession.meetingLink
    ) {
      const requestedProvider = updateData.meetingProvider || existingSession.meetingProvider || null
      const orgId = existingSession.organizationId || session.user.organizationId

      const shouldAutoGenZoom =
        requestedProvider === 'zoom' && isZoomConfigured()
      const shouldAutoGenZoho =
        requestedProvider === 'zoho' && (await isZohoConfigured(orgId))
      const shouldAutoGenGoogleMeet =
        requestedProvider === 'google_meet' || !requestedProvider

      const targetTitle = updateData.title || existingSession.title
      const targetDescription = updateData.description || existingSession.description
      const targetScheduledAt = updateData.scheduledAt instanceof Date ? updateData.scheduledAt : existingSession.scheduledAt
      const targetDuration = updateData.duration || existingSession.duration || 60

      if (shouldAutoGenZoom) {
        try {
          const zoomDetails = await createZoomMeeting({
            topic: targetTitle,
            startTime: targetScheduledAt,
            durationMinutes: targetDuration,
            agenda: targetDescription || `Live session for ${targetTitle}`,
          })
          meetingData = {
            meetingLink: zoomDetails.joinUrl,
            zoomMeetingId: zoomDetails.meetingId,
            zoomMeetingPassword: zoomDetails.password,
            resolvedProvider: 'zoom',
          }
        } catch (error) {
          console.error('Failed to auto-generate Zoom meeting:', error)
          meetingData.autoGenError = error instanceof Error ? error.message : 'Zoom meeting generation failed'
        }
      } else if (shouldAutoGenZoho) {
        try {
          const zohoDetails = await createZohoMeeting(
            {
              topic: targetTitle,
              startTime: targetScheduledAt,
              durationMinutes: targetDuration,
              agenda: targetDescription || `Live session for ${targetTitle}`,
            },
            orgId!
          )
          meetingData = {
            meetingLink: zohoDetails.joinUrl,
            zohoMeetingId: zohoDetails.meetingId,
            resolvedProvider: 'zoho',
          }
        } catch (error) {
          console.error('Failed to auto-generate Zoho meeting:', error)
          meetingData.autoGenError = error instanceof Error ? error.message : 'Zoho meeting generation failed'
        }
      } else if (shouldAutoGenGoogleMeet && isGoogleMeetConfigured()) {
        try {
          const organizerEmail =
            process.env.GOOGLE_CALENDAR_DELEGATED_EMAIL || session.user.email || ''
          
          const mentorId = updateData.mentorId || existingSession.mentorId
          const learnerId = updateData.learnerId || existingSession.learnerId

          let attendees: { email: string; displayName: string; role: 'organizer' | 'attendee' }[] = []
          if (mentorId && learnerId) {
            const mentorUser = await prisma.user.findUnique({
              where: { id: mentorId },
              select: { name: true, email: true },
            })
            const learnerUser = await prisma.user.findUnique({
              where: { id: learnerId },
              select: { name: true, email: true },
            })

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
          }

          const meetingDetails = await createGoogleMeetEvent({
            title: targetTitle,
            description: targetDescription || `Live session for ${targetTitle}`,
            startTime: targetScheduledAt,
            durationMinutes: targetDuration,
            organizerEmail,
            attendees,
            sendNotifications: false,
          })

          meetingData = {
            meetingLink: meetingDetails.meetingLink,
            googleEventId: meetingDetails.eventId,
            googleMeetId: meetingDetails.meetingId,
            googleMeetSpaceName: meetingDetails.spaceName,
            googleOrganizerEmail: organizerEmail,
            resolvedProvider: 'google_meet',
          }
        } catch (error) {
          console.error('Failed to auto-generate Google Meet link:', error)
          meetingData.autoGenError = error instanceof Error ? error.message : 'Google Meet link generation failed'
        }
      }

      if (meetingData.meetingLink) {
        updateData.meetingLink = meetingData.meetingLink
        updateData.meetingProvider = meetingData.resolvedProvider
        if (meetingData.googleEventId) updateData.googleEventId = meetingData.googleEventId
        if (meetingData.googleMeetId) updateData.googleMeetId = meetingData.googleMeetId
        if (meetingData.googleMeetSpaceName) updateData.googleMeetSpaceName = meetingData.googleMeetSpaceName
        if (meetingData.googleOrganizerEmail) updateData.googleOrganizerEmail = meetingData.googleOrganizerEmail
        if (meetingData.zoomMeetingId) updateData.zoomMeetingId = meetingData.zoomMeetingId
        if (meetingData.zoomMeetingPassword) updateData.zoomMeetingPassword = meetingData.zoomMeetingPassword
        if (meetingData.zohoMeetingId) updateData.zohoMeetingId = meetingData.zohoMeetingId
      }

      if (meetingData.autoGenError) {
        providerWarnings.push({ provider: requestedProvider === 'zoom' ? 'zoom' : requestedProvider === 'zoho' ? 'zoho' : 'google', message: meetingData.autoGenError })
      }
    }

    // Build transaction operations
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ops: any[] = []

    if (existingSession.sessionType === 'review') {
      // Validate that mentor and learner exist in admin's organization if updated
      const mentorIdToVal = updateData.mentorId || existingSession.mentorId
      const learnerIdToVal = updateData.learnerId || existingSession.learnerId

      if (updateData.mentorId || updateData.learnerId) {
        const userWhere: Record<string, any> = {
          id: { in: [mentorIdToVal, learnerIdToVal] },
        }
        if (session.user.role !== 'super_admin' && session.user.organizationId) {
          userWhere.organizationId = session.user.organizationId
        }
        const users = await prisma.user.findMany({
          where: userWhere,
          select: { id: true, role: true, email: true, name: true },
        })
        if (users.length !== 2) {
          return errorResponse('Selected mentor or learner not found or not in your organization')
        }
        const mentorUser = users.find((u) => u.role === 'mentor')
        const learnerUser = users.find((u) => u.role === 'learner')
        if (!mentorUser || !learnerUser) {
          return errorResponse('Selected mentor or learner role is invalid')
        }
      }
    } else {
      // Update cohort associations if provided
      if (cohortIds && Array.isArray(cohortIds) && cohortIds.length > 0) {
        // Verify all new cohorts exist
        const newCohorts = await prisma.cohort.findMany({
          where: { id: { in: cohortIds } },
          select: { id: true, organizationId: true, mentorId: true },
        })
        if (newCohorts.length !== cohortIds.length) {
          return errorResponse('One or more cohorts not found')
        }

        // Delete old, create new
        ops.push(
          prisma.sessionCohort.deleteMany({ where: { sessionId: id } })
        )
        ops.push(
          ...cohortIds.map((cId: string) =>
            prisma.sessionCohort.create({
              data: { sessionId: id, cohortId: cId },
            })
          )
        )

        // Update legacy cohortId
        updateData.cohortId = cohortIds[0]
      }

      // Update invitees if provided
      if (invitees && Array.isArray(invitees)) {
        ops.push(
          prisma.sessionInvitee.deleteMany({ where: { sessionId: id } })
        )
        if (invitees.length > 0) {
          ops.push(
            ...invitees.map((inv: { email: string; name?: string }) =>
              prisma.sessionInvitee.create({
                data: {
                  sessionId: id,
                  email: inv.email,
                  name: inv.name || null,
                },
              })
            )
          )
        }
      }
    }

    // Determine whether schedule-sensitive fields actually changed.
    // BT-256 follow-up: provider-sync is now best-effort — the LMS edit is
    // the source of truth. If the external provider (Google/Zoom/Zoho) can't
    // be reached or rejects the update, we still commit the DB change and
    // return a warning so the admin can fix the external meeting manually.
    const newScheduledAt =
      updateData.scheduledAt instanceof Date ? updateData.scheduledAt : null
    const newDuration =
      typeof updateData.duration === 'number' ? updateData.duration : null
    const newTitle =
      typeof updateData.title === 'string' ? updateData.title : null

    const timeChanged =
      newScheduledAt !== null &&
      newScheduledAt.getTime() !== existingSession.scheduledAt.getTime()
    const durationChanged =
      newDuration !== null && newDuration !== existingSession.duration
    const titleChanged =
      newTitle !== null && newTitle !== existingSession.title
    const providerUpdateNeeded = (timeChanged || durationChanged || titleChanged) && !meetingData.meetingLink



    if (providerUpdateNeeded) {
      // Re-read provider IDs from the existing session (the earlier query
      // didn't include them; do a tight follow-up read so we don't have to
      // change the original include shape).
      const providerInfo = await prisma.liveSession.findUnique({
        where: { id },
        select: {
          meetingProvider: true,
          googleEventId: true,
          googleOrganizerEmail: true,
          zoomMeetingId: true,
          zohoMeetingId: true,
        },
      })

      if (providerInfo) {
        const providerPayload: any = {
          ...(newTitle ? { topic: newTitle, title: newTitle } : {}),
          ...(newScheduledAt ? { startTime: newScheduledAt } : {}),
          ...(newDuration !== null ? { durationMinutes: newDuration } : {}),
        }

        if (existingSession.sessionType === 'review' && providerInfo.meetingProvider === 'google_meet') {
          const mentorIdToVal = updateData.mentorId || existingSession.mentorId
          const learnerIdToVal = updateData.learnerId || existingSession.learnerId

          const mentor = await prisma.user.findUnique({
            where: { id: mentorIdToVal },
            select: { name: true, email: true },
          })
          const learner = await prisma.user.findUnique({
            where: { id: learnerIdToVal },
            select: { name: true, email: true },
          })

          if (mentor && learner) {
            providerPayload.attendees = [
              {
                email: mentor.email,
                displayName: mentor.name,
                role: 'organizer' as const,
              },
              {
                email: learner.email,
                displayName: learner.name,
                role: 'attendee' as const,
              }
            ]
            providerPayload.sendNotifications = true
          }
        }

        // Find an organization id to pass to Zoho (per-org integration).
        // Prefer the user's org; fall back to the session's cohort org.
        const orgIdForProvider =
          session.user.organizationId ||
          existingSession.cohort?.organizationId ||
          existingSession.sessionCohorts[0]?.cohort.organizationId ||
          null

        // Gate on `meetingProvider` (the discriminator), NOT "any ID is
        // present". Sessions can carry stale provider IDs from earlier
        // attempts; calling the wrong provider would 404 and confuse the
        // user with a misleading warning. The discriminator is the source
        // of truth.
        const providerUpdates: { name: ProviderName; promise: Promise<unknown> }[] = []

        if (
          providerInfo.meetingProvider === 'google_meet' &&
          providerInfo.googleEventId &&
          providerInfo.googleOrganizerEmail
        ) {
          providerUpdates.push({
            name: 'google',
            promise: updateGoogleMeetEvent(
              providerInfo.googleEventId,
              providerInfo.googleOrganizerEmail,
              providerPayload
            ),
          })
        }

        if (
          providerInfo.meetingProvider === 'zoom' &&
          providerInfo.zoomMeetingId
        ) {
          providerUpdates.push({
            name: 'zoom',
            promise: updateZoomMeeting(providerInfo.zoomMeetingId, providerPayload),
          })
        }

        if (
          providerInfo.meetingProvider === 'zoho' &&
          providerInfo.zohoMeetingId &&
          orgIdForProvider
        ) {
          providerUpdates.push({
            name: 'zoho',
            promise: updateZohoMeeting(
              providerInfo.zohoMeetingId,
              orgIdForProvider,
              providerPayload
            ),
          })
        }

        if (providerUpdates.length > 0) {
          const results = await Promise.allSettled(
            providerUpdates.map((p) => p.promise)
          )
          for (let i = 0; i < results.length; i++) {
            const r = results[i]
            const name = providerUpdates[i].name
            if (r.status === 'rejected') {
              console.error(`[Session PATCH] Provider update failed (${name}):`, r.reason)
              const reasonText =
                r.reason instanceof Error
                  ? r.reason.message
                  : typeof r.reason === 'string'
                  ? r.reason
                  : 'Unknown error'
              providerWarnings.push({ provider: name, message: reasonText })
            }
          }
        }
      }
    }

    // Run updates in a transaction
    const [liveSession] = await prisma.$transaction([
      prisma.liveSession.update({
        where: { id },
        data: updateData,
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
          mentor: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
          learner: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
      }),
      ...ops,
    ])

    if (statusChanged && liveSession.sessionType === 'review') {
      const learnerId = liveSession.learnerId
      const mentorId = liveSession.mentorId
      const statusValue = liveSession.status

      // Date + time label in IST (Asia/Kolkata) — this is a learner-facing
      // message so the local timezone reads better than UTC. Falls back to
      // the user's runtime locale if Intl doesn't recognise the timezone.
      const sessionWhen = new Date(liveSession.scheduledAt).toLocaleString('en-IN', {
        weekday: 'short', day: 'numeric', month: 'short',
        hour: '2-digit', minute: '2-digit', hour12: true,
        timeZone: 'Asia/Kolkata',
      })

      // Pull the mentor's name so the notification reads
      // "Your review session with <mentor>..." instead of a placeholder title.
      const mentor = mentorId
        ? await prisma.user.findUnique({
            where: { id: mentorId },
            select: { name: true },
          })
        : null
      const mentorName = mentor?.name || 'your mentor'
      const sessionTitleForEmail = `Review session with ${mentorName}`

      let inAppTitle = ''
      let inAppMsg = ''
      let emailStatus: 'approved' | 'rejected' | 'postponed' | null = null

      if (statusValue === 'scheduled') {
        inAppTitle = 'Review Session Approved'
        inAppMsg = `Your review session with ${mentorName} on ${sessionWhen} has been approved.`
        emailStatus = 'approved'
      } else if (statusValue === 'rejected') {
        inAppTitle = 'Review Session Rejected'
        inAppMsg = `Your review session request with ${mentorName} for ${sessionWhen} was rejected.${
          liveSession.statusNote ? ` Reason: ${liveSession.statusNote}` : ''
        }`
        emailStatus = 'rejected'
      } else if (statusValue === 'postponed') {
        inAppTitle = 'Review Session Postponed'
        inAppMsg = `Your review session with ${mentorName} has been moved to ${sessionWhen}.${
          liveSession.statusNote ? ` Note: ${liveSession.statusNote}` : ''
        }`
        emailStatus = 'postponed'
      }

      if (learnerId && inAppTitle) {
        createNotification({
          userId: learnerId,
          type: NOTIFICATION_TYPES.SESSION_UPDATED,
          title: inAppTitle,
          message: inAppMsg,
          metadata: { sessionId: liveSession.id },
        }).catch((err: unknown) =>
          console.error('Failed to send review session status in-app notification:', err)
        )
      }

      if (learnerId && emailStatus) {
        ;(async () => {
          try {
            const org = session.user.organizationId
              ? await prisma.organization.findUnique({
                  where: { id: session.user.organizationId },
                  select: { name: true },
                })
              : null
            const organizationName = org?.name || 'Your Organization'

            const learner = await prisma.user.findUnique({
              where: { id: learnerId },
              select: { name: true, email: true },
            })

            if (learner) {
              // Match the learner-page tab param so the deep link lands on the
              // review tab, not the default Live tab.
              const sessionsUrl = `${(process.env.NEXTAUTH_URL || '').replace(/\/$/, '')}/learner/sessions?tab=review`
              await sendReviewSessionStatusEmail({
                learnerName: learner.name,
                learnerEmail: learner.email,
                sessionTitle: sessionTitleForEmail,
                scheduledAt: liveSession.scheduledAt,
                durationMinutes: liveSession.duration,
                status: emailStatus,
                statusNote: liveSession.statusNote || undefined,
                meetingLink: liveSession.meetingLink || undefined,
                meetingProvider: liveSession.meetingProvider || undefined,
                organizationName,
                sessionsUrl,
              }).catch((err: unknown) =>
                console.error(`Failed to send status update email to learner ${learner.email}:`, err)
              )
            }
          } catch (err: unknown) {
            console.error('Failed to send review session status email:', err)
          }
        })()
      }
    }

    // Notify learners only if schedule-sensitive fields actually changed
    // (fire-and-forget). Reuses the upstream timeChanged/durationChanged
    // booleans we already computed for the provider-update step.
    const scheduleChanged = timeChanged || durationChanged

    if (scheduleChanged) {
      const sessionDateLabel = liveSession.scheduledAt.toLocaleDateString('en-US', {
        weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
      })

      if (liveSession.sessionType === 'review') {
        const mentorId = liveSession.mentorId
        const learnerId = liveSession.learnerId

        // In-app notifications
        const notificationPromises = []
        if (mentorId) {
          notificationPromises.push(
            createNotification({
              userId: mentorId,
              type: NOTIFICATION_TYPES.SESSION_UPDATED,
              title: 'Review Session Rescheduled',
              message: `"${liveSession.title}" has been rescheduled to ${sessionDateLabel}.`,
              metadata: { sessionId: liveSession.id },
            })
          )
        }
        if (learnerId) {
          notificationPromises.push(
            createNotification({
              userId: learnerId,
              type: NOTIFICATION_TYPES.SESSION_UPDATED,
              title: 'Review Session Rescheduled',
              message: `"${liveSession.title}" has been rescheduled to ${sessionDateLabel}.`,
              metadata: { sessionId: liveSession.id },
            })
          )
        }
        if (notificationPromises.length > 0) {
          Promise.allSettled(notificationPromises).catch((err) =>
            console.error('Failed to send review session update in-app notifications:', err)
          )
        }

        // Email notifications
        ;(async () => {
          try {
            const org = session.user.organizationId
              ? await prisma.organization.findUnique({
                  where: { id: session.user.organizationId },
                  select: { name: true },
                })
              : null
            const organizationName = org?.name || 'Your Organization'

            const mentor = liveSession.mentorId
              ? await prisma.user.findUnique({ where: { id: liveSession.mentorId }, select: { name: true, email: true } })
              : null
            const learner = liveSession.learnerId
              ? await prisma.user.findUnique({ where: { id: liveSession.learnerId }, select: { name: true, email: true } })
              : null

            const sessionsUrl = `${(process.env.NEXTAUTH_URL || '').replace(/\/$/, '')}`

            if (learner) {
              await sendSessionUpdateEmail({
                learnerName: learner.name,
                learnerEmail: learner.email,
                sessionTitle: liveSession.title,
                scheduledAt: liveSession.scheduledAt,
                durationMinutes: liveSession.duration,
                cohortNames: ['Review Session'],
                organizationName,
                sessionsUrl: `${sessionsUrl}/learner/sessions?sessionType=review`,
              }).catch((err) =>
                console.error(`Failed to send session update email to learner ${learner.email}:`, err)
              )
            }

            if (mentor) {
              await sendSessionUpdateEmail({
                learnerName: mentor.name,
                learnerEmail: mentor.email,
                sessionTitle: liveSession.title,
                scheduledAt: liveSession.scheduledAt,
                durationMinutes: liveSession.duration,
                cohortNames: ['Review Session'],
                organizationName,
                sessionsUrl: `${sessionsUrl}/mentor/sessions?sessionType=review`,
              }).catch((err) =>
                console.error(`Failed to send session update email to mentor ${mentor.email}:`, err)
              )
            }
          } catch (err) {
            console.error('Failed to send review session update notification emails:', err)
          }
        })()
      } else {
        const updatedCohortIds = liveSession.sessionCohorts.map((sc: { cohort: { id: string } }) => sc.cohort.id)
        const cohortNames = liveSession.sessionCohorts.map((sc: { cohort: { name: string } }) => sc.cohort.name)

        // In-app notifications (fire-and-forget)
        Promise.allSettled(
          updatedCohortIds.map((cId: string) =>
            notifyCohortLearners(
              cId,
              NOTIFICATION_TYPES.SESSION_UPDATED,
              'Session Rescheduled',
              `"${liveSession.title}" has been rescheduled to ${sessionDateLabel}.`,
              { sessionId: liveSession.id }
            )
          )
        ).catch((err) => console.error('Failed to send session update in-app notifications:', err))

        // Email notifications (fire-and-forget)
        ;(async () => {
          try {
            const org = session.user.organizationId
              ? await prisma.organization.findUnique({
                  where: { id: session.user.organizationId },
                  select: { name: true },
                })
              : null
            const organizationName = org?.name || 'Your Organization'

            const enrollments = await prisma.cohortLearner.findMany({
              where: { cohortId: { in: updatedCohortIds } },
              include: { learner: { select: { name: true, email: true } } },
            })

            // Deduplicate by email (learner may be in multiple cohorts)
            const seen = new Set<string>()
            const uniqueLearners = enrollments
              .map((e) => e.learner)
              .filter((l) => {
                if (seen.has(l.email)) return false
                seen.add(l.email)
                return true
              })

            const sessionsUrl = `${(process.env.NEXTAUTH_URL || '').replace(/\/$/, '')}/learner/sessions`
            await Promise.allSettled(
              uniqueLearners.map((learner) =>
                sendSessionUpdateEmail({
                  learnerName: learner.name,
                  learnerEmail: learner.email,
                  sessionTitle: liveSession.title,
                  scheduledAt: liveSession.scheduledAt,
                  durationMinutes: liveSession.duration,
                  cohortNames,
                  organizationName,
                  sessionsUrl,
                }).catch((err) =>
                  console.error(`Failed to send session update email to ${learner.email}:`, err)
                )
              )
            )
          } catch (err) {
            console.error('Failed to send session update notification emails:', err)
          }
        })()
      }
    }

    // Attach provider warnings (if any) alongside the session so the UI can
    // surface a toast. Best-effort sync per BT-256 follow-up — the LMS time
    // edit always succeeds; admins are warned about external sync failures.
    const responseBody =
      providerWarnings.length > 0
        ? { ...liveSession, _warnings: providerWarnings }
        : liveSession

    return successResponse(responseBody)
  })
}

// DELETE /api/sessions/[id] - Delete session
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor', 'super_admin'])
    const { id } = await params

    const existingSession = await prisma.liveSession.findUnique({
      where: { id },
      include: {
        cohort: {
          select: { organizationId: true, mentorId: true },
        },
        sessionCohorts: {
          include: {
            cohort: {
              select: { organizationId: true, mentorId: true },
            },
          },
        },
      },
    })

    if (!existingSession) {
      return notFoundResponse('Session')
    }

    // Check access
    if (session.user.role !== 'super_admin') {
      const orgId = session.user.organizationId

      if (existingSession.sessionType === 'review') {
        if (existingSession.organizationId !== orgId) {
          return notFoundResponse('Session')
        }
        if (session.user.role !== 'admin') {
          return errorResponse('Only admins can delete review sessions', 403)
        }
      } else {
        const hasAccess =
          existingSession.cohort?.organizationId === orgId ||
          existingSession.sessionCohorts.some((sc) => sc.cohort.organizationId === orgId)

        if (!hasAccess) {
          return notFoundResponse('Session')
        }

        if (session.user.role === 'mentor') {
          const isMentor =
            existingSession.cohort?.mentorId === session.user.id ||
            existingSession.sessionCohorts.some((sc) => sc.cohort.mentorId === session.user.id)
          if (!isMentor) {
            return notFoundResponse('Session')
          }
        }
      }
    }

    // Clean up Zoom or Zoho meeting if one was auto-created
    if (existingSession.zoomMeetingId) {
      await deleteZoomMeeting(existingSession.zoomMeetingId)
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const zohoId = (existingSession as any).zohoMeetingId
    if (zohoId && session.user.organizationId) {
      await deleteZohoMeeting(zohoId, session.user.organizationId)
    }

    await prisma.liveSession.delete({
      where: { id },
    })

    return successResponse({ message: 'Session deleted successfully' })
  })
}
