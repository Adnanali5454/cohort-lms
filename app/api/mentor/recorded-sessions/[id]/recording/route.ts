import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  forbiddenResponse,
  requireRole,
  requireOrganization,
  withApiHandler,
} from '@/app/lib/api-utils'
import { uploadToS3, deleteFromS3, isS3Configured, generateS3Key } from '@/app/lib/s3'

export const maxDuration = 300
export const dynamic = 'force-dynamic'

type RouteParams = { params: Promise<{ id: string }> }

const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
const MAX_SIZE = 3 * 1024 * 1024 * 1024 // 3GB

// POST /api/mentor/recorded-sessions/[id]/recording - Upload video file
export async function POST(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    await requireOrganization()

    const { id } = await params

    if (!isS3Configured()) {
      return errorResponse(
        'File storage is not configured. Use "Attach Link" to add an external video URL.',
        503
      )
    }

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
      return forbiddenResponse('You can only upload video to your own recordings')
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) return errorResponse('No file provided')
    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      return errorResponse(`Invalid file type. Allowed: ${ALLOWED_VIDEO_TYPES.join(', ')}`)
    }
    if (file.size > MAX_SIZE) return errorResponse('File too large. Maximum size: 3GB')

    let buffer: Buffer
    try {
      buffer = Buffer.from(await file.arrayBuffer())
    } catch (err) {
      console.error('Failed to read file buffer:', err)
      return errorResponse('Failed to read uploaded file.')
    }

    const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
    const s3Key = generateS3Key('session_recording', safeFileName)

    let url: string
    try {
      url = await uploadToS3(buffer, s3Key, file.type)
    } catch (err) {
      console.error('S3 upload failed:', err)
      return errorResponse('Failed to upload file to storage.', 502)
    }

    await prisma.recordedSession.update({
      where: { id },
      data: { videoUrl: url, fileSize: file.size, mimeType: file.type },
    })

    await prisma.fileUpload.create({
      data: {
        uploaderId: session.user.id,
        fileName: s3Key.split('/').pop() || safeFileName,
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
        url,
        type: 'session_recording',
        referenceId: id,
      },
    })

    return successResponse({ recordingUrl: url })
  })
}

// PATCH /api/mentor/recorded-sessions/[id]/recording - Attach external URL
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    await requireOrganization()

    const { id } = await params
    const body = await request.json()
    const { recordingUrl: externalUrl } = body

    if (!externalUrl || typeof externalUrl !== 'string') {
      return errorResponse('Recording URL is required')
    }
    try { new URL(externalUrl) } catch { return errorResponse('Invalid URL format') }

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
      return forbiddenResponse('You can only edit your own recordings')
    }

    await prisma.recordedSession.update({
      where: { id },
      data: { videoUrl: externalUrl },
    })

    return successResponse({ recordingUrl: externalUrl })
  })
}

// DELETE /api/mentor/recorded-sessions/[id]/recording - Remove video
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    await requireOrganization()

    const { id } = await params

    const recording = await prisma.recordedSession.findUnique({
      where: { id },
      select: { uploadedById: true, videoUrl: true, cohort: { select: { organizationId: true } } },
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

    if (!recording.videoUrl) return errorResponse('No video to delete')

    try {
      const url = new URL(recording.videoUrl)
      const key = url.pathname.startsWith('/') ? url.pathname.slice(1) : url.pathname
      await deleteFromS3(key)
    } catch {
      console.error('Failed to delete from S3, continuing with DB cleanup')
    }

    await prisma.recordedSession.update({
      where: { id },
      data: { videoUrl: null, fileSize: null, mimeType: null },
    })

    return successResponse({ message: 'Video deleted successfully' })
  })
}
