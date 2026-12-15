import { NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import { withApiHandler, requireRole, requireOrganization } from '@/app/lib/api-utils'

export async function GET() {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!

    const [
      totalUsers,
      activeCourses,
      activeCohorts,
      totalPlacements,
      cohortMetrics,
      feedbackMetrics,
    ] = await Promise.all([
      prisma.user.count({ where: { organizationId, status: 'active' } }),
      prisma.course.count({ where: { organizationId, status: 'active' } }),
      prisma.cohort.count({ where: { organizationId, status: 'active' } }),
      prisma.placement.count({ where: { course: { organizationId } } }),
      prisma.cohort.aggregate({
        where: { organizationId },
        _avg: {
          completionRate: true,
          attendanceRate: true,
        },
      }),
      prisma.feedback.aggregate({
        where: { user: { organizationId } },
        _avg: {
          npsScore: true,
          rating: true,
        },
      }),
    ])

    const avgCompletionRate = cohortMetrics._avg.completionRate ?? 0
    const avgAttendance = cohortMetrics._avg.attendanceRate ?? 0
    const avgNps = feedbackMetrics._avg.npsScore ?? 0
    const avgCsat = feedbackMetrics._avg.rating ?? 0

    const rows = [
      ['Metric', 'Value'],
      ['Total Users', String(totalUsers)],
      ['Active Courses', String(activeCourses)],
      ['Active Cohorts', String(activeCohorts)],
      ['Total Placements', String(totalPlacements)],
      ['Avg Completion Rate (%)', avgCompletionRate.toFixed(2)],
      ['Avg Attendance (%)', avgAttendance.toFixed(2)],
      ['Avg NPS Score', avgNps.toFixed(2)],
      ['Avg CSAT Rating', avgCsat.toFixed(2)],
    ]

    const csv = rows.map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n')

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="dashboard-report-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    })
  })
}
