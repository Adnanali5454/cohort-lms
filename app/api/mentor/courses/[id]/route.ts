import prisma from '@/app/lib/prisma'
import {
    withApiHandler,
    requireRole,
    successResponse,
    notFoundResponse,
    forbiddenResponse,
} from '@/app/lib/api-utils'

// GET /api/mentor/courses/[id] - Get a single course the mentor has access to
export async function GET(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    return withApiHandler(async () => {
        const session = await requireRole(['mentor', 'admin'])
        const mentorId = session.user.id
        const { id } = await params

        // Verify the mentor is assigned to at least one cohort for this course
        const cohort = await prisma.cohort.findFirst({
            where: { mentorId, courseId: id },
        })

        if (!cohort) {
            return forbiddenResponse('You are not assigned to this course')
        }

        // Fetch full course with modules, contents (mentor + all), and cohorts
        const course = await prisma.course.findUnique({
            where: { id },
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
                cohorts: {
                    where: { mentorId },
                    select: {
                        id: true,
                        name: true,
                        status: true,
                        learnerCount: true,
                    },
                },
            },
        })

        if (!course) {
            return notFoundResponse('Course')
        }

        const courseData = {
            ...course,
            modules: course.modules.map((mod) => ({
                ...mod,
                contents: mod.contents.map((c) => ({
                    ...c,
                    canDownload: c.isDownloadable,
                })),
            })),
        }

        return successResponse({ data: courseData })
    })
}
