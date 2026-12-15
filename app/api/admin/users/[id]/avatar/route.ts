import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

// PATCH /api/admin/users/[id]/avatar - Update user avatar URL
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin', 'super_admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId
    const isSuperAdmin = session.user.role === 'super_admin'
    const { id: userId } = await params
    const { avatarUrl } = await request.json()

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, organizationId: true },
    })

    if (!user) {
      return errorResponse('User not found', 404)
    }

    if (!isSuperAdmin && user.organizationId !== organizationId) {
      return errorResponse('User not found', 404)
    }

    await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: avatarUrl || null },
    })

    return successResponse({ message: 'Avatar updated successfully', avatarUrl })
  })
}
