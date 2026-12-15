import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import { withApiHandler, requireRole, successResponse } from '@/app/lib/api-utils'

export async function GET() {
  return withApiHandler(async () => {
    await requireRole(['super_admin'])

    const now = new Date()
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)

    // Check database connectivity and get basic stats
    const [
      totalUsers,
      activeUsersToday,
      totalOrganizations,
      recentErrors,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({
        where: {
          lastLogin: { gte: oneDayAgo },
        },
      }),
      prisma.organization.count(),
      // Check for any error patterns in audit logs
      prisma.auditLog.count({
        where: {
          action: { contains: 'error', mode: 'insensitive' },
          createdAt: { gte: oneHourAgo },
        },
      }),
      // Recent audit logs as activity indicator
      prisma.auditLog.count({
        where: {
          createdAt: { gte: oneHourAgo },
        },
      }),
    ])

    // Database health check
    let databaseStatus = 'healthy'
    try {
      await prisma.$queryRaw`SELECT 1`
    } catch {
      databaseStatus = 'unhealthy'
    }

    // Calculate system health score
    const healthFactors = [
      databaseStatus === 'healthy',
      recentErrors < 10,
      recentAuditLogs > 0, // Some activity is expected
    ]
    const healthScore = Math.round(
      (healthFactors.filter(Boolean).length / healthFactors.length) * 100
    )

    // Get storage estimates (simplified)
    const storageMetrics = {
      users: totalUsers,
      organizations: totalOrganizations,
      courses: await prisma.course.count(),
      submissions: await prisma.submission.count(),
      notifications: await prisma.notification.count(),
      auditLogs: await prisma.auditLog.count(),
    }

    // Get performance metrics (activity in last hour)
    const performanceMetrics = {
      activeUsersLastHour: await prisma.user.count({
        where: { lastLogin: { gte: oneHourAgo } },
      }),
      apiCallsLastHour: recentAuditLogs,
      errorsLastHour: recentErrors,
    }

    // Service status checks
    const services = [
      {
        name: 'Database',
        status: databaseStatus,
        latency: null,
      },
      {
        name: 'Authentication',
        status: 'healthy', // Would check auth service in production
        latency: null,
      },
      {
        name: 'File Storage',
        status: 'healthy', // Would check storage service in production
        latency: null,
      },
      {
        name: 'Email Service',
        status: 'healthy', // Would check email service in production
        latency: null,
      },
    ]

    return successResponse({
      status: healthScore >= 80 ? 'healthy' : healthScore >= 50 ? 'degraded' : 'unhealthy',
      healthScore,
      timestamp: now.toISOString(),
      services,
      metrics: {
        totalUsers,
        activeUsersToday,
        totalOrganizations,
        ...performanceMetrics,
      },
      storage: storageMetrics,
      alerts:
        recentErrors > 0
          ? [
              {
                level: 'warning',
                message: `${recentErrors} error(s) detected in the last hour`,
                timestamp: now.toISOString(),
              },
            ]
          : [],
    })
  })
}
