import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  requireRole,
  withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/analytics - Get organization analytics (admin only)
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { searchParams } = new URL(request.url)

    let organizationId: string | null = session.user.organizationId

    // Super admin can view any org's analytics
    if (session.user.role === 'super_admin' && searchParams.get('organizationId')) {
      organizationId = searchParams.get('organizationId')
    }

    if (!organizationId) {
      return errorResponse('Organization ID is required')
    }

    // Get counts
    const [
      totalUsers,
      activeUsers,
      totalCourses,
      activeCourses,
      totalCohorts,
      activeCohorts,
      totalPlacements,
      pendingSubmissions,
      upcomingSessions,
    ] = await Promise.all([
      prisma.user.count({ where: { organizationId } }),
      prisma.user.count({ where: { organizationId, status: 'active' } }),
      prisma.course.count({ where: { organizationId } }),
      prisma.course.count({ where: { organizationId, status: 'active' } }),
      prisma.cohort.count({ where: { organizationId } }),
      prisma.cohort.count({ where: { organizationId, status: 'active' } }),
      prisma.placement.count({
        where: { course: { organizationId } },
      }),
      prisma.submission.count({
        where: {
          status: 'pending_review',
          assignment: { cohort: { organizationId } },
        },
      }),
      prisma.liveSession.count({
        where: {
          status: 'scheduled',
          scheduledAt: { gte: new Date() },
          cohort: { organizationId },
        },
      }),
    ])

    // Get role breakdown
    const usersByRole = await prisma.user.groupBy({
      by: ['role'],
      where: { organizationId },
      _count: true,
    })

    // Get cohort status breakdown
    const cohortsByStatus = await prisma.cohort.groupBy({
      by: ['status'],
      where: { organizationId },
      _count: true,
    })

    // Get recent enrollments (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const recentEnrollments = await prisma.cohortLearner.count({
      where: {
        enrolledAt: { gte: thirtyDaysAgo },
        cohort: { organizationId },
      },
    })

    // Get average cohort metrics
    const cohortMetrics = await prisma.cohort.aggregate({
      where: { organizationId, status: 'active' },
      _avg: {
        avgProgress: true,
        avgScore: true,
        completionRate: true,
        attendanceRate: true,
      },
    })

    // Get recent placements (last 6 months)
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

    const placementsByMonth = await prisma.placement.groupBy({
      by: ['placementDate'],
      where: {
        placementDate: { gte: sixMonthsAgo },
        course: { organizationId },
      },
      _count: true,
    })

    const avgMetrics = cohortMetrics._avg

    return successResponse({
      overview: {
        totalUsers,
        activeUsers,
        totalCourses,
        activeCourses,
        totalCohorts,
        activeCohorts,
        totalPlacements,
        pendingSubmissions,
        upcomingSessions,
      },
      usersByRole: usersByRole.reduce((acc, item) => {
        acc[item.role] = item._count
        return acc
      }, {} as Record<string, number>),
      cohortsByStatus: cohortsByStatus.reduce((acc, item) => {
        acc[item.status] = item._count
        return acc
      }, {} as Record<string, number>),
      recentEnrollments,
      averageMetrics: {
        avgProgress: avgMetrics?.avgProgress || 0,
        avgScore: avgMetrics?.avgScore || 0,
        completionRate: avgMetrics?.completionRate || 0,
        attendanceRate: avgMetrics?.attendanceRate || 0,
      },
      placementsByMonth: placementsByMonth.length,
    })
  })
}
