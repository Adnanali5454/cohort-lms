import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
  forbiddenResponse,
  notFoundResponse,
} from '@/app/lib/api-utils'

// GET /api/admin/cohorts/[id]/recorded-sessions
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id: cohortId } = await params

    const cohort = await prisma.cohort.findUnique({
      where: { id: cohortId },
      select: { organizationId: true },
    })

    if (!cohort) return notFoundResponse('Cohort')
    if (cohort.organizationId !== organizationId) {
      return forbiddenResponse('Cohort does not belong to your organization')
    }

    const recordings = await prisma.recordedSession.findMany({
      where: { cohortId },
      include: {
        uploadedBy: { select: { id: true, name: true, avatarUrl: true } },
        course: { select: { id: true, title: true } },
      },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    })

    return successResponse(recordings)
  })
}

// POST /api/admin/cohorts/[id]/recorded-sessions
//
// Creates one recording row per cohort listed in `cohortIds`. All rows share
// the same title/description/videoUrl, but each cohort keeps its own order
// and can be deleted independently.
//
// The cohort id in the URL is kept for backward compat — if `cohortIds` is
// not provided in the body, it defaults to `[urlCohortId]`. If `cohortIds`
// is provided, the URL id is ignored.
//
// Response: array of created recordings (one per cohort).
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id: urlCohortId } = await params
    const body = await request.json()

    const { title, description, videoUrl, duration, fileSize, mimeType, cohortIds } = body

    if (!title) {
      return errorResponse('Title is required', 400)
    }

    const requestedCohortIds: string[] = Array.isArray(cohortIds) && cohortIds.length > 0
      ? Array.from(new Set<string>(cohortIds))
      : [urlCohortId]

    // Verify every cohort exists and belongs to the user's organization
    const cohorts = await prisma.cohort.findMany({
      where: { id: { in: requestedCohortIds } },
      select: { id: true, organizationId: true, courseId: true },
    })

    if (cohorts.length !== requestedCohortIds.length) {
      return notFoundResponse('Cohort')
    }
    for (const c of cohorts) {
      if (c.organizationId !== organizationId) {
        return forbiddenResponse('One or more cohorts do not belong to your organization')
      }
    }

    const cohortById = new Map(cohorts.map((c) => [c.id, c]))

    // Compute next order per cohort in parallel
    const orderByCohort = new Map<string, number>()
    await Promise.all(
      requestedCohortIds.map(async (cId) => {
        const maxOrder = await prisma.recordedSession.aggregate({
          where: { cohortId: cId },
          _max: { order: true },
        })
        orderByCohort.set(cId, (maxOrder._max.order ?? 0) + 1)
      })
    )

    // Create one recording per cohort, sharing the same content fields
    const created = await prisma.$transaction(
      requestedCohortIds.map((cId) =>
        prisma.recordedSession.create({
          data: {
            cohortId: cId,
            courseId: cohortById.get(cId)!.courseId,
            uploadedById: session.user.id,
            title,
            description,
            videoUrl,
            duration,
            fileSize,
            mimeType,
            order: orderByCohort.get(cId) ?? 0,
          },
          include: {
            uploadedBy: { select: { id: true, name: true, avatarUrl: true } },
            course: { select: { id: true, title: true } },
          },
        })
      )
    )

    // Single-cohort callers used to receive a single object — preserve that shape
    if (created.length === 1) {
      return successResponse(created[0], 201)
    }

    return successResponse(created, 201)
  })
}
