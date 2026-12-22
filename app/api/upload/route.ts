import { NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'
import { uploadToS3, isS3Configured, generateS3Key } from '@/app/lib/s3'

// Allowed file types for different upload types
const ALLOWED_TYPES: Record<string, string[]> = {
  assignment_submission: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/png',
    'image/jpeg',
    'image/jpg',
    'text/plain',
  ],
  profile_avatar: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'],
  course_thumbnail: ['image/png', 'image/jpeg', 'image/jpg'],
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
  testimonial_photo: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'],
  testimonial_video: ['video/mp4', 'video/webm', 'video/quicktime'],
  mentor_document: [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/jpg',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  learner_import: [
    'text/csv',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ],
  session_recording: [
    'video/mp4',
    'video/webm',
    'video/quicktime',
  ],
}

const ALLOWED_EXTENSIONS: Record<string, string[]> = {
  course_thumbnail: ['.jpg', '.jpeg', '.png'],
}

// Max file sizes in bytes
const MAX_SIZES: Record<string, number> = {
  assignment_submission: 25 * 1024 * 1024, // 25MB
  profile_avatar: 5 * 1024 * 1024, // 5MB
  course_thumbnail: 5 * 1024 * 1024, // 5MB
  content_file: 500 * 1024 * 1024, // 500MB
  testimonial_photo: 10 * 1024 * 1024, // 10MB
  testimonial_video: 100 * 1024 * 1024, // 100MB
  mentor_document: 25 * 1024 * 1024, // 25MB
  learner_import: 10 * 1024 * 1024, // 10MB
  session_recording: 3 * 1024 * 1024 * 1024, // 3GB
}

// POST /api/upload - Upload a file
export async function POST(request: Request) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id

    // Parse multipart form data
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const uploadType = formData.get('type') as string | null
    const referenceId = formData.get('referenceId') as string | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!uploadType || !ALLOWED_TYPES[uploadType]) {
      return NextResponse.json(
        { error: 'Invalid upload type' },
        { status: 400 }
      )
    }

    if (uploadType === 'course_thumbnail' && session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Validate file type
    const allowedTypes = ALLOWED_TYPES[uploadType]
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        {
          error: `Invalid file type. Allowed types: ${allowedTypes.join(', ')}`,
        },
        { status: 400 }
      )
    }

    const allowedExtensions = ALLOWED_EXTENSIONS[uploadType]
    if (allowedExtensions) {
      const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
      if (!allowedExtensions.includes(extension)) {
        return NextResponse.json(
          { error: `Invalid file extension. Allowed extensions: ${allowedExtensions.join(', ')}` },
          { status: 400 }
        )
      }
    }

    // Validate file size
    const maxSize = MAX_SIZES[uploadType]
    if (file.size > maxSize) {
      return NextResponse.json(
        {
          error: `File too large. Maximum size: ${Math.round(maxSize / 1024 / 1024)}MB`,
        },
        { status: 400 }
      )
    }

    // Get file buffer
    const buffer = Buffer.from(await file.arrayBuffer())

    // Generate filename
    const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')

    // Require S3 configuration for all uploads
    if (!isS3Configured()) {
      return NextResponse.json(
        { error: 'File storage is not configured. Please set AWS_S3_BUCKET, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY environment variables.' },
        { status: 503 }
      )
    }

    // Upload to S3
    const s3Key = generateS3Key(uploadType, safeFileName)
    const url = await uploadToS3(buffer, s3Key, file.type)
    const fileName = s3Key.split('/').pop() || safeFileName

    // Save to database
    const fileUpload = await prisma.fileUpload.create({
      data: {
        uploaderId: userId,
        fileName,
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
        url,
        type: uploadType as 'assignment_submission' | 'profile_avatar' | 'course_thumbnail' | 'content_file' | 'testimonial_photo' | 'testimonial_video' | 'mentor_document' | 'learner_import' | 'session_recording',
        referenceId,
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
    console.error('File upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    )
  }
}

// GET /api/upload - Get upload info (for signed URLs in the future)
export async function GET(request: Request) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const fileId = searchParams.get('id')

    if (!fileId) {
      return NextResponse.json({ error: 'File ID required' }, { status: 400 })
    }

    const file = await prisma.fileUpload.findUnique({
      where: { id: fileId },
      include: { uploader: { select: { organizationId: true } } },
    })

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    // Own files, or an admin of the uploader's organization
    const isOrgAdmin =
      session.user.role === 'admin' &&
      !!file.uploader.organizationId &&
      file.uploader.organizationId === session.user.organizationId
    if (file.uploaderId !== session.user.id && !isOrgAdmin) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    return NextResponse.json({
      file: {
        id: file.id,
        fileName: file.fileName,
        originalName: file.originalName,
        mimeType: file.mimeType,
        size: file.size,
        url: file.url,
        type: file.type,
        createdAt: file.createdAt.toISOString(),
      },
    })
  } catch (error) {
    console.error('Get upload error:', error)
    return NextResponse.json(
      { error: 'Failed to get file info' },
      { status: 500 }
    )
  }
}
