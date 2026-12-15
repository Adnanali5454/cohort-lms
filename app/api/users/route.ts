import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import bcrypt from 'bcryptjs'
import {
  successResponse,
  errorResponse,
  requireRole,
  getPaginationParams,
  paginatedResponse,
  withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/users - List users (admin or super_admin only)
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const role = searchParams.get('role')
    const status = searchParams.get('status')
    const search = searchParams.get('search')

    // Build where clause
    const where: Record<string, unknown> = {}

    // Super admin can see all users, admin can only see their org users
    if (session.user.role !== 'super_admin') {
      where.organizationId = session.user.organizationId
    } else if (searchParams.get('organizationId')) {
      where.organizationId = searchParams.get('organizationId')
    }

    if (role) where.role = role
    if (status) where.status = status
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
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
            select: { name: true, slug: true },
          },
        },
      }),
      prisma.user.count({ where }),
    ])

    return successResponse(paginatedResponse(users, total, page, limit))
  })
}

// POST /api/users - Create a new user (admin only)
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const body = await request.json()

    const { email, name, password, role, status, avatarUrl, organizationId } = body

    if (!email || !name) {
      return errorResponse('Email and name are required')
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return errorResponse('Email already exists', 409)
    }

    // Determine organization ID
    let userOrgId = organizationId
    if (session.user.role !== 'super_admin') {
      // Admin can only create users in their organization
      userOrgId = session.user.organizationId
    }

    // Validate role (admins can't create super_admins)
    if (role === 'super_admin' && session.user.role !== 'super_admin') {
      return errorResponse('Cannot create super_admin user', 403)
    }

    // Hash password if provided
    const hashedPassword = password ? await bcrypt.hash(password, 12) : null

    const user = await prisma.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        role: role || 'learner',
        status: status || 'active',
        avatarUrl,
        organizationId: userOrgId,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        avatarUrl: true,
        createdAt: true,
        organizationId: true,
      },
    })

    return successResponse(user, 201)
  })
}
