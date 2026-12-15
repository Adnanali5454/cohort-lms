import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  notFoundResponse,
  forbiddenResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params
    const body = await request.json()

    const placement = await prisma.placement.findUnique({
      where: { id },
      include: {
        course: { select: { organizationId: true } },
        user: { select: { name: true } },
      },
    })

    if (!placement) {
      return notFoundResponse('Placement')
    }

    if (placement.course.organizationId !== organizationId) {
      return forbiddenResponse('Placement does not belong to your organization')
    }

    const {
      company,
      role,
      ctc,
      placementDate,
      cohortId,
      cohortName,
      description,
      testimonialPhotoUrl,
      testimonialVideoUrl,
      linkedinUrl,
      isPublished,
    } = body

    // If cohortId is provided, get the cohort name
    let resolvedCohortName = cohortName
    if (cohortId !== undefined) {
      if (cohortId) {
        const cohort = await prisma.cohort.findUnique({
          where: { id: cohortId },
          select: { name: true, organizationId: true },
        })
        if (cohort && cohort.organizationId === organizationId) {
          resolvedCohortName = cohort.name
        }
      }
    }

    const updatedPlacement = await prisma.placement.update({
      where: { id },
      data: {
        ...(company && { company }),
        ...(role && { role }),
        ...(ctc !== undefined && { ctc }),
        ...(placementDate && { placementDate: new Date(placementDate) }),
        ...(cohortId !== undefined && { cohortId: cohortId || null }),
        ...(resolvedCohortName !== undefined && { cohortName: resolvedCohortName }),
        ...(description !== undefined && { description }),
        ...(testimonialPhotoUrl !== undefined && { testimonialPhotoUrl }),
        ...(testimonialVideoUrl !== undefined && { testimonialVideoUrl }),
        ...(linkedinUrl !== undefined && { linkedinUrl }),
        ...(isPublished !== undefined && { isPublished }),
      },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } },
        course: { select: { id: true, title: true } },
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.PLACEMENT_UPDATED,
      entityType: ENTITY_TYPES.PLACEMENT,
      entityId: id,
      description: `Updated placement for ${placement.user.name}`,
    })

    return successResponse(updatedPlacement)
  })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const placement = await prisma.placement.findUnique({
      where: { id },
      include: {
        course: { select: { organizationId: true } },
        user: { select: { name: true } },
      },
    })

    if (!placement) {
      return notFoundResponse('Placement')
    }

    if (placement.course.organizationId !== organizationId) {
      return forbiddenResponse('Placement does not belong to your organization')
    }

    await prisma.placement.delete({ where: { id } })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.PLACEMENT_DELETED,
      entityType: ENTITY_TYPES.PLACEMENT,
      entityId: id,
      description: `Deleted placement for ${placement.user.name}`,
    })

    return successResponse({ message: 'Placement deleted successfully' })
  })
}
