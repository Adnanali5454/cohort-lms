import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  notFoundResponse,
  requireAuth,
  withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/users/me - Get current authenticated user
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireAuth()

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        avatarUrl: true,
        createdAt: true,
        lastLogin: true,
        organizationId: true,
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            primaryColor: true,
            secondaryColor: true,
          },
        },
        enrollments: {
          where: {
            cohort: { status: 'active' },
          },
          select: {
            id: true,
            progress: true,
            score: true,
            status: true,
            cohort: {
              select: {
                id: true,
                name: true,
                course: { select: { id: true, title: true } },
              },
            },
          },
        },
        notifications: {
          where: { read: false },
          take: 5,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            type: true,
            title: true,
            message: true,
            createdAt: true,
          },
        },
      },
    })

    if (!user) {
      return notFoundResponse('User')
    }

    return successResponse(user)
  })
}

// PATCH /api/users/me - Update current user profile
export async function PATCH(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const body = await request.json()

    // Only allow updating certain fields
    const allowedFields = ['name', 'avatarUrl']
    const updateData: Record<string, unknown> = {}

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field]
      }
    }

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        avatarUrl: true,
      },
    })

    return successResponse(user)
  })
}
