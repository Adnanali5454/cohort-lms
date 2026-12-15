import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import { withApiHandler, requireRole, requireOrganization } from '@/app/lib/api-utils'

export const dynamic = 'force-dynamic'

function formatDate(date: Date | string | null) {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { searchParams } = new URL(request.url)

    const search = searchParams.get('search')
    const status = searchParams.get('status') // on_track, ahead, at_risk
    const cohortId = searchParams.get('cohortId')
    const courseId = searchParams.get('courseId')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')
    const sortBy = searchParams.get('sortBy') || 'name'
    const sortOrder = searchParams.get('sortOrder') || 'asc'

    const statuses = status ? status.split(',').filter(Boolean) : []
    const cohortIds = cohortId ? cohortId.split(',').filter(Boolean) : []
    const courseIds = courseId ? courseId.split(',').filter(Boolean) : []

    // Build where clause for users
    const userWhere: Record<string, unknown> = {
      organizationId,
      role: 'learner' as const,
      status: 'active' as const,
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { email: { contains: search, mode: 'insensitive' as const } },
          { phone: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
      ...(dateFrom && { createdAt: { gte: new Date(dateFrom) } }),
      ...(dateTo && {
        createdAt: {
          ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
          lte: new Date(dateTo + 'T23:59:59.999Z'),
        },
      }),
    }

    let learnersWithStats: Array<{
      name: string;
      email: string;
      phone: string | null;
      cohortName: string;
      avgProgress: number;
      status: string;
      createdAt: Date | string;
      lastLogin: Date | string | null;
    }> = []

    // If filtering by cohort, course, or enrollment status, we need to filter through enrollments
    if (cohortIds.length > 0 || courseIds.length > 0 || statuses.length > 0) {
      const enrollmentWhere: Record<string, unknown> = {
        cohort: {
          organizationId,
          ...(courseIds.length > 0 && { courseId: { in: courseIds } }),
        },
        ...(cohortIds.length > 0 && { cohortId: { in: cohortIds } }),
        ...(statuses.length > 0 && { status: { in: statuses } }),
        learner: {
          organizationId,
          role: 'learner',
          status: 'active',
          ...(search && {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
              { phone: { contains: search, mode: 'insensitive' as const } },
            ],
          }),
          ...(dateFrom && { createdAt: { gte: new Date(dateFrom) } }),
          ...(dateTo && {
            createdAt: {
              ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
              lte: new Date(dateTo + 'T23:59:59.999Z'),
            },
          }),
        },
      }

      // Determine safe orderBy for enrollment path
      const enrollmentOrderBy: Record<string, unknown> =
        sortBy === 'enrolledAt'
          ? { enrolledAt: sortOrder as 'asc' | 'desc' }
          : ['name', 'email', 'createdAt', 'lastLogin'].includes(sortBy)
            ? { learner: { [sortBy]: sortOrder } }
            : { learner: { name: 'asc' } }

      const enrollments = await prisma.cohortLearner.findMany({
        where: enrollmentWhere,
        include: {
          learner: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
              phone: true,
              createdAt: true,
              lastLogin: true,
              enrollments: {
                select: {
                  progress: true,
                  score: true,
                  status: true,
                },
              },
              _count: {
                select: {
                  enrollments: true,
                  submissions: true,
                  certificates: true,
                },
              },
            },
          },
          cohort: {
            select: {
              id: true,
              name: true,
              course: { select: { id: true, title: true } },
            },
          },
        },
        orderBy: enrollmentOrderBy,
      })

      learnersWithStats = enrollments.map((e) => {
        const allEnrollments = e.learner.enrollments
        const avgProgress =
          allEnrollments.length > 0
            ? allEnrollments.reduce((sum, en) => sum + en.progress, 0) / allEnrollments.length
            : 0
        const atRiskCount = allEnrollments.filter((en) => en.status === 'at_risk').length

        return {
          name: e.learner.name,
          email: e.learner.email,
          phone: e.learner.phone,
          cohortName: e.cohort.name,
          avgProgress,
          status: atRiskCount > 0 ? "at_risk" : e.learner._count.enrollments > 0 ? "on_track" : "not_enrolled",
          createdAt: e.learner.createdAt,
          lastLogin: e.learner.lastLogin,
        }
      })
    } else {
      // No specific cohort/course/status filters - get all learners matching userWhere
      const orderBy: Record<string, string> = {}
      if (['name', 'email', 'createdAt', 'lastLogin'].includes(sortBy)) {
        orderBy[sortBy] = sortOrder
      } else {
        orderBy.name = 'asc'
      }

      const learners = await prisma.user.findMany({
        where: userWhere,
        orderBy,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatarUrl: true,
          createdAt: true,
          lastLogin: true,
          enrollments: {
            select: {
              progress: true,
              score: true,
              status: true,
              enrolledAt: true,
              cohort: {
                select: {
                  name: true,
                },
              },
            },
          },
          _count: {
            select: {
              enrollments: true,
            },
          },
        },
      })

      learnersWithStats = learners.map((l) => {
        const avgProgress =
          l.enrollments.length > 0
            ? l.enrollments.reduce((sum, e) => sum + e.progress, 0) / l.enrollments.length
            : 0
        const atRiskCount = l.enrollments.filter((e) => e.status === 'at_risk').length
        // For cohort name, join multiple cohort names if they are enrolled in more than one
        const cohortName = l.enrollments.map((e) => e.cohort.name).join('; ')

        return {
          name: l.name,
          email: l.email,
          phone: l.phone,
          cohortName,
          avgProgress,
          status: atRiskCount > 0 ? "at_risk" : l._count.enrollments > 0 ? "on_track" : "not_enrolled",
          createdAt: l.createdAt,
          lastLogin: l.lastLogin,
        }
      })
    }

    // Generate CSV content
    const headers = ["name", "email", "phone", "cohort", "progress", "status", "joined", "last seen"]
    const rows = learnersWithStats.map((l) => [
      l.name,
      l.email,
      l.phone ?? "",
      l.cohortName,
      `${l.avgProgress.toFixed(0)}%`,
      l.status,
      formatDate(l.createdAt),
      formatDate(l.lastLogin),
    ])

    const csvContent = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n")

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="learners_export.csv"',
      },
    })
  })
}
