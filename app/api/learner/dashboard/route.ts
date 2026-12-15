import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'
import { HELD_SESSION_STATUSES } from '@/app/lib/attendance'

export const dynamic = 'force-dynamic'

// GET /api/learner/dashboard - Get learner dashboard data
export async function GET() {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id

    // Get user data
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        onboardingCompleted: true,
        lastLogin: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get learner's cohort enrollments with full data
    const cohortLearners = await prisma.cohortLearner.findMany({
      where: { learnerId: userId },
      include: {
        cohort: {
          include: {
            course: {
              include: {
                modules: {
                  include: {
                    contents: {
                      where: { audience: { in: ['all', 'learner'] } },
                    },
                  },
                  orderBy: { order: 'asc' },
                },
              },
            },
            mentor: {
              select: { id: true, name: true, avatarUrl: true },
            },
            liveSessions: {
              where: {
                scheduledAt: { gte: new Date() },
                status: 'scheduled',
              },
              orderBy: { scheduledAt: 'asc' },
              take: 5,
            },
            assignments: {
              orderBy: { dueDate: 'asc' },
            },
            assessments: {
              where: { status: 'published' },
              orderBy: { createdAt: 'desc' },
              include: {
                _count: { select: { questions: true } },
              },
            },
            announcements: {
              orderBy: { createdAt: 'desc' },
              take: 10,
              include: {
                author: { select: { name: true } },
                readBy: { where: { userId } },
              },
            },
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    })

    if (cohortLearners.length === 0) {
      return NextResponse.json({
        user,
        enrollments: [],
        summary: {
          totalCourses: 0,
          activeCourses: 0,
          completedCourses: 0,
          overallProgress: 0,
        },
      })
    }

    // Get content progress for all courses
    const courseIds = [...new Set(cohortLearners.map(cl => cl.cohort.courseId))]
    const contentProgress = await prisma.contentProgress.findMany({
      where: {
        learnerId: userId,
        content: {
          module: { courseId: { in: courseIds } },
        },
      },
      include: {
        content: {
          include: {
            module: true,
          },
        },
      },
    })

    // Group completed content by course
    const completedContentByCourse = new Map<string, Set<string>>()
    contentProgress.forEach(cp => {
      if (cp.isCompleted) {
        const courseId = cp.content.module.courseId
        if (!completedContentByCourse.has(courseId)) {
          completedContentByCourse.set(courseId, new Set())
        }
        completedContentByCourse.get(courseId)!.add(cp.contentId)
      }
    })

    // Get all submissions for the user
    const submissions = await prisma.submission.findMany({
      where: { learnerId: userId },
    })
    const submissionsByAssignment = new Map(
      submissions.map(s => [s.assignmentId, s])
    )

    // Get all assessment attempts for the user
    const assessmentAttempts = await prisma.assessmentAttempt.findMany({
      where: { learnerId: userId },
      orderBy: { createdAt: 'desc' },
    })
    const attemptsByAssessment = new Map<string, typeof assessmentAttempts>()
    assessmentAttempts.forEach(attempt => {
      const existing = attemptsByAssessment.get(attempt.assessmentId) || []
      existing.push(attempt)
      attemptsByAssessment.set(attempt.assessmentId, existing)
    })

    // Get all cohort sessions to compute attendance dynamically and properly
    const cohortIds = cohortLearners.map(cl => cl.cohortId)
    const allCohortSessions = await prisma.liveSession.findMany({
      where: {
        OR: [
          { cohortId: { in: cohortIds } },
          { sessionCohorts: { some: { cohortId: { in: cohortIds } } } }
        ],
        // Only sessions that have actually been held count toward attendance %.
        // Counting scheduled/postponed (future) sessions deflated every learner's rate.
        status: { in: HELD_SESSION_STATUSES }
      },
      select: {
        id: true,
        cohortId: true,
        sessionCohorts: {
          select: { cohortId: true }
        },
        attendance: {
          where: { learnerId: userId },
          select: { id: true }
        }
      }
    })

    const sessionsByCohort = new Map<string, Array<{ id: string; attended: boolean }>>()
    allCohortSessions.forEach(session => {
      const cohorts = new Set<string>()
      if (session.cohortId) {
        cohorts.add(session.cohortId)
      }
      session.sessionCohorts.forEach(sc => cohorts.add(sc.cohortId))

      cohorts.forEach(cid => {
        if (cohortIds.includes(cid)) {
          const list = sessionsByCohort.get(cid) || []
          list.push({
            id: session.id,
            attended: session.attendance.length > 0
          })
          sessionsByCohort.set(cid, list)
        }
      })
    })

    // Get certificates
    const certificates = await prisma.certificate.findMany({
      where: {
        learnerId: userId,
        status: 'issued',
      },
    })
    const certificateByCohort = new Map(
      certificates.map(c => [c.cohortId, c])
    )

    // Build enrollments data
    const enrollments = cohortLearners.map(enrollment => {
      const cohort = enrollment.cohort
      const course = cohort.course
      const completedContentIds = completedContentByCourse.get(course.id) || new Set()

      // Build modules with progress
      const modules = course.modules.map(module => {
        const completedCount = module.contents.filter(c => completedContentIds.has(c.id)).length
        return {
          id: module.id,
          title: module.title,
          order: module.order,
          isCompleted: completedCount === module.contents.length && module.contents.length > 0,
          completedContentCount: completedCount,
          totalContentCount: module.contents.length,
          contents: module.contents.map(content => ({
            id: content.id,
            title: content.title,
            type: content.type,
            duration: content.duration ? parseInt(content.duration) || null : null,
            isCompleted: completedContentIds.has(content.id),
            isLocked: false,
          })),
        }
      })

      // Calculate content progress
      const totalContent = course.modules.reduce((sum, m) => sum + m.contents.length, 0)
      const completedContent = completedContentIds.size
      const contentProgressPercentage = totalContent > 0
        ? Math.round((completedContent / totalContent) * 100)
        : 0

      // Calculate attendance
      const cohortSessionsList = sessionsByCohort.get(cohort.id) || []
      const attendedCount = cohortSessionsList.filter(s => s.attended).length
      const totalSessions = cohortSessionsList.length
      const attendancePercentage = totalSessions > 0
        ? Math.round((attendedCount / totalSessions) * 100)
        : 100

      // Calculate assignments
      const cohortAssignments = cohort.assignments
      const completedAssignments = cohortAssignments.filter(a => {
        return submissionsByAssignment.has(a.id)
      }).length

      // Calculate overall score
      let totalObtainedScore = 0
      let totalMaxScore = 0
      cohortAssignments.forEach(a => {
        totalMaxScore += a.maxScore
        const sub = submissionsByAssignment.get(a.id)
        if (sub && sub.status === 'graded' && sub.score !== null) {
          totalObtainedScore += sub.score
        }
      })
      const overallScore = totalMaxScore > 0
        ? Math.round((totalObtainedScore / totalMaxScore) * 100)
        : 0

      const now = new Date()
      const pendingAssignments = cohortAssignments
        .filter(a => {
          const sub = submissionsByAssignment.get(a.id)
          return !sub || sub.status === 'pending_review'
        })
        .map(a => ({
          id: a.id,
          title: a.title,
          dueDate: a.dueDate.toISOString(),
        }))

      // Calculate assessments
      const cohortAssessments = cohort.assessments
      const completedAssessmentCount = cohortAssessments.filter(a => {
        const attempts = attemptsByAssessment.get(a.id) || []
        return attempts.some(att => att.status === 'submitted' || att.status === 'graded')
      }).length

      const gradedAttempts = assessmentAttempts.filter(att => {
        const assessment = cohortAssessments.find(a => a.id === att.assessmentId)
        return assessment && att.percentage !== null
      })
      const assessmentAverage = gradedAttempts.length > 0
        ? Math.round(gradedAttempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / gradedAttempts.length)
        : 0

      const pendingAssessments = cohortAssessments
        .filter(a => {
          const attempts = attemptsByAssessment.get(a.id) || []
          const completedAttempts = attempts.filter(att => att.status === 'submitted' || att.status === 'graded')
          return completedAttempts.length < a.maxAttempts
        })
        .map(a => ({
          id: a.id,
          title: a.title,
          duration: a.duration,
          questionCount: a._count.questions,
        }))

      // Get upcoming session
      const upcomingSession = cohort.liveSessions[0]
        ? {
          id: cohort.liveSessions[0].id,
          title: cohort.liveSessions[0].title,
          scheduledAt: cohort.liveSessions[0].scheduledAt.toISOString(),
          duration: cohort.liveSessions[0].duration,
          meetingUrl: cohort.liveSessions[0].meetingLink,
          mentorName: cohort.mentor?.name || '',
        }
        : null

      // Build announcements
      const announcements = cohort.announcements.map(a => ({
        id: a.id,
        title: a.title,
        content: a.content,
        priority: a.isPinned ? 'high' : 'normal',
        createdAt: a.createdAt.toISOString(),
        authorName: a.author.name,
        isRead: a.readBy.length > 0,
      }))

      // Get certificate
      const certificate = certificateByCohort.get(cohort.id)

      return {
        id: enrollment.id,
        progress: enrollment.progress,
        score: overallScore,
        status: enrollment.status,
        enrolledAt: enrollment.enrolledAt.toISOString(),
        completedAt: enrollment.completedAt?.toISOString() || null,
        cohort: {
          id: cohort.id,
          name: cohort.name,
          status: cohort.status,
          startDate: cohort.startDate.toISOString(),
          endDate: cohort.endDate.toISOString(),
          mentor: cohort.mentor,
          course: {
            id: course.id,
            title: course.title,
            description: course.description,
            thumbnailUrl: course.thumbnailUrl,
          },
        },
        modules,
        contentProgress: {
          completed: completedContent,
          total: totalContent,
          percentage: contentProgressPercentage,
        },
        attendance: {
          attended: attendedCount,
          total: totalSessions,
          percentage: attendancePercentage,
        },
        assignments: {
          completed: completedAssignments,
          total: cohortAssignments.length,
          pending: pendingAssignments,
        },
        assessments: {
          completed: completedAssessmentCount,
          total: cohortAssessments.length,
          averageScore: assessmentAverage,
          pending: pendingAssessments,
        },
        upcomingSession,
        announcements,
        certificate: certificate
          ? {
            id: certificate.id,
            certificateNumber: certificate.certificateNumber,
            pdfUrl: certificate.downloadUrl,
          }
          : null,
      }
    })

    // Calculate summary
    const activeCourses = enrollments.filter(e => e.cohort.status === 'active').length
    const completedCourses = enrollments.filter(e => e.completedAt !== null).length
    const overallProgress = enrollments.length > 0
      ? Math.round(enrollments.reduce((sum, e) => sum + e.contentProgress.percentage, 0) / enrollments.length)
      : 0

    return NextResponse.json({
      user,
      enrollments,
      summary: {
        totalCourses: enrollments.length,
        activeCourses,
        completedCourses,
        overallProgress,
      },
    })
  } catch (error) {
    console.error('Learner dashboard error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    )
  }
}
