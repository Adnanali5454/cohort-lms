import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

// Initialize S3 client
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
})

const BUCKET_NAME = process.env.AWS_S3_BUCKET || ''

// Check if S3 is configured
export function isS3Configured(): boolean {
  return !!(
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY &&
    process.env.AWS_S3_BUCKET
  )
}

// Upload a file to S3
export async function uploadToS3(
  buffer: Buffer,
  key: string,
  contentType: string
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  })

  await s3Client.send(command)

  // Return the public URL or CloudFront URL if configured
  const cloudFrontDomain = process.env.AWS_CLOUDFRONT_DOMAIN
  if (cloudFrontDomain) {
    return `https://${cloudFrontDomain}/${key}`
  }

  // Return S3 URL
  return `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION || 'ap-south-1'}.amazonaws.com/${key}`
}

// Delete a file from S3
export async function deleteFromS3(key: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  })

  await s3Client.send(command)
}

// Generate a presigned URL for direct browser → S3 upload (PUT)
export async function generatePresignedUploadUrl(
  key: string,
  contentType: string,
  expiresIn = 3600
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    ContentType: contentType,
  })
  return getSignedUrl(s3Client, command, { expiresIn })
}

// Get a presigned URL for private file access (valid for 1 hour)
export async function getPresignedUrl(
  key: string,
  expiresIn = 3600,
  responseContentDisposition?: string
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    ...(responseContentDisposition && {
      ResponseContentDisposition: responseContentDisposition,
    }),
  })

  return getSignedUrl(s3Client, command, { expiresIn })
}

// Generate a unique S3 key based on upload type and filename
export function generateS3Key(uploadType: string, fileName: string): string {
  const timestamp = Date.now()
  const randomId = Math.random().toString(36).substring(2, 15)
  return `uploads/${uploadType}/${timestamp}-${randomId}-${fileName}`
}

// Extract S3 key from URL
export function getKeyFromUrl(url: string): string | null {
  try {
    // Handle CloudFront URLs
    const cloudFrontDomain = process.env.AWS_CLOUDFRONT_DOMAIN
    if (cloudFrontDomain && url.includes(cloudFrontDomain)) {
      const urlObj = new URL(url)
      return urlObj.pathname.substring(1) // Remove leading /
    }

    // Handle S3 URLs
    if (url.includes('.s3.') && url.includes('.amazonaws.com')) {
      const urlObj = new URL(url)
      return urlObj.pathname.substring(1) // Remove leading /
    }

    // Handle local URLs (for backwards compatibility)
    if (url.startsWith('/uploads/')) {
      return url.substring(1) // Remove leading /
    }

    return null
  } catch {
    return null
  }
}
