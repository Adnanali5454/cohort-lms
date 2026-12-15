import { describe, it, expect, beforeEach, vi } from 'vitest'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'
import { createMockSession } from '../../setup'

const mockAuth = auth as ReturnType<typeof vi.fn>
const mockPrisma = prisma as unknown as Record<
  string,
  Record<string, ReturnType<typeof vi.fn>>
>

describe('GET /api/admin/feedback/export', () => {
  let GET: (typeof import('@/app/api/admin/feedback/export/route'))['GET']

  beforeEach(async () => {
    vi.resetAllMocks()
    const mod = await import('@/app/api/admin/feedback/export/route')
    GET = mod.GET
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const req = new Request('http://localhost/api/admin/feedback/export') as any
    const res = await GET(req)
    expect(res.status).toBe(401)
  })

  it('returns 403 when caller is not an admin', async () => {
    mockAuth.mockResolvedValue(createMockSession('mentor'))
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const req = new Request('http://localhost/api/admin/feedback/export') as any
    const res = await GET(req)
    expect(res.status).toBe(403)
  })

  it('returns CSV with header row when no feedback rows exist', async () => {
    mockAuth.mockResolvedValue(createMockSession('admin'))
    mockPrisma.feedback.findMany.mockResolvedValue([])
    mockPrisma.liveSession.findMany.mockResolvedValue([])

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const req = new Request('http://localhost/api/admin/feedback/export') as any
    const res = await GET(req)

    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/csv')
    expect(res.headers.get('content-disposition')).toContain('attachment')
    const csv = await res.text()
    // Strip BOM for assertion
    const body = csv.replace(/^﻿/, '')
    expect(body).toContain('Learner Name')
    expect(body).toContain('Cohort')
    expect(body).toContain('Session')
    expect(body).toContain('Submitted On')
    expect(body).toContain('Suggestions')
  })

  it('writes one row per feedback with cohort + session + answers', async () => {
    mockAuth.mockResolvedValue(createMockSession('admin'))
    mockPrisma.feedback.findMany.mockResolvedValue([
      {
        id: 'fb-1',
        type: 'session',
        targetId: 'sess-1',
        comment: 'Great session',
        createdAt: new Date('2026-01-15T10:00:00.000Z'),
        answers: {
          npsClass: 9,
          npsLms: 8,
          facultyApproachable: 10,
          mentorClarity: 7,
          suggestions: 'More examples, please',
        },
        user: {
          id: 'u1',
          name: 'Priya Sharma',
          email: 'priya@example.com',
          enrollments: [{ cohort: { id: 'coh-1', name: 'Batch A' } }],
        },
      },
    ])
    mockPrisma.liveSession.findMany.mockResolvedValue([
      { id: 'sess-1', title: 'Intro to UX' },
    ])

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const req = new Request('http://localhost/api/admin/feedback/export') as any
    const res = await GET(req)

    expect(res.status).toBe(200)
    const body = (await res.text()).replace(/^﻿/, '')
    const lines = body.trim().split('\r\n')
    expect(lines.length).toBe(2)
    const dataRow = lines[1]
    expect(dataRow).toContain('Priya Sharma')
    expect(dataRow).toContain('priya@example.com')
    expect(dataRow).toContain('Batch A')
    expect(dataRow).toContain('Intro to UX')
    expect(dataRow).toContain('9')
    expect(dataRow).toContain('10')
    // Suggestion text contains a comma → must be quoted
    expect(dataRow).toMatch(/"More examples, please"/)
  })

  it('applies cohortId + date filters to the prisma query', async () => {
    mockAuth.mockResolvedValue(createMockSession('admin'))
    mockPrisma.cohort.findUnique.mockResolvedValue({ organizationId: 'org-123' })
    mockPrisma.feedback.findMany.mockResolvedValue([])
    mockPrisma.liveSession.findMany.mockResolvedValue([])

    const req = new Request(
      'http://localhost/api/admin/feedback/export?cohortId=coh-1&from=2026-01-01&to=2026-01-31'
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ) as any
    await GET(req)

    const call = mockPrisma.feedback.findMany.mock.calls[0][0]
    expect(call.where.type).toBe('session')
    expect(call.where.user.organizationId).toBe('org-123')
    expect(call.where.user.enrollments.some.cohortId).toBe('coh-1')
    expect(call.where.createdAt.gte).toBeInstanceOf(Date)
    expect(call.where.createdAt.lte).toBeInstanceOf(Date)
  })

  it('rejects a cohortId from a different organization', async () => {
    mockAuth.mockResolvedValue(createMockSession('admin'))
    mockPrisma.cohort.findUnique.mockResolvedValue({ organizationId: 'other-org' })

    const req = new Request(
      'http://localhost/api/admin/feedback/export?cohortId=coh-1'
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ) as any
    const res = await GET(req)
    expect(res.status).toBe(404)
  })

  it('rejects an inverted date range', async () => {
    mockAuth.mockResolvedValue(createMockSession('admin'))

    const req = new Request(
      'http://localhost/api/admin/feedback/export?from=2026-02-01&to=2026-01-01'
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ) as any
    const res = await GET(req)
    expect(res.status).toBe(400)
  })
})
