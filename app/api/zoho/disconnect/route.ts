import { withApiHandler, requireRole, successResponse, errorResponse } from '@/app/lib/api-utils'
import prisma from '@/app/lib/prisma'
import { Prisma } from '@prisma/client'

/**
 * DELETE /api/zoho/disconnect
 * Disconnects the Zoho Meeting integration for the admin's organization.
 */
export async function DELETE() {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])

    const organizationId = session.user.organizationId
    if (!organizationId) {
      return errorResponse('Organization not found')
    }

    const existing = await prisma.integration.findUnique({
      where: {
        organizationId_name: { organizationId, name: 'zoho_meeting' },
      },
    })

    if (!existing) {
      return errorResponse('Zoho Meeting integration not found', 404)
    }

    await prisma.integration.update({
      where: {
        organizationId_name: { organizationId, name: 'zoho_meeting' },
      },
      data: {
        status: 'disconnected',
        accountEmail: null,
        connectedAt: null,
        config: Prisma.DbNull,
      },
    })

    return successResponse({ message: 'Zoho Meeting disconnected successfully' })
  })
}
