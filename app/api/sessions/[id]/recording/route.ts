import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  requireRole,
  withApiHandler,
} from '@/app/lib/api-utils'
import { uploadToS3, deleteFromS3, isS3Configured, generateS3Key } from '@/app/lib/s3'

// Increase body size limit for video uploads (3GB)
export const maxDuration = 300 // 5 minutes max execution time
export const dynamic = 'force-dynamic'

type RouteParams = { params: Promise<{ id: string }> }

const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
const MAX_SIZE = 3 * 1024 * 1024 * 1024 // 3GB

// POST /api/sessions/[id]/recording - Upload session recording
export async function POST(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor'])
    const { id } = await params

    if (!isS3Configured()) {
      return errorResponse(
        'File storage is not configured. Please use "Attach Link" to add an external recording URL, or configure AWS S3 for file uploads.',
        503
      )
    }

    // Find session and verify access
    const liveSession = await prisma.liveSession.findUnique({
      where: { id },
      include: {
        cohort: { select: { organizationId: true, mentorId: true } },
        sessionCohorts: {
          include: {
            cohort: { select: { organizationId: true, mentorId: true } },
          },
        },
      },
    })

    if (!liveSession) {
      return notFoundResponse('Session')
    }

    // Verify org access
    if (session.user.role !== 'super_admin') {
      const orgId = session.user.organizationId
      const hasAccess =
        liveSession.cohort?.organizationId === orgId ||
        liveSession.sessionCohorts.some((sc) => sc.cohort.organizationId === orgId)

      if (!hasAccess) {
        return notFoundResponse('Session')
      }

      // Mentors can only upload to their own sessions
      if (session.user.role === 'mentor') {
        const isMentor =
          liveSession.cohort?.mentorId === session.user.id ||
          liveSession.sessionCohorts.some((sc) => sc.cohort.mentorId === session.user.id)
        if (!isMentor) {
          return notFoundResponse('Session')
        }
      }
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return errorResponse('No file provided')
    }

    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      return errorResponse(`Invalid file type. Allowed: ${ALLOWED_VIDEO_TYPES.join(', ')}`)
    }

    if (file.size > MAX_SIZE) {
      return errorResponse('File too large. Maximum size: 3GB')
    }

    let buffer: Buffer
    try {
      buffer = Buffer.from(await file.arrayBuffer())
    } catch (err) {
      console.error('Failed to read file buffer:', err)
      return errorResponse('Failed to read uploaded file. The file may be too large.')
    }

    const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
    const s3Key = generateS3Key('session_recording', safeFileName)

    let url: string
    try {
      url = await uploadToS3(buffer, s3Key, file.type)
    } catch (err) {
      console.error('S3 upload failed:', err)
      return errorResponse('Failed to upload file to storage. Please check S3 configuration.', 502)
    }

    // Update session with recording URL
    await prisma.liveSession.update({
      where: { id },
      data: { recordingUrl: url },
    })

    // Create FileUpload record
    const fileUpload = await prisma.fileUpload.create({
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

    return successResponse({
      recordingUrl: url,
      fileId: fileUpload.id,
    })
  })
}

// PATCH /api/sessions/[id]/recording - Attach external recording URL
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor'])
    const { id } = await params

    const body = await request.json()
    const { recordingUrl: externalUrl } = body

    if (!externalUrl || typeof externalUrl !== 'string') {
      return errorResponse('Recording URL is required')
    }

    // Basic URL validation
    try {
      new URL(externalUrl)
    } catch {
      return errorResponse('Invalid URL format')
    }

    // Find session and verify access
    const liveSession = await prisma.liveSession.findUnique({
      where: { id },
      include: {
        cohort: { select: { organizationId: true, mentorId: true } },
        sessionCohorts: {
          include: {
            cohort: { select: { organizationId: true, mentorId: true } },
          },
        },
      },
    })

    if (!liveSession) {
      return notFoundResponse('Session')
    }

    // Verify org access
    if (session.user.role !== 'super_admin') {
      const orgId = session.user.organizationId
      const hasAccess =
        liveSession.cohort?.organizationId === orgId ||
        liveSession.sessionCohorts.some((sc) => sc.cohort.organizationId === orgId)

      if (!hasAccess) {
        return notFoundResponse('Session')
      }

      if (session.user.role === 'mentor') {
        const isMentor =
          liveSession.cohort?.mentorId === session.user.id ||
          liveSession.sessionCohorts.some((sc) => sc.cohort.mentorId === session.user.id)
        if (!isMentor) {
          return notFoundResponse('Session')
        }
      }
    }

    await prisma.liveSession.update({
      where: { id },
      data: { recordingUrl: externalUrl },
    })

    return successResponse({ recordingUrl: externalUrl })
  })
}

// DELETE /api/sessions/[id]/recording - Remove session recording
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'mentor'])
    const { id } = await params

    const liveSession = await prisma.liveSession.findUnique({
      where: { id },
      include: {
        cohort: { select: { organizationId: true, mentorId: true } },
        sessionCohorts: {
          include: {
            cohort: { select: { organizationId: true, mentorId: true } },
          },
        },
      },
    })

    if (!liveSession) {
      return notFoundResponse('Session')
    }

    // Verify access
    if (session.user.role !== 'super_admin') {
      const orgId = session.user.organizationId
      const hasAccess =
        liveSession.cohort?.organizationId === orgId ||
        liveSession.sessionCohorts.some((sc) => sc.cohort.organizationId === orgId)

      if (!hasAccess) {
        return notFoundResponse('Session')
      }

      if (session.user.role === 'mentor') {
        const isMentor =
          liveSession.cohort?.mentorId === session.user.id ||
          liveSession.sessionCohorts.some((sc) => sc.cohort.mentorId === session.user.id)
        if (!isMentor) {
          return notFoundResponse('Session')
        }
      }
    }

    if (!liveSession.recordingUrl) {
      return errorResponse('No recording to delete')
    }

    // Extract S3 key from URL and delete
    try {
      const url = new URL(liveSession.recordingUrl)
      const key = url.pathname.startsWith('/') ? url.pathname.slice(1) : url.pathname
      await deleteFromS3(key)
    } catch {
      console.error('Failed to delete recording from S3, continuing with DB cleanup')
    }

    // Clear recording URL
    await prisma.liveSession.update({
      where: { id },
      data: { recordingUrl: null },
    })

    return successResponse({ message: 'Recording deleted successfully' })
  })
}
