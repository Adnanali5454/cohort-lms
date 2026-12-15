import prisma from '@/app/lib/prisma'
import { withApiHandler, requireAuth, successResponse, errorResponse } from '@/app/lib/api-utils'

type TimeSlot = {
  start: string
  end: string
}

type AvailabilityData = {
  [day: string]: TimeSlot[]
}

const VALID_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

// Validate time format (HH:MM)
function isValidTimeFormat(time: string): boolean {
  const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
  return timeRegex.test(time)
}

// Validate availability data structure
function validateAvailability(data: unknown): data is AvailabilityData {
  if (typeof data !== 'object' || data === null) {
    return false
  }

  const availability = data as Record<string, unknown>

  for (const [day, slots] of Object.entries(availability)) {
    if (!VALID_DAYS.includes(day.toLowerCase())) {
      return false
    }

    if (!Array.isArray(slots)) {
      return false
    }

    for (const slot of slots) {
      if (typeof slot !== 'object' || slot === null) {
        return false
      }

      const timeSlot = slot as Record<string, unknown>

      if (typeof timeSlot.start !== 'string' || typeof timeSlot.end !== 'string') {
        return false
      }

      if (!isValidTimeFormat(timeSlot.start) || !isValidTimeFormat(timeSlot.end)) {
        return false
      }
    }
  }

  return true
}

// GET /api/profile/mentor/availability - Get mentor availability
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id

    // Ensure user is a mentor
    if (session.user.role !== 'mentor') {
      return errorResponse('Access denied. Mentor role required.', 403)
    }

    const mentorProfile = await prisma.mentorProfile.findUnique({
      where: { userId },
      select: { availabilityJson: true },
    })

    // Default empty availability if none set
    const availability = mentorProfile?.availabilityJson
      ? (mentorProfile.availabilityJson as AvailabilityData)
      : {
          monday: [],
          tuesday: [],
          wednesday: [],
          thursday: [],
          friday: [],
          saturday: [],
          sunday: [],
        }

    return successResponse({
      data: {
        availability,
        calendarSyncStatus: 'not_connected', // Placeholder for future calendar sync
      },
    })
  })
}

// PATCH /api/profile/mentor/availability - Update mentor availability
export async function PATCH(request: Request) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const userId = session.user.id

    // Ensure user is a mentor
    if (session.user.role !== 'mentor') {
      return errorResponse('Access denied. Mentor role required.', 403)
    }

    const body = await request.json()
    const { availability } = body

    if (availability === undefined) {
      return errorResponse('Availability data is required', 400)
    }

    // Validate the availability data structure
    if (!validateAvailability(availability)) {
      return errorResponse(
        'Invalid availability format. Expected object with days (monday-sunday) containing arrays of {start, end} time slots in HH:MM format.',
        400
      )
    }

    // Normalize day names to lowercase
    const normalizedAvailability: AvailabilityData = {}
    for (const [day, slots] of Object.entries(availability)) {
      normalizedAvailability[day.toLowerCase()] = slots as TimeSlot[]
    }

    // Update or create mentor profile with availability
    await prisma.mentorProfile.upsert({
      where: { userId },
      create: {
        userId,
        availabilityJson: normalizedAvailability,
      },
      update: {
        availabilityJson: normalizedAvailability,
      },
    })

    return successResponse({
      data: {
        availability: normalizedAvailability,
        calendarSyncStatus: 'not_connected',
      },
    })
  })
}
