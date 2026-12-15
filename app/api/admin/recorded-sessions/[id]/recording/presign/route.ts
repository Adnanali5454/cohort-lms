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
 * GET /api/admin/recorded-sessions/[id]/recording/presign
 *
 * Returns a short-lived presigned S3 PUT URL so the browser can upload
 * the video file directly to S3 without passing through the Next.js server.
 *
 * Query params:
 *   fileName    — original file name (used to build the S3 key)
 *   contentType — MIME type of the file (must be an allowed video type)
 *
 * Response:
 *   { uploadUrl, s3Key, finalUrl }
 *   uploadUrl — presigned S3 PUT URL (valid for 1 hour)
 *   s3Key     — the key that will be written in S3
 *   finalUrl  — the permanent public/CloudFront URL to store in the DB
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id } = await params

    if (!isS3Configured()) {
      return errorResponse(
        'File storage is not configured. Use "Attach Link" to add an external video URL.',
        503
      )
    }

    const recording = await prisma.recordedSession.findUnique({
      where: { id },
      include: { cohort: { select: { organizationId: true } } },
    })

    if (!recording) return notFoundResponse('Recorded session')
    if (recording.cohort.organizationId !== organizationId) {
      return forbiddenResponse('Recorded session does not belong to your organization')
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

    // Build the final public URL using the same logic as uploadToS3
    const cloudFrontDomain = process.env.AWS_CLOUDFRONT_DOMAIN
    const finalUrl = cloudFrontDomain
      ? `https://${cloudFrontDomain}/${s3Key}`
      : `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION || 'ap-south-1'}.amazonaws.com/${s3Key}`

    return successResponse({ uploadUrl, s3Key, finalUrl })
  })
}
