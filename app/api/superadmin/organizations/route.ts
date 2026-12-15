import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    await requireRole(['super_admin'])

    const { searchParams } = new URL(request.url)
    const { skip, page, limit } = getPaginationParams(searchParams)
    const take = limit
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || ''

    const where: any = {}

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (status) {
      where.status = status
    }

    const [organizations, total] = await Promise.all([
      prisma.organization.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              users: true,
              courses: true,
              cohorts: true,
            },
          },
        },
      }),
      prisma.organization.count({ where }),
    ])

    const data = organizations.map((org) => ({
      id: org.id,
      name: org.name,
      slug: org.slug,
      status: org.status,
      logoUrl: org.logoUrl,
      customDomain: org.customDomain,
      userCount: org._count.users,
      courseCount: org._count.courses,
      cohortCount: org._count.cohorts,
      createdAt: org.createdAt,
    }))

    return successResponse(paginatedResponse(data, total, page, limit))
  })
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['super_admin'])

    const body = await request.json()
    const { name, slug, adminEmail, adminName, adminPassword } = body

    if (!name || !slug || !adminEmail || !adminName || !adminPassword) {
      return errorResponse('Missing required fields', 400)
    }

    // Check if slug is unique
    const existingOrg = await prisma.organization.findUnique({
      where: { slug },
    })

    if (existingOrg) {
      return errorResponse('Organization slug already exists', 400)
    }

    // Check if admin email is unique
    const existingUser = await prisma.user.findUnique({
      where: { email: adminEmail },
    })

    if (existingUser) {
      return errorResponse('Admin email already in use', 400)
    }

    // Create organization with admin user in a transaction
    const hashedPassword = await bcrypt.hash(adminPassword, 10)

    const organization = await prisma.$transaction(async (tx) => {
      // Create organization
      const org = await tx.organization.create({
        data: {
          name,
          slug,
          status: 'active',
        },
      })

      // Create admin user
      await tx.user.create({
        data: {
          name: adminName,
          email: adminEmail,
          password: hashedPassword,
          role: 'admin',
          organizationId: org.id,
          status: 'active',
        },
      })

      // Create default feature flags
      await tx.featureFlag.createMany({
        data: [
          { organizationId: org.id, name: 'ai_assistant', description: 'AI Assistant feature', enabled: true, category: 'modules' },
          { organizationId: org.id, name: 'certificates', description: 'Certificates feature', enabled: true, category: 'modules' },
          { organizationId: org.id, name: 'placements', description: 'Placements feature', enabled: true, category: 'modules' },
          { organizationId: org.id, name: 'analytics', description: 'Analytics feature', enabled: true, category: 'modules' },
        ],
      })

      return org
    })

    await logAudit({
      userId: session.user.id,
      action: AUDIT_ACTIONS.ORGANIZATION_CREATED,
      entityType: ENTITY_TYPES.ORGANIZATION,
      entityId: organization.id,
      description: `Created organization: ${name}`,
      metadata: { slug, adminEmail },
    })

    return successResponse(organization, 201)
  })
}
