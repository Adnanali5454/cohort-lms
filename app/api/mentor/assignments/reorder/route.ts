import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
  forbiddenResponse,
  notFoundResponse,
} from '@/app/lib/api-utils'

// POST /api/mentor/assignments/reorder
// Body: { cohortId: string, assignmentIds: string[] }
// Mentors can only reorder assignments inside cohorts they own (BT-277).
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const mentorId = session.user.id

    const body = await request.json()
    const { cohortId, assignmentIds } = body as {
      cohortId: string
      assignmentIds: string[]
    }

    if (!cohortId || !Array.isArray(assignmentIds) || assignmentIds.length === 0) {
      return errorResponse('cohortId and assignmentIds array are required')
    }

    const cohort = await prisma.cohort.findUnique({
      where: { id: cohortId },
      select: { mentorId: true },
    })
    if (!cohort) return notFoundResponse('Cohort')
    if (session.user.role !== 'admin' && cohort.mentorId !== mentorId) {
      return forbiddenResponse('You are not assigned to this cohort')
    }

    const existing = await prisma.assignment.findMany({
      where: { id: { in: assignmentIds }, cohortId },
      select: { id: true },
    })

    if (existing.length !== assignmentIds.length) {
      return errorResponse('One or more assignments do not belong to this cohort')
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
