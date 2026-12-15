import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
  forbiddenResponse,
} from '@/app/lib/api-utils'

// POST /api/admin/modules/reorder
// Body: { courseId: string, moduleIds: string[] }
// Updates module order sequentially: moduleIds[0] → order 1, moduleIds[1] → order 2, etc.
export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()
    const { courseId, moduleIds } = body

    if (!courseId || !Array.isArray(moduleIds) || moduleIds.length === 0) {
      return errorResponse('courseId and moduleIds array are required')
    }

    // Verify course belongs to this organization
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { organizationId: true },
    })

    if (!course) {
      return errorResponse('Course not found', 404)
    }

    if (course.organizationId !== organizationId) {
      return forbiddenResponse('Course does not belong to your organization')
    }

    // Validate all moduleIds belong to this course
    const existingModules = await prisma.module.findMany({
      where: { id: { in: moduleIds }, courseId },
      select: { id: true },
    })

    if (existingModules.length !== moduleIds.length) {
      return errorResponse('One or more modules do not belong to this course')
    }

    // Update order sequentially inside a transaction
    await prisma.$transaction(
      (moduleIds as string[]).map((id, index) =>
        prisma.module.update({
          where: { id },
          data: { order: index + 1 },
        })
      )
    )

    return successResponse({ message: 'Module order updated successfully' })
  })
}
