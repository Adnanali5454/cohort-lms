import prisma from '@/app/lib/prisma'
import {
  successResponse,
  requireRole,
  withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/analytics/superadmin - Get platform-wide analytics (super_admin only)
export async function GET() {
  return withApiHandler(async () => {
    await requireRole(['super_admin'])

    // Get platform-wide counts
    const [
      totalOrganizations,
      totalUsers,
      totalCourses,
      totalCohorts,
      totalPlacements,
      activeUsers,
      activeCohorts,
    ] = await Promise.all([
      prisma.organization.count(),
      prisma.user.count(),
      prisma.course.count(),
      prisma.cohort.count(),
      prisma.placement.count(),
      prisma.user.count({ where: { status: 'active' } }),
      prisma.cohort.count({ where: { status: 'active' } }),
    ])

    // Get users by role across platform
    const usersByRole = await prisma.user.groupBy({
      by: ['role'],
      _count: true,
    })

    // Get top organizations by user count
    const topOrganizations = await prisma.organization.findMany({
      take: 10,
      orderBy: {
        users: { _count: 'desc' },
      },
      include: {
        _count: {
          select: {
            users: true,
            courses: true,
            cohorts: true,
          },
        },
      },
    })

    // Get recent organizations (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const recentOrganizations = await prisma.organization.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    })

    // Get recent users (last 30 days)
    const recentUsers = await prisma.user.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    })

    // Get cohort status breakdown
    const cohortsByStatus = await prisma.cohort.groupBy({
      by: ['status'],
      _count: true,
    })

    // Get course status breakdown
    const coursesByStatus = await prisma.course.groupBy({
      by: ['status'],
      _count: true,
    })

    // Get average metrics across all active cohorts
    const platformMetrics = await prisma.cohort.aggregate({
      where: { status: 'active' },
      _avg: {
        avgProgress: true,
        avgScore: true,
        completionRate: true,
        attendanceRate: true,
        learnerCount: true,
      },
    })

    return successResponse({
      overview: {
        totalOrganizations,
        totalUsers,
        activeUsers,
        totalCourses,
        totalCohorts,
        activeCohorts,
        totalPlacements,
        recentOrganizations,
        recentUsers,
      },
      usersByRole: usersByRole.reduce((acc, item) => {
        acc[item.role] = item._count
        return acc
      }, {} as Record<string, number>),
      cohortsByStatus: cohortsByStatus.reduce((acc, item) => {
        acc[item.status] = item._count
        return acc
      }, {} as Record<string, number>),
      coursesByStatus: coursesByStatus.reduce((acc, item) => {
        acc[item.status] = item._count
        return acc
      }, {} as Record<string, number>),
      topOrganizations: topOrganizations.map((org) => ({
        id: org.id,
        name: org.name,
        slug: org.slug,
        userCount: org._count.users,
        courseCount: org._count.courses,
        cohortCount: org._count.cohorts,
      })),
      platformMetrics: {
        avgProgress: platformMetrics._avg.avgProgress || 0,
        avgScore: platformMetrics._avg.avgScore || 0,
        completionRate: platformMetrics._avg.completionRate || 0,
        attendanceRate: platformMetrics._avg.attendanceRate || 0,
        avgLearnersPerCohort: platformMetrics._avg.learnerCount || 0,
      },
    })
  })
}
