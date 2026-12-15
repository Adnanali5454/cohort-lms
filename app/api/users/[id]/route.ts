import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import bcrypt from 'bcryptjs'
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  requireRole,
  withApiHandler,
} from '@/app/lib/api-utils'

type RouteParams = { params: Promise<{ id: string }> }

// GET /api/users/[id] - Get user by ID
export async function GET(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { id } = await params

    const user = await prisma.user.findUnique({
      where: { id },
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
          select: { id: true, name: true, slug: true },
        },
        enrollments: {
          select: {
            id: true,
            progress: true,
            score: true,
            status: true,
            cohort: {
              select: { id: true, name: true, course: { select: { title: true } } },
            },
          },
        },
      },
    })

    if (!user) {
      return notFoundResponse('User')
    }

    // Check organization access for non-super_admin
    if (
      session.user.role !== 'super_admin' &&
      user.organizationId !== session.user.organizationId
    ) {
      return notFoundResponse('User')
    }

    return successResponse(user)
  })
}

// PATCH /api/users/[id] - Update user
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { id } = await params
    const body = await request.json()

    const existingUser = await prisma.user.findUnique({
      where: { id },
    })

    if (!existingUser) {
      return notFoundResponse('User')
    }

    // Check organization access for non-super_admin
    if (
      session.user.role !== 'super_admin' &&
      existingUser.organizationId !== session.user.organizationId
    ) {
      return notFoundResponse('User')
    }

    // Prevent changing role to super_admin unless you are super_admin
    if (body.role === 'super_admin' && session.user.role !== 'super_admin') {
      return errorResponse('Cannot assign super_admin role', 403)
    }

    // Hash new password if provided
    let updateData = { ...body }
    if (body.password) {
      updateData.password = await bcrypt.hash(body.password, 12)
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
        organizationId: true,
      },
    })

    return successResponse(user)
  })
}

// DELETE /api/users/[id] - Delete user (soft delete by setting status to inactive)
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { id } = await params

    const existingUser = await prisma.user.findUnique({
      where: { id },
    })

    if (!existingUser) {
      return notFoundResponse('User')
    }

    // Check organization access for non-super_admin
    if (
      session.user.role !== 'super_admin' &&
      existingUser.organizationId !== session.user.organizationId
    ) {
      return notFoundResponse('User')
    }

    // Prevent deleting super_admin unless you are super_admin
    if (existingUser.role === 'super_admin' && session.user.role !== 'super_admin') {
      return errorResponse('Cannot delete super_admin user', 403)
    }

    // Soft delete
    await prisma.user.update({
      where: { id },
      data: { status: 'inactive' },
    })

    return successResponse({ message: 'User deactivated successfully' })
  })
}
