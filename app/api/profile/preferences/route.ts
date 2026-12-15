import prisma from '@/app/lib/prisma'
import { withApiHandler, requireAuth, successResponse, errorResponse } from '@/app/lib/api-utils'

// GET /api/profile/preferences - Get user preferences
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id

    let preference = await prisma.userPreference.findUnique({
      where: { userId },
    })

    // Create default preferences if none exist
    if (!preference) {
      preference = await prisma.userPreference.create({
        data: { userId },
      })
    }

    return successResponse({
      data: {
        timezone: preference.timezone,
        language: preference.language,
        emailNotifications: preference.emailNotifications,
        productUpdates: preference.productUpdates,
        meetingReminders: preference.meetingReminders,
        weeklyDigest: preference.weeklyDigest,
      },
    })
  })
}

// PATCH /api/profile/preferences - Update user preferences
export async function PATCH(request: Request) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id
    const body = await request.json()

    const {
      timezone,
      language,
      emailNotifications,
      productUpdates,
      meetingReminders,
      weeklyDigest,
    } = body

    // Validate timezone if provided
    if (timezone !== undefined && typeof timezone !== 'string') {
      return errorResponse('Invalid timezone format', 400)
    }

    // Validate language if provided
    if (language !== undefined && typeof language !== 'string') {
      return errorResponse('Invalid language format', 400)
    }

    const preference = await prisma.userPreference.upsert({
      where: { userId },
      create: {
        userId,
        ...(timezone !== undefined && { timezone }),
        ...(language !== undefined && { language }),
        ...(emailNotifications !== undefined && { emailNotifications }),
        ...(productUpdates !== undefined && { productUpdates }),
        ...(meetingReminders !== undefined && { meetingReminders }),
        ...(weeklyDigest !== undefined && { weeklyDigest }),
      },
      update: {
        ...(timezone !== undefined && { timezone }),
        ...(language !== undefined && { language }),
        ...(emailNotifications !== undefined && { emailNotifications }),
        ...(productUpdates !== undefined && { productUpdates }),
        ...(meetingReminders !== undefined && { meetingReminders }),
        ...(weeklyDigest !== undefined && { weeklyDigest }),
      },
    })

    return successResponse({
      data: {
        timezone: preference.timezone,
        language: preference.language,
        emailNotifications: preference.emailNotifications,
        productUpdates: preference.productUpdates,
        meetingReminders: preference.meetingReminders,
        weeklyDigest: preference.weeklyDigest,
      },
    })
  })
}
