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
import {
  generatePresignedUploadUrl,
  generateS3Key,
  isS3Configured,
} from '@/app/lib/s3'

export const dynamic = 'force-dynamic'

type RouteParams = { params: Promise<{ id: string }> }

const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']

/**
 * GET /api/mentor/recorded-sessions/[id]/recording/presign
 *
 * Returns a short-lived presigned S3 PUT URL so the browser can upload
 * the video file directly to S3 without passing through the Next.js server.
 *
 * Mentors may only presign uploads for recordings they created.
 * Admins may presign any recording in their organization.
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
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

    const { searchParams } = new URL(request.url)
    const fileName = searchParams.get('fileName') || 'recording.mp4'
    const contentType = searchParams.get('contentType') || 'video/mp4'

    if (!ALLOWED_VIDEO_TYPES.includes(contentType)) {
      return errorResponse(
        `Invalid content type. Allowed: ${ALLOWED_VIDEO_TYPES.join(', ')}`
      )
    }

    const safeFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_')
    const s3Key = generateS3Key('session_recording', safeFileName)

    const uploadUrl = await generatePresignedUploadUrl(s3Key, contentType)

    const cloudFrontDomain = process.env.AWS_CLOUDFRONT_DOMAIN
    const finalUrl = cloudFrontDomain
      ? `https://${cloudFrontDomain}/${s3Key}`
      : `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION || 'ap-south-1'}.amazonaws.com/${s3Key}`

    return successResponse({ uploadUrl, s3Key, finalUrl })
  })
}
