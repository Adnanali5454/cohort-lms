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

// POST /api/admin/recorded-sessions/reorder
// Body: { cohortId: string, recordingIds: string[] }
// Updates recording order sequentially: recordingIds[0] → order 1, recordingIds[1] → order 2, etc.
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()
    const { cohortId, recordingIds } = body as { cohortId: string; recordingIds: string[] }

    if (!cohortId || !Array.isArray(recordingIds) || recordingIds.length === 0) {
      return errorResponse('cohortId and recordingIds array are required')
    }

    // Verify cohort belongs to this organization
    const cohort = await prisma.cohort.findUnique({
      where: { id: cohortId },
      select: { organizationId: true },
    })

    if (!cohort) return notFoundResponse('Cohort')
    if (cohort.organizationId !== organizationId) {
      return forbiddenResponse('Cohort does not belong to your organization')
    }

    // Validate all recordingIds belong to this cohort
    const existingRecordings = await prisma.recordedSession.findMany({
      where: { id: { in: recordingIds }, cohortId },
      select: { id: true },
    })

    if (existingRecordings.length !== recordingIds.length) {
      return errorResponse('One or more recordings do not belong to this cohort')
    }

    // Update order sequentially inside a transaction
    await prisma.$transaction(
      (recordingIds as string[]).map((id, index) =>
        prisma.recordedSession.update({
          where: { id },
          data: { order: index + 1 },
        })
      )
    )

    return successResponse({ message: 'Recording order updated successfully' })
  })
}
