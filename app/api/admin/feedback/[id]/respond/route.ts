import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
  notFoundResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'
import { createNotification } from '@/app/lib/notifications'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params
    const body = await request.json()

    const { response } = body

    if (!response || response.trim() === '') {
      return errorResponse('Response is required')
    }

    // Get feedback
    const feedback = await prisma.feedback.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, organizationId: true },
        },
      },
    })

    if (!feedback) {
      return notFoundResponse('Feedback')
    }

    if (feedback.user.organizationId !== organizationId) {
      return errorResponse('Feedback does not belong to your organization')
    }

    // Log audit
    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.FEEDBACK_RESPONDED,
      entityType: ENTITY_TYPES.FEEDBACK,
      entityId: id,
      description: `Responded to feedback from ${feedback.user.name}`,
      metadata: { response },
    })

    // Notify the user
    await createNotification({
      userId: feedback.userId,
      type: 'system',
      title: 'Response to Your Feedback',
      message: response,
      metadata: { feedbackId: id },
    })

    return successResponse({
      message: 'Response sent successfully',
      feedbackId: id,
    })
  })
}
