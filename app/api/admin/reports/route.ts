import { NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'
import { computeOrgNps, computeOrgCsat } from '@/app/lib/analytics'
import { HELD_SESSION_STATUSES } from '@/app/lib/attendance'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { searchParams } = new URL(request.url)

    const reportType = searchParams.get('type') || 'overview'
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const dateFilter = {
      ...(startDate && { gte: new Date(startDate) }),
      ...(endDate && { lte: new Date(endDate) }),
    }

    switch (reportType) {
      case 'overview': {
        const [
          totalUsers,
          newUsers,
          totalCourses,
          totalCohorts,
          activeCohorts,
          totalEnrollments,
          completedEnrollments,
          totalPlacements,
        ] = await Promise.all([
          prisma.user.count({ where: { organizationId, status: 'active' } }),
          prisma.user.count({
            where: {
              organizationId,
              createdAt: Object.keys(dateFilter).length > 0 ? dateFilter : undefined,
            },
          }),
          prisma.course.count({ where: { organizationId } }),
          prisma.cohort.count({ where: { organizationId } }),
          prisma.cohort.count({ where: { organizationId, status: 'active' } }),
          prisma.cohortLearner.count({
            where: { cohort: { organizationId } },
          }),
          prisma.cohortLearner.count({
            where: {
              cohort: { organizationId },
              completedAt: { not: null },
            },
          }),
          prisma.placement.count({
            where: {
              course: { organizationId },
              ...(Object.keys(dateFilter).length > 0 && { placementDate: dateFilter }),
            },
          }),
        ])

        return successResponse({
          type: 'overview',
          data: {
            totalUsers,
            newUsers,
            totalCourses,
            totalCohorts,
            activeCohorts,
            totalEnrollments,
            completedEnrollments,
            completionRate:
              totalEnrollments > 0
                ? (completedEnrollments / totalEnrollments) * 100
                : 0,
            totalPlacements,
          },
        })
      }

      case 'courses': {
        const courses = await prisma.course.findMany({
          where: { organizationId },
          select: {
            id: true,
            title: true,
            status: true,
            totalLearners: true,
            completionRate: true,
            avgRating: true,
            _count: {
              select: {
                cohorts: true,
                placements: true,
              },
            },
          },
          orderBy: { totalLearners: 'desc' },
        })

        return successResponse({
          type: 'courses',
          data: courses.map((c) => ({
            id: c.id,
            title: c.title,
            status: c.status,
            totalLearners: c.totalLearners,
            completionRate: c.completionRate,
            avgRating: c.avgRating,
            cohortCount: c._count.cohorts,
            placementsCount: c._count.placements,
          })),
        })
      }

      case 'cohorts': {
        const cohorts = await prisma.cohort.findMany({
          where: { organizationId },
          select: {
            id: true,
            name: true,
            status: true,
            learnerCount: true,
            avgProgress: true,
            avgScore: true,
            completionRate: true,
            attendanceRate: true,
            atRiskLearnersCount: true,
            course: { select: { title: true } },
            mentor: { select: { name: true } },
          },
          orderBy: { startDate: 'desc' },
        })

        return successResponse({
          type: 'cohorts',
          data: cohorts.map((c) => ({
            id: c.id,
            name: c.name,
            courseName: c.course.title,
            mentorName: c.mentor?.name || 'Unassigned',
            status: c.status,
            learnerCount: c.learnerCount,
            avgProgress: c.avgProgress,
            avgScore: c.avgScore,
            completionRate: c.completionRate,
            attendanceRate: c.attendanceRate,
            atRiskLearners: c.atRiskLearnersCount,
          })),
        })
      }

      case 'learners': {
        const learners = await prisma.user.findMany({
          where: { organizationId, role: 'learner', status: 'active' },
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
            enrollments: {
              select: {
                progress: true,
                score: true,
                status: true,
                completedAt: true,
              },
            },
            _count: {
              select: {
                submissions: true,
                certificates: true,
              },
            },
          },
          orderBy: { name: 'asc' },
        })

        return successResponse({
          type: 'learners',
          data: learners.map((l) => {
            const avgProgress =
              l.enrollments.length > 0
                ? l.enrollments.reduce((sum, e) => sum + e.progress, 0) /
                  l.enrollments.length
                : 0
            const avgScore =
              l.enrollments.length > 0
                ? l.enrollments.reduce((sum, e) => sum + e.score, 0) /
                  l.enrollments.length
                : 0
            const completedCourses = l.enrollments.filter(
              (e) => e.completedAt !== null
            ).length

            return {
              id: l.id,
              name: l.name,
              email: l.email,
              enrollmentCount: l.enrollments.length,
              completedCourses,
              avgProgress,
              avgScore,
              submissionCount: l._count.submissions,
              certificateCount: l._count.certificates,
              joinedAt: l.createdAt,
            }
          }),
        })
      }

      case 'placements': {
        const placements = await prisma.placement.findMany({
          where: {
            course: { organizationId },
            ...(Object.keys(dateFilter).length > 0 && { placementDate: dateFilter }),
          },
          select: {
            id: true,
            company: true,
            role: true,
            ctc: true,
            placementDate: true,
            user: { select: { name: true, email: true } },
            course: { select: { title: true } },
            cohortName: true,
          },
          orderBy: { placementDate: 'desc' },
        })

        // Group by company
        const byCompany = placements.reduce(
          (acc, p) => {
            acc[p.company] = (acc[p.company] || 0) + 1
            return acc
          },
          {} as Record<string, number>
        )

        // Group by course
        const byCourse = placements.reduce(
          (acc, p) => {
            acc[p.course.title] = (acc[p.course.title] || 0) + 1
            return acc
          },
          {} as Record<string, number>
        )

        return successResponse({
          type: 'placements',
          data: {
            total: placements.length,
            placements: placements.map((p) => ({
              id: p.id,
              learnerName: p.user.name,
              learnerEmail: p.user.email,
              company: p.company,
              role: p.role,
              ctc: p.ctc,
              courseName: p.course.title,
              cohortName: p.cohortName,
              placementDate: p.placementDate,
            })),
            byCompany,
            byCourse,
          },
        })
      }

      case 'sessions': {
        // Scope to org via cohort (supports both legacy cohortId and multi-cohort sessionCohorts)
        const orgCohortIds = (
          await prisma.cohort.findMany({
            where: { organizationId },
            select: { id: true },
          })
        ).map((c) => c.id)

        const sessionsWhere = {
          // Only held (completed) sessions count toward attendance — consistent
          // with computeOrgAttendance and the admin dashboard.
          status: { in: HELD_SESSION_STATUSES },
          OR: [
            { cohortId: { in: orgCohortIds } },
            { sessionCohorts: { some: { cohortId: { in: orgCohortIds } } } },
          ],
          ...(Object.keys(dateFilter).length > 0 && { scheduledAt: dateFilter }),
        }

        const sessions = await prisma.liveSession.findMany({
          where: sessionsWhere,
          select: {
            id: true,
            title: true,
            scheduledAt: true,
            status: true,
            cohortId: true,
            cohort: {
              select: {
                id: true,
                name: true,
                course: { select: { title: true } },
              },
            },
            sessionCohorts: {
              select: {
                cohort: {
                  select: {
                    id: true,
                    name: true,
                    course: { select: { title: true } },
                  },
                },
              },
            },
            attendance: {
              select: { learnerId: true },
            },
          },
          orderBy: { scheduledAt: 'desc' },
        })

        // Collect all distinct cohort IDs referenced by these sessions
        const sessionCohortIdSet = new Set<string>()
        for (const s of sessions) {
          if (s.sessionCohorts.length > 0) {
            s.sessionCohorts.forEach((sc) => sessionCohortIdSet.add(sc.cohort.id))
          }
          // Always include legacy cohortId as well (may overlap with sessionCohorts)
          if (s.cohortId) sessionCohortIdSet.add(s.cohortId)
        }

        // Fetch learners for all cohorts involved (deduplicated per session below)
        const cohortLearnersMap = new Map<
          string,
          { learnerId: string; learner: { name: string; email: string } }[]
        >()

        if (sessionCohortIdSet.size > 0) {
          const enrollments = await prisma.cohortLearner.findMany({
            where: { cohortId: { in: Array.from(sessionCohortIdSet) } },
            select: {
              cohortId: true,
              learnerId: true,
              learner: { select: { name: true, email: true } },
            },
          })
          for (const e of enrollments) {
            const list = cohortLearnersMap.get(e.cohortId) ?? []
            list.push({ learnerId: e.learnerId, learner: e.learner })
            cohortLearnersMap.set(e.cohortId, list)
          }
        }

        // Build flat per-session×learner rows
        const tableRows: Record<string, string | number>[] = []
        let totalPresent = 0
        let totalAbsent = 0

        for (const s of sessions) {
          const attendedSet = new Set(s.attendance.map((a) => a.learnerId))

          // Determine cohort entries — prefer sessionCohorts; fall back to legacy cohort
          const cohortEntries: { id: string; name: string; course: { title: string } | null }[] =
            s.sessionCohorts.length > 0
              ? s.sessionCohorts.map((sc) => sc.cohort)
              : s.cohort
                ? [{ id: s.cohort.id, name: s.cohort.name, course: s.cohort.course }]
                : []

          // Collect learners across all cohorts, deduplicating by learnerId
          const seenLearners = new Set<string>()
          const allLearners: {
            learnerId: string
            learner: { name: string; email: string }
            cohortName: string
            courseName: string
          }[] = []

          for (const cohortEntry of cohortEntries) {
            const learners =
              cohortEntry.id
                ? (cohortLearnersMap.get(cohortEntry.id) ?? [])
                : []
            for (const cl of learners) {
              if (!seenLearners.has(cl.learnerId)) {
                seenLearners.add(cl.learnerId)
                allLearners.push({
                  learnerId: cl.learnerId,
                  learner: cl.learner,
                  cohortName: cohortEntry.name,
                  courseName: cohortEntry.course?.title ?? '—',
                })
              }
            }
          }

          for (const cl of allLearners) {
            const attended = attendedSet.has(cl.learnerId)
            if (attended) totalPresent++
            else totalAbsent++

            tableRows.push({
              sessionTitle: s.title,
              sessionDate: s.scheduledAt.toISOString(),
              sessionStatus: s.status,
              cohortName: cl.cohortName,
              courseName: cl.courseName,
              learnerName: cl.learner.name,
              learnerEmail: cl.learner.email,
              attended: attended ? 'Present' : 'Absent',
            })
          }
        }

        const totalLearnerSlots = totalPresent + totalAbsent
        const averageAttendanceRate =
          totalLearnerSlots > 0
            ? Math.round((totalPresent / totalLearnerSlots) * 100)
            : 0

        return successResponse({
          type: 'sessions',
          data: {
            summary: {
              totalSessions: sessions.length,
              averageAttendanceRate,
              totalPresent,
              totalAbsent,
            },
            sessions: tableRows,
          },
        })
      }

      case 'last-signin': {
        // Active = learners who signed in / were active within the selected
        // range; defaults to the last 7 days when no range is chosen.
        const signinFilter =
          Object.keys(dateFilter).length > 0
            ? dateFilter
            : { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
        const [activeList, totalLearners] = await Promise.all([
          prisma.user.findMany({
            where: {
              organizationId,
              role: 'learner',
              status: 'active',
              lastLogin: signinFilter,
            },
            select: { id: true, name: true, email: true, lastLogin: true },
            orderBy: { lastLogin: 'desc' },
          }),
          prisma.user.count({
            where: { organizationId, role: 'learner', status: 'active' },
          }),
        ])

        return successResponse({
          type: 'last-signin',
          data: {
            activeLearners: activeList.length,
            totalLearners,
            activeRate:
              totalLearners > 0
                ? Math.round((activeList.length / totalLearners) * 100)
                : 0,
            // Drill-down list backing the metric — exportable in the UI.
            learners: activeList.map((l) => ({
              name: l.name,
              email: l.email,
              lastLogin: l.lastLogin,
            })),
          },
        })
      }

      case 'nps': {
        // Single source of truth — matches the admin dashboard's NPS exactly.
        const nps = await computeOrgNps(organizationId, dateFilter)
        return successResponse({ type: 'nps', data: nps })
      }

      case 'csat': {
        // Single source of truth — matches the admin dashboard's CSAT exactly.
        const csat = await computeOrgCsat(organizationId, dateFilter)
        return successResponse({ type: 'csat', data: csat })
      }

      default:
        return errorResponse('Invalid report type')
    }
  })
}
