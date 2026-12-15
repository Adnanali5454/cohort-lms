import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
} from '@/app/lib/api-utils'
import { sessionInCohorts, sessionCohortIds } from '@/app/lib/attendance'

// GET /api/mentor/analytics - Get comprehensive student performance analytics for mentor
export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const mentorId = session.user.id

    const { searchParams } = new URL(request.url)
    const cohortId = searchParams.get('cohortId')

    const cohortWhere = {
      mentorId,
      ...(cohortId && { id: cohortId }),
    }

    // Get all mentor's cohorts with comprehensive data
    const cohorts = await prisma.cohort.findMany({
      where: cohortWhere,
      include: {
        course: { select: { id: true, title: true } },
        learners: {
          include: {
            learner: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
        },
        assignments: {
          include: {
            submissions: {
              select: {
                id: true,
                learnerId: true,
                status: true,
                score: true,
                submittedAt: true,
                gradedAt: true,
              },
            },
          },
          orderBy: { dueDate: 'asc' },
        },
        liveSessions: {
          include: {
            attendance: {
              select: {
                learnerId: true,
                joinedAt: true,
                leftAt: true,
              },
            },
          },
          orderBy: { scheduledAt: 'asc' },
        },
        assessments: {
          include: {
            attempts: {
              where: { status: { in: ['submitted', 'graded'] } },
              select: {
                learnerId: true,
                score: true,
                percentage: true,
                passed: true,
                submittedAt: true,
              },
            },
          },
        },
      },
      orderBy: { startDate: 'desc' },
    })

    // Fetch held sessions for every cohort via legacy cohortId OR the
    // SessionCohort junction, then attribute each to all cohorts it belongs to.
    // The cohort.liveSessions relation is cohortId-only and would drop shared
    // multi-cohort sessions.
    const allCohortIds = cohorts.map((c) => c.id)
    const heldSessions = allCohortIds.length
      ? await prisma.liveSession.findMany({
          where: {
            status: 'completed',
            ...sessionInCohorts(allCohortIds),
          },
          include: {
            sessionCohorts: { select: { cohortId: true } },
            attendance: { select: { learnerId: true } },
          },
        })
      : []
    const enrolledCohortIdSet = new Set(allCohortIds)
    const heldSessionsByCohort = new Map<string, typeof heldSessions>()
    for (const s of heldSessions) {
      for (const cid of sessionCohortIds(s)) {
        if (!enrolledCohortIdSet.has(cid)) continue
        const list = heldSessionsByCohort.get(cid) || []
        list.push(s)
        heldSessionsByCohort.set(cid, list)
      }
    }

    // Overall statistics
    const allLearners = cohorts.flatMap((c) => c.learners)
    const totalLearners = allLearners.length
    const uniqueLearnerIds = new Set(allLearners.map((l) => l.learnerId))

    const avgProgress =
      allLearners.length > 0
        ? Math.round(
            allLearners.reduce((sum, l) => sum + l.progress, 0) / allLearners.length
          )
        : 0

    const avgScore =
      allLearners.length > 0
        ? Math.round(
            allLearners.reduce((sum, l) => sum + l.score, 0) / allLearners.length
          )
        : 0

    // Per-batch student performance analysis
    const batchAnalytics = cohorts.map((cohort) => {
      const learners = cohort.learners
      const assignments = cohort.assignments
      // Held (completed) sessions for this cohort, junction-aware.
      const sessions = heldSessionsByCohort.get(cohort.id) || []
      const assessments = cohort.assessments

      // Calculate detailed per-learner metrics
      const studentPerformance = learners.map((enrollment) => {
        const learnerId = enrollment.learnerId

        // Assignment metrics
        const learnerSubmissions = assignments.flatMap((a) =>
          a.submissions.filter((s) => s.learnerId === learnerId)
        )
        const totalAssignments = assignments.length
        const submittedAssignments = learnerSubmissions.length
        const gradedSubmissions = learnerSubmissions.filter(
          (s) => s.status === 'graded'
        )

        // On-time submissions
        let onTimeSubmissions = 0
        assignments.forEach((assignment) => {
          const submission = assignment.submissions.find(
            (s) => s.learnerId === learnerId
          )
          if (submission && submission.submittedAt && assignment.dueDate) {
            if (new Date(submission.submittedAt) <= new Date(assignment.dueDate)) {
              onTimeSubmissions++
            }
          }
        })

        const submissionRate =
          totalAssignments > 0
            ? Math.round((submittedAssignments / totalAssignments) * 100)
            : 0

        const onTimeRate =
          submittedAssignments > 0
            ? Math.round((onTimeSubmissions / submittedAssignments) * 100)
            : 0

        const avgAssignmentScore =
          gradedSubmissions.length > 0
            ? Math.round(
                gradedSubmissions.reduce((sum, s) => sum + (s.score || 0), 0) /
                  gradedSubmissions.length
              )
            : 0

        // Attendance: record existence = present
        const totalSessions = sessions.length
        const attendedSessions = sessions.filter((s) =>
          s.attendance.some((a) => a.learnerId === learnerId)
        ).length
        const absentSessions = totalSessions - attendedSessions

        const attendanceRate =
          totalSessions > 0
            ? Math.round((attendedSessions / totalSessions) * 100)
            : 0

        // Assessment metrics
        const learnerAttempts = assessments.flatMap((a) =>
          a.attempts.filter((at) => at.learnerId === learnerId)
        )
        const totalAssessmentsCount = assessments.length
        const attemptedAssessments = learnerAttempts.length
        const passedAssessments = learnerAttempts.filter((a) => a.passed).length

        const avgAssessmentScore =
          learnerAttempts.length > 0
            ? Math.round(
                learnerAttempts.reduce((sum, a) => sum + (a.percentage || 0), 0) /
                  learnerAttempts.length
              )
            : 0

        // Calculate overall efficiency score
        const efficiencyScore = Math.round(
          enrollment.progress * 0.25 +
            avgAssignmentScore * 0.25 +
            attendanceRate * 0.25 +
            onTimeRate * 0.15 +
            avgAssessmentScore * 0.1
        )

        // Determine performance tier
        let performanceTier: 'excellent' | 'good' | 'average' | 'at_risk'
        if (efficiencyScore >= 85) performanceTier = 'excellent'
        else if (efficiencyScore >= 70) performanceTier = 'good'
        else if (efficiencyScore >= 50) performanceTier = 'average'
        else performanceTier = 'at_risk'

        return {
          learnerId,
          learnerName: enrollment.learner.name,
          learnerEmail: enrollment.learner.email,
          avatarUrl: enrollment.learner.avatarUrl,
          enrolledAt: enrollment.enrolledAt,
          status: enrollment.status,
          courseProgress: {
            progress: enrollment.progress,
            score: enrollment.score,
            completedAt: enrollment.completedAt,
          },
          assignmentMetrics: {
            total: totalAssignments,
            submitted: submittedAssignments,
            graded: gradedSubmissions.length,
            pending: submittedAssignments - gradedSubmissions.length,
            missing: totalAssignments - submittedAssignments,
            submissionRate,
            onTimeRate,
            avgScore: avgAssignmentScore,
          },
          attendanceMetrics: {
            total: totalSessions,
            present: attendedSessions,
            late: 0,
            absent: absentSessions,
            attendanceRate,
          },
          assessmentMetrics: {
            total: totalAssessmentsCount,
            attempted: attemptedAssessments,
            passed: passedAssessments,
            avgScore: avgAssessmentScore,
          },
          efficiencyScore,
          performanceTier,
        }
      })

      // Sort by efficiency score for rankings
      const sortedByEfficiency = [...studentPerformance].sort(
        (a, b) => b.efficiencyScore - a.efficiencyScore
      )

      // Cohort-level aggregations
      const cohortAvgEfficiency =
        studentPerformance.length > 0
          ? Math.round(
              studentPerformance.reduce((sum, s) => sum + s.efficiencyScore, 0) /
                studentPerformance.length
            )
          : 0

      const performanceDistribution = {
        excellent: studentPerformance.filter((s) => s.performanceTier === 'excellent')
          .length,
        good: studentPerformance.filter((s) => s.performanceTier === 'good').length,
        average: studentPerformance.filter((s) => s.performanceTier === 'average')
          .length,
        at_risk: studentPerformance.filter((s) => s.performanceTier === 'at_risk')
          .length,
      }

      // Overall attendance rate for cohort. Only count THIS cohort's learners —
      // a shared multi-cohort session's attendance list also holds other cohorts'
      // attendees, which would otherwise push the rate past 100%.
      const cohortLearnerIdSet = new Set(learners.map((l) => l.learnerId))
      const cohortAttendanceSlots = sessions.length * learners.length
      const cohortPresentCount = sessions.reduce(
        (sum, s) => sum + s.attendance.filter((a) => cohortLearnerIdSet.has(a.learnerId)).length,
        0
      )
      const cohortAttendanceRate =
        cohortAttendanceSlots > 0
          ? Math.round((cohortPresentCount / cohortAttendanceSlots) * 100)
          : 0

      // Overall submission rate for cohort
      const allSubmissions = assignments.flatMap((a) => a.submissions)
      const expectedSubmissions = assignments.length * learners.length
      const cohortSubmissionRate =
        expectedSubmissions > 0
          ? Math.round((allSubmissions.length / expectedSubmissions) * 100)
          : 0

      return {
        cohort: {
          id: cohort.id,
          name: cohort.name,
          courseName: cohort.course.title,
          status: cohort.status,
          startDate: cohort.startDate,
          endDate: cohort.endDate,
        },
        summary: {
          learnerCount: learners.length,
          avgProgress: cohort.avgProgress,
          avgScore: cohort.avgScore,
          avgEfficiency: cohortAvgEfficiency,
          attendanceRate: cohortAttendanceRate,
          submissionRate: cohortSubmissionRate,
          performanceDistribution,
        },
        students: studentPerformance,
        topPerformers: sortedByEfficiency.slice(0, 5),
        needsAttention: sortedByEfficiency
          .filter((s) => s.performanceTier === 'at_risk')
          .slice(0, 5),
      }
    })

    // Overall mentor analytics
    const overallStats = {
      totalCohorts: cohorts.length,
      activeCohorts: cohorts.filter((c) => c.status === 'active').length,
      totalLearners,
      uniqueLearners: uniqueLearnerIds.size,
      avgProgress,
      avgScore,
      overallPerformanceDistribution: {
        excellent: batchAnalytics.reduce(
          (sum, b) => sum + b.summary.performanceDistribution.excellent,
          0
        ),
        good: batchAnalytics.reduce(
          (sum, b) => sum + b.summary.performanceDistribution.good,
          0
        ),
        average: batchAnalytics.reduce(
          (sum, b) => sum + b.summary.performanceDistribution.average,
          0
        ),
        at_risk: batchAnalytics.reduce(
          (sum, b) => sum + b.summary.performanceDistribution.at_risk,
          0
        ),
      },
    }

    return successResponse({
      overallStats,
      batchAnalytics,
    })
  })
}
