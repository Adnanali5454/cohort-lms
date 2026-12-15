import { NextResponse } from 'next/server'
import { requireRole, withApiHandler } from '@/app/lib/api-utils'

/**
 * GET /api/zoho/connect
 * Redirects the admin to Zoho's OAuth authorization page.
 * After authorization, Zoho will redirect to /api/zoho/callback.
 */
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])

    const clientId = process.env.ZOHO_CLIENT_ID
    if (!clientId) {
      throw { error: 'ZOHO_CLIENT_ID is not configured', status: 500 }
    }

    const baseDomain = process.env.ZOHO_BASE_DOMAIN || 'zoho.com'
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
    const redirectUri = `${baseUrl}/api/zoho/callback`

    // Encode orgId as state so the callback knows which org to associate with
    const state = Buffer.from(session.user.organizationId || '').toString('base64')

    const params = new URLSearchParams({
      scope: 'ZohoMeeting.meeting.ALL,ZohoMeeting.user.ALL',
      client_id: clientId,
      response_type: 'code',
      access_type: 'offline',
      redirect_uri: redirectUri,
      state,
    })

    const authUrl = `https://accounts.${baseDomain}/oauth/v2/auth?${params.toString()}`

    return NextResponse.redirect(authUrl)
  })
}
