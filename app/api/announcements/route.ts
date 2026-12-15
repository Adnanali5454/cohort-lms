import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  requireRole,
  requireOrganization,
  getPaginationParams,
  paginatedResponse,
  withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/announcements - List announcements
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireOrganization()
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const cohortId = searchParams.get('cohortId')

    const where: Record<string, unknown> = {}

    // Filter by organization
    if (session.user.role !== 'super_admin') {
      where.organizationId = session.user.organizationId
    }

    // Learners see only announcements from their enrolled cohorts or org-wide
    if (session.user.role === 'learner') {
      const enrollments = await prisma.cohortLearner.findMany({
        where: { learnerId: session.user.id },
        select: { cohortId: true },
      })
      where.OR = [
        { cohortId: { in: enrollments.map((e) => e.cohortId) } },
        { cohortId: null }, // Org-wide announcements
      ]
    }

    // Mentors see announcements from their cohorts or org-wide
    if (session.user.role === 'mentor') {
      const cohorts = await prisma.cohort.findMany({
        where: { mentorId: session.user.id },
        select: { id: true },
      })
      where.OR = [
        { cohortId: { in: cohorts.map((c) => c.id) } },
        { cohortId: null },
      ]
    }

    if (cohortId) where.cohortId = cohortId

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
        },
      }),
      prisma.announcement.count({ where }),
    ])

    return successResponse(paginatedResponse(announcements, total, page, limit))
  })
}

// POST /api/announcements - Create a new announcement (mentor or admin)
export async function POST(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor', 'super_admin'])
    const body = await request.json()

    const { cohortId, title, content, isPinned } = body

    if (!title || !content) {
      return errorResponse('title and content are required')
    }

    // Determine organization ID
    let orgId = session.user.organizationId
    if (session.user.role === 'super_admin') {
      orgId = body.organizationId
      if (!orgId) {
        return errorResponse('organizationId is required for super_admin')
      }
    }

    // If cohortId is provided, verify access
    if (cohortId) {
      const cohort = await prisma.cohort.findUnique({
        where: { id: cohortId },
        select: { organizationId: true, mentorId: true },
      })

      if (!cohort) {
        return errorResponse('Cohort not found')
      }

      if (session.user.role !== 'super_admin') {
        if (cohort.organizationId !== session.user.organizationId) {
          return errorResponse('Cohort not found')
        }
        if (session.user.role === 'mentor' && cohort.mentorId !== session.user.id) {
          return errorResponse('You can only create announcements for your own cohorts')
        }
      }
    }

    const announcement = await prisma.announcement.create({
      data: {
        cohortId,
        organizationId: orgId!,
        title,
        content,
        isPinned: isPinned || false,
        authorId: session.user.id,
      },
      include: {
        author: {
          select: { id: true, name: true },
        },
        cohort: {
          select: { id: true, name: true },
        },
      },
    })

    return successResponse(announcement, 201)
  })
}

// DELETE /api/announcements - Delete announcement
export async function DELETE(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor', 'super_admin'])
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return errorResponse('id query parameter is required')
    }

    const announcement = await prisma.announcement.findUnique({
      where: { id },
      select: { organizationId: true, authorId: true },
    })

    if (!announcement) {
      return errorResponse('Announcement not found', 404)
    }

    // Check access
    if (session.user.role !== 'super_admin') {
      if (announcement.organizationId !== session.user.organizationId) {
        return errorResponse('Announcement not found', 404)
      }
      // Mentors can only delete their own announcements
      if (session.user.role === 'mentor' && announcement.authorId !== session.user.id) {
        return errorResponse('You can only delete your own announcements', 403)
      }
    }

    await prisma.announcement.delete({
      where: { id },
    })

    return successResponse({ message: 'Announcement deleted successfully' })
  })
}
