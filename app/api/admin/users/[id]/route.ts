import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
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

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        enrollments: {
          include: {
            cohort: {
              select: {
                id: true,
                name: true,
                course: { select: { title: true } },
              },
            },
          },
        },
        mentorCohorts: {
          select: {
            id: true,
            name: true,
            course: { select: { title: true } },
            learnerCount: true,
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

    if (user.organizationId !== organizationId) {
      return forbiddenResponse('User does not belong to your organization')
    }

    return successResponse({
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: user.role,
      status: user.status,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin,
      enrollments: user.enrollments.map((e) => ({
        cohortId: e.cohort.id,
        cohortName: e.cohort.name,
        courseName: e.cohort.course.title,
        progress: e.progress,
        score: e.score,
        status: e.status,
        enrolledAt: e.enrolledAt,
      })),
      mentorCohorts: user.mentorCohorts,
      stats: {
        submissionsCount: user._count.submissions,
        certificatesCount: user._count.certificates,
        enrollmentsCount: user.enrollments.length,
        cohortsMentoringCount: user.mentorCohorts.length,
      },
    })
  })
}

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

    const user = await prisma.user.findUnique({
      where: { id },
    })

    if (!user) {
      return notFoundResponse('User')
    }

    if (user.organizationId !== organizationId) {
      return forbiddenResponse('User does not belong to your organization')
    }

    const { name, email, phone, password, status } = body

    // If email is changing, check for conflicts
    if (email && email !== user.email) {
      const existingUser = await prisma.user.findUnique({
        where: { email },
      })
      if (existingUser) {
        return errorResponse('Email is already in use')
      }
    }

    if (phone && !/^\+91[0-9]{10}$/.test(phone)) {
      return errorResponse('Invalid phone number. Must be in format +91XXXXXXXXXX')
    }

    if (phone && phone !== user.phone) {
      const existingPhone = await prisma.user.findFirst({
        where: {
          phone,
          id: { not: id },
        },
      })
      if (existingPhone) {
        return errorResponse('A user with this phone number already exists', 400)
      }
    }

    const updateData: Record<string, unknown> = {}
    if (name) updateData.name = name
    if (email) updateData.email = email
    if (phone !== undefined) updateData.phone = phone || null
    if (status) updateData.status = status
    if (password) {
      updateData.password = await bcrypt.hash(password, 10)
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        status: true,
        avatarUrl: true,
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.USER_UPDATED,
      entityType: ENTITY_TYPES.USER,
      entityId: id,
      description: `Updated user ${updatedUser.name}`,
      metadata: { fields: Object.keys(updateData) },
    })

    return successResponse(updatedUser)
  })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const user = await prisma.user.findUnique({
      where: { id },
    })

    if (!user) {
      return notFoundResponse('User')
    }

    if (user.organizationId !== organizationId) {
      return forbiddenResponse('User does not belong to your organization')
    }

    // Don't allow deleting self
    if (user.id === session.user.id) {
      return errorResponse('You cannot delete your own account')
    }

    // Soft delete by setting status to inactive
    await prisma.user.update({
      where: { id },
      data: { status: 'inactive' },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.USER_DELETED,
      entityType: ENTITY_TYPES.USER,
      entityId: id,
      description: `Deactivated user ${user.name} (${user.email})`,
    })

    return successResponse({ message: 'User deactivated successfully' })
  })
}
