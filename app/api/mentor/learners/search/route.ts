import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

// GET /api/mentor/learners/search?search=query&cohortId=xxx
// Search for learners in the mentor's organization (for enrollment)
export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const { searchParams } = new URL(request.url)

    const search = searchParams.get('search')
    const cohortId = searchParams.get('cohortId')

    if (!search || search.length < 2) {
      return errorResponse('Search query must be at least 2 characters')
    }

    // If cohortId provided, verify mentor has access
    if (cohortId) {
      const cohort = await prisma.cohort.findUnique({
        where: { id: cohortId },
        select: { mentorId: true, organizationId: true },
      })

      if (!cohort) {
        return errorResponse('Cohort not found')
      }

      if (cohort.mentorId !== session.user.id && session.user.role !== 'admin') {
        return errorResponse('You are not assigned to this cohort')
      }
    }

    const organizationId = session.user.organizationId

    const learners = await prisma.user.findMany({
      where: {
        organizationId,
        role: 'learner',
        status: 'active',
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
      },
      take: 10,
      orderBy: { name: 'asc' },
    })

    return successResponse(learners)
  })
}
