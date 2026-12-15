import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import { withApiHandler, requireRole, successResponse } from '@/app/lib/api-utils'

export async function GET() {
  return withApiHandler(async () => {
    await requireRole(['super_admin'])

    const now = new Date()
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    // Get login activity
    const [
      loginsToday,
      loginsThisWeek,
      failedLoginsToday,
      suspiciousActivity,
    ] = await Promise.all([
      // Successful logins today
      prisma.auditLog.count({
        where: {
          action: 'USER_LOGIN',
          createdAt: { gte: oneDayAgo },
        },
      }),
      // Logins this week
      prisma.auditLog.count({
        where: {
          action: 'USER_LOGIN',
          createdAt: { gte: oneWeekAgo },
        },
      }),
      // Failed logins today
      prisma.auditLog.count({
        where: {
          action: 'LOGIN_FAILED',
          createdAt: { gte: oneDayAgo },
        },
      }),
      // Suspicious activities (multiple failed logins, etc.)
      prisma.auditLog.groupBy({
        by: ['ipAddress'],
        where: {
          action: 'LOGIN_FAILED',
          createdAt: { gte: oneDayAgo },
          ipAddress: { not: null },
        },
        _count: { id: true },
        having: {
          id: { _count: { gt: 5 } },
        },
      }),
    ])

    // Get recent security events
    const securityEvents = await prisma.auditLog.findMany({
      where: {
        action: {
          in: [
            'USER_LOGIN',
            'LOGIN_FAILED',
            'PASSWORD_CHANGED',
            'ROLE_CHANGED',
            'USER_DEACTIVATED',
            'ORGANIZATION_SUSPENDED',
          ],
        },
        createdAt: { gte: oneDayAgo },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        user: {
          select: { name: true, email: true },
        },
        organization: {
          select: { name: true },
        },
      },
    })

    // Get users with elevated privileges
    const privilegedUsers = await prisma.user.findMany({
      where: {
        role: { in: ['admin', 'super_admin'] },
        status: 'active',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        lastLogin: true,
        organization: {
          select: { name: true },
        },
      },
      orderBy: { lastLogin: 'desc' },
    })

    // Get inactive admin accounts (no login in 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const inactiveAdmins = await prisma.user.count({
      where: {
        role: { in: ['admin', 'super_admin'] },
        status: 'active',
        OR: [
          { lastLogin: { lt: thirtyDaysAgo } },
          { lastLogin: null },
        ],
      },
    })

    // Security score calculation
    const securityFactors = [
      failedLoginsToday < 10, // Low failed logins
      suspiciousActivity.length === 0, // No suspicious IPs
      inactiveAdmins < 5, // Few inactive admins
    ]
    const securityScore = Math.round(
      (securityFactors.filter(Boolean).length / securityFactors.length) * 100
    )

    // Generate alerts
    const alerts: { level: string; message: string; action?: string }[] = []

    if (failedLoginsToday > 10) {
      alerts.push({
        level: 'warning',
        message: `${failedLoginsToday} failed login attempts in the last 24 hours`,
        action: 'Review login activity',
      })
    }

    if (suspiciousActivity.length > 0) {
      alerts.push({
        level: 'critical',
        message: `${suspiciousActivity.length} IP address(es) with multiple failed logins detected`,
        action: 'Review and block suspicious IPs',
      })
    }

    if (inactiveAdmins > 0) {
      alerts.push({
        level: 'info',
        message: `${inactiveAdmins} admin account(s) haven't logged in for 30+ days`,
        action: 'Review and deactivate if necessary',
      })
    }

    return successResponse({
      securityScore,
      loginActivity: {
        loginsToday,
        loginsThisWeek,
        failedLoginsToday,
        suspiciousIPs: suspiciousActivity.length,
      },
      recentEvents: securityEvents.map((event) => ({
        id: event.id,
        action: event.action,
        description: event.description,
        user: event.user?.name || 'Unknown',
        userEmail: event.user?.email,
        organization: event.organization?.name || 'Platform',
        ipAddress: event.ipAddress,
        createdAt: event.createdAt,
      })),
      privilegedUsers: privilegedUsers.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        lastLogin: user.lastLogin,
        organization: user.organization?.name || 'Platform',
      })),
      stats: {
        totalPrivilegedUsers: privilegedUsers.length,
        inactiveAdminAccounts: inactiveAdmins,
      },
      alerts,
    })
  })
}
