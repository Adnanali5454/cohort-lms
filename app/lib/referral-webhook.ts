/**
 * Referral lead webhook.
 *
 * When a learner submits a referral in the LMS, the referred contact can be pushed
 * to any CRM or automation tool (a CRM intake endpoint, Zapier, n8n, Make, ...) so a
 * sales or admissions team can follow up.
 *
 * Configure with environment variables; when REFERRAL_WEBHOOK_URL is empty nothing is sent:
 *   REFERRAL_WEBHOOK_URL     the endpoint that receives a JSON POST
 *   REFERRAL_WEBHOOK_SECRET  optional; sent as `Authorization: Bearer <secret>`
 */

export interface SendReferralLeadParams {
  /** Referred person's name. */
  name: string
  /** Referred person's phone number. */
  phone: string
  /** Referred person's email, if provided. */
  email?: string | null
  /** Name of the learner who made the referral. */
  referrerName?: string | null
}

/**
 * Posts a referral lead to the configured webhook.
 *
 * Fire-and-forget friendly: never throws. Failures are logged so a CRM outage
 * never blocks the learner's referral from being saved in the LMS.
 */
export async function sendReferralLead({
  name,
  phone,
  email,
  referrerName,
}: SendReferralLeadParams): Promise<void> {
  const url = process.env.REFERRAL_WEBHOOK_URL
  if (!url) return

  const payload = {
    source: 'lms-referral',
    name,
    phone: phone.trim(),
    email: email || null,
    referredBy: referrerName || null,
    submittedAt: new Date().toISOString(),
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (process.env.REFERRAL_WEBHOOK_SECRET) {
    headers.Authorization = `Bearer ${process.env.REFERRAL_WEBHOOK_SECRET}`
  }

  try {
    const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload) })
    if (!response.ok) {
      const text = await response.text()
      console.error(`[ReferralWebhook] Lead push failed ${response.status}: ${text.slice(0, 300)}`)
    }
  } catch (error) {
    console.error('[ReferralWebhook] Failed to send lead:', error)
  }
}
