/**
 * Mailchimp Transactional (Mandrill) email service.
 * Uses native fetch (no extra dependency) to POST HTML emails to Mandrill.
 */

const MANDRILL_URL = 'https://mandrillapp.com/api/1.0/messages/send.json'
const BATCH_SIZE = 1000

const MAILCHIMP_API_KEY = process.env.MAILCHIMP_API_KEY
const FROM_EMAIL =
  process.env.MAILCHIMP_FROM_EMAIL || 'community@example.com'

export interface MailchimpEmailPayload {
  name: string
  email: string
  html: string
}

/**
 * Sends a single HTML email via Mandrill.
 */
async function sendHTMLMessage(
  name: string,
  email: string,
  html: string,
  subject: string
): Promise<void> {
  if (!MAILCHIMP_API_KEY) {
    console.error('MAILCHIMP_API_KEY is not configured — skipping email to', email)
    return
  }

  const payload = {
    key: MAILCHIMP_API_KEY,
    message: {
      from_email: FROM_EMAIL,
      subject,
      to: [{ email, type: 'to' }],
      html,
      merge: true,
      global_merge_vars: [{ name: 'USER_NAME', content: name }],
    },
  }

  const response = await fetch(MANDRILL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Mandrill API error ${response.status}: ${text}`)
  }
}

/**
 * Sends HTML emails to multiple recipients via Mandrill, processed in batches.
 * Each recipient gets their own personalised HTML body.
 * Fire-and-forget friendly — catches and logs per-recipient failures without
 * throwing, so callers can use .catch() at the top level.
 */
export async function sendMailchimpHTMLEmails(
  payloads: MailchimpEmailPayload[],
  subject: string
): Promise<void> {
  if (!Array.isArray(payloads) || payloads.length === 0) return

  for (let i = 0; i < payloads.length; i += BATCH_SIZE) {
    const batch = payloads.slice(i, i + BATCH_SIZE)
    let success = 0
    let failure = 0

    await Promise.all(
      batch.map((p) =>
        sendHTMLMessage(p.name, p.email, p.html, subject)
          .then(() => { success++ })
          .catch((err) => {
            console.error(`Mailchimp: failed to send to ${p.email}:`, err)
            failure++
          })
      )
    )

    console.log(
      `Mailchimp batch ${Math.floor(i / BATCH_SIZE) + 1}: ${success} sent, ${failure} failed`
    )
  }
}
