import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import { withApiHandler, requireRole, errorResponse } from '@/app/lib/api-utils'

export const dynamic = 'force-dynamic'

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return ''
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function parseDateParam(value: string | null) {
  if (!value) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null

  const date = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString().slice(0, 10) === value ? date : null
}

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setUTCDate(next.getUTCDate() + days)
  return next
}

// GET /api/admin/referrals/export
// Returns a CSV of every referral in the admin's org. Optional query params:
//   ?status=pending|contacted|enrolled|rewarded|dropped|duplicate   filter by status
//   ?search=<text>                                                  matches referee/referrer name/phone/email
export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    const organizationId = session.user.organizationId
    if (!organizationId) return errorResponse('Organization required', 400)

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const search = searchParams.get('search')?.trim()
    const createdFrom = parseDateParam(searchParams.get('createdFrom'))
    const createdTo = parseDateParam(searchParams.get('createdTo'))

    const where: Record<string, unknown> = { organizationId }
    if (status) where.status = status
    if (createdFrom || createdTo) {
      where.createdAt = {
        ...(createdFrom ? { gte: createdFrom } : {}),
        ...(createdTo ? { lt: addDays(createdTo, 1) } : {}),
      }
    }

    const referrals = await prisma.referral.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    })

    // Hydrate referrers in one round-trip (no relation on the schema —
    // referrerId is just a User.id).
    const referrerIds = Array.from(new Set(referrals.map((r) => r.referrerId)))
    const referrers = referrerIds.length
      ? await prisma.user.findMany({
          where: { id: { in: referrerIds } },
          select: {
            id: true,
            name: true,
            email: true,
            learnerProfile: { select: { upiId: true, mobile: true } },
          },
        })
      : []
    const referrerMap = new Map(referrers.map((u) => [u.id, u]))

    // Optional client-side-ish search (matches referee + referrer fields).
    // Same shape as the UI search box on /admin/referrals.
    const lowerSearch = search?.toLowerCase()
    const filtered = lowerSearch
      ? referrals.filter((r) => {
          const ref = referrerMap.get(r.referrerId)
          const haystack = [
            r.refereeName,
            r.refereePhone,
            r.refereeEmail,
            ref?.name,
            ref?.email,
            ref?.learnerProfile?.mobile,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
          return haystack.includes(lowerSearch)
        })
      : referrals

    const headers = [
      'Referrer Name',
      'Referrer Email',
      'Referrer Phone',
      'Referrer UPI ID',
      'Referee Name',
      'Referee Phone',
      'Referee Email',
      'Status',
      'Reward Amount (INR)',
      'Rewarded At',
      'Paid Via',
      'Admin Notes',
      'Submitted At',
    ]

    const rows = filtered.map((r) => {
      const ref = referrerMap.get(r.referrerId)
      return [
        ref?.name ?? '',
        ref?.email ?? '',
        ref?.learnerProfile?.mobile ?? '',
        ref?.learnerProfile?.upiId ?? '',
        r.refereeName,
        r.refereePhone,
        r.refereeEmail ?? '',
        r.status,
        String(r.rewardAmount),
        formatDate(r.rewardedAt),
        r.paidVia ?? '',
        // Newlines in admin notes would break a row — replace with spaces.
        (r.adminNotes ?? '').replace(/\r?\n+/g, ' '),
        formatDate(r.createdAt),
      ]
    })

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n')

    const today = new Date().toISOString().slice(0, 10)
    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="referrals_${today}.csv"`,
        'Cache-Control': 'no-store',
      },
    })
  })
}
