import { describe, it, expect, beforeEach, vi } from 'vitest'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'
import { createMockSession } from '../../setup'

const mockAuth = auth as ReturnType<typeof vi.fn>
const mockPrisma = prisma as unknown as Record<string, Record<string, ReturnType<typeof vi.fn>>>

// Super admin session fixture
const superAdminSession = {
  user: {
    id: 'sa-123',
    name: 'Super Admin',
    email: 'sa@test.com',
    role: 'super_admin',
    organizationId: null,
    organizationSlug: null,
    avatarUrl: null,
  },
  expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
}

describe('Super Admin API Routes', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  // ==========================================================================
  // GET /api/superadmin/dashboard
  // ==========================================================================
  describe('GET /api/superadmin/dashboard', () => {
    let GET: (typeof import('@/app/api/superadmin/dashboard/route'))['GET']

    beforeEach(async () => {
      const mod = await import('@/app/api/superadmin/dashboard/route')
      GET = mod.GET
    })

    it('should return platform-wide dashboard stats for super_admin', async () => {
      mockAuth.mockResolvedValue(superAdminSession)

      // organization.groupBy
      mockPrisma.organization.groupBy = vi.fn().mockResolvedValue([
        { status: 'active', _count: { id: 5 } },
        { status: 'suspended', _count: { id: 1 } },
        { status: 'trial', _count: { id: 2 } },
      ])
      // user.groupBy
      mockPrisma.user.groupBy = vi.fn().mockResolvedValue([
        { role: 'learner', _count: { id: 100 } },
        { role: 'mentor', _count: { id: 10 } },
        { role: 'admin', _count: { id: 5 } },
        { role: 'super_admin', _count: { id: 1 } },
      ])
      // course.aggregate
      mockPrisma.course.aggregate = vi.fn().mockResolvedValue({ _count: { id: 20 } })
      // cohort.groupBy
      mockPrisma.cohort.groupBy = vi.fn().mockResolvedValue([
        { status: 'active', _count: { id: 8 } },
        { status: 'completed', _count: { id: 3 } },
        { status: 'upcoming', _count: { id: 2 } },
        { status: 'archived', _count: { id: 1 } },
      ])
      // cohortLearner.aggregate
      mockPrisma.cohortLearner.aggregate = vi.fn().mockResolvedValue({
        _count: { id: 150 },
        _avg: { progress: 45.5 },
      })
      // auditLog.findMany for recent activity
      mockPrisma.auditLog.findMany.mockResolvedValue([
        {
          id: 'log-1',
          action: 'ORGANIZATION_CREATED',
          description: 'Created org',
          user: { name: 'Admin', email: 'admin@test.com' },
          organization: { name: 'Test Org' },
          createdAt: new Date(),
        },
      ])
      // Growth stats (organization.count, user.count, cohortLearner.count)
      mockPrisma.organization.count.mockResolvedValue(2)
      mockPrisma.user.count.mockResolvedValue(15)
      mockPrisma.cohortLearner.count.mockResolvedValue(30)
      // Top organizations
      mockPrisma.organization.findMany.mockResolvedValue([
        {
          id: 'org-1',
          name: 'Org One',
          slug: 'org-one',
          status: 'active',
          _count: { users: 50, courses: 5, cohorts: 3 },
        },
      ])
      // For orgDetails: user.count (learnerCount) and cohortLearner.aggregate (avgProgress)
      // user.count is already mocked above, but it will be called again for learnerCount
      mockPrisma.user.count.mockResolvedValue(30)
      mockPrisma.cohortLearner.aggregate.mockResolvedValue({
        _count: { id: 150 },
        _avg: { progress: 60 },
      })
      // notification.count for pendingNotifications
      mockPrisma.notification.count.mockResolvedValue(5)

      const response = await GET()
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body).toHaveProperty('stats')
      expect(body.stats).toHaveProperty('totalOrganizations')
      expect(body.stats).toHaveProperty('activeOrganizations')
      expect(body.stats).toHaveProperty('totalUsers')
      expect(body.stats).toHaveProperty('totalLearners')
      expect(body.stats).toHaveProperty('totalMentors')
      expect(body.stats).toHaveProperty('totalCourses')
      expect(body.stats).toHaveProperty('pendingNotifications')
      expect(body.stats).toHaveProperty('newOrgsThisMonth')
      expect(body.stats).toHaveProperty('newUsersThisMonth')
      expect(body).toHaveProperty('topOrganizations')
      expect(body).toHaveProperty('recentActivity')
      expect(body).toHaveProperty('usersByRole')
      expect(body).toHaveProperty('cohortsByStatus')
    })

    it('should return 401 if not authenticated', async () => {
      mockAuth.mockResolvedValue(null)

      const response = await GET()
      const body = await response.json()

      expect(response.status).toBe(401)
      expect(body.error).toBe('Unauthorized')
    })

    it('should return 403 if user is not super_admin', async () => {
      mockAuth.mockResolvedValue(createMockSession('admin'))

      const response = await GET()
      const body = await response.json()

      expect(response.status).toBe(403)
      expect(body.error).toBe('Forbidden')
    })
  })

  // ==========================================================================
  // GET /api/superadmin/organizations
  // ==========================================================================
  describe('GET /api/superadmin/organizations', () => {
    let GET: (typeof import('@/app/api/superadmin/organizations/route'))['GET']

    beforeEach(async () => {
      const mod = await import('@/app/api/superadmin/organizations/route')
      GET = mod.GET
    })

    it('should return paginated list of organizations', async () => {
      mockAuth.mockResolvedValue(superAdminSession)

      const mockOrgs = [
        {
          id: 'org-1',
          name: 'Org One',
          slug: 'org-one',
          status: 'active',
          logoUrl: null,
          customDomain: null,
          createdAt: new Date('2025-01-01'),
          _count: { users: 10, courses: 3, cohorts: 2 },
        },
        {
          id: 'org-2',
          name: 'Org Two',
          slug: 'org-two',
          status: 'suspended',
          logoUrl: 'https://example.com/logo.png',
          customDomain: 'org2.com',
          createdAt: new Date('2025-06-01'),
          _count: { users: 5, courses: 1, cohorts: 1 },
        },
      ]

      mockPrisma.organization.findMany.mockResolvedValue(mockOrgs)
      mockPrisma.organization.count.mockResolvedValue(2)

      const request = new Request('http://localhost:3000/api/superadmin/organizations?page=1&limit=10')
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body.data).toHaveLength(2)
      expect(body.data[0]).toHaveProperty('id', 'org-1')
      expect(body.data[0]).toHaveProperty('name', 'Org One')
      expect(body.data[0]).toHaveProperty('userCount', 10)
      expect(body.data[0]).toHaveProperty('courseCount', 3)
      expect(body.pagination).toHaveProperty('total', 2)
      expect(body.pagination).toHaveProperty('page', 1)
    })

    it('should filter organizations by search query', async () => {
      mockAuth.mockResolvedValue(superAdminSession)
      mockPrisma.organization.findMany.mockResolvedValue([])
      mockPrisma.organization.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/superadmin/organizations?search=acme')
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.organization.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { name: { contains: 'acme', mode: 'insensitive' } },
              { slug: { contains: 'acme', mode: 'insensitive' } },
            ],
          }),
        })
      )
    })

    it('should filter organizations by status', async () => {
      mockAuth.mockResolvedValue(superAdminSession)
      mockPrisma.organization.findMany.mockResolvedValue([])
      mockPrisma.organization.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/superadmin/organizations?status=active')
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.organization.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'active' }),
        })
      )
    })

    it('should return 401 if not authenticated', async () => {
      mockAuth.mockResolvedValue(null)

      const request = new Request('http://localhost:3000/api/superadmin/organizations')
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(401)
      expect(body.error).toBe('Unauthorized')
    })

    it('should return 403 if user is not super_admin', async () => {
      mockAuth.mockResolvedValue(createMockSession('mentor'))

      const request = new Request('http://localhost:3000/api/superadmin/organizations')
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(403)
      expect(body.error).toBe('Forbidden')
    })
  })

  // ==========================================================================
  // POST /api/superadmin/organizations
  // ==========================================================================
  describe('POST /api/superadmin/organizations', () => {
    let POST: (typeof import('@/app/api/superadmin/organizations/route'))['POST']

    beforeEach(async () => {
      // Mock bcryptjs
      vi.doMock('bcryptjs', () => ({
        default: { hash: vi.fn().mockResolvedValue('hashed-password') },
        hash: vi.fn().mockResolvedValue('hashed-password'),
      }))
      const mod = await import('@/app/api/superadmin/organizations/route')
      POST = mod.POST
    })

    const validBody = {
      name: 'New Org',
      slug: 'new-org',
      adminEmail: 'admin@neworg.example.com',
      adminName: 'Org Admin',
      adminPassword: 'securepass123',
    }

    it('should create an organization with admin user', async () => {
      mockAuth.mockResolvedValue(superAdminSession)
      mockPrisma.organization.findUnique.mockResolvedValue(null) // slug not taken
      mockPrisma.user.findUnique.mockResolvedValue(null) // email not taken

      const createdOrg = { id: 'org-new', name: 'New Org', slug: 'new-org', status: 'active' }
      // $transaction mock — the route uses the callback form
      mockPrisma.$transaction = vi.fn().mockImplementation(async (fn: Function) => {
        const tx = {
          organization: { create: vi.fn().mockResolvedValue(createdOrg) },
          user: { create: vi.fn().mockResolvedValue({}) },
          featureFlag: { createMany: vi.fn().mockResolvedValue({}) },
        }
        return fn(tx)
      })

      const request = new Request('http://localhost:3000/api/superadmin/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validBody),
      })

      const response = await POST(request)
      const body = await response.json()

      expect(response.status).toBe(201)
      expect(body).toHaveProperty('id', 'org-new')
      expect(body).toHaveProperty('name', 'New Org')
    })

    it('should return 400 if required fields are missing', async () => {
      mockAuth.mockResolvedValue(superAdminSession)

      const request = new Request('http://localhost:3000/api/superadmin/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Incomplete' }),
      })

      const response = await POST(request)
      const body = await response.json()

      expect(response.status).toBe(400)
      expect(body.error).toBe('Missing required fields')
    })

    it('should return 400 if organization slug already exists', async () => {
      mockAuth.mockResolvedValue(superAdminSession)
      mockPrisma.organization.findUnique.mockResolvedValue({ id: 'existing-org' })

      const request = new Request('http://localhost:3000/api/superadmin/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validBody),
      })

      const response = await POST(request)
      const body = await response.json()

      expect(response.status).toBe(400)
      expect(body.error).toBe('Organization slug already exists')
    })

    it('should return 400 if admin email is already in use', async () => {
      mockAuth.mockResolvedValue(superAdminSession)
      mockPrisma.organization.findUnique.mockResolvedValue(null) // slug available
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'existing-user' }) // email taken

      const request = new Request('http://localhost:3000/api/superadmin/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validBody),
      })

      const response = await POST(request)
      const body = await response.json()

      expect(response.status).toBe(400)
      expect(body.error).toBe('Admin email already in use')
    })

    it('should return 401 if not authenticated', async () => {
      mockAuth.mockResolvedValue(null)

      const request = new Request('http://localhost:3000/api/superadmin/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validBody),
      })

      const response = await POST(request)
      const body = await response.json()

      expect(response.status).toBe(401)
      expect(body.error).toBe('Unauthorized')
    })

    it('should return 403 if user is not super_admin', async () => {
      mockAuth.mockResolvedValue(createMockSession('admin'))

      const request = new Request('http://localhost:3000/api/superadmin/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validBody),
      })

      const response = await POST(request)
      const body = await response.json()

      expect(response.status).toBe(403)
      expect(body.error).toBe('Forbidden')
    })
  })

  // ==========================================================================
  // GET /api/superadmin/logs
  // ==========================================================================
  describe('GET /api/superadmin/logs', () => {
    let GET: (typeof import('@/app/api/superadmin/logs/route'))['GET']

    beforeEach(async () => {
      const mod = await import('@/app/api/superadmin/logs/route')
      GET = mod.GET
    })

    it('should return paginated audit logs with filters metadata', async () => {
      mockAuth.mockResolvedValue(superAdminSession)

      const mockLogs = [
        {
          id: 'log-1',
          action: 'USER_CREATED',
          entityType: 'User',
          entityId: 'user-456',
          description: 'Created user John',
          metadata: { email: 'john@test.com' },
          ipAddress: '127.0.0.1',
          userAgent: 'Mozilla/5.0',
          user: { id: 'sa-123', name: 'Super Admin', email: 'sa@test.com' },
          organization: { id: 'org-1', name: 'Test Org', slug: 'test-org' },
          createdAt: new Date('2025-06-15'),
        },
      ]

      mockPrisma.auditLog.findMany
        .mockResolvedValueOnce(mockLogs) // main query
        .mockResolvedValueOnce([{ action: 'USER_CREATED' }, { action: 'ORGANIZATION_CREATED' }]) // distinct actions
        .mockResolvedValueOnce([{ entityType: 'User' }, { entityType: 'Organization' }]) // distinct entityTypes

      mockPrisma.auditLog.count.mockResolvedValue(1)

      const request = new Request('http://localhost:3000/api/superadmin/logs?page=1&limit=10')
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body.data.logs).toHaveLength(1)
      expect(body.data.logs[0]).toHaveProperty('id', 'log-1')
      expect(body.data.logs[0]).toHaveProperty('action', 'USER_CREATED')
      expect(body.data.logs[0]).toHaveProperty('user')
      expect(body.data.logs[0].user).toEqual({ id: 'sa-123', name: 'Super Admin', email: 'sa@test.com' })
      expect(body.data.logs[0]).toHaveProperty('organization')
      expect(body.data.filters).toHaveProperty('actions')
      expect(body.data.filters).toHaveProperty('entityTypes')
      expect(body.pagination).toHaveProperty('total', 1)
    })

    it('should filter logs by action', async () => {
      mockAuth.mockResolvedValue(superAdminSession)
      mockPrisma.auditLog.findMany.mockResolvedValue([])
      mockPrisma.auditLog.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/superadmin/logs?action=USER_CREATED')
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ action: 'USER_CREATED' }),
        })
      )
    })

    it('should filter logs by entityType', async () => {
      mockAuth.mockResolvedValue(superAdminSession)
      mockPrisma.auditLog.findMany.mockResolvedValue([])
      mockPrisma.auditLog.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/superadmin/logs?entityType=User')
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ entityType: 'User' }),
        })
      )
    })

    it('should filter logs by organizationId', async () => {
      mockAuth.mockResolvedValue(superAdminSession)
      mockPrisma.auditLog.findMany.mockResolvedValue([])
      mockPrisma.auditLog.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/superadmin/logs?organizationId=org-1')
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ organizationId: 'org-1' }),
        })
      )
    })

    it('should filter logs by date range', async () => {
      mockAuth.mockResolvedValue(superAdminSession)
      mockPrisma.auditLog.findMany.mockResolvedValue([])
      mockPrisma.auditLog.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/superadmin/logs?from=2025-01-01&to=2025-12-31')
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            createdAt: {
              gte: new Date('2025-01-01'),
              lte: new Date('2025-12-31'),
            },
          }),
        })
      )
    })

    it('should filter logs by search query', async () => {
      mockAuth.mockResolvedValue(superAdminSession)
      mockPrisma.auditLog.findMany.mockResolvedValue([])
      mockPrisma.auditLog.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/superadmin/logs?search=created')
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { description: { contains: 'created', mode: 'insensitive' } },
              { action: { contains: 'created', mode: 'insensitive' } },
            ],
          }),
        })
      )
    })

    it('should return 401 if not authenticated', async () => {
      mockAuth.mockResolvedValue(null)

      const request = new Request('http://localhost:3000/api/superadmin/logs')
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(401)
      expect(body.error).toBe('Unauthorized')
    })

    it('should return 403 if user is not super_admin', async () => {
      mockAuth.mockResolvedValue(createMockSession('learner'))

      const request = new Request('http://localhost:3000/api/superadmin/logs')
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(403)
      expect(body.error).toBe('Forbidden')
    })
  })
})
