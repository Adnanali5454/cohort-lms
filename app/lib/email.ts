import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY || 'placeholder')

const FROM_EMAIL = process.env.FROM_EMAIL || 'Cohort LMS <onboarding@resend.dev>'

interface SendEmailOptions {
  to: string
  subject: string
  html: string
  text?: string
}

export async function sendEmail({ to, subject, html, text }: SendEmailOptions) {
  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''),
    })

    if (error) {
      console.error('Email send error:', error)
      throw new Error(error.message)
    }

    return data
  } catch (error) {
    console.error('Failed to send email:', error)
    throw error
  }
}

// ── Shared email layout wrapper ──────────────────────────────────────

function emailLayout(content: string, footerText?: string, options?: { minimal?: boolean }) {
  const minimal = options?.minimal === true
  const headerSection = minimal
    ? ''
    : `
          <!-- Logo Header -->
          <tr>
            <td style="padding:40px 40px 32px;text-align:left;">
              <table cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="background-color:#0a0a0a;border-radius:8px;padding:8px 12px;">
                    <span style="font-size:16px;font-weight:700;color:#ffffff;letter-spacing:-0.3px;">Cohort LMS</span>
                    <span style="font-size:10px;font-weight:500;color:#a3a3a3;letter-spacing:1px;vertical-align:top;margin-left:4px;">OS</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding:0 40px;">
              <div style="height:1px;background-color:#e5e5e5;"></div>
            </td>
          </tr>
`

  const footerSection = minimal
    ? `
          <!-- Footer (minimal) -->
          <tr>
            <td style="padding:24px 40px 40px;">
              <p style="margin:0;font-size:11px;color:#d4d4d4;">
                &copy; ${new Date().getFullYear()} Cohort LMS. All rights reserved.
              </p>
            </td>
          </tr>
`
    : `
          <!-- Footer Divider -->
          <tr>
            <td style="padding:0 40px;">
              <div style="height:1px;background-color:#e5e5e5;"></div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:24px 40px 40px;">
              <p style="margin:0 0 8px;font-size:12px;color:#a3a3a3;line-height:1.5;">
                ${footerText || 'This email was sent by Cohort LMS. If you did not expect this email, please contact your organization administrator.'}
              </p>
              <p style="margin:0;font-size:11px;color:#d4d4d4;">
                &copy; ${new Date().getFullYear()} Cohort LMS. All rights reserved.
              </p>
            </td>
          </tr>
`

  const contentPadding = minimal ? '40px 40px 40px' : '32px 40px 40px'

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Cohort LMS</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
</head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;background-color:#ffffff;color:#0a0a0a;-webkit-font-smoothing:antialiased;">
  <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#ffffff;">
    <tr>
      <td align="center" style="padding:0;">
        <table cellpadding="0" cellspacing="0" border="0" width="600" style="max-width:600px;width:100%;">
${headerSection}
          <!-- Content -->
          <tr>
            <td style="padding:${contentPadding};">
              ${content}
            </td>
          </tr>
${footerSection}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

// IST formatters — used by all session-related emails
function formatDateIST(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
}

function formatTimeIST(date: Date): string {
  const time = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  })
  return `${time} IST`
}

// ── Welcome email for admin signup ───────────────────────────────────

interface AdminWelcomeEmailOptions {
  name: string
  email: string
  organizationName: string
  loginUrl: string
}

