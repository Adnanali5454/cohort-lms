import prisma from '@/app/lib/prisma'
import {
    withApiHandler,
    requireRole,
    requireOrganization,
    successResponse,
    errorResponse,
    notFoundResponse,
    forbiddenResponse,
} from '@/app/lib/api-utils'

// PATCH /api/admin/contents/[id] - Update a content/material
export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    return withApiHandler(async () => {
        const session = await requireRole(['admin'])
        await requireOrganization()

        const organizationId = session.user.organizationId!
        const { id } = await params
        const body = await request.json()

        const content = await prisma.content.findUnique({
            where: { id },
            include: {
                module: {
                    include: {
                        course: {
                            select: { organizationId: true },
                        },
                    },
                },
            },
        })

        if (!content) {
            return notFoundResponse('Content')
        }

        if (content.module.course.organizationId !== organizationId) {
            return forbiddenResponse('Content does not belong to your organization')
        }

        const { title, type, url, duration, fileSize, mimeType, order, audience, isDownloadable } = body

        const updatedContent = await prisma.content.update({
            where: { id },
            data: {
                ...(title && { title }),
                ...(type && { type }),
                ...(url !== undefined && { url }),
                ...(duration !== undefined && { duration }),
                ...(fileSize !== undefined && { fileSize }),
                ...(mimeType !== undefined && { mimeType }),
                ...(order !== undefined && { order }),
                ...(audience && { audience }),
                ...(isDownloadable !== undefined && { isDownloadable }),
            },
        })

        return successResponse(updatedContent)
    })
}

// DELETE /api/admin/contents/[id] - Delete a content/material
export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    return withApiHandler(async () => {
        const session = await requireRole(['admin'])
        await requireOrganization()

        const organizationId = session.user.organizationId!
        const { id } = await params

        const content = await prisma.content.findUnique({
            where: { id },
            include: {
                module: {
                    include: {
                        course: {
                            select: { organizationId: true },
                        },
                    },
                },
            },
        })

        if (!content) {
            return notFoundResponse('Content')
        }

        if (content.module.course.organizationId !== organizationId) {
            return forbiddenResponse('Content does not belong to your organization')
        }

        await prisma.content.delete({ where: { id } })

        return successResponse({ message: 'Content deleted successfully' })
    })
}
