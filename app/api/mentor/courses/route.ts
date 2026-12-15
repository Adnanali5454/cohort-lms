import prisma from '@/app/lib/prisma'
import {
    withApiHandler,
    requireRole,
    successResponse,
} from '@/app/lib/api-utils'

// GET /api/mentor/courses - Get courses linked to mentor's cohorts
export async function GET() {
    return withApiHandler(async () => {
        const session = await requireRole(['mentor', 'admin'])
        const mentorId = session.user.id

        // Get mentor's cohorts with course data
        const cohorts = await prisma.cohort.findMany({
            where: { mentorId },
            include: {
                course: {
                    include: {
                        modules: {
                            orderBy: { order: 'asc' },
                            include: {
                                contents: {
                                    where: {
                                        audience: { in: ['all', 'mentor'] },
                                    },
                                    orderBy: { order: 'asc' },
                                },
                            },
                        },
                    },
                },
            },
        })

        // Deduplicate courses (a mentor could have multiple cohorts for the same course)
        const courseMap = new Map<string, any>()

        cohorts.forEach((cohort) => {
            if (!courseMap.has(cohort.course.id)) {
                courseMap.set(cohort.course.id, {
                    ...cohort.course,
                    cohorts: [],
                    modules: cohort.course.modules.map((mod) => ({
                        ...mod,
                        contents: mod.contents.map((c) => ({
                            ...c,
                            canDownload: c.isDownloadable,
                        })),
                    })),
                })
            }
            courseMap.get(cohort.course.id).cohorts.push({
                id: cohort.id,
                name: cohort.name,
                status: cohort.status,
                learnerCount: cohort.learnerCount,
            })
        })

        const courses = Array.from(courseMap.values())

        return successResponse({ data: courses })
    })
}
