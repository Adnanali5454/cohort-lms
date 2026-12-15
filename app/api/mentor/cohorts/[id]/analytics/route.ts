import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  notFoundResponse,
  forbiddenResponse,
} from '@/app/lib/api-utils'
import { sessionInCohorts, attendancePercentage } from '@/app/lib/attendance'

// GET /api/mentor/cohorts/[id]/analytics - Get comprehensive cohort analytics with matrices
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const { id } = await params

    // Fetch cohort with all related data for detailed analytics
    const cohort = await prisma.cohort.findUnique({
      where: { id },
      include: {
        course: {
          select: {
            id: true,
            title: true,
          },
        },
        learners: {
          include: {
            learner: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: { enrolledAt: 'asc' },
        },
        assignments: {
          include: {
            submissions: {
              include: {
                learner: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
          orderBy: { dueDate: 'asc' },
        },
      },
    })

    if (!cohort) {
      return notFoundResponse('Cohort')
    }

    // Verify mentor has access
    if (cohort.mentorId !== session.user.id && session.user.role !== 'admin') {
      return forbiddenResponse('You are not assigned to this cohort')
    }

    // Fetch sessions via legacy cohortId OR the SessionCohort junction — the
    // liveSessions relation only covers sessions where this cohort is the
    // primary (legacy) cohort, silently dropping shared multi-cohort sessions.
    const liveSessions = await prisma.liveSession.findMany({
      where: sessionInCohorts([id]),
      include: { attendance: true },
      orderBy: { scheduledAt: 'asc' },
    })

    // Get all learner IDs
    const learnerIds = cohort.learners.map((cl) => cl.learnerId)

    // Build learner list with basic info
    const learnersData = cohort.learners.map((cl) => ({
      id: cl.learner.id,
      name: cl.learner.name,
      email: cl.learner.email,
      avatarUrl: cl.learner.avatarUrl,
      progress: cl.progress,
      score: cl.score,
      status: cl.status,
      enrolledAt: cl.enrolledAt,
    }))

    // ===== ATTENDANCE MATRIX =====
    // Scope each session's present-count to THIS cohort's learners — a shared
    // multi-cohort session's attendance list also holds other cohorts' attendees.
    const cohortLearnerIdSet = new Set(learnerIds)
    const sessionsData = liveSessions.map((session) => {
      const presentInCohort = session.attendance.filter((a) =>
        cohortLearnerIdSet.has(a.learnerId)
      ).length
      return {
        id: session.id,
        title: session.title,
        scheduledAt: session.scheduledAt,
        duration: session.duration,
        status: session.status,
        totalLearners: cohort.learners.length,
        attendanceCount: presentInCohort,
        attendanceRate:
          cohort.learners.length > 0
            ? (presentInCohort / cohort.learners.length) * 100
            : 0,
      }
    })

    // Build attendance grid: { [learnerId]: { [sessionId]: attendanceRecord } }
    const attendanceGrid: Record<
      string,
      Record<
        string,
        { attended: boolean; joinedAt: string | null; duration: number | null; isOverridden: boolean }
      >
    > = {}

    learnerIds.forEach((learnerId) => {
      attendanceGrid[learnerId] = {}
      liveSessions.forEach((session) => {
        const record = session.attendance.find((a) => a.learnerId === learnerId)
        attendanceGrid[learnerId][session.id] = {
          attended: !!record,
          joinedAt: record?.joinedAt?.toISOString() || null,
          duration: record?.duration || null,
          isOverridden: record?.isOverridden || false,
        }
      })
    })

    // Calculate attendance stats per learner
    const learnerAttendanceStats: Record<
      string,
      { attended: number; total: number; percentage: number }
    > = {}

    // Denominator = held (completed) sessions only; a learner cannot have
    // attended a session that has not happened yet.
    const heldSessions = liveSessions.filter((s) => s.status === 'completed')
    learnerIds.forEach((learnerId) => {
      const totalSessions = heldSessions.length
      const attendedSessions = heldSessions.filter((session) =>
        session.attendance.some((a) => a.learnerId === learnerId)
      ).length

      learnerAttendanceStats[learnerId] = {
        attended: attendedSessions,
        total: totalSessions,
        percentage: attendancePercentage(attendedSessions, totalSessions),
      }
    })

    // ===== ASSIGNMENT MATRIX =====
    const assignmentsData = cohort.assignments.map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      dueDate: assignment.dueDate,
      maxScore: assignment.maxScore,
      submissionType: assignment.submissionType,
      totalLearners: cohort.learners.length,
      submissionsCount: assignment.submissions.length,
      gradedCount: assignment.submissions.filter((s) => s.status === 'graded').length,
      pendingCount: assignment.submissions.filter((s) => s.status === 'pending_review').length,
      missingCount: cohort.learners.length - assignment.submissions.length,
      avgScore:
        assignment.submissions.filter((s) => s.score !== null).length > 0
          ? assignment.submissions.reduce((sum, s) => sum + (s.score || 0), 0) /
            assignment.submissions.filter((s) => s.score !== null).length
          : null,
      submissionRate:
        cohort.learners.length > 0
          ? (assignment.submissions.length / cohort.learners.length) * 100
          : 0,
    }))

    // Build assignment grid: { [learnerId]: { [assignmentId]: submissionRecord } }
    const assignmentGrid: Record<
      string,
      Record<
        string,
        {
          submissionId: string | null
          score: number | null
          maxScore: number
          percentage: number | null
          status: string | null
          submittedAt: string | null
          isLate: boolean
          feedback: string | null
        }
      >
    > = {}

    learnerIds.forEach((learnerId) => {
      assignmentGrid[learnerId] = {}
      cohort.assignments.forEach((assignment) => {
        const submission = assignment.submissions.find((s) => s.learnerId === learnerId)

        // Defensive check
        if (!assignment) {
          console.error('Assignment is undefined for learner:', learnerId)
          return
        }

        const isLate = submission
          ? new Date(submission.submittedAt) > new Date(assignment.dueDate)
          : false

        assignmentGrid[learnerId][assignment.id] = {
          submissionId: submission?.id ?? null,
          score: submission?.score ?? null,
          maxScore: assignment.maxScore ?? 0,
          percentage:
            submission && submission.score !== null && submission.score !== undefined && assignment.maxScore > 0
              ? (submission.score / assignment.maxScore) * 100
              : null,
          status: submission?.status ?? null,
          submittedAt: submission?.submittedAt?.toISOString() ?? null,
          isLate,
          feedback: submission?.feedback ?? null,
        }
      })
    })

    // Calculate assignment stats per learner
    const learnerAssignmentStats: Record<
      string,
      {
        submitted: number
        graded: number
        pending: number
        missing: number
        total: number
        avgScore: number | null
        avgPercentage: number | null
        completionRate: number
        lateSubmissions: number
      }
    > = {}

    learnerIds.forEach((learnerId) => {
      const totalAssignments = cohort.assignments.length
      const submissions = cohort.assignments.map((a) =>
        a.submissions.find((s) => s.learnerId === learnerId)
      )
      const submittedCount = submissions.filter((s) => s).length
      const gradedSubmissions = submissions.filter((s) => s && s.status === 'graded')
      const pendingSubmissions = submissions.filter((s) => s && s.status === 'pending_review')
      const lateCount = cohort.assignments.filter((assignment) => {
        const submission = assignment.submissions.find((s) => s.learnerId === learnerId)
        return submission && new Date(submission.submittedAt) > new Date(assignment.dueDate)
      }).length

      const scores = gradedSubmissions.map((s) => s!.score).filter((s) => s !== null) as number[]
      const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null

      const percentages = gradedSubmissions
        .map((s) => {
          const assignment = cohort.assignments.find((a) =>
            a.submissions.some((sub) => sub.id === s!.id)
          )
          if (s!.score !== null && assignment && assignment.maxScore > 0) {
            return (s!.score / assignment.maxScore) * 100
          }
          return null
        })
        .filter((p) => p !== null) as number[]

      const avgPercentage =
        percentages.length > 0 ? percentages.reduce((a, b) => a + b, 0) / percentages.length : null

      learnerAssignmentStats[learnerId] = {
        submitted: submittedCount,
        graded: gradedSubmissions.length,
        pending: pendingSubmissions.length,
        missing: totalAssignments - submittedCount,
        total: totalAssignments,
        avgScore,
        avgPercentage,
        completionRate: totalAssignments > 0 ? (submittedCount / totalAssignments) * 100 : 0,
        lateSubmissions: lateCount,
      }
    })

    // ===== COMPREHENSIVE LEARNER PERFORMANCE =====
    const learnerPerformance = learnersData.map((learner) => ({
      ...learner,
      attendance: learnerAttendanceStats[learner.id],
      assignments: learnerAssignmentStats[learner.id],
    }))

    // ===== COHORT METRICS =====
    const progressDistribution = {
      '0-25': cohort.learners.filter((l) => l.progress >= 0 && l.progress < 25).length,
      '25-50': cohort.learners.filter((l) => l.progress >= 25 && l.progress < 50).length,
      '50-75': cohort.learners.filter((l) => l.progress >= 50 && l.progress < 75).length,
      '75-100': cohort.learners.filter((l) => l.progress >= 75).length,
    }

    const statusDistribution = {
      on_track: cohort.learners.filter((l) => l.status === 'on_track').length,
      ahead: cohort.learners.filter((l) => l.status === 'ahead').length,
      at_risk: cohort.learners.filter((l) => l.status === 'at_risk').length,
    }

    const cohortMetrics = {
      totalLearners: cohort.learners.length,
      totalSessions: liveSessions.length,
      totalAssignments: cohort.assignments.length,
      avgAttendance:
        learnerIds.length > 0
          ? learnerIds.reduce((sum, id) => sum + learnerAttendanceStats[id].percentage, 0) /
            learnerIds.length
          : 0,
      avgAssignmentCompletion:
        learnerIds.length > 0
          ? learnerIds.reduce((sum, id) => sum + learnerAssignmentStats[id].completionRate, 0) /
            learnerIds.length
          : 0,
      avgScore: cohort.avgScore || 0,
      avgProgress: cohort.avgProgress || 0,
      atRiskCount: cohort.learners.filter((l) => l.status === 'at_risk').length,
      onTrackCount: cohort.learners.filter((l) => l.status === 'on_track').length,
      aheadCount: cohort.learners.filter((l) => l.status === 'ahead').length,
    }

    return successResponse({
      cohort: {
        id: cohort.id,
        name: cohort.name,
        status: cohort.status,
        startDate: cohort.startDate,
        endDate: cohort.endDate,
        courseName: cohort.course.title,
      },
      metrics: cohortMetrics,
      progressDistribution,
      statusDistribution,
      learners: learnerPerformance,
      sessions: sessionsData,
      assignments: assignmentsData,
      attendanceGrid,
      assignmentGrid,
    })
  })
}
