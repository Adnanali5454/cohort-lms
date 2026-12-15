import prisma from '@/app/lib/prisma'
import {
  errorResponse,
  forbiddenResponse,
  notFoundResponse,
  requireOrganization,
  requireRole,
  successResponse,
  withApiHandler,
} from '@/app/lib/api-utils'
import { getKeyFromUrl, getPresignedUrl, isS3Configured } from '@/app/lib/s3'

export const dynamic = 'force-dynamic'

type RouteParams = { params: Promise<{ id: string }> }

function safeAttachmentName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_')
}

export async function GET(_request: Request, { params }: RouteParams) {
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
    if (!recording.videoUrl) return errorResponse('No video to download', 404)

    const s3Key = getKeyFromUrl(recording.videoUrl)
    if (!s3Key || !isS3Configured()) {
      return errorResponse('Recording file is not available for direct download', 400)
    }

    const upload = await prisma.fileUpload.findFirst({
      where: {
        referenceId: id,
        type: 'session_recording',
        url: recording.videoUrl,
      },
      orderBy: { createdAt: 'desc' },
      select: { originalName: true },
    })

    const fallbackName = `${safeAttachmentName(recording.title || 'recording')}.mp4`
    const fileName = safeAttachmentName(upload?.originalName || fallbackName)
    const downloadUrl = await getPresignedUrl(
      s3Key,
      3600,
      `attachment; filename="${fileName}"`
    )

    return successResponse({ downloadUrl })
  })
}
