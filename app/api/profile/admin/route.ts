import prisma from '@/app/lib/prisma'
import { withApiHandler, requireAuth, successResponse, errorResponse } from '@/app/lib/api-utils'

// GET /api/profile/admin - Get admin-specific profile data
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id

    // Ensure user is an admin
    if (session.user.role !== 'admin') {
      return errorResponse('Access denied. Admin role required.', 403)
    }

    const organizationId = session.user.organizationId
    if (!organizationId) {
      return errorResponse('Admin must be associated with an organization', 400)
    }

    // Fetch admin data in parallel
    const [organization, userCounts, courseCount, cohortCount, recentActions] = await Promise.all([
      // Get organization info
      prisma.organization.findUnique({
        where: { id: organizationId },
        select: {
          id: true,
          name: true,
        },
      }),

      // Get user counts by role
      prisma.user.groupBy({
        by: ['role'],
        where: { organizationId },
        _count: { id: true },
      }),

      // Get course count
      prisma.course.count({
        where: { organizationId },
      }),

      // Get cohort count
      prisma.cohort.count({
        where: { organizationId },
      }),

      // Get recent audit logs for this admin
      prisma.auditLog.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          id: true,
          action: true,
          entityType: true,
          description: true,
          createdAt: true,
        },
      }),
    ])

    if (!organization) {
      return errorResponse('Organization not found', 404)
    }

    // Calculate user stats from grouped counts
    const usersByRole = userCounts.reduce((acc, item) => {
      acc[item.role] = (item._count as { id: number }).id
      return acc
    }, {} as Record<string, number>)

    const totalUsers = Object.values(usersByRole).reduce((a, b) => a + b, 0)
    const totalLearners = usersByRole.learner || 0
    const totalMentors = usersByRole.mentor || 0

    // Admin permissions - derived from role
    const permissions = [
      'manage_users',
      'manage_courses',
      'manage_cohorts',
      'view_reports',
      'manage_settings',
      'manage_announcements',
    ]

    return successResponse({
      data: {
        accessScope: {
          role: 'admin' as const,
          organizationId,
          organizationName: organization.name,
          permissions,
        },
        recentActions: recentActions.map((log) => ({
          id: log.id,
          action: log.action,
          entityType: log.entityType,
          description: log.description,
          createdAt: log.createdAt.toISOString(),
        })),
        orgStats: {
          totalUsers,
          totalCourses: courseCount,
          totalCohorts: cohortCount,
          totalLearners,
          totalMentors,
        },
      },
    })
  })
}