export async function sendAdminWelcomeEmail({
  name,
  email,
  organizationName,
  loginUrl,
}: AdminWelcomeEmailOptions) {
  const content = `
    <h1 style="margin:0 0 8px;font-size:28px;font-weight:700;color:#0a0a0a;letter-spacing:-0.5px;line-height:1.2;">
      Welcome to Cohort LMS
    </h1>
    <p style="margin:0 0 28px;font-size:15px;color:#737373;">
      Your learning management platform is ready.
    </p>

    <p style="margin:0 0 20px;font-size:15px;color:#404040;line-height:1.6;">
      Hi ${name},
    </p>

    <p style="margin:0 0 24px;font-size:15px;color:#404040;line-height:1.6;">
      Your organization <strong style="color:#0a0a0a;">${organizationName}</strong> has been created successfully. You are the administrator of this account.
    </p>

    <!-- Steps -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 28px;">
      <tr>
        <td style="padding:20px;background-color:#fafafa;border:1px solid #f0f0f0;border-radius:10px;">
          <p style="margin:0 0 16px;font-size:13px;font-weight:600;color:#0a0a0a;text-transform:uppercase;letter-spacing:0.8px;">
            Get started in 3 steps
          </p>

          <table cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;width:32px;">
                <div style="width:24px;height:24px;border-radius:50%;background-color:#0a0a0a;color:#ffffff;font-size:12px;font-weight:600;text-align:center;line-height:24px;">1</div>
              </td>
              <td style="padding:2px 0 14px 12px;">
                <p style="margin:0;font-size:14px;color:#0a0a0a;font-weight:600;">Create your first course</p>
                <p style="margin:4px 0 0;font-size:13px;color:#737373;">Add modules, lessons, and learning materials.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;width:32px;">
                <div style="width:24px;height:24px;border-radius:50%;background-color:#0a0a0a;color:#ffffff;font-size:12px;font-weight:600;text-align:center;line-height:24px;">2</div>
              </td>
              <td style="padding:2px 0 14px 12px;">
                <p style="margin:0;font-size:14px;color:#0a0a0a;font-weight:600;">Add mentors & learners</p>
                <p style="margin:4px 0 0;font-size:13px;color:#737373;">Invite your team and organize them into cohorts.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:0;vertical-align:top;width:32px;">
                <div style="width:24px;height:24px;border-radius:50%;background-color:#0a0a0a;color:#ffffff;font-size:12px;font-weight:600;text-align:center;line-height:24px;">3</div>
              </td>
              <td style="padding:2px 0 0 12px;">
                <p style="margin:0;font-size:14px;color:#0a0a0a;font-weight:600;">Track progress & performance</p>
                <p style="margin:4px 0 0;font-size:13px;color:#737373;">Monitor attendance, assignments, and analytics.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- CTA Button -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%">
      <tr>
        <td>
          <a href="${loginUrl}" style="display:inline-block;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:8px;letter-spacing:-0.2px;">
            Open Dashboard &rarr;
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:20px 0 0;font-size:13px;color:#a3a3a3;">
      Signing in as <strong style="color:#737373;">${email}</strong>
    </p>
  `

  return sendEmail({
    to: email,
    subject: `Welcome to Cohort LMS — ${organizationName}`,
    html: emailLayout(content, `You received this email because you created an account on Cohort LMS for ${organizationName}.`),
  })
}

// ── Welcome email for invited users (mentor/learner) ─────────────────

interface WelcomeEmailOptions {
  name: string
  email: string
  password: string
  role: string
  organizationName: string
  loginUrl: string
}

export async function sendWelcomeEmail({
  name,
  email,
  password,
  role,
  organizationName,
  loginUrl,
}: WelcomeEmailOptions) {
  const roleDisplay = role.charAt(0).toUpperCase() + role.slice(1).replace('_', ' ')

  const roleGuide: Record<string, string[]> = {
    mentor: [
      'View your assigned cohorts and learners',
      'Conduct live sessions and mark attendance',
      'Create assignments and grade submissions',
      'Track learner progress and performance',
    ],
    learner: [
      'Access your enrolled courses and materials',
      'Attend live sessions with your mentor',
      'Submit assignments and view grades',
      'Track your progress and earn certificates',
    ],
    admin: [
      'Manage courses, cohorts, and users',
      'Track organization-wide analytics',
      'Configure platform settings',
      'Monitor mentor and learner performance',
    ],
  }

  const steps = roleGuide[role] || roleGuide['learner']

  const content = `
    <h1 style="margin:0 0 8px;font-size:28px;font-weight:700;color:#0a0a0a;letter-spacing:-0.5px;line-height:1.2;">
      You're invited
    </h1>
    <p style="margin:0 0 28px;font-size:15px;color:#737373;">
      ${organizationName} has added you to Cohort LMS.
    </p>

    <p style="margin:0 0 24px;font-size:15px;color:#404040;line-height:1.6;">
      Hi ${name}, you have been added as a <strong style="color:#0a0a0a;">${roleDisplay}</strong>. Use the credentials below to sign in and get started.
    </p>

    <!-- Credentials Box -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 24px;">
      <tr>
        <td style="padding:20px;background-color:#0a0a0a;border-radius:10px;">
          <p style="margin:0 0 14px;font-size:11px;font-weight:600;color:#737373;text-transform:uppercase;letter-spacing:1px;">
            Your login credentials
          </p>
          <table cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td style="padding:0 0 10px;">
                <span style="font-size:12px;color:#a3a3a3;">Email</span><br>
                <span style="font-size:15px;font-weight:600;color:#ffffff;">${email}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0;">
                <span style="font-size:12px;color:#a3a3a3;">Password</span><br>
                <code style="font-size:15px;font-weight:600;color:#ffffff;font-family:'Courier New',monospace;letter-spacing:0.5px;">${password}</code>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 24px;font-size:13px;color:#a3a3a3;">
      Please change your password after your first login.
    </p>

    <!-- What you can do -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 28px;">
      <tr>
        <td style="padding:20px;background-color:#fafafa;border:1px solid #f0f0f0;border-radius:10px;">
          <p style="margin:0 0 14px;font-size:13px;font-weight:600;color:#0a0a0a;text-transform:uppercase;letter-spacing:0.8px;">
            What you can do
          </p>
          ${steps.map(step => `
          <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 10px;">
            <tr>
              <td style="width:20px;vertical-align:top;padding-top:2px;">
                <div style="width:6px;height:6px;border-radius:50%;background-color:#0a0a0a;margin-top:6px;"></div>
              </td>
              <td style="padding-left:8px;">
                <p style="margin:0;font-size:14px;color:#404040;line-height:1.5;">${step}</p>
              </td>
            </tr>
          </table>
          `).join('')}
        </td>
      </tr>
    </table>

    <!-- CTA Button -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%">
      <tr>
        <td>
          <a href="${loginUrl}" style="display:inline-block;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:8px;letter-spacing:-0.2px;">
            Sign In &rarr;
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:20px 0 0;font-size:13px;color:#a3a3a3;">
      If the button doesn't work, copy and paste this link:<br>
      <a href="${loginUrl}" style="color:#0a0a0a;font-weight:500;word-break:break-all;">${loginUrl}</a>
    </p>
  `

  return sendEmail({
    to: email,
    subject: `You're invited to ${organizationName} — Cohort LMS`,
    html: emailLayout(content, `You received this email because ${organizationName} invited you to their learning platform on Cohort LMS.`),
  })
}

