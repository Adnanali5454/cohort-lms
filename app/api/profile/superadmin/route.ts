import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import { withApiHandler, requireAuth, successResponse, errorResponse, getPaginationParams, paginatedResponse } from '@/app/lib/api-utils'

// GET /api/profile/superadmin - Get superadmin-specific profile data
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireAuth()

    // Ensure user is a super admin
    if (session.user.role !== 'super_admin') {
      return errorResponse('Access denied. Super Admin role required.', 403)
    }

    const searchParams = request.nextUrl.searchParams
    const view = searchParams.get('view') // 'overview' | 'audit'

    if (view === 'audit') {
      // Return paginated audit logs
      const { page, limit, skip } = getPaginationParams(searchParams)

      // Optional filters
      const userId = searchParams.get('userId')
      const organizationId = searchParams.get('organizationId')
      const action = searchParams.get('action')
      const entityType = searchParams.get('entityType')
      const startDate = searchParams.get('startDate')
      const endDate = searchParams.get('endDate')

      const where: {
        userId?: string
        organizationId?: string
        action?: { contains: string; mode: 'insensitive' }
        entityType?: string
        createdAt?: { gte?: Date; lte?: Date }
      } = {}

      if (userId) where.userId = userId
      if (organizationId) where.organizationId = organizationId
      if (action) where.action = { contains: action, mode: 'insensitive' }
      if (entityType) where.entityType = entityType
      if (startDate || endDate) {
        where.createdAt = {}
        if (startDate) where.createdAt.gte = new Date(startDate)
        if (endDate) where.createdAt.lte = new Date(endDate)
      }

      const [auditLogs, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        prisma.auditLog.count({ where }),
      ])

      const formattedLogs = auditLogs.map((log) => ({
        id: log.id,
        userId: log.userId,
        userName: log.user?.name || null,
        userEmail: log.user?.email || null,
        organizationId: log.organizationId,
        organizationName: log.organization?.name || null,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        description: log.description,
        metadata: log.metadata,
        ipAddress: log.ipAddress,
        createdAt: log.createdAt.toISOString(),
      }))

      return successResponse(paginatedResponse(formattedLogs, total, page, limit))
    }

    // Default: return overview data
    const [
      orgCount,
      userCounts,
      courseCount,
      cohortCount,
      recentAuditLogs,
    ] = await Promise.all([
      // Count organizations
      prisma.organization.count(),

      // Count users by role
      prisma.user.groupBy({
        by: ['role'],
        _count: { id: true },
      }),

      // Count courses
      prisma.course.count(),

      // Count cohorts
      prisma.cohort.count(),

      // Get recent audit logs
      prisma.auditLog.findMany({
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ])

    // Calculate user stats
    const usersByRole = userCounts.reduce((acc, item) => {
      acc[item.role] = (item._count as { id: number }).id
      return acc
    }, {} as Record<string, number>)

    const totalUsers = Object.values(usersByRole).reduce((a, b) => a + b, 0)

    return successResponse({
      data: {
        platformMetrics: {
          totalOrganizations: orgCount,
          totalUsers,
          totalCourses: courseCount,
          totalCohorts: cohortCount,
          totalLearners: usersByRole.learner || 0,
          totalMentors: usersByRole.mentor || 0,
          totalAdmins: usersByRole.admin || 0,
        },
        systemHealth: {
          status: 'healthy' as const, // Placeholder - could integrate with monitoring
          lastChecked: new Date().toISOString(),
        },
        recentAuditLogs: recentAuditLogs.map((log) => ({
          id: log.id,
          userId: log.userId,
          userName: log.user?.name || null,
          organizationId: log.organizationId,
          organizationName: log.organization?.name || null,
          action: log.action,
          entityType: log.entityType,
          description: log.description,
          createdAt: log.createdAt.toISOString(),
        })),
      },
    })
  })
}
