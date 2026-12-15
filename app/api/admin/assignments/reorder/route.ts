import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
  forbiddenResponse,
  notFoundResponse,
} from '@/app/lib/api-utils'

// POST /api/admin/assignments/reorder
// Body: { cohortId?: string, courseId?: string, assignmentIds: string[] }
// Persists the explicit display order for an admin's assignment list. Either
// cohortId or courseId is required so the order is scoped to a single list.
// The ordering written here is the order learners see (BT-277).
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()
    const { cohortId, courseId, assignmentIds } = body as {
      cohortId?: string
      courseId?: string
      assignmentIds: string[]
    }

    if (!Array.isArray(assignmentIds) || assignmentIds.length === 0) {
      return errorResponse('assignmentIds array is required')
    }

    if (!cohortId && !courseId) {
      return errorResponse('Either cohortId or courseId is required')
    }

    if (cohortId) {
      const cohort = await prisma.cohort.findUnique({
        where: { id: cohortId },
        select: { organizationId: true },
      })
      if (!cohort) return notFoundResponse('Cohort')
      if (cohort.organizationId !== organizationId) {
        return forbiddenResponse('Cohort does not belong to your organization')
      }
    } else if (courseId) {
      const course = await prisma.course.findUnique({
        where: { id: courseId },
        select: { organizationId: true },
      })
      if (!course) return notFoundResponse('Course')
      if (course.organizationId !== organizationId) {
        return forbiddenResponse('Course does not belong to your organization')
      }
    }

    const scopeFilter = cohortId
      ? { cohortId }
      : { courseId: courseId!, cohortId: null }

    const existing = await prisma.assignment.findMany({
      where: { id: { in: assignmentIds }, ...scopeFilter },
      select: { id: true },
    })

    if (existing.length !== assignmentIds.length) {
      return errorResponse(
        'One or more assignments do not belong to this cohort/course'
      )
    }

    await prisma.$transaction(
      assignmentIds.map((id, index) =>
        prisma.assignment.update({
          where: { id },
          data: { order: index + 1 },
        })
      )
    )

    return successResponse({ message: 'Assignment order updated successfully' })
  })
}
