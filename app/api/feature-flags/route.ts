import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  requireRole,
  requireOrganization,
  withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/feature-flags - List feature flags for organization
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireOrganization()
    const { searchParams } = new URL(request.url)

    let organizationId = session.user.organizationId

    // Super admin can view any org's flags
    if (session.user.role === 'super_admin' && searchParams.get('organizationId')) {
      organizationId = searchParams.get('organizationId')
    }

    if (!organizationId) {
      return errorResponse('Organization ID required')
    }

    const featureFlags = await prisma.featureFlag.findMany({
      where: { organizationId },
      orderBy: { category: 'asc' },
    })

    return successResponse(featureFlags)
  })
}

// PATCH /api/feature-flags - Toggle feature flag (admin only)
export async function PATCH(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const body = await request.json()

    const { name, enabled, organizationId: bodyOrgId } = body

    if (!name || enabled === undefined) {
      return errorResponse('name and enabled are required')
    }

    let organizationId = session.user.organizationId
    if (session.user.role === 'super_admin' && bodyOrgId) {
      organizationId = bodyOrgId
    }

    if (!organizationId) {
      return errorResponse('Organization ID required')
    }

    const featureFlag = await prisma.featureFlag.update({
      where: {
        organizationId_name: {
          organizationId,
          name,
        },
      },
      data: { enabled },
    })

    return successResponse(featureFlag)
  })
}

// POST /api/feature-flags - Create feature flag (super_admin only)
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['super_admin'])
    const body = await request.json()

    const { organizationId, name, description, enabled, category } = body

    if (!organizationId || !name) {
      return errorResponse('organizationId and name are required')
    }

    const featureFlag = await prisma.featureFlag.create({
      data: {
        organizationId,
        name,
        description,
        enabled: enabled || false,
        category: category || 'modules',
      },
    })

    return successResponse(featureFlag, 201)
  })
}
