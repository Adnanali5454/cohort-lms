import { randomInt } from 'crypto'
import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'

import prisma from '@/app/lib/prisma'
import { buildPasswordResetOtpEmailHtml } from '@/app/lib/email'
import { sendMailchimpHTMLEmails } from '@/app/lib/mailchimp'

// Password reset via a 6-digit OTP emailed to the user. The OTP is stored as a
// bcrypt hash in `passwordResetToken` (salted → unique, so the UNIQUE column
// never collides even when two users get the same code) with a 10-minute expiry.
export async function POST(request: Request) {
  try {
    const { email } = await request.json()

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    })

    // Always return success to avoid leaking whether an email is registered.
    if (!user || !user.password) {
      return NextResponse.json({ success: true })
    }

    const otp = String(randomInt(100000, 1000000)) // always 6 digits
    const otpHash = await bcrypt.hash(otp, 10)
    const expires = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordResetToken: otpHash, passwordResetExpires: expires },
    })

    const html = buildPasswordResetOtpEmailHtml({ name: user.name, otp })

    await sendMailchimpHTMLEmails(
      [{ name: user.name, email: user.email, html }],
      'Your password reset code — Cohort LMS'
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Forgot password error:', error)
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 })
  }
}
