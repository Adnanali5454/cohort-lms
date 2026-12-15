import { withApiHandler, requireAuth, successResponse } from '@/app/lib/api-utils'
import { isGoogleMeetConfigured } from '@/app/lib/google-meet'
import { isZoomConfigured } from '@/app/lib/zoom'
import { isZohoConfigured } from '@/app/lib/zoho-meeting'

// GET /api/sessions/providers - Return configured meeting providers
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireAuth()

    const [zohoConfigured] = await Promise.all([
      isZohoConfigured(session.user.organizationId),
    ])

    return successResponse({
      google_meet: isGoogleMeetConfigured(),
      zoom: isZoomConfigured(),
      zoho: zohoConfigured,
      custom: true,
    })
  })
}
