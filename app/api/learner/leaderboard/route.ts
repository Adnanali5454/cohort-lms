import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  requireAuth,
  withApiHandler,
} from '@/app/lib/api-utils'

/**
 * GET /api/learner/leaderboard
 * Get leaderboard for organization with rankings, top performers, and user position
 */
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    const cohortId = searchParams.get('cohortId') // Optional: filter by specific cohort

    if (!session.user.organizationId) {
      return successResponse({
        topLearners: [],
        currentUser: null,
        totalLearners: 0,
      })
    }

    // Build where clause
    const whereClause: any = {
      cohort: {
        organizationId: session.user.organizationId,
      },
    }

    if (cohortId) {
      whereClause.cohortId = cohortId
    }

    // Get top learners with details
    const topLearners = await prisma.cohortLearner.findMany({
      where: whereClause,
      orderBy: [
        { points: 'desc' },
        { score: 'desc' },
        { progress: 'desc' },
      ],
      take: limit,
      include: {
        learner: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
        cohort: {
          select: {
            id: true,
            name: true,
            course: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
    })

    // Get total learner count
    const totalLearners = await prisma.cohortLearner.count({
      where: whereClause,
    })

    // Find current user's position
    let currentUser = null
    if (session.user.role === 'learner') {
      const userEnrollments = await prisma.cohortLearner.findMany({
        where: {
          learnerId: session.user.id,
          ...(cohortId ? { cohortId } : {}),
        },
        orderBy: { points: 'desc' },
        take: 1,
        include: {
          cohort: {
            select: {
              id: true,
              name: true,
              course: {
                select: {
                  id: true,
                  title: true,
                },
              },
            },
          },
        },
      })

      if (userEnrollments.length > 0) {
        const userEnrollment = userEnrollments[0]

        // Calculate rank
        const betterLearners = await prisma.cohortLearner.count({
          where: {
            cohort: {
              organizationId: session.user.organizationId,
            },
            ...(cohortId ? { cohortId } : {}),
            OR: [
              { points: { gt: userEnrollment.points } },
              {
                AND: [
                  { points: userEnrollment.points },
                  { score: { gt: userEnrollment.score } },
                ],
              },
            ],
          },
        })

        const rank = betterLearners + 1
        const percentile = totalLearners > 0
          ? ((totalLearners - rank + 1) / totalLearners) * 100
          : 0

        currentUser = {
          rank,
          points: userEnrollment.points,
          score: userEnrollment.score,
          progress: userEnrollment.progress,
          streak: userEnrollment.streak,
          longestStreak: userEnrollment.longestStreak,
          level: userEnrollment.level,
          percentile: Math.round(percentile),
          badges: userEnrollment.badges as any[] || [],
          cohort: userEnrollment.cohort,
        }
      }
    }

    // Format top learners with ranks
    const formattedTopLearners = topLearners.map((enrollment, index) => ({
      rank: index + 1,
      learnerId: enrollment.learner.id,
      name: enrollment.learner.name,
      email: enrollment.learner.email,
      avatarUrl: enrollment.learner.avatarUrl,
      points: enrollment.points,
      score: enrollment.score,
      progress: enrollment.progress,
      streak: enrollment.streak,
      level: enrollment.level,
      badges: enrollment.badges as any[] || [],
      cohort: enrollment.cohort,
      isCurrentUser: enrollment.learner.id === session.user.id,
    }))

    return successResponse({
      topLearners: formattedTopLearners,
      currentUser,
      totalLearners,
    })
  })
}
