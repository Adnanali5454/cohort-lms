import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
} from '@/app/lib/api-utils'

export async function GET() {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const mentorId = session.user.id

    // Get mentor's cohorts with full data
    const cohorts = await prisma.cohort.findMany({
      where: { mentorId },
      include: {
        _count: {
          select: { learners: true, assignments: true, assessments: true, liveSessions: true },
        },
        course: {
          select: { id: true, title: true },
        },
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
              include: {
                learner: {
                  select: { id: true, name: true, avatarUrl: true },
                },
              },
            },
          },
          orderBy: { dueDate: 'desc' },
        },
        liveSessions: {
          where: {
            scheduledAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }, // Last 7 days and future
          },
          orderBy: { scheduledAt: 'asc' },
        },
        announcements: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    })

    const cohortIds = cohorts.map((c) => c.id)

    // Get at-risk learners count
    const atRiskLearnersCount = await prisma.cohortLearner.count({
      where: {
        cohortId: { in: cohortIds },
        status: 'at_risk',
      },
    })

    // Get total learners count
    const totalLearnersCount = await prisma.cohortLearner.count({
      where: {
        cohortId: { in: cohortIds },
      },
    })

    // Calculate pending submissions and late tracking
    let pendingSubmissionsCount = 0
    let totalLateSubmissions = 0
    let totalMissingSubmissions = 0
    const allSubmissions: any[] = []
    const allSessions: any[] = []
    const allAnnouncements: any[] = []
    const allLearners: any[] = []

    // Build cohort summaries with computed data
    const cohortSummaries = cohorts.map((c) => {
      // Get pending submissions for this cohort
      const cohortPending = c.assignments.reduce((sum, a) => {
        return sum + a.submissions.filter((s) => s.status === 'pending_review').length
      }, 0)
      pendingSubmissionsCount += cohortPending

      // Add submissions to global list
      c.assignments.forEach((a) => {
        a.submissions.forEach((s) => {
          allSubmissions.push({
            id: s.id,
            assignmentId: a.id,
            assignmentTitle: a.title,
            learnerId: s.learnerId,
            learnerName: s.learner.name,
            submittedAt: s.submittedAt.toISOString(),
            submissionType: a.submissionType === 'file' ? 'file' : 'link',
            submissionUrl: s.content,
            submissionFileUrl: s.fileUrl,
            status: s.status,
            score: s.score,
            feedback: s.feedback,
          })
        })
      })

      // Add sessions to global list
      c.liveSessions.forEach((ls) => {
        // Convert duration in minutes to display format
        const durationMap: Record<number, string> = {
          30: '30 minutes',
          60: '1 hour',
          90: '1.5 hours',
          120: '2 hours',
          180: '3 hours',
        }
        const durationDisplay = durationMap[ls.duration] || `${ls.duration} min`

        allSessions.push({
          id: ls.id,
          cohortId: c.id,
          title: ls.title,
          description: ls.description,
          scheduledAt: ls.scheduledAt.toISOString(),
          duration: durationDisplay,
          meetingLink: ls.meetingLink,
          status: ls.status,
          attendeeCount: ls.attendeeCount,
        })
      })

      // Add announcements to global list
      c.announcements.forEach((a) => {
        allAnnouncements.push({
          id: a.id,
          cohortId: c.id,
          title: a.title,
          content: a.content,
          createdAt: a.createdAt.toISOString(),
        })
      })

      // Add learners to global list
      c.learners.forEach((cl) => {
        // Avoid duplicates
        if (!allLearners.find((l) => l.id === cl.learner.id && l.cohortId === c.id)) {
          allLearners.push({
            id: cl.learner.id,
            cohortId: c.id,
            name: cl.learner.name,
            email: cl.learner.email,
            avatarUrl: cl.learner.avatarUrl,
            progress: cl.progress,
            attendance: Math.round(c.attendanceRate || 80),
            assignmentsCompleted: 0, // Would need to calculate
            assignmentsTotal: c._count.assignments,
            lastActive: new Date().toISOString(),
            status: cl.status as 'ahead' | 'on_track' | 'at_risk',
          })
        }
      })

      // Calculate late and missing submissions for this cohort
      const now = new Date()
      let cohortLateSubmissions = 0
      let cohortMissingSubmissions = 0
      let cohortTotalAssignmentSlots = 0
      let cohortCompletedSubmissions = 0

      c.assignments.forEach((a) => {
        // Count late submissions (submitted after due date)
        a.submissions.forEach((s) => {
          if (s.submittedAt > a.dueDate) {
            cohortLateSubmissions++
          }
        })

        // For past-due assignments, count missing submissions
        if (a.dueDate < now) {
          const expectedSubmissions = c._count.learners
          const actualSubmissions = a.submissions.length
          cohortMissingSubmissions += Math.max(0, expectedSubmissions - actualSubmissions)
          cohortTotalAssignmentSlots += expectedSubmissions
          cohortCompletedSubmissions += actualSubmissions
        }
      })

      totalLateSubmissions += cohortLateSubmissions
      totalMissingSubmissions += cohortMissingSubmissions

      const assignmentCompletionRate = cohortTotalAssignmentSlots > 0
        ? Math.round((cohortCompletedSubmissions / cohortTotalAssignmentSlots) * 100)
        : 100

      return {
        id: c.id,
        name: c.name,
        courseName: c.course.title,
        courseId: c.course.id,
        startDate: c.startDate.toISOString(),
        endDate: c.endDate.toISOString(),
        status: c.status as 'upcoming' | 'active' | 'completed' | 'archived',
        learnerCount: c._count.learners,
        averageProgress: Math.round(c.avgProgress || 0),
        averageAttendance: Math.round(c.attendanceRate || 0),
        pendingSubmissions: cohortPending,
        lateSubmissions: cohortLateSubmissions,
        missingSubmissions: cohortMissingSubmissions,
        assignmentCompletionRate,
      }
    })

    // Sort submissions by date (most recent first) and filter pending
    const pendingSubmissions = allSubmissions
      .filter((s) => s.status === 'pending_review')
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .slice(0, 20)

    // Get upcoming sessions
    const upcomingSessions = allSessions
      .filter((s) => s.status === 'scheduled' && new Date(s.scheduledAt) >= new Date())
      .slice(0, 5)

    return successResponse({
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        role: 'mentor',
        avatarUrl: session.user.avatarUrl,
      },
      stats: {
        totalCohorts: cohorts.length,
        activeCohorts: cohorts.filter((c) => c.status === 'active').length,
        totalLearners: totalLearnersCount,
        atRiskLearners: atRiskLearnersCount,
        pendingSubmissions: pendingSubmissionsCount,
        lateSubmissions: totalLateSubmissions,
        missingSubmissions: totalMissingSubmissions,
      },
      cohorts: cohortSummaries,
      learners: allLearners,
      sessions: allSessions,
      submissions: pendingSubmissions,
      announcements: allAnnouncements.slice(0, 10),
      upcomingSessions,
    })
  })
}
