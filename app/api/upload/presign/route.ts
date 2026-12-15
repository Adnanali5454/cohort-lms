import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { generatePresignedUploadUrl, generateS3Key, isS3Configured } from '@/app/lib/s3'

export const dynamic = 'force-dynamic'

// Mirrors ALLOWED_TYPES from /api/upload for validation
const ALLOWED_TYPES: Record<string, string[]> = {
  content_file: [
    'application/pdf',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'audio/mpeg',
    'audio/wav',
    'audio/ogg',
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/gif',
    'image/webp',
    'image/svg+xml',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ],
}

/**
 * GET /api/upload/presign
 *
 * Returns a short-lived presigned S3 PUT URL so the browser can upload
 * a file directly to S3, bypassing the Next.js body size limit.
 *
 * Query params:
 *   fileName    — original file name
 *   contentType — MIME type
 *   uploadType  — must be a key in ALLOWED_TYPES (currently: content_file)
 *
 * Response:
 *   { uploadUrl, s3Key, finalUrl }
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!isS3Configured()) {
      return NextResponse.json(
        { error: 'File storage is not configured.' },
        { status: 503 }
      )
    }

    const { searchParams } = new URL(request.url)
    const fileName = searchParams.get('fileName') || 'file'
    const contentType = searchParams.get('contentType') || ''
    const uploadType = searchParams.get('uploadType') || ''

    if (!ALLOWED_TYPES[uploadType]) {
      return NextResponse.json(
        { error: `Invalid upload type: ${uploadType}` },
        { status: 400 }
      )
    }

    if (!ALLOWED_TYPES[uploadType].includes(contentType)) {
      return NextResponse.json(
        { error: `Invalid content type for ${uploadType}. Allowed: ${ALLOWED_TYPES[uploadType].join(', ')}` },
        { status: 400 }
      )
    }

    const safeFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_')
    const s3Key = generateS3Key(uploadType, safeFileName)
    const uploadUrl = await generatePresignedUploadUrl(s3Key, contentType)

    const cloudFrontDomain = process.env.AWS_CLOUDFRONT_DOMAIN
    const finalUrl = cloudFrontDomain
      ? `https://${cloudFrontDomain}/${s3Key}`
      : `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION || 'ap-south-1'}.amazonaws.com/${s3Key}`

    return NextResponse.json({ uploadUrl, s3Key, finalUrl })
  } catch (error) {
    console.error('Presign error:', error)
    return NextResponse.json({ error: 'Failed to generate upload URL' }, { status: 500 })
  }
}
