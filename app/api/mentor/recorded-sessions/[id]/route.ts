import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  forbiddenResponse,
  notFoundResponse,
} from '@/app/lib/api-utils'

// PATCH /api/mentor/recorded-sessions/[id]
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    await requireOrganization()

    const { id } = await params
    const body = await request.json()

    const recording = await prisma.recordedSession.findUnique({
      where: { id },
      select: { uploadedById: true, cohort: { select: { organizationId: true } } },
    })

    if (!recording || recording.cohort.organizationId !== session.user.organizationId) {
      return notFoundResponse('Recorded session')
    }

    // Mentors can only edit their own recordings
    if (
      session.user.role === 'mentor' &&
      recording.uploadedById !== session.user.id
    ) {
      return forbiddenResponse('You can only edit your own recordings')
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

// DELETE /api/mentor/recorded-sessions/[id]
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    await requireOrganization()

    const { id } = await params

    const recording = await prisma.recordedSession.findUnique({
      where: { id },
      select: { uploadedById: true, cohort: { select: { organizationId: true } } },
    })

    if (!recording || recording.cohort.organizationId !== session.user.organizationId) {
      return notFoundResponse('Recorded session')
    }

    if (
      session.user.role === 'mentor' &&
      recording.uploadedById !== session.user.id
    ) {
      return forbiddenResponse('You can only delete your own recordings')
    }

    await prisma.recordedSession.delete({ where: { id } })

    return successResponse({ message: 'Recorded session deleted successfully' })
  })
}
