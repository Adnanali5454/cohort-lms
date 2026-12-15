import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'

// Loose UPI handle validation — must contain '@' and have something on each side.
const UPI_RE = /^[\w.\-]+@[\w.\-]+$/

// GET /api/learner/profile/upi - read current UPI ID
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireRole(['learner'])
    const profile = await prisma.learnerProfile.findUnique({
      where: { userId: session.user.id },
      select: { upiId: true },
    })
    return successResponse({ upiId: profile?.upiId ?? null })
  })
}

// PATCH /api/learner/profile/upi - set / update UPI ID
export async function PATCH(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['learner'])
    const body = await request.json()
    const raw = typeof body.upiId === 'string' ? body.upiId.trim() : ''

    if (raw && !UPI_RE.test(raw)) {
      return errorResponse('UPI ID must look like name@bank (e.g. yourname@upi)')
    }

    // upsert — create a profile row if the learner doesn't have one yet
    const profile = await prisma.learnerProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, upiId: raw || null },
      update: { upiId: raw || null },
      select: { upiId: true },
    })

    return successResponse({ upiId: profile.upiId })
  })
}
