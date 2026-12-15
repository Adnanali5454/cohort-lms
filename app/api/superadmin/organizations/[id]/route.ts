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

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    await requireRole(['super_admin'])

    const { id } = await params

    const organization = await prisma.organization.findUnique({
      where: { id },
      include: {
        featureFlags: true,
        integrations: true,
        _count: {
          select: {
            users: true,
            courses: true,
            cohorts: true,
          },
        },
      },
    })

    if (!organization) {
      return notFoundResponse('Organization')
    }

    // Get user breakdown by role
    const usersByRole = await prisma.user.groupBy({
      by: ['role'],
      where: { organizationId: id },
      _count: { id: true },
    })

    // Get recent activity for this org
    const recentActivity = await prisma.auditLog.findMany({
      where: { organizationId: id },
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true } },
      },
    })

    return successResponse({
      ...organization,
      userCount: organization._count.users,
      courseCount: organization._count.courses,
      cohortCount: organization._count.cohorts,
      usersByRole: usersByRole.reduce(
        (acc, item) => {
          acc[item.role] = item._count.id
          return acc
        },
        {} as Record<string, number>
      ),
      recentActivity: recentActivity.map((log) => ({
        id: log.id,
        action: log.action,
        description: log.description,
        user: log.user?.name || 'System',
        createdAt: log.createdAt,
      })),
    })
  })
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['super_admin'])

    const { id } = await params
    const body = await request.json()

    const organization = await prisma.organization.findUnique({
      where: { id },
    })

    if (!organization) {
      return notFoundResponse('Organization')
    }

    const {
      name,
      logoUrl,
      primaryColor,
      secondaryColor,
      customDomain,
    } = body

    const updatedOrg = await prisma.organization.update({
      where: { id },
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
      action: AUDIT_ACTIONS.SETTINGS_UPDATED,
      entityType: ENTITY_TYPES.ORGANIZATION,
      entityId: id,
      description: `Updated organization: ${organization.name}`,
      metadata: { fields: Object.keys(body) },
    })

    return successResponse(updatedOrg)
  })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['super_admin'])

    const { id } = await params

    const organization = await prisma.organization.findUnique({
      where: { id },
      include: {
        _count: {
          select: { users: true },
        },
      },
    })

    if (!organization) {
      return notFoundResponse('Organization')
    }

    // Soft delete - mark as deleted instead of actually deleting
    await prisma.organization.update({
      where: { id },
      data: { status: 'deleted' },
    })

    await logAudit({
      userId: session.user.id,
      action: AUDIT_ACTIONS.ORGANIZATION_DELETED,
      entityType: ENTITY_TYPES.ORGANIZATION,
      entityId: id,
      description: `Deleted organization: ${organization.name}`,
    })

    return successResponse({ message: 'Organization deleted successfully' })
  })
}
