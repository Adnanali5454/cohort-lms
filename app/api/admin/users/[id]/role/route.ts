import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
  notFoundResponse,
  forbiddenResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'
import { createNotification, NOTIFICATION_TYPES } from '@/app/lib/notifications'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params
    const body = await request.json()

    const { role } = body

    if (!role) {
      return errorResponse('Role is required')
    }

    const allowedRoles = ['learner', 'mentor', 'admin']
    if (!allowedRoles.includes(role)) {
      return errorResponse('Invalid role. Must be learner, mentor, or admin')
    }

    const user = await prisma.user.findUnique({
      where: { id },
    })

    if (!user) {
      return notFoundResponse('User')
    }

    if (user.organizationId !== organizationId) {
      return forbiddenResponse('User does not belong to your organization')
    }

    // Don't allow changing own role
    if (user.id === session.user.id) {
      return errorResponse('You cannot change your own role')
    }

    const previousRole = user.role

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.USER_ROLE_CHANGED,
      entityType: ENTITY_TYPES.USER,
      entityId: id,
      description: `Changed role for ${user.name} from ${previousRole} to ${role}`,
      metadata: { previousRole, newRole: role },
    })

    // Notify user of role change
    await createNotification({
      userId: id,
      type: NOTIFICATION_TYPES.WELCOME,
      title: 'Role Updated',
      message: `Your role has been updated to ${role}. You may need to refresh the page to see your new permissions.`,
    })

    return successResponse(updatedUser)
  })
}
