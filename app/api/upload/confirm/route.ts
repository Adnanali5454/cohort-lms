import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

/**
 * POST /api/upload/confirm
 *
 * Called after a successful presigned S3 PUT to record the upload in the DB.
 * Returns the same response shape as POST /api/upload so callers stay compatible.
 *
 * Body:
 *   s3Key        — the S3 key returned by /api/upload/presign
 *   finalUrl     — the public URL returned by /api/upload/presign
 *   originalName — original file name from the browser File object
 *   contentType  — MIME type
 *   size         — file size in bytes
 *   uploadType   — same value passed to /api/upload/presign
 *   referenceId  — optional entity ID this file is attached to
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json() as {
      s3Key: string
      finalUrl: string
      originalName: string
      contentType: string
      size: number
      uploadType: string
      referenceId?: string | null
    }

    const { s3Key, finalUrl, originalName, contentType, size, uploadType, referenceId } = body

    if (!s3Key || !finalUrl || !originalName || !contentType || !size || !uploadType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Verify the key belongs to the expected upload type prefix to prevent abuse
    const expectedPrefix = `uploads/${uploadType}/`
    if (!s3Key.startsWith(expectedPrefix)) {
      return NextResponse.json({ error: 'Invalid s3Key for upload type' }, { status: 400 })
    }

    const fileName = s3Key.split('/').pop() || originalName.replace(/[^a-zA-Z0-9.-]/g, '_')

    const fileUpload = await prisma.fileUpload.create({
      data: {
        uploaderId: session.user.id,
        fileName,
        originalName,
        mimeType: contentType,
        size,
        url: finalUrl,
        type: uploadType as 'assignment_submission' | 'profile_avatar' | 'course_thumbnail' | 'content_file' | 'testimonial_photo' | 'testimonial_video' | 'mentor_document' | 'learner_import' | 'session_recording',
        referenceId: referenceId ?? null,
      },
    })

    return NextResponse.json({
      success: true,
      file: {
        id: fileUpload.id,
        fileName: fileUpload.fileName,
        originalName: fileUpload.originalName,
        mimeType: fileUpload.mimeType,
        size: fileUpload.size,
        url: fileUpload.url,
      },
    })
  } catch (error) {
    console.error('Upload confirm error:', error)
    return NextResponse.json({ error: 'Failed to confirm upload' }, { status: 500 })
  }
}