// ── Session invite email for learners ────────────────────────────────

interface SessionInviteEmailOptions {
  learnerName: string
  learnerEmail: string
  sessionTitle: string
  scheduledAt: Date
  durationMinutes: number
  meetingLink: string
  meetingProvider: string
  cohortNames: string[]
  organizationName: string
}

export async function sendSessionInviteEmail({
  learnerName,
  learnerEmail,
  sessionTitle,
  scheduledAt,
  durationMinutes,
  meetingLink,
  meetingProvider,
  cohortNames,
  organizationName,
}: SessionInviteEmailOptions) {
  const dateStr = scheduledAt.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  const timeStr = scheduledAt.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  })
  const hours = Math.floor(durationMinutes / 60)
  const mins = durationMinutes % 60
  const durationStr =
    hours > 0
      ? `${hours} hr${hours > 1 ? 's' : ''}${mins > 0 ? ` ${mins} min` : ''}`
      : `${mins} min`

  const providerNames: Record<string, string> = {
    google_meet: 'Google Meet',
    zoom: 'Zoom',
    zoho: 'Zoho Meeting',
    custom: 'Meeting Link',
  }
  const providerLabel = providerNames[meetingProvider] || 'Meeting Link'

  const content = `
    <h1 style="margin:0 0 8px;font-size:28px;font-weight:700;color:#0a0a0a;letter-spacing:-0.5px;line-height:1.2;">
      Live Session Scheduled
    </h1>
    <p style="margin:0 0 28px;font-size:15px;color:#737373;">
      ${organizationName} has scheduled a new session for you.
    </p>

    <p style="margin:0 0 24px;font-size:15px;color:#404040;line-height:1.6;">
      Hi ${learnerName}, a live session has been scheduled for your cohort. Here are the details:
    </p>

    <!-- Session Details Box -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 28px;">
      <tr>
        <td style="padding:24px;background-color:#0a0a0a;border-radius:10px;">
          <p style="margin:0 0 18px;font-size:11px;font-weight:600;color:#737373;text-transform:uppercase;letter-spacing:1px;">
            Session Details
          </p>
          <table cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;width:100px;">
                <span style="font-size:12px;color:#a3a3a3;">Session</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:15px;font-weight:600;color:#ffffff;">${sessionTitle}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Date</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${dateStr}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Time</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${timeStr}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Duration</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${durationStr}</span>
              </td>
            </tr>
            ${cohortNames.length > 0 ? `
            <tr>
              <td style="padding:0;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Cohort${cohortNames.length > 1 ? 's' : ''}</span>
              </td>
              <td style="padding:0;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${cohortNames.join(', ')}</span>
              </td>
            </tr>
            ` : ''}
          </table>
        </td>
      </tr>
    </table>

    <!-- Join Button -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 16px;">
      <tr>
        <td>
          <a href="${meetingLink}" style="display:inline-block;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:8px;letter-spacing:-0.2px;">
            Join ${providerLabel} &rarr;
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:13px;color:#a3a3a3;">
      Or copy this link:<br>
      <a href="${meetingLink}" style="color:#0a0a0a;font-weight:500;word-break:break-all;">${meetingLink}</a>
    </p>
  `

  return sendEmail({
    to: learnerEmail,
    subject: `Live Session: ${sessionTitle} — ${dateStr}`,
    html: emailLayout(
      content,
      `You received this email because ${organizationName} scheduled a live session for your cohort on Cohort LMS.`
    ),
  })
}

// ── Session update email for learners ────────────────────────────────

interface SessionUpdateEmailOptions {
  learnerName: string
  learnerEmail: string
  sessionTitle: string
  scheduledAt: Date
  durationMinutes: number
  cohortNames: string[]
  organizationName: string
  /** See SessionCreatedEmailHtmlOptions.sessionsUrl. */
  sessionsUrl: string
}

