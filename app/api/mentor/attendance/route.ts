import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  forbiddenResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const cohortId = searchParams.get('cohortId')
    const sessionId = searchParams.get('sessionId')

    // Get cohort IDs based on role
    let cohortIds: string[] = []

    if (session.user.role === 'admin') {
      // Admin sees all cohorts in their organization
      const orgCohorts = await prisma.cohort.findMany({
        where: { organizationId: session.user.organizationId! },
        select: { id: true },
      })
      cohortIds = orgCohorts.map((c) => c.id)
    } else {
      // Mentor sees only their assigned cohorts
      const mentorCohorts = await prisma.cohort.findMany({
        where: { mentorId: session.user.id },
        select: { id: true },
      })
      cohortIds = mentorCohorts.map((c) => c.id)
    }

    if (cohortId && !cohortIds.includes(cohortId)) {
      return forbiddenResponse('You do not have access to this cohort')
    }

    // Get sessions with attendance — match via legacy cohortId OR multi-cohort sessionCohorts join
    const cohortFilter = cohortId ? [cohortId] : cohortIds
    const where = sessionId
      ? { id: sessionId }
      : {
          OR: [
            { cohortId: { in: cohortFilter } },
            { sessionCohorts: { some: { cohortId: { in: cohortFilter } } } },
          ],
        }

    const [sessions, total] = await Promise.all([
      prisma.liveSession.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scheduledAt: 'desc' },
        include: {
          cohort: {
            select: { id: true, name: true, _count: { select: { learners: true } } },
          },
          sessionCohorts: {
            include: {
              cohort: {
                select: { id: true, name: true, _count: { select: { learners: true } } },
              },
            },
          },
          attendance: true,
        },
      }),
      prisma.liveSession.count({ where }),
    ])

    // Get learner info for each session — aggregated across ALL cohorts (legacy + sessionCohorts)
    const sessionsWithDetails = await Promise.all(
      sessions.map(async (s) => {
        // Collect all unique cohort IDs for this session
        const cohortIdSet = new Set<string>()
        if (s.cohortId) cohortIdSet.add(s.cohortId)
        for (const sc of s.sessionCohorts) cohortIdSet.add(sc.cohortId)
        const allCohortIds = Array.from(cohortIdSet)

        // Fetch all enrolled learners across every cohort attached to this session
        const enrolledLearners = allCohortIds.length > 0
          ? await prisma.cohortLearner.findMany({
              where: { cohortId: { in: allCohortIds } },
              include: {
                learner: {
                  select: { id: true, name: true, email: true, avatarUrl: true },
                },
                cohort: { select: { id: true, name: true } },
              },
            })
          : []

        // Deduplicate learners by id (a learner enrolled in multiple cohorts of the same session counts once)
        const seenLearnerIds = new Set<string>()
        const uniqueLearners = enrolledLearners.filter((el) => {
          if (seenLearnerIds.has(el.learnerId)) return false
          seenLearnerIds.add(el.learnerId)
          return true
        })

        // Map attendance records by learnerId
        const attendanceMap = new Map(s.attendance.map((a) => [a.learnerId, a]))

        const attendanceDetails = uniqueLearners.map((el) => {
          const record = attendanceMap.get(el.learnerId)
          return {
            learnerId: el.learner.id,
            learner: el.learner,
            cohortName: el.cohort.name,
            attended: !!record,
            joinedAt: record?.joinedAt || null,
            leftAt: record?.leftAt || null,
            duration: record?.duration || null,
            isOverridden: record?.isOverridden || false,
            overrideReason: record?.overrideReason || null,
          }
        })

        const totalLearners = uniqueLearners.length
        const presentCount = attendanceDetails.filter((a) => a.attended).length

        // For backward compat: cohort field shows the legacy cohort, plus include cohorts array
        const cohortsForDisplay =
          s.sessionCohorts.length > 0
            ? s.sessionCohorts.map((sc) => sc.cohort)
            : s.cohort
              ? [s.cohort]
              : []

        return {
          id: s.id,
          title: s.title,
          scheduledAt: s.scheduledAt,
          duration: s.duration,
          status: s.status,
          cohort: s.cohort,
          cohorts: cohortsForDisplay,
          totalLearners,
          attendeeCount: presentCount,
          attendanceRate:
            totalLearners > 0
              ? (presentCount / totalLearners) * 100
              : 0,
          attendance: attendanceDetails,
        }
      })
    )

    return successResponse(paginatedResponse(sessionsWithDetails, total, page, limit))
  })
}
