import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

// PATCH /api/admin/learners/[id]/enrollments
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const { id } = await params
    const learnerId = id
    const organizationId = session.user.organizationId!
    
    // Validate learner belongs to this organization
    const learner = await prisma.user.findFirst({
      where: {
        id: learnerId,
        organizationId,
        role: 'learner',
      }
    })
    
    if (!learner) return errorResponse('Learner not found', 404)

    const body = await request.json()
    const { cohortId, action } = body

    if (!cohortId) {
      return errorResponse('Cohort ID is required', 400)
    }

    if (action === 'updateFees') {
      const { totalFeesPaid, isFeesFullyPaid } = body

      if (totalFeesPaid !== undefined && totalFeesPaid !== null && Number(totalFeesPaid) < 0) {
        return errorResponse('Total fees paid cannot be negative', 400)
      }

      const enrollment = await prisma.cohortLearner.findUnique({
        where: { cohortId_learnerId: { cohortId, learnerId } },
      })
      if (!enrollment) return errorResponse('Enrollment not found', 404)

      await prisma.cohortLearner.update({
        where: { cohortId_learnerId: { cohortId, learnerId } },
        data: {
          totalFeesPaid: totalFeesPaid !== undefined && totalFeesPaid !== '' ? Number(totalFeesPaid) : null,
          isFeesFullyPaid: isFeesFullyPaid === true,
        },
      })

      return successResponse({ message: 'Fees updated successfully' })
    }

    if (action === 'transfer') {
      const { oldCohortId } = body
      if (!oldCohortId) return errorResponse('Old Cohort ID required for transfer', 400)

      // Verify new cohort exists and belongs to org
      const newCohort = await prisma.cohort.findFirst({
        where: { id: cohortId, organizationId }
      })
      if (!newCohort) return errorResponse('Target cohort not found', 404)

      // Move enrollment
      const enrollment = await prisma.cohortLearner.findUnique({
        where: {
          cohortId_learnerId: {
            cohortId: oldCohortId,
            learnerId
          }
        }
      })

      if (!enrollment) return errorResponse('Learner is not enrolled in the specified old cohort', 400)

      // Use a transaction to safely swap cohort and update counts
      await prisma.$transaction(async (tx) => {
        // Delete old
        await tx.cohortLearner.delete({
          where: {
            cohortId_learnerId: {
              cohortId: oldCohortId,
              learnerId
            }
          }
        })
        
        // Decrement old cohort count
        await tx.cohort.update({
          where: { id: oldCohortId },
          data: { learnerCount: { decrement: 1 } }
        })

        // Create new
        await tx.cohortLearner.upsert({
          where: {
            cohortId_learnerId: {
              cohortId: cohortId,
              learnerId
            }
          },
          update: {
             progress: enrollment.progress,
             score: enrollment.score,
             status: enrollment.status,
          },
          create: {
            cohortId: cohortId,
            learnerId: learnerId,
            progress: enrollment.progress,
            score: enrollment.score,
            status: enrollment.status,
          }
        })
        
        // Increment new cohort count
        await tx.cohort.update({
          where: { id: cohortId },
          data: { learnerCount: { increment: 1 } }
        })
      })

      return successResponse({ message: 'Successfully transferred cohort' })
    }

    return errorResponse('Invalid action', 400)
  })
}