export async function sendSessionUpdateEmail({
  learnerName,
  learnerEmail,
  sessionTitle,
  scheduledAt,
  durationMinutes,
  cohortNames,
  organizationName,
  sessionsUrl,
}: SessionUpdateEmailOptions) {
  const dateStr = scheduledAt.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  const timeStr = scheduledAt.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  })
  const hours = Math.floor(durationMinutes / 60)
  const mins = durationMinutes % 60
  const durationStr =
    hours > 0
      ? `${hours} hr${hours > 1 ? 's' : ''}${mins > 0 ? ` ${mins} min` : ''}`
      : `${mins} min`

  const content = `
    <h1 style="margin:0 0 8px;font-size:28px;font-weight:700;color:#0a0a0a;letter-spacing:-0.5px;line-height:1.2;">
      Session Rescheduled
    </h1>
    <p style="margin:0 0 28px;font-size:15px;color:#737373;">
      ${organizationName} has updated a scheduled session.
    </p>

    <p style="margin:0 0 24px;font-size:15px;color:#404040;line-height:1.6;">
      Hi ${learnerName}, the following session has been rescheduled. Please note the updated date and time:
    </p>

    <!-- Session Details Box -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 28px;">
      <tr>
        <td style="padding:24px;background-color:#0a0a0a;border-radius:10px;">
          <p style="margin:0 0 18px;font-size:11px;font-weight:600;color:#737373;text-transform:uppercase;letter-spacing:1px;">
            Updated Session Details
          </p>
          <table cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;width:100px;">
                <span style="font-size:12px;color:#a3a3a3;">Session</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:15px;font-weight:600;color:#ffffff;">${sessionTitle}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">New Date</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${dateStr}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">New Time</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${timeStr}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 ${cohortNames.length > 0 ? '0 14px' : '0'};vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Duration</span>
              </td>
              <td style="padding:0 ${cohortNames.length > 0 ? '0 14px' : '0'};">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${durationStr}</span>
              </td>
            </tr>
            ${cohortNames.length > 0 ? `
            <tr>
              <td style="padding:0;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Cohort${cohortNames.length > 1 ? 's' : ''}</span>
              </td>
              <td style="padding:0;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${cohortNames.join(', ')}</span>
              </td>
            </tr>
            ` : ''}
          </table>
        </td>
      </tr>
    </table>

    <!-- Open in LMS Button -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 16px;">
      <tr>
        <td>
          <a href="${sessionsUrl}" style="display:inline-block;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:8px;letter-spacing:-0.2px;">
            Open in Cohort LMS &rarr;
          </a>
        </td>
      </tr>
    </table>
    <p style="margin:0;font-size:13px;color:#a3a3a3;line-height:1.5;">
      Sign in to Cohort LMS and tap <strong style="color:#525252;">Join</strong> on the session at the new time to enter the meeting and mark your attendance.
    </p>
  `

  return sendEmail({
    to: learnerEmail,
    subject: `Session Rescheduled: ${sessionTitle} — ${dateStr}`,
    html: emailLayout(
      content,
      `You received this email because ${organizationName} updated a live session for your cohort on Cohort LMS.`
    ),
  })
}

// ── Assignment notification email for learners ────────────────────────

interface AssignmentEmailOptions {
  learnerName: string
  learnerEmail: string
  assignmentTitle: string
  dueDate: Date
  cohortName: string
  dashboardUrl: string
}

export async function sendAssignmentEmail({
  learnerName,
  learnerEmail,
  assignmentTitle,
  dueDate,
  cohortName,
  dashboardUrl,
}: AssignmentEmailOptions) {
  const dueDateStr = dueDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  const dueTimeStr = dueDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  })

  const content = `
    <h1 style="margin:0 0 8px;font-size:28px;font-weight:700;color:#0a0a0a;letter-spacing:-0.5px;line-height:1.2;">
      New Assignment Posted
    </h1>
    <p style="margin:0 0 28px;font-size:15px;color:#737373;">
      A new assignment has been added for your cohort.
    </p>

    <p style="margin:0 0 24px;font-size:15px;color:#404040;line-height:1.6;">
      Hi ${learnerName}, a new assignment has been posted for <strong style="color:#0a0a0a;">${cohortName}</strong>. Please complete it before the due date.
    </p>

    <!-- Assignment Details Box -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 28px;">
      <tr>
        <td style="padding:24px;background-color:#0a0a0a;border-radius:10px;">
          <p style="margin:0 0 18px;font-size:11px;font-weight:600;color:#737373;text-transform:uppercase;letter-spacing:1px;">
            Assignment Details
          </p>
          <table cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;width:100px;">
                <span style="font-size:12px;color:#a3a3a3;">Assignment</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:15px;font-weight:600;color:#ffffff;">${assignmentTitle}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Cohort</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${cohortName}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Due Date</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${dueDateStr}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Due Time</span>
              </td>
              <td style="padding:0;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${dueTimeStr}</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- CTA Button -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 16px;">
      <tr>
        <td>
          <a href="${dashboardUrl}" style="display:inline-block;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:8px;letter-spacing:-0.2px;">
            Go to Dashboard &rarr;
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:13px;color:#a3a3a3;">
      Log in to your dashboard to view and submit this assignment.
    </p>
  `

  return sendEmail({
    to: learnerEmail,
    subject: `New Assignment: ${assignmentTitle} — Due ${dueDateStr}`,
    html: emailLayout(
      content,
      `You received this email because a new assignment was posted for your cohort on Cohort LMS.`
    ),
  })
}

