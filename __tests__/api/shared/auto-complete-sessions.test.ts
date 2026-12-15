import { describe, it, expect, beforeEach, vi } from 'vitest'
import prisma from '@/app/lib/prisma'

const mockPrisma = prisma as unknown as {
  $executeRaw: ReturnType<typeof vi.fn>
} & Record<string, unknown>

describe('GET /api/cron/auto-complete-sessions', () => {
  let GET: (typeof import('@/app/api/cron/auto-complete-sessions/route'))['GET']

  beforeEach(async () => {
    vi.resetAllMocks()
    // Reset module cache so the `lastRunAt` throttle inside session-sync is fresh
    vi.resetModules()
    process.env.CRON_SECRET = 'test-secret'
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(mockPrisma as any).$executeRaw = vi.fn().mockResolvedValue(3)
    const mod = await import('@/app/api/cron/auto-complete-sessions/route')
    GET = mod.GET
  })

  it('rejects requests without the CRON_SECRET bearer', async () => {
    const req = new Request('http://localhost/api/cron/auto-complete-sessions', {
      headers: { authorization: 'Bearer wrong' },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }) as any
    const res = await GET(req)
    expect(res.status).toBe(401)
  })

  it('returns processed count when authorized', async () => {
    const req = new Request('http://localhost/api/cron/auto-complete-sessions', {
      headers: { authorization: 'Bearer test-secret' },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }) as any
    const res = await GET(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.processed).toBe(3)
  })
})
