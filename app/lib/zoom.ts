/**
 * Zoom Server-to-Server OAuth Integration
 *
 * Setup Requirements:
 * 1. Go to marketplace.zoom.us > Build App > Server-to-Server OAuth
 * 2. Required scopes: meeting:write:admin, meeting:read:admin, user:read:admin
 * 3. Set ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET env vars
 */

interface ZoomTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
}

interface ZoomMeetingResponse {
  id: number
  join_url: string
  password: string
  start_url: string
  topic: string
}

interface CreateZoomMeetingParams {
  topic: string
  startTime: Date
  durationMinutes: number
  agenda?: string
}

interface ZoomMeetingDetails {
  meetingId: string
  joinUrl: string
  password: string
  startUrl: string
}

// In-memory token cache
let cachedToken: { token: string; expiresAt: number } | null = null

/**
 * Check if Zoom integration is properly configured
 * Validates that credentials are real, not placeholder values
 */
export function isZoomConfigured(): boolean {
  const accountId = process.env.ZOOM_ACCOUNT_ID || ''
  const clientId = process.env.ZOOM_CLIENT_ID || ''
  const clientSecret = process.env.ZOOM_CLIENT_SECRET || ''

  if (!accountId || !clientId || !clientSecret) return false

  // Detect common placeholder/example values
  const allValues = `${accountId} ${clientId} ${clientSecret}`.toLowerCase()
  const placeholders = ['your-', 'your_', 'placeholder', 'xxx', 'example', 'change-me']
  if (placeholders.some((p) => allValues.includes(p))) return false

  return true
}

/**
 * Get Zoom access token using Server-to-Server OAuth
 * Caches token in memory until expiry
 */
async function getZoomAccessToken(): Promise<string> {
  // Return cached token if still valid (with 60s buffer)
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.token
  }

  const accountId = process.env.ZOOM_ACCOUNT_ID
  const clientId = process.env.ZOOM_CLIENT_ID
  const clientSecret = process.env.ZOOM_CLIENT_SECRET

  if (!accountId || !clientId || !clientSecret) {
    throw new Error('Zoom credentials not configured. Set ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET.')
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')

  const response = await fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${accountId}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  )

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Failed to get Zoom access token: ${response.status} ${errorText}`)
  }

  const data: ZoomTokenResponse = await response.json()

  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  }

  return data.access_token
}

/**
 * Create a Zoom meeting
 */
export async function createZoomMeeting(
  params: CreateZoomMeetingParams
): Promise<ZoomMeetingDetails> {
  try {
    const token = await getZoomAccessToken()

    const response = await fetch('https://api.zoom.us/v2/users/me/meetings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        topic: params.topic,
        type: 2, // Scheduled meeting
        start_time: params.startTime.toISOString(),
        duration: params.durationMinutes,
        timezone: 'UTC',
        agenda: params.agenda || '',
        settings: {
          waiting_room: true,
          join_before_host: false,
          mute_upon_entry: true,
          auto_recording: 'none',
          meeting_authentication: false,
        },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Zoom API error: ${response.status} ${errorText}`)
    }

    const data: ZoomMeetingResponse = await response.json()

    return {
      meetingId: String(data.id),
      joinUrl: data.join_url,
      password: data.password,
      startUrl: data.start_url,
    }
  } catch (error) {
    console.error('Error creating Zoom meeting:', error)
    throw new Error(
      `Failed to create Zoom meeting: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}

/**
 * Update an existing Zoom meeting (topic / start time / duration).
 *
 * Zoom API: PATCH /v2/meetings/{meetingId} — only fields in body are updated.
 * Docs: https://developers.zoom.us/docs/api/meetings/#tag/meetings/PATCH/meetings/{meetingId}
 */
export async function updateZoomMeeting(
  meetingId: string,
  updates: { topic?: string; startTime?: Date; durationMinutes?: number }
): Promise<void> {
  const token = await getZoomAccessToken()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const body: Record<string, any> = {}
  if (updates.topic) body.topic = updates.topic
  if (updates.startTime) {
    body.start_time = updates.startTime.toISOString()
    body.timezone = 'UTC'
  }
  if (typeof updates.durationMinutes === 'number') body.duration = updates.durationMinutes

  if (Object.keys(body).length === 0) return

  const response = await fetch(`https://api.zoom.us/v2/meetings/${meetingId}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  // 204 = success
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Zoom update error: ${response.status} ${errorText}`)
  }
}

/**
 * Delete a Zoom meeting
 */
export async function deleteZoomMeeting(meetingId: string): Promise<void> {
  try {
    const token = await getZoomAccessToken()

    const response = await fetch(`https://api.zoom.us/v2/meetings/${meetingId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    // 204 = success, 404 = already deleted (both OK)
    if (!response.ok && response.status !== 404) {
      const errorText = await response.text()
      throw new Error(`Zoom API error: ${response.status} ${errorText}`)
    }
  } catch (error) {
    console.error('Error deleting Zoom meeting:', error)
    // Don't throw - cleanup failures shouldn't block session deletion
  }
}
