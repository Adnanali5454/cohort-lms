import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'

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

// GET /api/admin/referrals
// List all referrals in the admin's org. Filterable by status / referrer.
export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    const organizationId = session.user.organizationId
    if (!organizationId) return errorResponse('Organization required', 400)

    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)
    const status = searchParams.get('status')
    const referrerId = searchParams.get('referrerId')
    const createdFrom = parseDateParam(searchParams.get('createdFrom'))
    const createdTo = parseDateParam(searchParams.get('createdTo'))

    const where: Record<string, unknown> = { organizationId }
    if (status) where.status = status
    if (referrerId) where.referrerId = referrerId
    if (createdFrom || createdTo) {
      where.createdAt = {
        ...(createdFrom ? { gte: createdFrom } : {}),
        ...(createdTo ? { lt: addDays(createdTo, 1) } : {}),
      }
    }

    const [referrals, total] = await Promise.all([
      prisma.referral.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
      prisma.referral.count({ where }),
    ])

    // Hydrate referrers in one round-trip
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

    const formatted = referrals.map((r) => {
      const ref = referrerMap.get(r.referrerId)
      return {
        id: r.id,
        refereeName: r.refereeName,
        refereePhone: r.refereePhone,
        refereeEmail: r.refereeEmail,
        status: r.status,
        rewardAmount: r.rewardAmount,
        rewardedAt: r.rewardedAt?.toISOString() ?? null,
        paidVia: r.paidVia,
        adminNotes: r.adminNotes,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        referrer: ref
          ? {
              id: ref.id,
              name: ref.name,
              email: ref.email,
              phone: ref.learnerProfile?.mobile ?? null,
              upiId: ref.learnerProfile?.upiId ?? null,
            }
          : null,
      }
    })

    return successResponse(paginatedResponse(formatted, total, page, limit))
  })
}
