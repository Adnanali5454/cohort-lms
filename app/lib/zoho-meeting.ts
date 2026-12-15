/**
 * Zoho Meeting OAuth Integration
 *
 * Tokens are stored per-organization in the Integration table (name: 'zoho_meeting').
 * Setup is done via the OAuth flow in /api/zoho/connect → /api/zoho/callback.
 * Admins connect Zoho Meeting from Admin Settings > Integrations tab.
 *
 * Platform env vars required:
 *   ZOHO_CLIENT_ID     - Zoho OAuth client ID
 *   ZOHO_CLIENT_SECRET - Zoho OAuth client secret
 *   ZOHO_BASE_DOMAIN   - (optional) defaults to 'zoho.com'; use 'zoho.in' for India DC
 */

import prisma from '@/app/lib/prisma'

interface ZohoTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
  error?: string
}

interface ZohoIntegrationConfig {
  refreshToken: string
  accessToken?: string
  accessTokenExpiresAt?: number
  accountId: string
}

// Zoho API field names vary between versions/data-centers — keep all known variants optional
interface ZohoMeetingResponse {
  session: {
    // Meeting ID variants
    meetingKey?: string
    meetingId?: string
    meeting_id?: string
    // Join URL variants
    joinLink?: string
    join_link?: string
    joinUrl?: string
    join_url?: string
    registrationUrl?: string
    // Start URL variants
    startLink?: string
    start_link?: string
    startUrl?: string
    // Other fields
    topic?: string
    password?: string
  }
}

interface CreateZohoMeetingParams {
  topic: string
  startTime: Date
  durationMinutes: number
  agenda?: string
}

interface ZohoMeetingDetails {
  meetingId: string
  joinUrl: string
  startUrl: string
  password?: string
}

// Per-org in-memory access token cache: orgId → { token, expiresAt }
const tokenCache = new Map<string, { token: string; expiresAt: number }>()

function getBaseDomain(): string {
  return process.env.ZOHO_BASE_DOMAIN || 'zoho.com'
}

/**
 * Load the Zoho integration config for an org from the Integration table.
 */
async function getZohoIntegrationConfig(
  organizationId: string
): Promise<ZohoIntegrationConfig | null> {
  const integration = await prisma.integration.findUnique({
    where: {
      organizationId_name: { organizationId, name: 'zoho_meeting' },
    },
    select: { status: true, config: true },
  })

  if (!integration || integration.status !== 'connected' || !integration.config) {
    return null
  }

  const config = integration.config as Partial<ZohoIntegrationConfig>

  // refreshToken is required — it's the proof of connection
  if (!config.refreshToken) return null

  // accountId: use stored value or fall back to env var (set once at deploy time)
  const accountId = config.accountId || process.env.ZOHO_ACCOUNT_ID || ''
  if (!accountId) return null

  return { ...config, accountId } as ZohoIntegrationConfig
}

/**
 * Check if Zoho Meeting is connected for the given organization.
 */
export async function isZohoConfigured(organizationId: string | null | undefined): Promise<boolean> {
  if (!organizationId) return false
  if (!process.env.ZOHO_CLIENT_ID || !process.env.ZOHO_CLIENT_SECRET) return false
  const config = await getZohoIntegrationConfig(organizationId)
  return config !== null
}

/**
 * Get a valid Zoho access token for the org.
 * Uses cached token if still valid, otherwise refreshes using the stored refresh token.
 * Also updates the cached token in the Integration config for next time.
 */
