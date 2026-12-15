import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireAuth,
  successResponse,
} from '@/app/lib/api-utils'

// GET /api/ai/context - Get user's context for AI assistant
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id
    const role = session.user.role

    // Get basic user info
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        organization: { select: { name: true } },
      },
    })

    if (!user) {
      return successResponse({
        userName: session.user.name,
        role: session.user.role,
      })
    }

    let context: Record<string, unknown> = {
      userId: user.id,
      userName: user.name,
      role: user.role,
      organizationId: user.organizationId || null,
      organizationName: user.organization?.name || null,
    }

    // Role-specific context
    if (role === 'learner') {
      // Get learner's active enrollment
      const enrollment = await prisma.cohortLearner.findFirst({
        where: { learnerId: userId, status: 'active' },
        include: {
          cohort: {
            include: {
              course: { select: { title: true } },
            },
          },
        },
      })

      const activeCohort = enrollment?.cohort
      const learnerProgress = enrollment?.progress || 0

      // Get pending submissions count
      const pendingAssignments = await prisma.submission.count({
        where: {
          learnerId: userId,
          status: 'pending_review',
        },
      })

      // Get upcoming session
      let upcomingSession: string | null = null
      if (activeCohort) {
        const nextSession = await prisma.liveSession.findFirst({
          where: {
            cohortId: activeCohort.id,
            scheduledAt: { gte: new Date() },
            status: 'scheduled',
          },
          orderBy: { scheduledAt: 'asc' },
          select: { title: true, scheduledAt: true },
        })
        if (nextSession) {
          upcomingSession = `${nextSession.title} (${nextSession.scheduledAt.toLocaleDateString()})`
        }
      }

      // Get current module (most recent incomplete content)
      let currentModule: string | null = null
      const contentProgress = await prisma.contentProgress.findFirst({
        where: {
          learnerId: userId,
          isCompleted: false,
        },
        orderBy: { updatedAt: 'desc' },
        include: {
          content: {
            include: {
              module: { select: { title: true } },
            },
          },
        },
      })
      currentModule = contentProgress?.content?.module?.title || null

      context = {
        ...context,
        courseName: activeCohort?.course?.title || null,
        cohortName: activeCohort?.name || null,
        currentModule,
        progress: learnerProgress,
        pendingAssignments,
        upcomingSession,
      }
    } else if (role === 'mentor') {
      // Get mentor's active cohort
      const mentorCohort = await prisma.cohort.findFirst({
        where: { mentorId: userId, status: 'active' },
        include: {
          course: { select: { title: true } },
          _count: { select: { learners: true } },
        },
      })

      // Get upcoming session for mentor
      let upcomingSession: string | null = null
      if (mentorCohort) {
        const nextSession = await prisma.liveSession.findFirst({
          where: {
            cohortId: mentorCohort.id,
            scheduledAt: { gte: new Date() },
            status: 'scheduled',
          },
          orderBy: { scheduledAt: 'asc' },
          select: { title: true, scheduledAt: true },
        })
        if (nextSession) {
          upcomingSession = `${nextSession.title} (${nextSession.scheduledAt.toLocaleDateString()})`
        }
      }

      context = {
        ...context,
        courseName: mentorCohort?.course?.title || null,
        cohortName: mentorCohort?.name || null,
        activeLearners: mentorCohort?._count?.learners || 0,
        upcomingSession,
      }
    } else if (role === 'admin') {
      // Get org stats
      const orgId = user.organizationId
      if (orgId) {
        const [userCount, courseCount, cohortCount] = await Promise.all([
          prisma.user.count({ where: { organizationId: orgId, status: 'active' } }),
          prisma.course.count({ where: { organizationId: orgId, status: 'active' } }),
          prisma.cohort.count({ where: { organizationId: orgId, status: 'active' } }),
        ])
        context = {
          ...context,
          orgStats: {
            activeUsers: userCount,
            activeCourses: courseCount,
            activeCohorts: cohortCount,
          },
        }
      }
    }

    return successResponse(context)
  })
}
