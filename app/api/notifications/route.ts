import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  successResponse,
  errorResponse,
  requireAuth,
  getPaginationParams,
  paginatedResponse,
  withApiHandler,
} from '@/app/lib/api-utils'

// GET /api/notifications - List user's notifications
export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const unreadOnly = searchParams.get('unread') === 'true'

    const where: Record<string, unknown> = {
      userId: session.user.id,
    }

    if (unreadOnly) {
      where.read = false
    }

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notification.count({ where }),
    ])

    // Also get unread count
    const unreadCount = await prisma.notification.count({
      where: { userId: session.user.id, read: false },
    })

    return successResponse({
      ...paginatedResponse(notifications, total, page, limit),
      unreadCount,
    })
  })
}

// PATCH /api/notifications - Mark notifications as read
export async function PATCH(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const body = await request.json()

    const { notificationIds, markAllRead } = body

    if (markAllRead) {
      await prisma.notification.updateMany({
        where: { userId: session.user.id, read: false },
        data: { read: true },
      })
      return successResponse({ message: 'All notifications marked as read' })
    }

    if (!notificationIds || !Array.isArray(notificationIds)) {
      return errorResponse('notificationIds array is required')
    }

    await prisma.notification.updateMany({
      where: {
        id: { in: notificationIds },
        userId: session.user.id,
      },
      data: { read: true },
    })

    return successResponse({ message: 'Notifications marked as read' })
  })
}

// DELETE /api/notifications - Delete notifications
export async function DELETE(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const deleteAll = searchParams.get('all') === 'true'

    if (deleteAll) {
      await prisma.notification.deleteMany({
        where: { userId: session.user.id },
      })
      return successResponse({ message: 'All notifications deleted' })
    }

    if (!id) {
      return errorResponse('id query parameter is required')
    }

    await prisma.notification.deleteMany({
      where: { id, userId: session.user.id },
    })

    return successResponse({ message: 'Notification deleted' })
  })
}
