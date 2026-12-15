import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

// GET /api/learner/cohorts - Get all enrolled cohorts
export async function GET() {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id

    // Get all cohort enrollments
    const enrollments = await prisma.cohortLearner.findMany({
      where: { learnerId: userId },
      include: {
        cohort: {
          include: {
            course: {
              select: { id: true, title: true, thumbnailUrl: true },
            },
            mentor: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                mentorProfile: {
                  select: { availabilityJson: true },
                },
              },
            },
            _count: {
              select: {
                learners: true,
                liveSessions: true,
                assignments: true,
                assessments: true,
              },
            },
            liveSessions: {
              where: {
                scheduledAt: { gte: new Date() },
                status: 'scheduled',
              },
              orderBy: { scheduledAt: 'asc' },
              take: 1,
            },
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    })

    // Build cohort list
    const cohorts = enrollments.map(enrollment => {
      const cohort = enrollment.cohort
      const nextSession = cohort.liveSessions[0]

      return {
        id: cohort.id,
        name: cohort.name,
        status: cohort.status,
        startDate: cohort.startDate.toISOString(),
        endDate: cohort.endDate.toISOString(),
        course: cohort.course,
        mentor: cohort.mentor,
        enrollment: {
          id: enrollment.id,
          progress: enrollment.progress,
          score: enrollment.score,
          status: enrollment.status,
          enrolledAt: enrollment.enrolledAt.toISOString(),
          completedAt: enrollment.completedAt?.toISOString(),
        },
        stats: {
          learnerCount: cohort._count.learners,
          sessionCount: cohort._count.liveSessions,
          assignmentCount: cohort._count.assignments,
          assessmentCount: cohort._count.assessments,
          avgProgress: cohort.avgProgress,
          attendanceRate: cohort.attendanceRate,
        },
        nextSession: nextSession ? {
          id: nextSession.id,
          title: nextSession.title,
          scheduledAt: nextSession.scheduledAt.toISOString(),
          duration: nextSession.duration,
          meetingLink: nextSession.meetingLink,
        } : null,
      }
    })

    // Group by status
    const activeCohorts = cohorts.filter(c => c.status === 'active')
    const upcomingCohorts = cohorts.filter(c => c.status === 'upcoming')
    const completedCohorts = cohorts.filter(c => c.status === 'completed')

    return NextResponse.json({
      cohorts,
      summary: {
        total: cohorts.length,
        active: activeCohorts.length,
        upcoming: upcomingCohorts.length,
        completed: completedCohorts.length,
      },
    })
  } catch (error) {
    console.error('Learner cohorts error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch cohorts' },
      { status: 500 }
    )
  }
}