// ── Pure HTML builders (used by Mailchimp transport) ─────────────────
// These functions return HTML strings without sending anything.
// The Resend send-functions above remain for features already using them.

export interface WelcomeEmailHtmlOptions {
  name: string
  email: string
  password: string
  role: string
  organizationName: string
  loginUrl: string
}

/** Returns the full HTML for a learner/mentor welcome email (credentials included). */
export function buildWelcomeEmailHtml({
  name,
  email,
  password,
  role,
  organizationName,
  loginUrl,
}: WelcomeEmailHtmlOptions): string {
  const roleDisplay = role.charAt(0).toUpperCase() + role.slice(1).replace('_', ' ')

  const roleGuide: Record<string, string[]> = {
    mentor: [
      'View your assigned cohorts and learners',
      'Conduct live sessions and mark attendance',
      'Create assignments and grade submissions',
      'Track learner progress and performance',
    ],
    learner: [
      'Access your enrolled courses and materials',
      'Attend live sessions with your mentor',
      'Submit assignments and view grades',
      'Track your progress and earn certificates',
    ],
    admin: [
      'Manage courses, cohorts, and users',
      'Track organization-wide analytics',
      'Configure platform settings',
      'Monitor mentor and learner performance',
    ],
  }

  const steps = roleGuide[role] || roleGuide['learner']

  const content = `
    <p style="margin:0 0 24px;font-size:15px;color:#404040;line-height:1.6;">
      Hi ${name}, you have been added as a Learner in the Cohort LMS.
    </p>

    <!-- Credentials Box -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 24px;">
      <tr>
        <td style="padding:20px;background-color:#0a0a0a;border-radius:10px;">
          <p style="margin:0 0 14px;font-size:11px;font-weight:600;color:#737373;text-transform:uppercase;letter-spacing:1px;">
            Your login credentials
          </p>
          <table cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td style="padding:0 0 10px;">
                <span style="font-size:12px;color:#a3a3a3;">Email</span><br>
                <span style="font-size:15px;font-weight:600;color:#ffffff;">${email}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0;">
                <span style="font-size:12px;color:#a3a3a3;">Password</span><br>
                <code style="font-size:15px;font-weight:600;color:#ffffff;font-family:'Courier New',monospace;letter-spacing:0.5px;">${password}</code>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 24px;font-size:13px;color:#a3a3a3;">
      Please change your password after your first login.
    </p>

    <!-- What you can do -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 28px;">
      <tr>
        <td style="padding:20px;background-color:#fafafa;border:1px solid #f0f0f0;border-radius:10px;">
          <p style="margin:0 0 14px;font-size:13px;font-weight:600;color:#0a0a0a;text-transform:uppercase;letter-spacing:0.8px;">
            What you can do
          </p>
          ${steps.map(step => `
          <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 10px;">
            <tr>
              <td style="width:20px;vertical-align:top;padding-top:2px;">
                <div style="width:6px;height:6px;border-radius:50%;background-color:#0a0a0a;margin-top:6px;"></div>
              </td>
              <td style="padding-left:8px;">
                <p style="margin:0;font-size:14px;color:#404040;line-height:1.5;">${step}</p>
              </td>
            </tr>
          </table>
          `).join('')}
        </td>
      </tr>
    </table>

    <!-- CTA Button -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%">
      <tr>
        <td>
          <a href="${loginUrl}" style="display:inline-block;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:8px;letter-spacing:-0.2px;">
            Sign In &rarr;
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:20px 0 0;font-size:13px;color:#a3a3a3;">
      If the button doesn't work, copy and paste this link:<br>
      <a href="${loginUrl}" style="color:#0a0a0a;font-weight:500;word-break:break-all;">${loginUrl}</a>
    </p>
  `

  return emailLayout(content, undefined, { minimal: true })
}

export interface SessionCreatedEmailHtmlOptions {
  learnerName: string
  sessionTitle: string
  scheduledAt: Date
  durationMinutes: number
  meetingProvider?: string | null
  cohortNames: string[]
  organizationName: string
  /**
   * Absolute URL to the learner's sessions page on Cohort LMS. The CTA
   * points here so learners must sign in and click the in-LMS Join button
   * — that's the only path that records attendance.
   */
  sessionsUrl: string
}

