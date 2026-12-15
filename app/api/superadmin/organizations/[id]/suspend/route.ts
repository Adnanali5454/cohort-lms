import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
  notFoundResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'
import { notifyOrgAdmins } from '@/app/lib/notifications'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['super_admin'])

    const { id } = await params
    const body = await request.json()
    const { reason } = body

    const organization = await prisma.organization.findUnique({
      where: { id },
    })

    if (!organization) {
      return notFoundResponse('Organization')
    }

    if (organization.status === 'suspended') {
      return errorResponse('Organization is already suspended', 400)
    }

    // Suspend the organization
    await prisma.organization.update({
      where: { id },
      data: { status: 'suspended' },
    })

    // Notify org admins
    await notifyOrgAdmins(
      id,
      'system',
      'Organization Suspended',
      `Your organization has been suspended${reason ? `: ${reason}` : ''}. Please contact support for assistance.`,
      { reason }
    )

    await logAudit({
      userId: session.user.id,
      action: AUDIT_ACTIONS.ORGANIZATION_SUSPENDED,
      entityType: ENTITY_TYPES.ORGANIZATION,
      entityId: id,
      description: `Suspended organization: ${organization.name}`,
      metadata: { reason },
    })

    return successResponse({
      message: 'Organization suspended successfully',
      organization: {
        id: organization.id,
        name: organization.name,
        status: 'suspended',
      },
    })
  })
}
