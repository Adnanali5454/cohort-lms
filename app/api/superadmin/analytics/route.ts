import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import { withApiHandler, requireRole, successResponse } from '@/app/lib/api-utils'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    await requireRole(['super_admin'])

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || '30' // days

    const periodDays = parseInt(period)
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - periodDays)

    // Get daily registration counts
    const userRegistrations = await prisma.user.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: { gte: startDate },
      },
      _count: { id: true },
    })

    // Get organizations created
    const orgCreations = await prisma.organization.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: { gte: startDate },
      },
      _count: { id: true },
    })

    // Get enrollment trends
    const enrollments = await prisma.cohortLearner.groupBy({
      by: ['enrolledAt'],
      where: {
        enrolledAt: { gte: startDate },
      },
      _count: { id: true },
    })

    // Get user distribution by role
    const usersByRole = await prisma.user.groupBy({
      by: ['role'],
      _count: { id: true },
    })

    // Get organization distribution by status
    const orgsByStatus = await prisma.organization.groupBy({
      by: ['status'],
      _count: { id: true },
    })

    // Get course distribution by status
    const coursesByStatus = await prisma.course.groupBy({
      by: ['status'],
      _count: { id: true },
    })

    // Get top performing courses by enrollment
    const topCourses = await prisma.course.findMany({
      take: 10,
      select: {
        id: true,
        title: true,
        organization: {
          select: { name: true },
        },
        _count: {
          select: {
            cohorts: true,
          },
        },
      },
      orderBy: {
        cohorts: { _count: 'desc' },
      },
    })

    // Get completion rates
    const completedEnrollments = await prisma.cohortLearner.count({
      where: { status: 'completed' },
    })
    const totalEnrollments = await prisma.cohortLearner.count()

    // Get submission stats
    const submissions = await prisma.submission.groupBy({
      by: ['status'],
      _count: { id: true },
    })

    return successResponse({
      period: periodDays,
      trends: {
        userRegistrations: aggregateByDate(userRegistrations, periodDays),
        organizationCreations: aggregateByDate(orgCreations, periodDays),
        enrollments: aggregateByDate(enrollments, periodDays),
      },
      distributions: {
        usersByRole: usersByRole.reduce(
          (acc, item) => {
            acc[item.role] = item._count.id
            return acc
          },
          {} as Record<string, number>
        ),
        organizationsByStatus: orgsByStatus.reduce(
          (acc, item) => {
            acc[item.status || 'active'] = item._count.id
            return acc
          },
          {} as Record<string, number>
        ),
        coursesByStatus: coursesByStatus.reduce(
          (acc, item) => {
            acc[item.status] = item._count.id
            return acc
          },
          {} as Record<string, number>
        ),
        submissionsByStatus: submissions.reduce(
          (acc, item) => {
            acc[item.status] = item._count.id
            return acc
          },
          {} as Record<string, number>
        ),
      },
      metrics: {
        overallCompletionRate:
          totalEnrollments > 0
            ? ((completedEnrollments / totalEnrollments) * 100).toFixed(1)
            : 0,
        totalEnrollments,
        completedEnrollments,
      },
      topCourses: topCourses.map((course) => ({
        id: course.id,
        title: course.title,
        organization: course.organization.name,
        cohortCount: course._count.cohorts,
      })),
    })
  })
}

// Helper function to aggregate data by date
function aggregateByDate(data: any[], periodDays: number) {
  const result: { date: string; count: number }[] = []
  const now = new Date()

  for (let i = periodDays - 1; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const dateStr = date.toISOString().split('T')[0]

    const count = data.filter((item) => {
      const dateField = item.createdAt || item.enrolledAt
      if (!dateField) return false
      const itemDate = new Date(dateField).toISOString().split('T')[0]
      return itemDate === dateStr
    }).length

    result.push({ date: dateStr, count })
  }

  return result
}
