import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import { withApiHandler, requireRole, successResponse } from '@/app/lib/api-utils'

export async function GET() {
  return withApiHandler(async () => {
    await requireRole(['super_admin'])

    // Get platform-wide statistics
    const [
      organizationStats,
      userStats,
      courseStats,
      cohortStats,
      enrollmentStats,
      recentActivity,
    ] = await Promise.all([
      // Organization stats
      prisma.organization.groupBy({
        by: ['status'],
        _count: { id: true },
      }),

      // User stats across all organizations by role
      prisma.user.groupBy({
        by: ['role'],
        _count: { id: true },
      }),

      // Course stats
      prisma.course.aggregate({
        _count: { id: true },
      }),

      // Cohort stats by status
      prisma.cohort.groupBy({
        by: ['status'],
        _count: { id: true },
      }),

      // Total enrollments
      prisma.cohortLearner.aggregate({
        _count: { id: true },
        _avg: { progress: true },
      }),

      // Recent audit logs
      prisma.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          organization: { select: { name: true } },
        },
      }),
    ])

    // Get organizations by status
    const orgsByStatus = organizationStats.reduce(
      (acc, item) => {
        acc[item.status || 'active'] = item._count.id
        return acc
      },
      { active: 0, suspended: 0, trial: 0 } as Record<string, number>
    )

    // Get users by role
    const usersByRole = userStats.reduce(
      (acc, item) => {
        acc[item.role] = item._count.id
        return acc
      },
      { learner: 0, mentor: 0, admin: 0, super_admin: 0 } as Record<string, number>
    )

    // Get cohorts by status
    const cohortsByStatus = cohortStats.reduce(
      (acc, item) => {
        acc[item.status] = item._count.id
        return acc
      },
      { upcoming: 0, active: 0, completed: 0, archived: 0 } as Record<string, number>
    )

    // Get growth data (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const [newOrgs, newUsers, newEnrollments] = await Promise.all([
      prisma.organization.count({
        where: { createdAt: { gte: thirtyDaysAgo } },
      }),
      prisma.user.count({
        where: { createdAt: { gte: thirtyDaysAgo } },
      }),
      prisma.cohortLearner.count({
        where: { enrolledAt: { gte: thirtyDaysAgo } },
      }),
    ])

    // Get top organizations with detailed metrics
    const topOrganizations = await prisma.organization.findMany({
      take: 10,
      where: { status: 'active' },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        _count: {
          select: {
            users: true,
            courses: true,
            cohorts: true,
          },
        },
      },
      orderBy: {
        users: { _count: 'desc' },
      },
    })

    // Get organization details with learner count and avg progress
    const orgDetails = await Promise.all(
      topOrganizations.map(async (org) => {
        const [learnerCount, avgProgress] = await Promise.all([
          prisma.user.count({
            where: { organizationId: org.id, role: 'learner' },
          }),
          prisma.cohortLearner.aggregate({
            where: {
              cohort: { organizationId: org.id },
            },
            _avg: { progress: true },
          }),
        ])
        return {
          ...org,
          learnerCount,
          avgProgress: Math.round(avgProgress._avg.progress || 0),
        }
      })
    )

    // Get recent notifications count for platform health
    const pendingNotifications = await prisma.notification.count({
      where: { read: false },
    })

    return successResponse({
      stats: {
        totalOrganizations:
          orgsByStatus.active + orgsByStatus.suspended + orgsByStatus.trial,
        activeOrganizations: orgsByStatus.active,
        suspendedOrganizations: orgsByStatus.suspended,
        trialOrganizations: orgsByStatus.trial,
        totalUsers: Object.values(usersByRole).reduce((a, b) => a + b, 0),
        totalLearners: usersByRole.learner,
        totalMentors: usersByRole.mentor,
        totalAdmins: usersByRole.admin,
        totalCourses: courseStats._count.id,
        totalCohorts: Object.values(cohortsByStatus).reduce((a, b) => a + b, 0),
        activeCohorts: cohortsByStatus.active,
        completedCohorts: cohortsByStatus.completed,
        totalEnrollments: enrollmentStats._count.id,
        averageProgress: Math.round(enrollmentStats._avg.progress || 0),
        newOrgsThisMonth: newOrgs,
        newUsersThisMonth: newUsers,
        newEnrollmentsThisMonth: newEnrollments,
        pendingNotifications,
      },
      cohortsByStatus,
      usersByRole,
      topOrganizations: orgDetails.map((org) => ({
        id: org.id,
        name: org.name,
        slug: org.slug,
        status: org.status,
        userCount: org._count.users,
        courseCount: org._count.courses,
        cohortCount: org._count.cohorts,
        learnerCount: org.learnerCount,
        avgProgress: org.avgProgress,
      })),
      recentActivity: recentActivity.map((log) => ({
        id: log.id,
        action: log.action,
        description: log.description,
        user: log.user?.name || 'System',
        organization: log.organization?.name || 'Platform',
        createdAt: log.createdAt,
      })),
    })
  })
}
