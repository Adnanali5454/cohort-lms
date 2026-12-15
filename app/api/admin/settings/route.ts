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

export async function GET() {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!

    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        featureFlags: true,
        integrations: {
          select: {
            id: true,
            name: true,
            type: true,
            status: true,
            connectedAt: true,
          },
        },
      },
    })

    if (!organization) {
      return notFoundResponse('Organization')
    }

    return successResponse({
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
        logoUrl: organization.logoUrl,
        primaryColor: organization.primaryColor,
        secondaryColor: organization.secondaryColor,
        customDomain: organization.customDomain,
      },
      featureFlags: organization.featureFlags,
      integrations: organization.integrations,
    })
  })
}

export async function PATCH(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()

    const { name, logoUrl, primaryColor, secondaryColor, customDomain } = body

    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
    })

    if (!organization) {
      return notFoundResponse('Organization')
    }

    const updatedOrg = await prisma.organization.update({
      where: { id: organizationId },
      data: {
        ...(name && { name }),
        ...(logoUrl !== undefined && { logoUrl }),
        ...(primaryColor && { primaryColor }),
        ...(secondaryColor && { secondaryColor }),
        ...(customDomain !== undefined && { customDomain }),
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.SETTINGS_UPDATED,
      entityType: ENTITY_TYPES.SETTINGS,
      entityId: organizationId,
      description: 'Updated organization settings',
      metadata: { fields: Object.keys(body) },
    })

    return successResponse({
      id: updatedOrg.id,
      name: updatedOrg.name,
      slug: updatedOrg.slug,
      logoUrl: updatedOrg.logoUrl,
      primaryColor: updatedOrg.primaryColor,
      secondaryColor: updatedOrg.secondaryColor,
      customDomain: updatedOrg.customDomain,
    })
  })
}