/** Returns the full HTML for a "session created" notification email. meetingLink is optional. */
export function buildSessionCreatedEmailHtml({
  learnerName,
  sessionTitle,
  scheduledAt,
  durationMinutes,
  meetingProvider,
  cohortNames,
  organizationName: _organizationName,
  sessionsUrl,
}: SessionCreatedEmailHtmlOptions): string {
  void _organizationName
  const dateStr = formatDateIST(scheduledAt)
  const timeStr = formatTimeIST(scheduledAt)
  const hours = Math.floor(durationMinutes / 60)
  const mins = durationMinutes % 60
  const durationStr =
    hours > 0
      ? `${hours} hr${hours > 1 ? 's' : ''}${mins > 0 ? ` ${mins} min` : ''}`
      : `${mins} min`

  const providerNames: Record<string, string> = {
    google_meet: 'Google Meet',
    zoom: 'Zoom',
    zoho: 'Zoho Meeting',
    custom: 'Meeting Link',
  }
  const providerLabel = meetingProvider ? (providerNames[meetingProvider] || 'Meeting Link') : 'Meeting Link'

  const content = `
    <h1 style="margin:0 0 24px;font-size:28px;font-weight:700;color:#0a0a0a;letter-spacing:-0.5px;line-height:1.2;">
      Live Session Scheduled
    </h1>

    <p style="margin:0 0 24px;font-size:15px;color:#404040;line-height:1.6;">
      Hi ${learnerName}, a live session has been scheduled for your cohort. Here are the details:
    </p>

    <!-- Session Details Box -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 28px;">
      <tr>
        <td style="padding:24px;background-color:#0a0a0a;border-radius:10px;">
          <p style="margin:0 0 18px;font-size:11px;font-weight:600;color:#737373;text-transform:uppercase;letter-spacing:1px;">
            Session Details
          </p>
          <table cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;width:100px;">
                <span style="font-size:12px;color:#a3a3a3;">Session</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:15px;font-weight:600;color:#ffffff;">${sessionTitle}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Date</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${dateStr}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Time</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${timeStr}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 ${cohortNames.length > 0 ? '0 14px' : '0'};vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Duration</span>
              </td>
              <td style="padding:0 ${cohortNames.length > 0 ? '0 14px' : '0'};">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${durationStr}</span>
              </td>
            </tr>
            ${cohortNames.length > 0 ? `
            <tr>
              <td style="padding:0;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Cohort${cohortNames.length > 1 ? 's' : ''}</span>
              </td>
              <td style="padding:0;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${cohortNames.join(', ')}</span>
              </td>
            </tr>
            ` : ''}
          </table>
        </td>
      </tr>
    </table>

    <!-- Open in LMS Button -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 16px;">
      <tr>
        <td>
          <a href="${sessionsUrl}" style="display:inline-block;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:8px;letter-spacing:-0.2px;">
            Open in Cohort LMS &rarr;
          </a>
        </td>
      </tr>
    </table>
    <p style="margin:0;font-size:13px;color:#a3a3a3;line-height:1.5;">
      Sign in to Cohort LMS and tap <strong style="color:#525252;">Join</strong> on the session to enter the ${providerLabel} meeting. Joining from here marks your attendance.
    </p>
  `

  return emailLayout(content, undefined, { minimal: true })
}

export interface SessionReminderEmailHtmlOptions {
  learnerName: string
  sessionTitle: string
  scheduledAt: Date
  durationMinutes: number
  meetingProvider?: string | null
  cohortNames: string[]
  organizationName: string
  /** See SessionCreatedEmailHtmlOptions.sessionsUrl. */
  sessionsUrl: string
}

