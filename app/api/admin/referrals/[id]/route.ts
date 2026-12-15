import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

const ALLOWED_STATUSES = new Set([
  'pending',
  'contacted',
  'enrolled',
  'rewarded',
  'dropped',
  'duplicate',
])

// PATCH /api/admin/referrals/[id]
// Update status, notes, paidVia. Setting status to 'rewarded' stamps rewardedAt.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    const organizationId = session.user.organizationId
    if (!organizationId) return errorResponse('Organization required', 400)

    const { id } = await params

    const existing = await prisma.referral.findUnique({ where: { id } })
    if (!existing || existing.organizationId !== organizationId) {
      return errorResponse('Referral not found', 404)
    }

    const body = await request.json()
    const data: Record<string, unknown> = {}

    if (typeof body.status === 'string') {
      if (!ALLOWED_STATUSES.has(body.status)) {
        return errorResponse('Invalid status')
      }
      data.status = body.status
      // Stamp rewardedAt the first time we mark it 'rewarded'
      if (body.status === 'rewarded' && !existing.rewardedAt) {
        data.rewardedAt = new Date()
      }
    }

    if (typeof body.adminNotes === 'string') data.adminNotes = body.adminNotes
    if (typeof body.paidVia === 'string') data.paidVia = body.paidVia
    if (typeof body.rewardAmount === 'number') data.rewardAmount = body.rewardAmount

    const updated = await prisma.referral.update({
      where: { id },
      data,
    })

    return successResponse({
      id: updated.id,
      status: updated.status,
      adminNotes: updated.adminNotes,
      paidVia: updated.paidVia,
      rewardAmount: updated.rewardAmount,
      rewardedAt: updated.rewardedAt?.toISOString() ?? null,
      updatedAt: updated.updatedAt.toISOString(),
    })
  })
}
