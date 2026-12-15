import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

// GET /api/admin/users/search - Search users by name/email for autocomplete
export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { searchParams } = new URL(request.url)

    const query = searchParams.get('q') || ''
    const role = searchParams.get('role') // Optional: filter by role
    const cohortId = searchParams.get('cohortId') // Optional: filter by cohort
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50)

    if (query.length < 2) {
      return errorResponse('Query must be at least 2 characters', 400)
    }

    // Build base query
    const whereClause: Record<string, unknown> = {
      organizationId,
      OR: [
        { name: { contains: query, mode: 'insensitive' as const } },
        { email: { contains: query, mode: 'insensitive' as const } },
        { phone: { contains: query, mode: 'insensitive' as const } },
      ],
    }

    // Filter by role if specified
    if (role) {
      whereClause.role = role
    }

    // Filter by cohort if specified
    if (cohortId) {
      whereClause.enrollments = {
        some: { cohortId },
      }
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      take: limit,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        role: true,
        enrollments: {
          select: {
            cohort: {
              select: {
                id: true,
                name: true,
                course: {
                  select: { id: true, title: true },
                },
              },
            },
          },
        },
      },
    })

    // Format response
    const formattedUsers = users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      role: user.role,
      enrolledCohorts: user.enrollments.map((e) => ({
        cohortId: e.cohort.id,
        cohortName: e.cohort.name,
        courseId: e.cohort.course.id,
        courseName: e.cohort.course.title,
      })),
    }))

    return successResponse(formattedUsers)
  })
}
