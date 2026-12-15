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

// GET /api/admin/modules/[id]/contents - List contents for a module
export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    return withApiHandler(async () => {
        const session = await requireRole(['admin'])
        await requireOrganization()

        const organizationId = session.user.organizationId!
        const { id } = await params

        const module = await prisma.module.findUnique({
            where: { id },
            include: {
                course: {
                    select: { organizationId: true },
                },
                contents: {
                    orderBy: { order: 'asc' },
                },
            },
        })

        if (!module) {
            return notFoundResponse('Module')
        }

        if (module.course.organizationId !== organizationId) {
            return forbiddenResponse('Module does not belong to your organization')
        }

        return successResponse(module.contents)
    })
}

// POST /api/admin/modules/[id]/contents - Add a content/material to a module
export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    return withApiHandler(async () => {
        const session = await requireRole(['admin'])
        await requireOrganization()

        const organizationId = session.user.organizationId!
        const { id } = await params
        const body = await request.json()

        const { title, type, url, duration, fileSize, mimeType, audience, isDownloadable } = body

        if (!title) {
            return errorResponse('Title is required')
        }

        // Verify module belongs to this org
        const module = await prisma.module.findUnique({
            where: { id },
            include: {
                course: {
                    select: { organizationId: true },
                },
                _count: {
                    select: { contents: true },
                },
            },
        })

        if (!module) {
            return notFoundResponse('Module')
        }

        if (module.course.organizationId !== organizationId) {
            return forbiddenResponse('Module does not belong to your organization')
        }

        const content = await prisma.content.create({
            data: {
                moduleId: id,
                title,
                type: type || 'link',
                url: url || null,
                duration: duration || null,
                fileSize: fileSize || null,
                mimeType: mimeType || null,
                order: module._count.contents + 1,
                audience: audience || 'all',
                isDownloadable: isDownloadable !== undefined ? isDownloadable : true,
            },
        })

        return successResponse(content, 201)
    })
}
