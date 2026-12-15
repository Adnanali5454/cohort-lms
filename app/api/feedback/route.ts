import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  requireAuth,
  requireRole,
  getPaginationParams,
  paginatedResponse,
  withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/feedback - List feedback (admin only)
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const type = searchParams.get('type')
    const targetId = searchParams.get('targetId')

    const where: Record<string, unknown> = {}

    // Filter by organization users
    if (session.user.role !== 'super_admin') {
      where.user = { organizationId: session.user.organizationId }
    }

    if (type) where.type = type
    if (targetId) where.targetId = targetId

    const [feedback, total] = await Promise.all([
      prisma.feedback.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
      }),
      prisma.feedback.count({ where }),
    ])

    return successResponse(paginatedResponse(feedback, total, page, limit))
  })
}

// POST /api/feedback - Submit feedback
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const body = await request.json()

    const { type, targetId, rating, npsScore, comment, answers } = body

    if (!type || !targetId) {
      return errorResponse('type and targetId are required')
    }

    if (!rating && npsScore === undefined) {
      return errorResponse('Either rating or npsScore is required')
    }

    const feedback = await prisma.feedback.create({
      data: {
        userId: session.user.id,
        type,
        targetId,
        rating: rating || 0,
        npsScore,
        comment,
        answers: answers ?? undefined,
      },
    })

    return successResponse(feedback, 201)
  })
}