/** Returns the full HTML for a "starting in 1 hour" session reminder email. */
export function buildSessionReminderEmailHtml({
  learnerName,
  sessionTitle,
  scheduledAt,
  durationMinutes,
  meetingProvider,
  cohortNames,
  organizationName: _organizationName,
  sessionsUrl,
}: SessionReminderEmailHtmlOptions): string {
  void _organizationName
  const dateStr = formatDateIST(scheduledAt)
  const timeStr = formatTimeIST(scheduledAt)
  const hours = Math.floor(durationMinutes / 60)
  const mins = durationMinutes % 60
  const durationStr =
    hours > 0
      ? `${hours} hr${hours > 1 ? 's' : ''}${mins > 0 ? ` ${mins} min` : ''}`
      : `${mins} min`

  const providerNames: Record<string, string> = {
    google_meet: 'Google Meet',
    zoom: 'Zoom',
    zoho: 'Zoho Meeting',
    custom: 'Meeting Link',
  }
  const providerLabel = meetingProvider ? (providerNames[meetingProvider] || 'Meeting Link') : 'Meeting Link'

  const content = `
    <h1 style="margin:0 0 24px;font-size:28px;font-weight:700;color:#0a0a0a;letter-spacing:-0.5px;line-height:1.2;">
      Starting in 1 Hour
    </h1>

    <p style="margin:0 0 24px;font-size:15px;color:#404040;line-height:1.6;">
      Hi ${learnerName}, your session <strong style="color:#0a0a0a;">${sessionTitle}</strong> starts in 1 hour. Make sure you're ready to join on time.
    </p>

    <!-- Session Details Box -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 28px;">
      <tr>
        <td style="padding:24px;background-color:#0a0a0a;border-radius:10px;">
          <p style="margin:0 0 18px;font-size:11px;font-weight:600;color:#737373;text-transform:uppercase;letter-spacing:1px;">
            Session Details
          </p>
          <table cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;width:100px;">
                <span style="font-size:12px;color:#a3a3a3;">Session</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:15px;font-weight:600;color:#ffffff;">${sessionTitle}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Date</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${dateStr}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Starts At</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${timeStr}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 ${cohortNames.length > 0 ? '0 14px' : '0'};vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Duration</span>
              </td>
              <td style="padding:0 ${cohortNames.length > 0 ? '0 14px' : '0'};">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${durationStr}</span>
              </td>
            </tr>
            ${cohortNames.length > 0 ? `
            <tr>
              <td style="padding:0;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Cohort${cohortNames.length > 1 ? 's' : ''}</span>
              </td>
              <td style="padding:0;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${cohortNames.join(', ')}</span>
              </td>
            </tr>
            ` : ''}
          </table>
        </td>
      </tr>
    </table>

    <!-- Open in LMS Button -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 16px;">
      <tr>
        <td>
          <a href="${sessionsUrl}" style="display:inline-block;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:8px;letter-spacing:-0.2px;">
            Open in Cohort LMS &rarr;
          </a>
        </td>
      </tr>
    </table>
    <p style="margin:0;font-size:13px;color:#a3a3a3;line-height:1.5;">
      Sign in to Cohort LMS and tap <strong style="color:#525252;">Join</strong> on the session to enter the ${providerLabel} meeting. Joining from here marks your attendance.
    </p>
  `

  return emailLayout(content, undefined, { minimal: true })
}

// ── Password reset email ─────────────────────────────────────────────

export interface PasswordResetEmailHtmlOptions {
  name: string
  resetUrl: string
}

export function buildPasswordResetEmailHtml({ name, resetUrl }: PasswordResetEmailHtmlOptions): string {
  const content = `
    <h1 style="margin:0 0 8px;font-size:28px;font-weight:700;color:#0a0a0a;letter-spacing:-0.5px;line-height:1.2;">
      Reset your password
    </h1>
    <p style="margin:0 0 28px;font-size:15px;color:#737373;">
      We received a request to reset your password.
    </p>

    <p style="margin:0 0 24px;font-size:15px;color:#404040;line-height:1.6;">
      Hi ${name}, click the button below to create a new password. This link will expire in 1 hour.
    </p>

    <!-- CTA Button -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%">
      <tr>
        <td>
          <a href="${resetUrl}" style="display:inline-block;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:8px;letter-spacing:-0.2px;">
            Reset Password &rarr;
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:20px 0 0;font-size:13px;color:#a3a3a3;">
      If you didn't request this, you can safely ignore this email. Your password won't be changed.
    </p>
  `

  return emailLayout(content)
}

export interface PasswordResetOtpEmailHtmlOptions {
  name: string
  otp: string
}

export function buildPasswordResetOtpEmailHtml({ name, otp }: PasswordResetOtpEmailHtmlOptions): string {
  const content = `
    <h1 style="margin:0 0 8px;font-size:28px;font-weight:700;color:#0a0a0a;letter-spacing:-0.5px;line-height:1.2;">
      Your password reset code
    </h1>
    <p style="margin:0 0 28px;font-size:15px;color:#737373;">
      We received a request to reset your password.
    </p>

    <p style="margin:0 0 20px;font-size:15px;color:#404040;line-height:1.6;">
      Hi ${name}, enter this 6-digit code to reset your password. It expires in 10 minutes.
    </p>

    <!-- OTP code -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%">
      <tr>
        <td align="center">
          <div style="display:inline-block;background-color:#f5f5f5;border:1px solid #e5e5e5;border-radius:10px;padding:18px 32px;">
            <span style="font-size:34px;font-weight:700;letter-spacing:10px;color:#0a0a0a;font-family:'Courier New',monospace;">${otp}</span>
          </div>
        </td>
      </tr>
    </table>

    <p style="margin:24px 0 0;font-size:13px;color:#a3a3a3;">
      If you didn't request this, you can safely ignore this email. Your password won't be changed.
    </p>
  `

  return emailLayout(content)
}

