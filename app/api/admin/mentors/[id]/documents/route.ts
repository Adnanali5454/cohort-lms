import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'

// GET /api/admin/mentors/[id]/documents - Get mentor documents
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id: mentorId } = await params

    // Verify mentor exists
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
      include: {
        mentorProfile: {
          include: {
            documents: {
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
    })

    if (!mentor || mentor.organizationId !== organizationId) {
      return errorResponse('Mentor not found', 404)
    }

    const documents = mentor.mentorProfile?.documents || []

    // Group documents by type
    const documentsByType = documents.reduce((acc, doc) => {
      if (!acc[doc.type]) {
        acc[doc.type] = []
      }
      acc[doc.type].push(doc)
      return acc
    }, {} as Record<string, typeof documents>)

    return successResponse({
      documents,
      byType: documentsByType,
      count: documents.length,
    })
  })
}

// POST /api/admin/mentors/[id]/documents - Add a new document
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id: mentorId } = await params
    const body = await request.json()

    const { name, type, fileUrl, fileName, verifiedBy } = body

    if (!name || !type || !fileUrl || !fileName) {
      return errorResponse('Name, type, file URL, and file name are required')
    }

    // Validate document type
    const validTypes = ['aadhaar', 'pan', 'photo', 'resume', 'certificate', 'contract', 'other']
    if (!validTypes.includes(type)) {
      return errorResponse('Invalid document type')
    }

    // Verify mentor exists
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
      include: { mentorProfile: true },
    })

    if (!mentor || mentor.organizationId !== organizationId) {
      return errorResponse('Mentor not found', 404)
    }

    // Create mentor profile if it doesn't exist
    let mentorProfileId = mentor.mentorProfile?.id
    if (!mentorProfileId) {
      const newProfile = await prisma.mentorProfile.create({
        data: { userId: mentorId },
      })
      mentorProfileId = newProfile.id
    }

    const document = await prisma.mentorDocument.create({
      data: {
        mentorProfileId,
        name,
        type,
        fileUrl,
        fileName,
        isVerified: verifiedBy ? true : false,
        verifiedAt: verifiedBy ? new Date() : null,
        verifiedBy: verifiedBy || null,
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: 'DOCUMENT_UPLOADED',
      entityType: 'MentorDocument',
      entityId: document.id,
      description: `Uploaded ${type} document for mentor ${mentor.name}`,
      metadata: { mentorId, documentType: type },
    })

    return successResponse(document, 201)
  })
}

// DELETE /api/admin/mentors/[id]/documents - Delete a document
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id: mentorId } = await params
    const { searchParams } = new URL(request.url)
    const documentId = searchParams.get('documentId')

    if (!documentId) {
      return errorResponse('Document ID is required')
    }

    // Verify mentor exists
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
      include: { mentorProfile: true },
    })

    if (!mentor || mentor.organizationId !== organizationId) {
      return errorResponse('Mentor not found', 404)
    }

    // Verify document belongs to this mentor
    const document = await prisma.mentorDocument.findUnique({
      where: { id: documentId },
    })

    if (!document || document.mentorProfileId !== mentor.mentorProfile?.id) {
      return errorResponse('Document not found', 404)
    }

    await prisma.mentorDocument.delete({
      where: { id: documentId },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: 'DOCUMENT_DELETED',
      entityType: 'MentorDocument',
      entityId: documentId,
      description: `Deleted ${document.type} document for mentor ${mentor.name}`,
      metadata: { mentorId, documentType: document.type },
    })

    return successResponse({ message: 'Document deleted successfully' })
  })
}

// PATCH /api/admin/mentors/[id]/documents - Verify a document
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { id: mentorId } = await params
    const body = await request.json()

    const { documentId, isVerified } = body

    if (!documentId) {
      return errorResponse('Document ID is required')
    }

    // Verify mentor exists
    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
      include: { mentorProfile: true },
    })

    if (!mentor || mentor.organizationId !== organizationId) {
      return errorResponse('Mentor not found', 404)
    }

    // Verify document belongs to this mentor
    const document = await prisma.mentorDocument.findUnique({
      where: { id: documentId },
    })

    if (!document || document.mentorProfileId !== mentor.mentorProfile?.id) {
      return errorResponse('Document not found', 404)
    }

    const updatedDocument = await prisma.mentorDocument.update({
      where: { id: documentId },
      data: {
        isVerified: isVerified ?? true,
        verifiedAt: isVerified ? new Date() : null,
        verifiedBy: isVerified ? session.user.id : null,
      },
    })

    return successResponse(updatedDocument)
  })
}
