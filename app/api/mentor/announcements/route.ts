import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
  forbiddenResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'
import { notifyCohortLearners, NOTIFICATION_TYPES } from '@/app/lib/notifications'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const mentorId = session.user.id
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const cohortId = searchParams.get('cohortId')

    // Get mentor's cohorts
    const mentorCohorts = await prisma.cohort.findMany({
      where: { mentorId },
      select: { id: true },
    })
    const cohortIds = mentorCohorts.map((c) => c.id)

    if (cohortId && !cohortIds.includes(cohortId)) {
      return forbiddenResponse('You are not assigned to this cohort')
    }

    const where = {
      cohortId: cohortId ? cohortId : { in: cohortIds },
    }

    const [announcements, total] = await Promise.all([
      prisma.announcement.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        include: {
          author: {
            select: { id: true, name: true, avatarUrl: true },
          },
          cohort: {
            select: { id: true, name: true },
          },
          _count: {
            select: { readBy: true },
          },
        },
      }),
      prisma.announcement.count({ where }),
    ])

    return successResponse(
      paginatedResponse(
        announcements.map((a) => ({
          ...a,
          readCount: a._count.readBy,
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
    const session = await requireRole(['mentor', 'admin'])
    const body = await request.json()

    const { cohortId, title, content, isPinned } = body

    if (!cohortId || !title || !content) {
      return errorResponse('Cohort ID, title, and content are required')
    }

    // Verify mentor has access to the cohort
    const cohort = await prisma.cohort.findUnique({
      where: { id: cohortId },
      select: { id: true, mentorId: true, organizationId: true, name: true },
    })

    if (!cohort) {
      return errorResponse('Cohort not found', 404)
    }

    if (cohort.mentorId !== session.user.id && session.user.role !== 'admin') {
      return forbiddenResponse('You are not assigned to this cohort')
    }

    const announcement = await prisma.announcement.create({
      data: {
        cohortId,
        organizationId: cohort.organizationId,
        title,
        content,
        authorId: session.user.id,
        isPinned: isPinned || false,
      },
      include: {
        author: {
          select: { id: true, name: true, avatarUrl: true },
        },
        cohort: {
          select: { id: true, name: true },
        },
      },
    })

    // Log audit
    await logAudit({
      userId: session.user.id,
      organizationId: cohort.organizationId,
      action: AUDIT_ACTIONS.ANNOUNCEMENT_CREATED,
      entityType: ENTITY_TYPES.ANNOUNCEMENT,
      entityId: announcement.id,
      description: `Created announcement "${title}" for cohort "${cohort.name}"`,
    })

    // Notify cohort learners
    await notifyCohortLearners(
      cohortId,
      NOTIFICATION_TYPES.ANNOUNCEMENT_POSTED,
      title,
      content.substring(0, 200) + (content.length > 200 ? '...' : ''),
      { announcementId: announcement.id }
    )

    return successResponse(announcement, 201)
  })
}
