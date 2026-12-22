import { beforeEach, describe, expect, it, vi } from 'vitest'
import crypto from 'crypto'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'
import { canAccessCohort } from '@/app/lib/api-utils'

// Every id below belongs to organization "org-a". The caller is an admin of "org-b".
const outsider = { id: 'admin-b', role: 'admin', organizationId: 'org-b' }
const insider = { id: 'admin-a', role: 'admin', organizationId: 'org-a' }
const cohort = { id: 'c-a', mentorId: 'mentor-a', organizationId: 'org-a' }

const db = prisma as unknown as Record<string, Record<string, ReturnType<typeof vi.fn>>>
const as = (user: unknown) => vi.mocked(auth).mockResolvedValue({ user } as never)
const params = (id: string) => ({ params: Promise.resolve({ id }) })
const post = (body: unknown) =>
  new Request('http://test.example.com/', { method: 'POST', body: JSON.stringify(body) }) as never
const get = (query = '') => new Request(`http://test.example.com/${query}`) as never

function table(name: string, methods: Record<string, unknown>) {
  db[name] ??= {}
  for (const [method, value] of Object.entries(methods)) db[name][method] = vi.fn().mockResolvedValue(value)
  return db[name]
}

beforeEach(() => as(outsider))

describe('canAccessCohort', () => {
  it('limits mentors to their cohorts and admins to their organization', () => {
    expect(canAccessCohort(insider, cohort)).toBe(true)
    expect(canAccessCohort(outsider, cohort)).toBe(false)
    expect(canAccessCohort({ id: 'mentor-a', role: 'mentor', organizationId: 'org-a' }, cohort)).toBe(true)
    expect(canAccessCohort({ id: 'mentor-x', role: 'mentor', organizationId: 'org-a' }, cohort)).toBe(false)
    expect(canAccessCohort({ id: 'x', role: 'admin', organizationId: null }, cohort)).toBe(false)
    expect(canAccessCohort(insider, null)).toBe(false)
  })
})

describe('an admin of another organization', () => {
  it('cannot open a cohort or its analytics', async () => {
    table('cohort', { findUnique: { ...cohort, learners: [], assignments: [], assessments: [] } })
    const detail = await import('@/app/api/mentor/cohorts/[id]/route')
    const analytics = await import('@/app/api/mentor/cohorts/[id]/analytics/route')
    expect((await detail.GET(get(), params('c-a'))).status).toBe(403)
    expect((await analytics.GET(get(), params('c-a'))).status).toBe(403)
  })

  it('cannot read submissions or reorder assignments', async () => {
    table('assignment', { findUnique: { id: 'a-1', cohort }, findMany: [{ id: 'a-1' }] })
    table('cohort', { findUnique: cohort })
    const submissions = await import('@/app/api/mentor/assignments/[id]/submissions/route')
    const reorder = await import('@/app/api/mentor/assignments/reorder/route')
    expect((await submissions.GET(get(), params('a-1'))).status).toBe(403)
    expect((await reorder.POST(post({ cohortId: 'c-a', assignmentIds: ['a-1'] }))).status).toBe(403)
  })

  it('cannot write notes, and progress is searched in their own organization only', async () => {
    table('cohort', { findUnique: cohort })
    const notes = await import('@/app/api/mentor/learners/[id]/notes/route')
    expect((await notes.POST(post({ cohortId: 'c-a', content: 'x' }), params('l-1'))).status).toBe(403)

    const enrollments = table('cohortLearner', { findMany: [] })
    const progress = await import('@/app/api/mentor/learners/[id]/progress/route')
    expect((await progress.GET(get('?cohortId=c-a'), params('l-1'))).status).toBe(404)
    expect(enrollments.findMany.mock.calls[0][0].where).toEqual({
      learnerId: 'l-1',
      cohortId: 'c-a',
      cohort: { organizationId: 'org-b' },
    })
  })

  it('cannot change or delete a recorded session', async () => {
    const sessions = table('recordedSession', {
      findUnique: { uploadedById: 'mentor-a', cohort: { organizationId: 'org-a' } },
      update: {},
      delete: {},
    })
    const route = await import('@/app/api/mentor/recorded-sessions/[id]/route')
    expect((await route.PATCH(post({ title: 'x' }), params('r-1'))).status).toBe(404)
    expect((await route.DELETE(get(), params('r-1'))).status).toBe(404)
    expect(sessions.update).not.toHaveBeenCalled()
    expect(sessions.delete).not.toHaveBeenCalled()

    as(insider)
    expect((await route.PATCH(post({ title: 'x' }), params('r-1'))).status).toBe(200)
  })

  it('cannot read the address of an uploaded file', async () => {
    table('fileUpload', {
      findUnique: { id: 'f-1', uploaderId: 'l-1', uploader: { organizationId: 'org-a' }, createdAt: new Date() },
    })
    const upload = await import('@/app/api/upload/route')
    expect((await upload.GET(get('?id=f-1'))).status).toBe(403)
    as(insider)
    expect((await upload.GET(get('?id=f-1'))).status).toBe(200)
  })
})

describe('payment verification', () => {
  const body = (signature: string) =>
    post({ razorpay_payment_id: 'pay_1', razorpay_order_id: 'order_1', razorpay_signature: signature })
  const sign = (secret: string) => crypto.createHmac('sha256', secret).update('order_1|pay_1').digest('hex')

  async function load(secret: string) {
    vi.resetModules()
    vi.stubEnv('RAZORPAY_KEY_SECRET', secret)
    const authModule = await import('@/app/lib/auth')
    vi.mocked(authModule.auth).mockResolvedValue({ user: insider } as never)
    return {
      ...(await import('@/app/api/payments/verify/route')),
      db: (await import('@/app/lib/prisma')).default as unknown as typeof db,
    }
  }

  it('activates once, for the own organization, and never with an empty secret', async () => {
    const payment = { id: 'p-1', subscriptionId: 's-1', subscription: { plan: { interval: 'monthly' } } }
    const mock = (client: typeof db, claimed: number, found: unknown = payment) => {
      client.payment = { findFirst: vi.fn().mockResolvedValue(found), updateMany: vi.fn().mockResolvedValue({ count: claimed }) }
      client.subscription = { update: vi.fn() }
    }

    const live = await load('test-secret')
    mock(live.db, 1)
    expect((await live.POST(body(sign('test-secret')))).status).toBe(200)
    expect(live.db.subscription.update).toHaveBeenCalledTimes(1)
    expect(live.db.payment.findFirst.mock.calls[0][0].where.subscription).toEqual({ organizationId: 'org-a' })

    mock(live.db, 0) // the same proof again
    expect((await live.POST(body(sign('test-secret')))).status).toBe(200)
    expect(live.db.subscription.update).not.toHaveBeenCalled()

    mock(live.db, 1, null) // another organization's order
    expect((await live.POST(body(sign('test-secret')))).status).toBe(404)

    const unset = await load('')
    mock(unset.db, 1)
    expect((await unset.POST(body(sign('')))).status).toBe(400)
    expect(unset.db.subscription.update).not.toHaveBeenCalled()
    vi.unstubAllEnvs()
  })
})
