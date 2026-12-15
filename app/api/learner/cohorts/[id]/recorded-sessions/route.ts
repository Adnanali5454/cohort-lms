import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  forbiddenResponse,
} from '@/app/lib/api-utils'
import { sessionInCohorts } from '@/app/lib/attendance'

// GET /api/learner/cohorts/[id]/recorded-sessions
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['learner'])
    const userId = session.user.id
    const { id: cohortId } = await params

    // Verify learner is enrolled in this cohort
    const enrollment = await prisma.cohortLearner.findUnique({
      where: { cohortId_learnerId: { cohortId, learnerId: userId } },
    })

    if (!enrollment) {
      return forbiddenResponse('You are not enrolled in this cohort')
    }

    const [cohort, uploaded, meetSessions] = await Promise.all([
      prisma.cohort.findUnique({
        where: { id: cohortId },
        select: { course: { select: { id: true, title: true } } },
      }),
      // Manually-uploaded recordings (RecordedSession)
      prisma.recordedSession.findMany({
        where: { cohortId },
        select: {
          id: true,
          title: true,
          description: true,
          videoUrl: true,
          duration: true,
          createdAt: true,
          uploadedBy: { select: { id: true, name: true, avatarUrl: true } },
          course: { select: { id: true, title: true } },
        },
        orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      }),
      // Auto-fetched Google Meet recordings — surfaced whenever a recording
      // exists, regardless of the session's status.
      prisma.liveSession.findMany({
        where: {
          recordingUrl: { not: null },
          ...sessionInCohorts([cohortId]),
        },
        select: {
          id: true,
          title: true,
          description: true,
          recordingUrl: true,
          duration: true,
          scheduledAt: true,
          mentor: { select: { id: true, name: true } },
        },
        orderBy: { scheduledAt: 'desc' },
      }),
    ])

    const course = cohort?.course ?? { id: '', title: '' }

    const meetRecordings = meetSessions.map((s) => ({
      id: `live-${s.id}`,
      title: s.title,
      description: s.description,
      videoUrl: s.recordingUrl,
      duration: s.duration ? `${s.duration} min` : null,
      createdAt: s.scheduledAt,
      uploadedBy: { id: s.mentor?.id ?? '', name: s.mentor?.name ?? 'Session recording' },
      course,
      // Meet recordings are Google Drive links → open in a new tab, not the
      // inline <video> player.
      source: 'meet' as const,
    }))

    const uploadedRecordings = uploaded.map((r) => ({ ...r, source: 'upload' as const }))

    // Newest Meet recordings first, then the curated uploads.
    return successResponse([...meetRecordings, ...uploadedRecordings])
  })
}
