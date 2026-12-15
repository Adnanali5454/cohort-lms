import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  forbiddenResponse,
  notFoundResponse,
} from '@/app/lib/api-utils'

// PATCH /api/admin/recorded-sessions/[id]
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

    const recording = await prisma.recordedSession.findUnique({
      where: { id },
      include: { cohort: { select: { organizationId: true } } },
    })

    if (!recording) return notFoundResponse('Recorded session')
    if (recording.cohort.organizationId !== organizationId) {
      return forbiddenResponse('Recorded session does not belong to your organization')
    }

    const { title, description, videoUrl, duration, fileSize, mimeType } = body

    const updated = await prisma.recordedSession.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(videoUrl !== undefined && { videoUrl }),
        ...(duration !== undefined && { duration }),
        ...(fileSize !== undefined && { fileSize }),
        ...(mimeType !== undefined && { mimeType }),
      },
      include: {
        uploadedBy: { select: { id: true, name: true, avatarUrl: true } },
        course: { select: { id: true, title: true } },
      },
    })

    return successResponse(updated)
  })
}

// DELETE /api/admin/recorded-sessions/[id]
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    const recording = await prisma.recordedSession.findUnique({
      where: { id },
      include: { cohort: { select: { organizationId: true } } },
    })

    if (!recording) return notFoundResponse('Recorded session')
    if (recording.cohort.organizationId !== organizationId) {
      return forbiddenResponse('Recorded session does not belong to your organization')
    }

    await prisma.recordedSession.delete({ where: { id } })

    return successResponse({ message: 'Recorded session deleted successfully' })
  })
}