interface ReviewSessionStatusEmailOptions {
  learnerName: string
  learnerEmail: string
  sessionTitle: string
  scheduledAt: Date
  durationMinutes: number
  status: 'approved' | 'rejected' | 'postponed'
  statusNote?: string | null
  meetingLink?: string | null
  meetingProvider?: string | null
  organizationName: string
  sessionsUrl: string
}

export async function sendReviewSessionStatusEmail({
  learnerName,
  learnerEmail,
  sessionTitle: _sessionTitle,
  scheduledAt,
  durationMinutes,
  status,
  statusNote,
  meetingLink: _meetingLink,
  meetingProvider,
  organizationName: _organizationName,
  sessionsUrl,
}: ReviewSessionStatusEmailOptions) {
  void _sessionTitle
  void _meetingLink
  void _organizationName
  const dateStr = formatDateIST(scheduledAt)
  const timeStr = formatTimeIST(scheduledAt)
  const hours = Math.floor(durationMinutes / 60)
  const mins = durationMinutes % 60
  const durationStr =
    hours > 0
      ? `${hours} hr${hours > 1 ? 's' : ''}${mins > 0 ? ` ${mins} min` : ''}`
      : `${mins} min`

  const providerNames: Record<string, string> = {
    google_meet: 'Google Meet',
    zoom: 'Zoom',
    zoho: 'Zoho Meeting',
    custom: 'Meeting Link',
  }
  const providerLabel = meetingProvider ? (providerNames[meetingProvider] || 'Meeting Link') : 'Meeting Link'

  let statusTitle = ''
  let statusDesc = ''
  let subjectLine = ''

  if (status === 'approved') {
    statusTitle = 'Review Session Scheduled'
    statusDesc = `a review session has been scheduled for you. Here are the details:`
    subjectLine = `Review Session Scheduled — ${dateStr}, ${timeStr} — Cohort LMS`
  } else if (status === 'rejected') {
    statusTitle = 'Review Session Rejected'
    statusDesc = `your review session request has been rejected by the administrator.`
    subjectLine = `Review Session: ${statusTitle}`
  } else if (status === 'postponed') {
    statusTitle = 'Review Session Postponed'
    statusDesc = `your review session request has been postponed by the administrator to a new time.`
    subjectLine = `Review Session: ${statusTitle}`
  }

  const content = `
    <h1 style="margin:0 0 24px;font-size:28px;font-weight:700;color:#0a0a0a;letter-spacing:-0.5px;line-height:1.2;">
      ${statusTitle}
    </h1>

    <p style="margin:0 0 24px;font-size:15px;color:#404040;line-height:1.6;">
      Hi ${learnerName}, ${statusDesc}
    </p>

    <!-- Session Details Box -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 28px;">
      <tr>
        <td style="padding:24px;background-color:#0a0a0a;border-radius:10px;">
          <p style="margin:0 0 18px;font-size:11px;font-weight:600;color:#737373;text-transform:uppercase;letter-spacing:1px;">
            Session Details
          </p>
          <table cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;width:100px;">
                <span style="font-size:12px;color:#a3a3a3;">Session</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:15px;font-weight:600;color:#ffffff;">Review Session</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Date</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${dateStr}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Time</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${timeStr}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:0 0 14px;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Duration</span>
              </td>
              <td style="padding:0 0 14px;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${durationStr}</span>
              </td>
            </tr>
            ${statusNote ? `
            <tr>
              <td style="padding:0;vertical-align:top;">
                <span style="font-size:12px;color:#a3a3a3;">Note</span>
              </td>
              <td style="padding:0;">
                <span style="font-size:14px;font-weight:500;color:#ffffff;">${statusNote}</span>
              </td>
            </tr>
            ` : ''}
          </table>
        </td>
      </tr>
    </table>

    ${status !== 'rejected' ? `
    <!-- Open in LMS Button -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 16px;">
      <tr>
        <td>
          <a href="${sessionsUrl}" style="display:inline-block;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:8px;letter-spacing:-0.2px;">
            Open in Cohort LMS &rarr;
          </a>
        </td>
      </tr>
    </table>
    <p style="margin:0;font-size:13px;color:#a3a3a3;line-height:1.5;">
      Sign in to Cohort LMS and tap <strong style="color:#525252;">Join</strong> on the session to enter the ${providerLabel} meeting. Joining from here marks your attendance.
    </p>
    ` : `
    <!-- CTA Button to LMS -->
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 16px;">
      <tr>
        <td>
          <a href="${sessionsUrl}" style="display:inline-block;background-color:#0a0a0a;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:8px;letter-spacing:-0.2px;">
            View Sessions &rarr;
          </a>
        </td>
      </tr>
    </table>
    `}
  `

  return sendEmail({
    to: learnerEmail,
    subject: subjectLine,
    html: emailLayout(content, undefined, { minimal: true }),
  })
}
