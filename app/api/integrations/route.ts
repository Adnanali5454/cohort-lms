import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  requireRole,
  requireOrganization,
  withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/integrations - List integrations for organization
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireOrganization()
    const { searchParams } = new URL(request.url)

    let organizationId = session.user.organizationId

    // Super admin can view any org's integrations
    if (session.user.role === 'super_admin' && searchParams.get('organizationId')) {
      organizationId = searchParams.get('organizationId')
    }

    if (!organizationId) {
      return errorResponse('Organization ID required')
    }

    const integrations = await prisma.integration.findMany({
      where: { organizationId },
      orderBy: { name: 'asc' },
    })

    return successResponse(integrations)
  })
}

// PATCH /api/integrations - Update integration status (admin only)
export async function PATCH(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const body = await request.json()

    const { name, status, accountEmail, config, organizationId: bodyOrgId } = body

    if (!name) {
      return errorResponse('name is required')
    }

    let organizationId = session.user.organizationId
    if (session.user.role === 'super_admin' && bodyOrgId) {
      organizationId = bodyOrgId
    }

    if (!organizationId) {
      return errorResponse('Organization ID required')
    }

    const updateData: Record<string, unknown> = {}
    if (status) {
      updateData.status = status
      if (status === 'connected') {
        updateData.connectedAt = new Date()
      } else if (status === 'disconnected') {
        updateData.connectedAt = null
        updateData.accountEmail = null
      }
    }
    if (accountEmail) updateData.accountEmail = accountEmail
    if (config) updateData.config = config

    const integration = await prisma.integration.update({
      where: {
        organizationId_name: {
          organizationId,
          name,
        },
      },
      data: updateData,
    })

    return successResponse(integration)
  })
}

// POST /api/integrations - Create integration (super_admin only)
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['super_admin'])
    const body = await request.json()

    const { organizationId, name, type, description, status, accountEmail, config } = body

    if (!organizationId || !name || !type) {
      return errorResponse('organizationId, name, and type are required')
    }

    const integration = await prisma.integration.create({
      data: {
        organizationId,
        name,
        type,
        description,
        status: status || 'disconnected',
        accountEmail,
        config,
        connectedAt: status === 'connected' ? new Date() : null,
      },
    })

    return successResponse(integration, 201)
  })
}
