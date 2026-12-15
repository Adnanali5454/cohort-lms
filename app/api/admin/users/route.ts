import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { Prisma } from '@prisma/client'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'
import { createNotification, NOTIFICATION_TYPES } from '@/app/lib/notifications'
import { sendWelcomeEmail } from '@/app/lib/email'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const role = searchParams.get('role')
    const status = searchParams.get('status')
    const search = searchParams.get('search')

    const where = {
      organizationId,
      ...(role && { role: role as 'learner' | 'mentor' | 'admin' }),
      ...(status && { status: status as 'active' | 'inactive' }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { email: { contains: search, mode: 'insensitive' as const } },
          { phone: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          avatarUrl: true,
          createdAt: true,
          lastLogin: true,
          _count: {
            select: {
              enrollments: true,
              mentorCohorts: true,
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ])

    return successResponse(
      paginatedResponse(
        users.map((u) => ({
          ...u,
          enrollmentCount: u._count.enrollments,
          cohortCount: u._count.mentorCohorts,
        })),
        total,
        page,
        limit
      )
    )
  })
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()

    const { email, name, password, role, phone } = body

    if (!email || !name || !password) {
      return errorResponse('Email, name, and password are required')
    }

    // Validate role
    const allowedRoles = ['learner', 'mentor', 'admin']
    if (role && !allowedRoles.includes(role)) {
      return errorResponse('Invalid role')
    }

    // Validate phone if provided
    if (phone && !/^\+91[0-9]{10}$/.test(phone)) {
      return errorResponse('Invalid phone number. Must be in format +91XXXXXXXXXX')
    }

    // Check for duplicate email (across all orgs — email is globally unique)
    const existingEmail = await prisma.user.findUnique({
      where: { email },
    })
    if (existingEmail) {
      return errorResponse('A user with this email already exists', 400)
    }

    // Check for duplicate phone if provided
    if (phone) {
      const existingPhone = await prisma.user.findFirst({
        where: { phone },
      })
      if (existingPhone) {
        return errorResponse('A user with this phone number already exists', 400)
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create user
    let user
    try {
      user = await prisma.user.create({
        data: {
          email,
          name,
          password: hashedPassword,
          role: role || 'learner',
          organizationId,
          status: 'active',
          ...(phone ? { phone } : {}),
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          createdAt: true,
        },
      })
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const target = (err.meta?.target as string[]) ?? []
        const field = target.includes('phone') ? 'phone number' : 'email'
        return errorResponse(`A user with this ${field} already exists`, 400)
      }
      throw err
    }

    // Log audit
    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.USER_CREATED,
      entityType: ENTITY_TYPES.USER,
      entityId: user.id,
      description: `Created user ${user.name} (${user.email}) with role ${user.role}`,
    })

    // Send welcome notification
    await createNotification({
      userId: user.id,
      type: NOTIFICATION_TYPES.WELCOME,
      title: 'Welcome to the Platform',
      message: `Welcome ${user.name}! Your account has been created. You can now access the learning platform.`,
    })

    // Send welcome email (non-blocking)
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { name: true },
    })
    const loginUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/login`
    sendWelcomeEmail({
      name: user.name,
      email: user.email,
      password,
      role: user.role,
      organizationName: organization?.name || 'Your Organization',
      loginUrl,
    }).catch((emailError) => {
      console.error('Failed to send welcome email:', emailError)
    })

    return successResponse(user, 201)
  })
}
