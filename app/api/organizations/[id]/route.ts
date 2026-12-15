import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  requireRole,
  requireAuth,
  withApiHandler,
} from '@/app/lib/api-utils'

type RouteParams = { params: Promise<{ id: string }> }

// GET /api/organizations/[id] - Get organization by ID
export async function GET(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const { id } = await params

    // Non-super_admin can only view their own organization
    if (session.user.role !== 'super_admin' && session.user.organizationId !== id) {
      return notFoundResponse('Organization')
    }

    const organization = await prisma.organization.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            users: true,
            courses: true,
            cohorts: true,
          },
        },
        featureFlags: true,
        integrations: true,
      },
    })

    if (!organization) {
      return notFoundResponse('Organization')
    }

    return successResponse(organization)
  })
}

// PATCH /api/organizations/[id] - Update organization
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { id } = await params
    const body = await request.json()

    // Non-super_admin can only update their own organization
    if (session.user.role !== 'super_admin' && session.user.organizationId !== id) {
      return notFoundResponse('Organization')
    }

    const existingOrg = await prisma.organization.findUnique({
      where: { id },
    })

    if (!existingOrg) {
      return notFoundResponse('Organization')
    }

    // Check slug uniqueness if changing
    if (body.slug && body.slug !== existingOrg.slug) {
      const slugExists = await prisma.organization.findUnique({
        where: { slug: body.slug },
      })
      if (slugExists) {
        return errorResponse('Organization slug already exists', 409)
      }
    }

    const organization = await prisma.organization.update({
      where: { id },
      data: body,
    })

    return successResponse(organization)
  })
}

// DELETE /api/organizations/[id] - Delete organization (super_admin only)
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    await requireRole(['super_admin'])
    const { id } = await params

    const existingOrg = await prisma.organization.findUnique({
      where: { id },
    })

    if (!existingOrg) {
      return notFoundResponse('Organization')
    }

    // Cascade delete will handle related records
    await prisma.organization.delete({
      where: { id },
    })

    return successResponse({ message: 'Organization deleted successfully' })
  })
}
