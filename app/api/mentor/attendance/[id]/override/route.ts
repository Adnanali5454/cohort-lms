import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
  notFoundResponse,
  forbiddenResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'
import { createNotification, NOTIFICATION_TYPES } from '@/app/lib/notifications'
import { recomputeStatsForSession } from '@/app/lib/attendance-stats'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const { id } = await params // This is the session ID
    const body = await request.json()

    const { learnerId, attended, reason, duration } = body

    if (!learnerId) {
      return errorResponse('Learner ID is required')
    }

    if (attended === undefined) {
      return errorResponse('Attended status is required')
    }

    if (!reason) {
      return errorResponse('Reason for override is required')
    }

    // Validate duration if provided
    if (duration !== undefined && duration !== null) {
      if (typeof duration !== 'number' || duration < 0) {
        return errorResponse('Duration must be a positive number (in minutes)')
      }
    }

    // Get the live session, including every cohort attached to it (legacy
    // cohortId AND the multi-cohort SessionCohort junction). Keying only off the
    // legacy cohortId made overrides impossible for secondary-cohort sessions.
    const liveSession = await prisma.liveSession.findUnique({
      where: { id },
      include: {
        cohort: {
          select: { id: true, mentorId: true, organizationId: true },
        },
        sessionCohorts: {
          include: {
            cohort: { select: { id: true, mentorId: true, organizationId: true } },
          },
        },
      },
    })

    if (!liveSession) {
      return notFoundResponse('Session')
    }

    // Collect all cohorts attached to this session (deduped)
    const sessionCohortList = [
      ...(liveSession.cohort ? [liveSession.cohort] : []),
      ...liveSession.sessionCohorts.map((sc) => sc.cohort),
    ]
    const sessionCohortIdList = Array.from(new Set(sessionCohortList.map((c) => c.id)))
    const organizationId = sessionCohortList[0]?.organizationId || ''

    // Authorization: admins always; a mentor must own at least one of the
    // session's cohorts.
    const isMentorOfSession = sessionCohortList.some((c) => c.mentorId === session.user.id)
    if (session.user.role !== 'admin' && !isMentorOfSession) {
      return forbiddenResponse('You are not assigned to this cohort')
    }

    // Learner must be enrolled in at least one of the session's cohorts
    const enrollment = sessionCohortIdList.length > 0
      ? await prisma.cohortLearner.findFirst({
          where: { learnerId, cohortId: { in: sessionCohortIdList } },
        })
      : null

    if (!enrollment) {
      return errorResponse('Learner is not enrolled in this cohort')
    }

    // Get existing attendance record
    const existingRecord = await prisma.attendanceRecord.findUnique({
      where: {
        sessionId_learnerId: {
          sessionId: id,
          learnerId,
        },
      },
    })

    let attendanceRecord
    let wasAttending = !!existingRecord

    if (attended) {
      // Mark as attended
      if (existingRecord) {
        // Update existing record
        const updateData: any = {
          isOverridden: true,
          overrideReason: reason,
          overriddenBy: session.user.id,
          overriddenAt: new Date(),
        }

        // Update duration if provided
        if (duration !== undefined && duration !== null) {
          updateData.duration = duration
        }

        attendanceRecord = await prisma.attendanceRecord.update({
          where: { id: existingRecord.id },
          data: updateData,
        })
      } else {
        // Create new attendance record
        attendanceRecord = await prisma.attendanceRecord.create({
          data: {
            sessionId: id,
            learnerId,
            joinedAt: liveSession.scheduledAt,
            duration: duration !== undefined && duration !== null ? duration : liveSession.duration,
            isOverridden: true,
            overrideReason: reason,
            overriddenBy: session.user.id,
            overriddenAt: new Date(),
          },
        })
      }
    } else {
      // Mark as not attended
      if (existingRecord) {
        await prisma.attendanceRecord.delete({
          where: { id: existingRecord.id },
        })
      }
      attendanceRecord = null
    }

    // Refresh attendeeCount + cohort attendanceRate from source-of-truth records.
    await recomputeStatsForSession(id)

    // Log audit
    const auditMetadata: any = {
      sessionId: id,
      learnerId,
      attended,
      reason,
      previousStatus: wasAttending ? 'present' : 'absent',
    }

    if (duration !== undefined && duration !== null) {
      auditMetadata.duration = duration
      auditMetadata.previousDuration = existingRecord?.duration || null
    }

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.ATTENDANCE_OVERRIDE,
      entityType: ENTITY_TYPES.ATTENDANCE,
      entityId: attendanceRecord?.id || id,
      description: `Override attendance for session "${liveSession.title}" - ${attended ? 'Marked present' : 'Marked absent'}${duration !== undefined && duration !== null ? ` (Duration: ${duration} min)` : ''}`,
      metadata: auditMetadata,
    })

    // Notify learner
    const notificationMessage = attended
      ? `Your attendance for "${liveSession.title}" has been updated to present${duration !== undefined && duration !== null ? ` (${duration} minutes)` : ''}. Reason: ${reason}`
      : `Your attendance for "${liveSession.title}" has been updated to absent. Reason: ${reason}`

    await createNotification({
      userId: learnerId,
      type: NOTIFICATION_TYPES.ATTENDANCE_UPDATED,
      title: 'Attendance Updated',
      message: notificationMessage,
      metadata: {
        sessionId: id,
        attended,
        reason,
        duration: duration !== undefined && duration !== null ? duration : undefined,
      },
    })

    return successResponse({
      sessionId: id,
      learnerId,
      attended,
      reason,
      duration: duration !== undefined && duration !== null ? duration : attendanceRecord?.duration,
      overriddenAt: new Date(),
      overriddenBy: session.user.id,
    })
  })
}
