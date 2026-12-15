import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'
import {
  sessionInCohorts,
  sessionCohortIds,
  attendancePercentage,
} from '@/app/lib/attendance'
import { recomputeStatsForSession } from '@/app/lib/attendance-stats'

// GET /api/learner/attendance - Get attendance records
export async function GET(request: Request) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(request.url)
    const cohortId = searchParams.get('cohortId')

    // Get enrolled cohort IDs
    const enrollments = await prisma.cohortLearner.findMany({
      where: {
        learnerId: userId,
        ...(cohortId ? { cohortId } : {}),
      },
      select: { cohortId: true },
    })

    const cohortIds = enrollments.map(e => e.cohortId)

    if (cohortIds.length === 0) {
      return NextResponse.json({
        attendance: [],
        summary: { overall: 0 },
      })
    }

    // Get all sessions for enrolled cohorts — match via legacy cohortId OR the
    // multi-cohort SessionCohort junction (secondary-cohort sessions would
    // otherwise be invisible to the learner).
    const sessions = await prisma.liveSession.findMany({
      where: {
        status: { in: ['completed', 'in_progress'] },
        ...sessionInCohorts(cohortIds),
      },
      include: {
        cohort: {
          include: {
            course: { select: { title: true } },
          },
        },
        sessionCohorts: {
          select: { cohortId: true, cohort: { select: { name: true } } },
        },
        attendance: {
          where: { learnerId: userId },
        },
      },
      orderBy: { scheduledAt: 'desc' },
    })

    // Build attendance records
    const attendanceRecords = sessions.map(s => {
      const record = s.attendance[0]
      return {
        sessionId: s.id,
        sessionTitle: s.title,
        scheduledAt: s.scheduledAt.toISOString(),
        duration: s.duration,
        status: s.status,
        cohort: {
          id: s.cohort?.id || s.cohortId || '',
          name: s.cohort?.name || '',
          courseName: s.cohort?.course?.title || '',
        },
        attendance: record ? {
          attended: true,
          joinedAt: record.joinedAt.toISOString(),
          leftAt: record.leftAt?.toISOString(),
          durationAttended: record.duration,
        } : {
          attended: false,
        },
      }
    })

    // Calculate summary stats
    const completedSessions = sessions.filter(s => s.status === 'completed')
    const attendedSessions = completedSessions.filter(s => s.attendance.length > 0)

    const overallPercentage = attendancePercentage(attendedSessions.length, completedSessions.length)

    // Group by cohort — attribute each held session to every enrolled cohort it
    // belongs to (via legacy cohortId + junction), not just the legacy cohortId.
    const enrolledSet = new Set(cohortIds)
    const cohortNameById = new Map<string, string>()
    sessions.forEach(s => {
      if (s.cohort?.id) cohortNameById.set(s.cohort.id, s.cohort.name)
      for (const sc of s.sessionCohorts ?? []) cohortNameById.set(sc.cohortId, sc.cohort?.name || '')
    })
    const byCohort = new Map<string, { attended: number; total: number; name: string }>()
    sessions.forEach(s => {
      if (s.status !== 'completed') return
      const attended = s.attendance.length > 0
      for (const cid of sessionCohortIds(s)) {
        if (!enrolledSet.has(cid)) continue
        const current = byCohort.get(cid) || { attended: 0, total: 0, name: cohortNameById.get(cid) || '' }
        current.total++
        if (attended) current.attended++
        byCohort.set(cid, current)
      }
    })

    const cohortSummary = Array.from(byCohort.entries()).map(([id, stats]) => ({
      cohortId: id,
      cohortName: stats.name,
      attended: stats.attended,
      total: stats.total,
      percentage: attendancePercentage(stats.attended, stats.total),
    }))

    return NextResponse.json({
      attendance: attendanceRecords,
      summary: {
        overall: overallPercentage,
        totalSessions: completedSessions.length,
        attendedSessions: attendedSessions.length,
        byCohort: cohortSummary,
      },
    })
  } catch (error) {
    console.error('Learner attendance error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch attendance' },
      { status: 500 }
    )
  }
}

// POST /api/learner/attendance - Record attendance when learner joins a session
export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['learner'])
    const body = await request.json()
    const { sessionId } = body

    if (!sessionId) return errorResponse('sessionId is required')

    const learnerId = session.user.id

    // Verify the session exists
    const liveSession = await prisma.liveSession.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        status: true,
        cohortId: true,
        learnerId: true,
        sessionCohorts: { select: { cohortId: true } },
      },
    })

    if (!liveSession) return errorResponse('Session not found', 404)

    // Only record attendance for scheduled or in_progress sessions
    if (!['scheduled', 'in_progress'].includes(liveSession.status)) {
      return errorResponse('Cannot record attendance for a completed or cancelled session')
    }

    // Authorization: only a learner who belongs to the session may mark
    // attendance. Without this, anyone could POST any sessionId and inflate
    // attendeeCount / pollute attendance for cohorts they are not in.
    const sessionCohortIdList = sessionCohortIds(liveSession)
    if (sessionCohortIdList.length > 0) {
      const enrolled = await prisma.cohortLearner.findFirst({
        where: { learnerId, cohortId: { in: sessionCohortIdList } },
        select: { id: true },
      })
      if (!enrolled) {
        return errorResponse('You are not enrolled in this session’s cohort', 403)
      }
    } else if (liveSession.learnerId && liveSession.learnerId !== learnerId) {
      // 1:1 / review session that belongs to a specific learner
      return errorResponse('This session does not belong to you', 403)
    }

    // Upsert: only create if record doesn't already exist
    const existing = await prisma.attendanceRecord.findUnique({
      where: { sessionId_learnerId: { sessionId, learnerId } },
    })

    if (!existing) {
      await prisma.attendanceRecord.create({
        data: { sessionId, learnerId },
      })
      // Recompute attendeeCount + cohort attendanceRate from source-of-truth
      // records (drift-proof) instead of a blind increment.
      await recomputeStatsForSession(sessionId)
    }

    return successResponse({ recorded: !existing, alreadyRecorded: !!existing })
  })
}
