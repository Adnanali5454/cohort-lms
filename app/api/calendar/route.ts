import prisma from '@/app/lib/prisma'
import {
    successResponse,
    errorResponse,
    requireOrganization,
    withApiHandler,
} from '@/app/lib/api-utils'
import { NextRequest } from 'next/server'

export const dynamic = 'force-dynamic'

// GET /api/calendar — Get calendar events (sessions, assignments, assessments) for a date range
export async function GET(request: NextRequest) {
    return withApiHandler(async () => {
        const session = await requireOrganization()
        const { searchParams } = new URL(request.url)

        const startDate = searchParams.get('start')
        const endDate = searchParams.get('end')

        if (!startDate || !endDate) {
            return errorResponse('start and end dates are required (ISO format)')
        }

        const start = new Date(startDate)
        const end = new Date(endDate)
        const userId = session.user.id
        const userRole = session.user.role
        const organizationId = session.user.organizationId

        // Determine which cohort IDs the user has access to
        let cohortIds: string[] = []

        if (userRole === 'learner') {
            const enrollments = await prisma.cohortLearner.findMany({
                where: { learnerId: userId },
                select: { cohortId: true },
            })
            cohortIds = enrollments.map((e) => e.cohortId)
        } else if (userRole === 'mentor') {
            const mentorCohorts = await prisma.cohort.findMany({
                where: { mentorId: userId },
                select: { id: true },
            })
            cohortIds = mentorCohorts.map((c) => c.id)
        } else if (userRole === 'admin' && organizationId) {
            const orgCohorts = await prisma.cohort.findMany({
                where: { organizationId },
                select: { id: true },
            })
            cohortIds = orgCohorts.map((c) => c.id)
        }

        const OR_conditions: any[] = []
        if (cohortIds.length > 0) {
            OR_conditions.push({ cohortId: { in: cohortIds } })
            OR_conditions.push({ sessionCohorts: { some: { cohortId: { in: cohortIds } } } })
        }

        if (userRole === 'learner') {
            OR_conditions.push({ sessionType: 'review', learnerId: userId })
        } else if (userRole === 'mentor') {
            OR_conditions.push({ sessionType: 'review', mentorId: userId })
        } else if (organizationId) {
            OR_conditions.push({ sessionType: 'review', organizationId })
        } else if (userRole === 'super_admin') {
            OR_conditions.push({ sessionType: 'review' })
        }

        if (OR_conditions.length === 0) {
            return successResponse({ events: [] })
        }

        // Fetch sessions, assignments, and assessments in parallel
        const [sessions, assignments, assessments] = await Promise.all([
            prisma.liveSession.findMany({
                where: {
                    OR: OR_conditions,
                    scheduledAt: { gte: start, lte: end },
                },
                include: {
                    cohort: {
                        select: { id: true, name: true, course: { select: { title: true } } },
                    },
                    sessionCohorts: {
                        include: {
                            cohort: {
                                select: { id: true, name: true, course: { select: { title: true } } },
                            },
                        },
                    },
                    mentor: {
                        select: { id: true, name: true },
                    },
                    learner: {
                        select: { id: true, name: true },
                    },
                },
                orderBy: { scheduledAt: 'asc' },
            }),
            prisma.assignment.findMany({
                where: {
                    cohortId: { in: cohortIds },
                    dueDate: { gte: start, lte: end },
                },
                include: {
                    cohort: {
                        select: { id: true, name: true },
                    },
                },
                orderBy: { dueDate: 'asc' },
            }),
            prisma.assessment.findMany({
                where: {
                    cohortId: { in: cohortIds },
                    availableFrom: { not: null, gte: start, lte: end },
                },
                include: {
                    cohort: {
                        select: { id: true, name: true },
                    },
                },
                orderBy: { availableFrom: 'asc' },
            }),
        ])

        // Normalize into calendar events
        type CalendarEvent = {
            id: string
            title: string
            type: 'session' | 'assignment' | 'assessment'
            date: string
            time?: string
            duration?: number
            cohortName: string
            courseName?: string
            meetingLink?: string | null
            status?: string
        }

        const events: CalendarEvent[] = [
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ...sessions.map((s: any) => {
                // Prefer sessionCohorts, fall back to legacy cohort
                const cohortNames = s.sessionCohorts?.length
                    ? s.sessionCohorts.map((sc: any) => sc.cohort.name).join(', ')
                    : s.cohort?.name || (s.sessionType === 'review' ? '1-on-1 Review' : 'Unknown')
                const courseName = s.sessionCohorts?.length
                    ? s.sessionCohorts[0]?.cohort?.course?.title
                    : s.cohort?.course?.title || (s.sessionType === 'review' ? '1-on-1 Review' : undefined)
                
                let title = s.title
                if (s.sessionType === 'review') {
                    if (userRole === 'learner') {
                        title = `Review session with ${s.mentor?.name ?? 'your mentor'}`
                    } else {
                        title = `Review session with ${s.learner?.name ?? 'learner'}`
                    }
                }
                
                return {
                    id: s.id,
                    title,
                    type: 'session' as const,
                    date: s.scheduledAt.toISOString(),
                    time: s.scheduledAt.toISOString(),
                    duration: s.duration,
                    cohortName: cohortNames,
                    courseName,
                    meetingLink: s.meetingLink,
                    status: s.status,
                    sessionType: s.sessionType,
                }
            }),
            ...assignments.map((a) => ({
                id: a.id,
                title: a.title,
                type: 'assignment' as const,
                date: a.dueDate.toISOString(),
                cohortName: a.cohort?.name ?? 'Course Assignment',
                status: 'due',
            })),
            ...assessments.map((a) => ({
                id: a.id,
                title: a.title,
                type: 'assessment' as const,
                date: a.availableFrom!.toISOString(),
                duration: a.duration,
                cohortName: a.cohort.name,
                status: a.status,
            })),
        ]

        // Sort by date
        events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

        return successResponse({ events })
    })
}
