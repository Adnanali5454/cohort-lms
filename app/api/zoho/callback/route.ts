import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'

/**
 * GET /api/zoho/callback
 * Zoho redirects here after the admin authorizes the app.
 * Exchanges the auth code for tokens and stores them in the Integration table.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const errorParam = searchParams.get('error')

  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
  const settingsUrl = `${baseUrl}/admin/settings?tab=integrations`

  // Log everything Zoho sent back for easier debugging
  console.log('[Zoho Callback] Received params:', {
    code: code ? `${code.substring(0, 10)}...` : null,
    state,
    error: errorParam,
    allParams: Object.fromEntries(searchParams.entries()),
    redirectUri: `${baseUrl}/api/zoho/callback`,
  })

  // Handle Zoho returning an error (e.g. user denied access or invalid_client)
  if (errorParam) {
    console.error('[Zoho Callback] Zoho returned error at authorization stage:', errorParam)
    return NextResponse.redirect(`${settingsUrl}&zoho=error&reason=${encodeURIComponent(errorParam)}`)
  }

  if (!code || !state) {
    return NextResponse.redirect(`${settingsUrl}&zoho=error&reason=missing_params`)
  }

  // Decode orgId from state
  let organizationId: string
  try {
    organizationId = Buffer.from(state, 'base64').toString('utf8')
    if (!organizationId) throw new Error('empty')
  } catch {
    return NextResponse.redirect(`${settingsUrl}&zoho=error&reason=invalid_state`)
  }

  // Verify the org exists
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { id: true },
  })
  if (!org) {
    return NextResponse.redirect(`${settingsUrl}&zoho=error&reason=invalid_org`)
  }

  try {
    const clientId = process.env.ZOHO_CLIENT_ID
    const clientSecret = process.env.ZOHO_CLIENT_SECRET
    const baseDomain = process.env.ZOHO_BASE_DOMAIN || 'zoho.com'
    const redirectUri = `${baseUrl}/api/zoho/callback`

    if (!clientId || !clientSecret) {
      return NextResponse.redirect(`${settingsUrl}&zoho=error&reason=missing_credentials`)
    }

    // Exchange authorization code for access + refresh tokens
    const tokenRes = await fetch(`https://accounts.${baseDomain}/oauth/v2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
      }).toString(),
    })

    if (!tokenRes.ok) {
      const text = await tokenRes.text()
      console.error('[Zoho Callback] Token exchange HTTP error:', tokenRes.status, text)
      return NextResponse.redirect(`${settingsUrl}&zoho=error&reason=token_exchange_failed`)
    }

    const tokenData = await tokenRes.json()
    console.log('[Zoho Callback] Token response keys:', Object.keys(tokenData))

    if (tokenData.error) {
      console.error('[Zoho Callback] Token exchange returned error:', tokenData.error, tokenData)
      return NextResponse.redirect(`${settingsUrl}&zoho=error&reason=${encodeURIComponent(tokenData.error)}`)
    }

    const { access_token, refresh_token, expires_in } = tokenData

    if (!refresh_token) {
      return NextResponse.redirect(`${settingsUrl}&zoho=error&reason=no_refresh_token`)
    }

    // Fetch Zoho user info to get account UID and email
    let accountId = ''
    let accountEmail = ''
    try {
      const userRes = await fetch(`https://accounts.${baseDomain}/oauth/v2/userinfo`, {
        headers: { Authorization: `Zoho-oauthtoken ${access_token}` },
      })
      if (userRes.ok) {
        const userInfo = await userRes.json()
        // Zoho returns ZSUID (Zoho Suite UID) as the account identifier
        accountId = String(userInfo.ZSUID || userInfo.sub || '')
        accountEmail = userInfo.Email || userInfo.email || ''
      }
    } catch (err) {
      console.warn('Could not fetch Zoho user info:', err)
    }

    // Upsert Integration record for this org
    await prisma.integration.upsert({
      where: {
        organizationId_name: {
          organizationId,
          name: 'zoho_meeting',
        },
      },
      update: {
        status: 'connected',
        accountEmail: accountEmail || null,
        connectedAt: new Date(),
        config: {
          refreshToken: refresh_token,
          accessToken: access_token,
          accessTokenExpiresAt: Date.now() + (expires_in || 3600) * 1000,
          accountId,
        },
      },
      create: {
        organizationId,
        name: 'zoho_meeting',
        type: 'video_conferencing',
        description: 'Zoho Meeting — auto-generate meeting links for live sessions',
        status: 'connected',
        accountEmail: accountEmail || null,
        connectedAt: new Date(),
        config: {
          refreshToken: refresh_token,
          accessToken: access_token,
          accessTokenExpiresAt: Date.now() + (expires_in || 3600) * 1000,
          accountId,
        },
      },
    })

    return NextResponse.redirect(`${settingsUrl}&zoho=connected`)
  } catch (err) {
    console.error('Zoho callback error:', err)
    return NextResponse.redirect(`${settingsUrl}&zoho=error&reason=server_error`)
  }
}
