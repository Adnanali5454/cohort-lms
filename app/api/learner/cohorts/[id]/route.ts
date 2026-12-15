import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'
import { sessionInCohorts, attendancePercentage } from '@/app/lib/attendance'

// GET /api/learner/cohorts/[id] - Get cohort details
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: cohortId } = await params
    const userId = session.user.id

    // Verify enrollment
    const enrollment = await prisma.cohortLearner.findUnique({
      where: {
        cohortId_learnerId: {
          cohortId,
          learnerId: userId,
        },
      },
    })

    if (!enrollment) {
      return NextResponse.json(
        { error: 'Not enrolled in this cohort' },
        { status: 403 }
      )
    }

    // Get cohort with all details
    const cohort = await prisma.cohort.findUnique({
      where: { id: cohortId },
      include: {
        course: {
          select: { id: true, title: true, description: true, thumbnailUrl: true },
        },
        mentor: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            mentorProfile: {
              select: {
                availabilityJson: true,
              },
            },
          },
        },
        assignments: {
          orderBy: [{ order: 'asc' }, { dueDate: 'asc' }],
        },
        assessments: {
          where: { status: 'published' },
          include: { _count: { select: { questions: true } } },
        },
        announcements: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            author: { select: { name: true, avatarUrl: true } },
            readBy: { where: { userId } },
          },
        },
        _count: {
          select: { learners: true },
        },
      },
    })

    if (!cohort) {
      return NextResponse.json({ error: 'Cohort not found' }, { status: 404 })
    }

    // Get all sessions for this cohort — via legacy cohortId OR the SessionCohort
    // junction (this cohort may be a secondary cohort on a shared session).
    const sessions = await prisma.liveSession.findMany({
      where: sessionInCohorts([cohortId]),
      orderBy: { scheduledAt: 'asc' },
    })

    // Get attendance records for this learner across those sessions
    const attendance = await prisma.attendanceRecord.findMany({
      where: {
        learnerId: userId,
        session: sessionInCohorts([cohortId]),
      },
    })

    const attendedSessionIds = new Set(attendance.map(a => a.sessionId))

    // Get submissions
    const submissions = await prisma.submission.findMany({
      where: {
        learnerId: userId,
        assignment: { cohortId },
      },
    })

    const submissionMap = new Map(submissions.map(s => [s.assignmentId, s]))

    // Get assessment attempts
    const attempts = await prisma.assessmentAttempt.findMany({
      where: {
        learnerId: userId,
        assessment: { cohortId },
      },
      orderBy: { createdAt: 'desc' },
    })

    const attemptMap = new Map<string, typeof attempts>()
    attempts.forEach(a => {
      const existing = attemptMap.get(a.assessmentId) || []
      existing.push(a)
      attemptMap.set(a.assessmentId, existing)
    })

    // Calculate attendance stats — denominator = held (completed) sessions only,
    // numerator = held sessions this learner actually attended.
    const completedSessions = sessions.filter(s => s.status === 'completed')
    const attendedCompletedCount = completedSessions.filter(s => attendedSessionIds.has(s.id)).length
    const attendancePct = attendancePercentage(attendedCompletedCount, completedSessions.length)

    // Build sessions with attendance status
    const sessionsWithAttendance = sessions.map(s => ({
      id: s.id,
      title: s.title,
      description: s.description,
      scheduledAt: s.scheduledAt.toISOString(),
      duration: s.duration,
      status: s.status,
      meetingLink: s.meetingLink,
      recordingUrl: s.recordingUrl,
      attended: attendedSessionIds.has(s.id),
    }))

    // Build assignments with submission status
    const now = new Date()
    const assignmentsWithStatus = cohort.assignments.map(a => {
      const submission = submissionMap.get(a.id)
      let status: string
      if (submission) {
        status = submission.status === 'graded' ? 'graded' : 'submitted'
      } else if (now > a.dueDate) {
        status = 'overdue'
      } else {
        status = 'pending'
      }

      return {
        id: a.id,
        title: a.title,
        description: a.description,
        dueDate: a.dueDate.toISOString(),
        maxScore: a.maxScore,
        submissionType: a.submissionType,
        status,
        submission: submission ? {
          id: submission.id,
          submittedAt: submission.submittedAt.toISOString(),
          score: submission.score,
          status: submission.status,
        } : null,
      }
    })

    // Build assessments with attempt status
    const assessmentsWithStatus = cohort.assessments.map(a => {
      const assessmentAttempts = attemptMap.get(a.id) || []
      const lastAttempt = assessmentAttempts[0]
      const completedAttempts = assessmentAttempts.filter(
        att => att.status === 'submitted' || att.status === 'graded'
      )

      return {
        id: a.id,
        title: a.title,
        type: a.type,
        duration: a.duration,
        questionCount: a._count.questions,
        maxAttempts: a.maxAttempts,
        attemptsUsed: completedAttempts.length,
        canAttempt: completedAttempts.length < a.maxAttempts,
        lastAttempt: lastAttempt ? {
          score: lastAttempt.score,
          percentage: lastAttempt.percentage,
          passed: lastAttempt.passed,
        } : null,
      }
    })

    // Build announcements
    const announcementsWithReadStatus = cohort.announcements.map(a => ({
      id: a.id,
      title: a.title,
      content: a.content,
      author: {
        name: a.author.name,
        avatarUrl: a.author.avatarUrl,
      },
      createdAt: a.createdAt.toISOString(),
      isRead: a.readBy.length > 0,
      isPinned: a.isPinned,
    }))

    return NextResponse.json({
      cohort: {
        id: cohort.id,
        name: cohort.name,
        status: cohort.status,
        startDate: cohort.startDate.toISOString(),
        endDate: cohort.endDate.toISOString(),
        course: cohort.course,
        mentor: cohort.mentor,
        learnerCount: cohort._count.learners,
      },
      enrollment: {
        id: enrollment.id,
        progress: enrollment.progress,
        score: enrollment.score,
        status: enrollment.status,
        enrolledAt: enrollment.enrolledAt.toISOString(),
        completedAt: enrollment.completedAt?.toISOString(),
      },
      stats: {
        attendancePercentage: attendancePct,
        sessionsAttended: attendedCompletedCount,
        sessionsTotal: completedSessions.length,
        assignmentsCompleted: submissions.filter(s => s.status === 'graded').length,
        assignmentsTotal: cohort.assignments.length,
      },
      sessions: sessionsWithAttendance,
      assignments: assignmentsWithStatus,
      assessments: assessmentsWithStatus,
      announcements: announcementsWithReadStatus,
    })
  } catch (error) {
    console.error('Learner cohort detail error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch cohort details' },
      { status: 500 }
    )
  }
}
