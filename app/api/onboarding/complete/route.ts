import prisma from '@/app/lib/prisma'
import { withApiHandler, requireAuth, successResponse } from '@/app/lib/api-utils'

export async function POST() {
  return withApiHandler(async () => {
    const session = await requireAuth()

    await prisma.user.update({
      where: { id: session.user.id },
      data: { onboardingCompleted: true },
    })

    return successResponse({ success: true })
  })
}
