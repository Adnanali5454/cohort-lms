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

    const organization = await prisma.organization.findUnique({
      where: { id },
    })

    if (!organization) {
      return notFoundResponse('Organization')
    }

    if (organization.status === 'active') {
      return errorResponse('Organization is already active', 400)
    }

    // Activate the organization
    await prisma.organization.update({
      where: { id },
      data: { status: 'active' },
    })

    // Notify org admins
    await notifyOrgAdmins(
      id,
      'system',
      'Organization Activated',
      'Your organization has been reactivated. You can now access all features.',
      {}
    )

    await logAudit({
      userId: session.user.id,
      action: AUDIT_ACTIONS.ORGANIZATION_ACTIVATED,
      entityType: ENTITY_TYPES.ORGANIZATION,
      entityId: id,
      description: `Activated organization: ${organization.name}`,
    })

    return successResponse({
      message: 'Organization activated successfully',
      organization: {
        id: organization.id,
        name: organization.name,
        status: 'active',
      },
    })
  })
}
