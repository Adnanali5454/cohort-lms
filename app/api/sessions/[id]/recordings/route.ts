import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  requireAuth,
  withApiHandler,
} from '@/app/lib/api-utils'
import { getSessionRecordings, isGoogleMeetConfigured } from '@/app/lib/google-meet'

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * GET /api/sessions/[id]/recordings
 * Fetch recordings for a session from Google Drive
 *
 * This endpoint:
 * 1. Checks if the session has a Google Meet link
 * 2. Searches Google Drive for recordings
 * 3. Caches the recording metadata in the database
 * 4. Returns the recordings to the client
 */
export async function GET(request: NextRequest, context: RouteContext) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const { id: sessionId } = await context.params

    // Fetch the session
    const liveSession = await prisma.liveSession.findUnique({
      where: { id: sessionId },
      include: {
        cohort: {
          select: {
            id: true,
            name: true,
            organizationId: true,
            mentorId: true,
          },
        },
        sessionCohorts: {
          include: {
            cohort: {
              select: {
                id: true,
                organizationId: true,
                mentorId: true,
              },
            },
          },
        },
      },
    })

    if (!liveSession) {
      return notFoundResponse('Session')
    }

    // Verify access: user must be part of the organization or be the mentor
    const hasAccess =
      session.user.role === 'super_admin' ||
      (liveSession.cohort &&
        (liveSession.cohort.organizationId === session.user.organizationId ||
          liveSession.cohort.mentorId === session.user.id)) ||
      liveSession.sessionCohorts.some(
        (sc) =>
          sc.cohort.organizationId === session.user.organizationId ||
          sc.cohort.mentorId === session.user.id
      )

    if (!hasAccess) {
      return notFoundResponse('Session')
    }

    // Check if learner is enrolled (for learner role)
    if (session.user.role === 'learner') {
      const cohortIds = liveSession.sessionCohorts.map((sc) => sc.cohort.id)
      if (liveSession.cohortId) cohortIds.push(liveSession.cohortId)

      const enrollment = await prisma.cohortLearner.findFirst({
        where: {
          learnerId: session.user.id,
          cohortId: { in: cohortIds },
        },
      })

      if (!enrollment) {
        return notFoundResponse('Session')
      }
    }

    // If recordings were already fetched recently (within 1 hour), return cached data
    const ONE_HOUR = 60 * 60 * 1000
    if (
      liveSession.recordingsFetched &&
      liveSession.recordingsFetchedAt &&
      Date.now() - liveSession.recordingsFetchedAt.getTime() < ONE_HOUR
    ) {
      return successResponse({
        recordings: (liveSession.recordingMetadata as { recordings?: unknown[] })?.recordings || [],
        cached: true,
        fetchedAt: liveSession.recordingsFetchedAt,
      })
    }

    // Check if Google Meet integration is configured
    if (!isGoogleMeetConfigured()) {
      return successResponse({
        recordings: [],
        message: 'Google Meet integration not configured',
      })
    }

    // Check if the session has Google Meet data
    if (!liveSession.googleEventId || !liveSession.googleOrganizerEmail) {
      return successResponse({
        recordings: [],
        message: 'This session was not created with Google Meet integration',
      })
    }

    // Session must be completed or in progress to have recordings
    if (liveSession.status === 'scheduled' || liveSession.status === 'cancelled') {
      return successResponse({
        recordings: [],
        message: 'Recordings are only available for completed sessions',
      })
    }

    try {
      // Fetch recordings from Google Drive
      const recordings = await getSessionRecordings(
        liveSession.googleOrganizerEmail,
        liveSession.title,
        liveSession.scheduledAt
      )

      // Update the session with recording metadata
      await prisma.liveSession.update({
        where: { id: sessionId },
        data: {
          recordingMetadata: { recordings: recordings as any },
          recordingsFetched: true,
          recordingsFetchedAt: new Date(),
          // Update recordingUrl to the first recording if available
          ...(recordings.length > 0 && { recordingUrl: recordings[0].url }),
        },
      })

      return successResponse({
        recordings,
        cached: false,
        fetchedAt: new Date(),
      })
    } catch (error) {
      console.error('Error fetching session recordings:', error)
      return errorResponse(
        `Failed to fetch recordings: ${error instanceof Error ? error.message : 'Unknown error'}`,
        500
      )
    }
  })
}

/**
 * POST /api/sessions/[id]/recordings/refresh
 * Force refresh recordings from Google Drive (bypass cache)
 */
export async function POST(request: NextRequest, context: RouteContext) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const { id: sessionId } = await context.params

    // Only admins and mentors can force refresh
    if (!['admin', 'mentor', 'super_admin'].includes(session.user.role)) {
      return errorResponse('Only admins and mentors can refresh recordings', 403)
    }

    // Fetch the session
    const liveSession = await prisma.liveSession.findUnique({
      where: { id: sessionId },
    })

    if (!liveSession) {
      return notFoundResponse('Session')
    }

    if (!liveSession.googleEventId || !liveSession.googleOrganizerEmail) {
      return errorResponse('This session was not created with Google Meet integration')
    }

    if (!isGoogleMeetConfigured()) {
      return errorResponse('Google Meet integration not configured')
    }

    try {
      // Fetch recordings from Google Drive
      const recordings = await getSessionRecordings(
        liveSession.googleOrganizerEmail,
        liveSession.title,
        liveSession.scheduledAt
      )

      // Update the session with recording metadata
      await prisma.liveSession.update({
        where: { id: sessionId },
        data: {
          recordingMetadata: { recordings: recordings as any },
          recordingsFetched: true,
          recordingsFetchedAt: new Date(),
          ...(recordings.length > 0 && { recordingUrl: recordings[0].url }),
        },
      })

      return successResponse({
        recordings,
        refreshed: true,
        fetchedAt: new Date(),
      })
    } catch (error) {
      console.error('Error refreshing session recordings:', error)
      return errorResponse(
        `Failed to refresh recordings: ${error instanceof Error ? error.message : 'Unknown error'}`,
        500
      )
    }
  })
}
