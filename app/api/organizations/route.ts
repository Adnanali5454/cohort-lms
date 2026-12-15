import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  requireRole,
  getPaginationParams,
  paginatedResponse,
  withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/organizations - List organizations (super_admin only)
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    await requireRole(['super_admin'])
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const search = searchParams.get('search')

    const where: Record<string, unknown> = {}
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [organizations, total] = await Promise.all([
      prisma.organization.findMany({
        where,
        skip,
        take: limit,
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

    return successResponse(paginatedResponse(organizations, total, page, limit))
  })
}

// POST /api/organizations - Create organization (super_admin only)
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    await requireRole(['super_admin'])
    const body = await request.json()

    const { name, slug, logoUrl, primaryColor, secondaryColor, customDomain } = body

    if (!name || !slug) {
      return errorResponse('Name and slug are required')
    }

    // Check if slug already exists
    const existingOrg = await prisma.organization.findUnique({
      where: { slug },
    })

    if (existingOrg) {
      return errorResponse('Organization slug already exists', 409)
    }

    const organization = await prisma.organization.create({
      data: {
        name,
        slug,
        logoUrl,
        primaryColor: primaryColor || '#6366f1',
        secondaryColor: secondaryColor || '#8b5cf6',
        customDomain,
      },
    })

    return successResponse(organization, 201)
  })
}