async function getZohoAccessToken(
  organizationId: string,
  config: ZohoIntegrationConfig
): Promise<string> {
  // Return in-memory cached token if still valid (with 60s buffer)
  const cached = tokenCache.get(organizationId)
  if (cached && Date.now() < cached.expiresAt - 60_000) {
    return cached.token
  }

  // Check if the stored access token in DB is still valid
  if (
    config.accessToken &&
    config.accessTokenExpiresAt &&
    Date.now() < config.accessTokenExpiresAt - 60_000
  ) {
    tokenCache.set(organizationId, {
      token: config.accessToken,
      expiresAt: config.accessTokenExpiresAt,
    })
    return config.accessToken
  }

  // Refresh the access token
  const clientId = process.env.ZOHO_CLIENT_ID
  const clientSecret = process.env.ZOHO_CLIENT_SECRET
  const baseDomain = getBaseDomain()

  if (!clientId || !clientSecret) {
    throw new Error('ZOHO_CLIENT_ID or ZOHO_CLIENT_SECRET is not set.')
  }

  const res = await fetch(`https://accounts.${baseDomain}/oauth/v2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: config.refreshToken,
    }).toString(),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Failed to refresh Zoho access token: ${res.status} ${text}`)
  }

  const data: ZohoTokenResponse = await res.json()

  if (data.error) {
    throw new Error(`Zoho token refresh error: ${data.error}`)
  }

  const expiresAt = Date.now() + (data.expires_in || 3600) * 1000

  // Update cache
  tokenCache.set(organizationId, { token: data.access_token, expiresAt })

  // Persist the new access token to DB so next cold start can reuse it
  try {
    await prisma.integration.update({
      where: {
        organizationId_name: { organizationId, name: 'zoho_meeting' },
      },
      data: {
        config: {
          ...config,
          accessToken: data.access_token,
          accessTokenExpiresAt: expiresAt,
        },
      },
    })
  } catch {
    // Don't throw — caching to DB is best-effort
  }

  return data.access_token
}

/**
 * Create a Zoho Meeting for the given organization.
 */
