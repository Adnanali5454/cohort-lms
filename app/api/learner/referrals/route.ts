import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
} from '@/app/lib/api-utils'
import { sendReferralLead } from '@/app/lib/referral-webhook'

const PHONE_RE = /^[0-9+\-\s]{6,20}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// GET /api/learner/referrals - list this learner's own referrals
export async function GET() {
  return withApiHandler(async () => {
    const session = await requireRole(['learner'])
    const referrerId = session.user.id

    const referrals = await prisma.referral.findMany({
      where: { referrerId },
      orderBy: { createdAt: 'desc' },
    })

    const stats = {
      total: referrals.length,
      enrolled: referrals.filter((r) => r.status === 'enrolled' || r.status === 'rewarded').length,
      rewarded: referrals.filter((r) => r.status === 'rewarded').length,
      totalEarned: referrals
        .filter((r) => r.status === 'rewarded')
        .reduce((sum, r) => sum + (r.rewardAmount || 0), 0),
      pendingReward: referrals
        .filter((r) => r.status === 'enrolled')
        .reduce((sum, r) => sum + (r.rewardAmount || 0), 0),
    }

    return successResponse({
      stats,
      referrals: referrals.map((r) => ({
        id: r.id,
        refereeName: r.refereeName,
        refereePhone: r.refereePhone,
        refereeEmail: r.refereeEmail,
        status: r.status,
        rewardAmount: r.rewardAmount,
        rewardedAt: r.rewardedAt?.toISOString() ?? null,
        createdAt: r.createdAt.toISOString(),
      })),
    })
  })
}

// POST /api/learner/referrals - submit a new referral
export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['learner'])
    const referrerId = session.user.id
    const organizationId = session.user.organizationId
    if (!organizationId) return errorResponse('Organization required', 400)

    const body = await request.json()
    const refereeName = typeof body.refereeName === 'string' ? body.refereeName.trim() : ''
    const refereePhone = typeof body.refereePhone === 'string' ? body.refereePhone.trim() : ''
    const refereeEmail = typeof body.refereeEmail === 'string' ? body.refereeEmail.trim() : ''

    if (!refereeName) return errorResponse("Friend's name is required")
    if (!refereePhone || !PHONE_RE.test(refereePhone)) {
      return errorResponse('A valid phone number is required')
    }
    if (refereeEmail && !EMAIL_RE.test(refereeEmail)) {
      return errorResponse('Email address looks invalid')
    }

    // Duplicate detection — same phone already referred in this org by anyone.
    // We allow it but flag the new row as 'duplicate'. Admin decides what to do.
    const existing = await prisma.referral.findFirst({
      where: { organizationId, refereePhone },
      select: { id: true, referrerId: true },
    })
    const isDuplicate = existing !== null
    // If this learner has already referred this phone — block (their own dupe is just an error).
    if (isDuplicate && existing.referrerId === referrerId) {
      return errorResponse("You've already referred this phone number.", 409)
    }

    const referral = await prisma.referral.create({
      data: {
        organizationId,
        referrerId,
        refereeName,
        refereePhone,
        refereeEmail: refereeEmail || null,
        status: isDuplicate ? 'duplicate' : 'pending',
      },
    })

    // Push the referral to the configured CRM webhook so sales can follow up directly.
    // Fire-and-forget — a CRM failure must never block saving the referral.
    void sendReferralLead({
      name: refereeName,
      phone: refereePhone,
      email: refereeEmail || null,
      referrerName: session.user.name ?? null,
    })

    return successResponse({
      referral: {
        id: referral.id,
        refereeName: referral.refereeName,
        refereePhone: referral.refereePhone,
        refereeEmail: referral.refereeEmail,
        status: referral.status,
        rewardAmount: referral.rewardAmount,
        createdAt: referral.createdAt.toISOString(),
      },
      duplicateWarning: isDuplicate
        ? 'This friend was already referred by another learner. Our team will reach out and decide credit.'
        : null,
    }, 201)
  })
}
