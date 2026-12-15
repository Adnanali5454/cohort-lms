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

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        avatarUrl: true,
        createdAt: true,
        lastLogin: true,
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            status: true,
          },
        },
        enrollments: {
          select: {
            id: true,
            progress: true,
            score: true,
            status: true,
            cohort: {
              select: {
                id: true,
                name: true,
                course: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
              },
            },
          },
        },
        _count: {
          select: {
            submissions: true,
            certificates: true,
          },
        },
      },
    })

    if (!user) {
      return notFoundResponse('User')
    }

    // Get recent activity for this user
    const recentActivity = await prisma.auditLog.findMany({
      where: { userId: id },
      take: 10,
      orderBy: { createdAt: 'desc' },
    })

    return successResponse({
      ...user,
      submissionsCount: user._count.submissions,
      certificatesCount: user._count.certificates,
      recentActivity: recentActivity.map((log) => ({
        id: log.id,
        action: log.action,
        description: log.description,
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

    const user = await prisma.user.findUnique({
      where: { id },
    })

    if (!user) {
      return notFoundResponse('User')
    }

    const { name, email, status, role, organizationId } = body

    // If changing email, check uniqueness
    if (email && email !== user.email) {
      const existingUser = await prisma.user.findUnique({
        where: { email },
      })
      if (existingUser) {
        return errorResponse('Email already in use', 400)
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(email && { email }),
        ...(status && { status }),
        ...(role && { role }),
        ...(organizationId !== undefined && { organizationId }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        organizationId: true,
      },
    })

    await logAudit({
      userId: session.user.id,
      action: AUDIT_ACTIONS.USER_UPDATED,
      entityType: ENTITY_TYPES.USER,
      entityId: id,
      description: `Updated user: ${user.email}`,
      metadata: { fields: Object.keys(body) },
    })

    return successResponse(updatedUser)
  })
}
