import { NextResponse } from 'next/server'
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

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const courseId = searchParams.get('courseId')
    const cohortId = searchParams.get('cohortId')
    const search = searchParams.get('search')
    const isPublished = searchParams.get('isPublished')

    const where = {
      course: { organizationId },
      ...(courseId && { courseId }),
      ...(cohortId && { cohortId }),
      ...(isPublished !== null && isPublished !== undefined && { isPublished: isPublished === 'true' }),
      ...(search && {
        OR: [
          { company: { contains: search, mode: 'insensitive' as const } },
          { role: { contains: search, mode: 'insensitive' as const } },
          { user: { name: { contains: search, mode: 'insensitive' as const } } },
        ],
      }),
    }

    const [placements, total] = await Promise.all([
      prisma.placement.findMany({
        where,
        skip,
        take: limit,
        orderBy: { placementDate: 'desc' },
        include: {
          user: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
          course: {
            select: { id: true, title: true },
          },
        },
      }),
      prisma.placement.count({ where }),
    ])

    return successResponse(paginatedResponse(placements, total, page, limit))
  })
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()

    const {
      userId,
      courseId,
      cohortId,
      cohortName,
      company,
      role,
      ctc,
      placementDate,
      description,
      testimonialPhotoUrl,
      testimonialVideoUrl,
      linkedinUrl,
      isPublished,
    } = body

    if (!userId || !courseId || !company || !role || !placementDate) {
      return errorResponse(
        'User, course, company, role, and placement date are required'
      )
    }

    // Verify user belongs to organization
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user || user.organizationId !== organizationId) {
      return errorResponse('User not found')
    }

    // Verify course belongs to organization
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    })

    if (!course || course.organizationId !== organizationId) {
      return errorResponse('Course not found')
    }

    // If cohortId is provided, verify it belongs to the course
    let resolvedCohortName = cohortName || ''
    if (cohortId) {
      const cohort = await prisma.cohort.findUnique({
        where: { id: cohortId },
        select: { name: true, courseId: true, organizationId: true },
      })
      if (!cohort || cohort.organizationId !== organizationId) {
        return errorResponse('Cohort not found')
      }
      resolvedCohortName = cohort.name
    }

    const placement = await prisma.placement.create({
      data: {
        userId,
        courseId,
        cohortId: cohortId || null,
        cohortName: resolvedCohortName,
        company,
        role,
        ctc: ctc || null,
        placementDate: new Date(placementDate),
        description: description || null,
        testimonialPhotoUrl: testimonialPhotoUrl || null,
        testimonialVideoUrl: testimonialVideoUrl || null,
        linkedinUrl: linkedinUrl || null,
        isPublished: isPublished || false,
      },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } },
        course: { select: { id: true, title: true } },
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.PLACEMENT_CREATED,
      entityType: ENTITY_TYPES.PLACEMENT,
      entityId: placement.id,
      description: `Recorded placement for ${user.name} at ${company}`,
    })

    return successResponse(placement, 201)
  })
}
