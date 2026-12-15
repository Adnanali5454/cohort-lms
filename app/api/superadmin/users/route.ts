import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    await requireRole(['super_admin'])

    const { searchParams } = new URL(request.url)
    const { skip, page, limit } = getPaginationParams(searchParams)
    const take = limit
    const search = searchParams.get('search') || ''
    const role = searchParams.get('role') || ''
    const organizationId = searchParams.get('organizationId') || ''

    const where: any = {}

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (role) {
      where.role = role
    }

    if (organizationId) {
      where.organizationId = organizationId
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take,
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
          organization: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ])

    return successResponse(paginatedResponse(users, total, page, limit))
  })
}
