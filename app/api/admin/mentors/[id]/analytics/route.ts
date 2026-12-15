import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

// GET /api/admin/mentors/[id]/analytics - Get detailed mentor performance analytics
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id: mentorId } = await params

    // Verify mentor exists and belongs to organization
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        createdAt: true,
        organizationId: true,
      },
    })

    if (!mentor || mentor.organizationId !== organizationId) {
      return errorResponse('Mentor not found', 404)
    }

    if (!['mentor', 'admin'].includes(mentor.role)) {
      return errorResponse('User is not a mentor', 400)
    }

    // Get all cohorts for this mentor with detailed metrics
    const cohorts = await prisma.cohort.findMany({
      where: { mentorId, organizationId },
      include: {
        course: { select: { id: true, title: true } },
        learners: {
          include: {
            learner: { select: { id: true, name: true, email: true } },
          },
        },
        assignments: {
          include: {
            submissions: {
              select: {
                id: true,
                status: true,
                score: true,
                submittedAt: true,
                gradedAt: true,
                learnerId: true,
              },
            },
          },
        },
        liveSessions: {
          include: {
            attendance: {
              select: { learnerId: true },
            },
          },
        },
        _count: {
          select: { learners: true, assignments: true, liveSessions: true },
        },
      },
    })

    // Calculate overall mentor metrics
    const totalCohorts = cohorts.length
    const activeCohorts = cohorts.filter((c) => c.status === 'active').length
    const completedCohorts = cohorts.filter((c) => c.status === 'completed').length

    // Aggregate learner data
    const allLearners = cohorts.flatMap((c) => c.learners)
    const totalLearners = allLearners.length
    const uniqueLearners = new Set(allLearners.map((l) => l.learnerId)).size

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

    const completedLearners = allLearners.filter((l) => l.completedAt !== null).length
    const completionRate =
      totalLearners > 0 ? Math.round((completedLearners / totalLearners) * 100) : 0
    const atRiskLearners = allLearners.filter((l) => l.status === 'at_risk').length

    // Assignment metrics
    const allAssignments = cohorts.flatMap((c) => c.assignments)
    const totalAssignments = allAssignments.length
    const allSubmissions = allAssignments.flatMap((a) => a.submissions)
    const totalSubmissions = allSubmissions.length
    const gradedSubmissions = allSubmissions.filter((s) => s.status === 'graded').length
    const pendingSubmissions = allSubmissions.filter(
      (s) => s.status === 'pending_review'
    ).length

    // Average grading time (hours)
    const gradedWithTime = allSubmissions.filter((s) => s.gradedAt && s.submittedAt)
    const avgGradingTime =
      gradedWithTime.length > 0
        ? Math.round(
            gradedWithTime.reduce((sum, s) => {
              const diff =
                new Date(s.gradedAt!).getTime() - new Date(s.submittedAt!).getTime()
              return sum + diff / (1000 * 60 * 60)
            }, 0) / gradedWithTime.length
          )
        : 0

    // Session and attendance metrics
    // Attendance is determined by record existence (record = present)
    const allSessions = cohorts.flatMap((c) => c.liveSessions)
    const totalSessions = allSessions.length
    const totalAttendanceSlots = allSessions.reduce(
      (sum, s) => {
        // Find which cohort this session belongs to
        const cohort = cohorts.find((c) =>
          c.liveSessions.some((ls) => ls.id === s.id)
        )
        return sum + (cohort ? cohort.learners.length : 0)
      },
      0
    )
    const totalPresentRecords = allSessions.reduce(
      (sum, s) => sum + s.attendance.length,
      0
    )
    const overallAttendanceRate =
      totalAttendanceSlots > 0
        ? Math.round((totalPresentRecords / totalAttendanceSlots) * 100)
        : 0

    // Per-cohort breakdown
    const cohortAnalytics = cohorts.map((cohort) => {
      const cohortLearners = cohort.learners
      const cohortAssignments = cohort.assignments
      const cohortSubmissions = cohortAssignments.flatMap((a) => a.submissions)
      const cohortSessions = cohort.liveSessions

      const cohortCompletedLearners = cohortLearners.filter(
        (l) => l.completedAt !== null
      ).length
      const cohortAtRisk = cohortLearners.filter(
        (l) => l.status === 'at_risk'
      ).length

      const cohortGradedSubmissions = cohortSubmissions.filter(
        (s) => s.status === 'graded'
      ).length
      const cohortPendingSubmissions = cohortSubmissions.filter(
        (s) => s.status === 'pending_review'
      ).length

      // Attendance: total possible = sessions * learners, present = attendance records
      const cohortAttendanceSlots = cohortSessions.length * cohortLearners.length
      const cohortPresent = cohortSessions.reduce(
        (sum, s) => sum + s.attendance.length,
        0
      )

      return {
        id: cohort.id,
        name: cohort.name,
        courseName: cohort.course.title,
        status: cohort.status,
        startDate: cohort.startDate,
        endDate: cohort.endDate,
        metrics: {
          learnerCount: cohortLearners.length,
          completedCount: cohortCompletedLearners,
          atRiskCount: cohortAtRisk,
          avgProgress: cohort.avgProgress,
          avgScore: cohort.avgScore,
          completionRate:
            cohortLearners.length > 0
              ? Math.round((cohortCompletedLearners / cohortLearners.length) * 100)
              : 0,
          assignmentCount: cohortAssignments.length,
          submissionCount: cohortSubmissions.length,
          gradedCount: cohortGradedSubmissions,
          pendingCount: cohortPendingSubmissions,
          sessionCount: cohortSessions.length,
          attendanceRate:
            cohortAttendanceSlots > 0
              ? Math.round((cohortPresent / cohortAttendanceSlots) * 100)
              : 0,
        },
      }
    })

    // Student efficiency per batch
    const batchEfficiency = cohorts.map((cohort) => {
      const learners = cohort.learners
      const assignments = cohort.assignments
      const sessions = cohort.liveSessions

      const learnerEfficiency = learners.map((enrollment) => {
        const learnerSubmissions = assignments.flatMap((a) =>
          a.submissions.filter((s) => s.learnerId === enrollment.learnerId)
        )

        // Attendance: count sessions where learner has a record
        const sessionsAttended = sessions.filter((s) =>
          s.attendance.some((a) => a.learnerId === enrollment.learnerId)
        ).length
        const attendanceRate =
          sessions.length > 0
            ? Math.round((sessionsAttended / sessions.length) * 100)
            : 0

        // Submission rate
        const submissionRate =
          assignments.length > 0
            ? Math.round((learnerSubmissions.length / assignments.length) * 100)
            : 0

        // Average score
        const gradedSubs = learnerSubmissions.filter((s) => s.score !== null)
        const avgSubmissionScore =
          gradedSubs.length > 0
            ? Math.round(
                gradedSubs.reduce((sum, s) => sum + (s.score || 0), 0) /
                  gradedSubs.length
              )
            : 0

        const efficiencyScore = Math.round(
          enrollment.progress * 0.3 +
            avgSubmissionScore * 0.3 +
            submissionRate * 0.2 +
            attendanceRate * 0.2
        )

        return {
          learnerId: enrollment.learnerId,
          learnerName: enrollment.learner.name,
          learnerEmail: enrollment.learner.email,
          progress: enrollment.progress,
          overallScore: enrollment.score,
          avgAssignmentScore: avgSubmissionScore,
          submissionRate,
          attendanceRate,
          status: enrollment.status,
          efficiencyScore,
        }
      })

      learnerEfficiency.sort((a, b) => b.efficiencyScore - a.efficiencyScore)

      return {
        cohortId: cohort.id,
        cohortName: cohort.name,
        courseName: cohort.course.title,
        status: cohort.status,
        learnerCount: learners.length,
        topPerformers: learnerEfficiency.slice(0, 5),
        atRiskLearners: learnerEfficiency.filter((l) => l.status === 'at_risk'),
        avgEfficiency:
          learnerEfficiency.length > 0
            ? Math.round(
                learnerEfficiency.reduce((sum, l) => sum + l.efficiencyScore, 0) /
                  learnerEfficiency.length
              )
            : 0,
      }
    })

    return successResponse({
      mentor: {
        id: mentor.id,
        name: mentor.name,
        email: mentor.email,
        avatarUrl: mentor.avatarUrl,
        memberSince: mentor.createdAt,
      },
      overallMetrics: {
        totalCohorts,
        activeCohorts,
        completedCohorts,
        totalLearners,
        uniqueLearners,
        avgProgress,
        avgScore,
        completionRate,
        atRiskLearners,
        totalAssignments,
        totalSubmissions,
        gradedSubmissions,
        pendingSubmissions,
        avgGradingTimeHours: avgGradingTime,
        totalSessions,
        overallAttendanceRate,
      },
      cohortAnalytics,
      batchEfficiency,
    })
  })
}