export async function createZohoMeeting(
  params: CreateZohoMeetingParams,
  organizationId: string
): Promise<ZohoMeetingDetails> {
  const config = await getZohoIntegrationConfig(organizationId)
  if (!config) {
    throw new Error('Zoho Meeting is not connected for this organization.')
  }

  const token = await getZohoAccessToken(organizationId, config)
  const baseDomain = getBaseDomain()
  const accountId = config.accountId

  // Zoho Meeting API documented format: "Jun 19, 2020 07:00 PM"
  //   - 12-hour clock with AM/PM (hh:mm AM/PM)
  //   - No seconds
  //   - No zero-padding on day
  //   - Timezone sent separately as "Asia/Kolkata" (India DC)
  // Convert UTC startTime to IST (UTC+5:30) before formatting.
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000
  const ist = new Date(params.startTime.getTime() + IST_OFFSET_MS)
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const hours24 = ist.getUTCHours()
  const hours12 = hours24 % 12 || 12 // 0 → 12, 13 → 1, etc.
  const ampm = hours24 < 12 ? 'AM' : 'PM'
  const startTimeStr = `${monthNames[ist.getUTCMonth()]} ${ist.getUTCDate()}, ${ist.getUTCFullYear()} ${String(hours12).padStart(2, '0')}:${String(ist.getUTCMinutes()).padStart(2, '0')} ${ampm}`

  // Zoho Meeting API expects duration in milliseconds (e.g. 3600000 = 1 hour)
  const durationMs = params.durationMinutes * 60 * 1000

  const apiUrl = `https://meeting.${baseDomain}/api/v2/${accountId}/sessions.json`

  const requestBody = {
    session: {
      topic: params.topic,
      presenter: Number(accountId), // ZSUID of the Zoho Meeting host (required)
      startTime: startTimeStr,
      duration: durationMs,
      timezone: 'Asia/Kolkata',
      ...(params.agenda ? { agenda: params.agenda } : {}),
    },
  }

  console.log('[Zoho] POST', apiUrl)
  console.log('[Zoho] Payload:', JSON.stringify(requestBody))

  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      Authorization: `Zoho-oauthtoken ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  })

  if (!res.ok) {
    const text = await res.text()
    console.error('[Zoho] API error response:', res.status, text)
    throw new Error(`Zoho Meeting API error: ${res.status} ${text}`)
  }

  const data: ZohoMeetingResponse = await res.json()
  console.log('[Zoho] Raw API response:', JSON.stringify(data))

  if (!data.session) {
    throw new Error(`Zoho Meeting API returned unexpected response: ${JSON.stringify(data)}`)
  }

  const s = data.session

  const meetingId =
    s.meetingKey || s.meetingId || s.meeting_id || ''
  const joinUrl =
    s.joinLink || s.join_link || s.joinUrl || s.join_url || s.registrationUrl || ''
  const startUrl =
    s.startLink || s.start_link || s.startUrl || ''

  if (!meetingId || !joinUrl) {
    console.error('[Zoho] Missing meetingId or joinUrl in response:', JSON.stringify(s))
    throw new Error(`Zoho Meeting created but missing fields. meetingId=${meetingId}, joinUrl=${joinUrl}`)
  }

  return {
    meetingId,
    joinUrl,
    startUrl,
    password: s.password,
  }
}

/**
 * Update an existing Zoho Meeting (topic / start time / duration).
 *
 * Zoho Meeting API: PUT /api/v2/{accountId}/sessions/{meetingId}.json
 * Payload mirrors createZohoMeeting — only fields present in `updates` are sent.
 */
export async function updateZohoMeeting(
  meetingId: string,
  organizationId: string,
  updates: { topic?: string; startTime?: Date; durationMinutes?: number }
): Promise<void> {
  const config = await getZohoIntegrationConfig(organizationId)
  if (!config) {
    throw new Error('Zoho Meeting is not connected for this organization.')
  }

  const token = await getZohoAccessToken(organizationId, config)
  const baseDomain = getBaseDomain()
  const accountId = config.accountId

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sessionPayload: Record<string, any> = {}

  if (updates.topic) sessionPayload.topic = updates.topic

  if (updates.startTime) {
    // Match the IST formatting used by createZohoMeeting
    const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000
    const ist = new Date(updates.startTime.getTime() + IST_OFFSET_MS)
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    const hours24 = ist.getUTCHours()
    const hours12 = hours24 % 12 || 12
    const ampm = hours24 < 12 ? 'AM' : 'PM'
    sessionPayload.startTime = `${monthNames[ist.getUTCMonth()]} ${ist.getUTCDate()}, ${ist.getUTCFullYear()} ${String(hours12).padStart(2, '0')}:${String(ist.getUTCMinutes()).padStart(2, '0')} ${ampm}`
    sessionPayload.timezone = 'Asia/Kolkata'
  }

  if (typeof updates.durationMinutes === 'number') {
    sessionPayload.duration = updates.durationMinutes * 60 * 1000
  }

  if (Object.keys(sessionPayload).length === 0) return

  const apiUrl = `https://meeting.${baseDomain}/api/v2/${accountId}/sessions/${meetingId}.json`

  const res = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Zoho-oauthtoken ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ session: sessionPayload }),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Zoho Meeting update error: ${res.status} ${text}`)
  }
}

/**
 * Delete a Zoho Meeting for the given organization.
 */
export async function deleteZohoMeeting(
  meetingId: string,
  organizationId: string
): Promise<void> {
  try {
    const config = await getZohoIntegrationConfig(organizationId)
    if (!config) return

    const token = await getZohoAccessToken(organizationId, config)
    const baseDomain = getBaseDomain()

    const res = await fetch(
      `https://meeting.${baseDomain}/api/v2/${config.accountId}/sessions/${meetingId}.json`,
      {
        method: 'DELETE',
        headers: { Authorization: `Zoho-oauthtoken ${token}` },
      }
    )

    if (!res.ok && res.status !== 404) {
      const text = await res.text()
      throw new Error(`Zoho Meeting API error: ${res.status} ${text}`)
    }
  } catch (error) {
    console.error('Error deleting Zoho meeting:', error)
    // Don't throw — cleanup failures should not block session deletion
  }
}
