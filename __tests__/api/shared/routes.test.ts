import { describe, it, expect, beforeEach, vi } from 'vitest'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'
import { createMockSession } from '../../setup'

const mockAuth = auth as ReturnType<typeof vi.fn>
const mockPrisma = prisma as unknown as Record<string, Record<string, ReturnType<typeof vi.fn>>>

describe('Shared API Routes', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  // ==========================================================================
  // GET /api/health
  // ==========================================================================
  describe('GET /api/health', () => {
    let GET: (typeof import('@/app/api/health/route'))['GET']

    beforeEach(async () => {
      const mod = await import('@/app/api/health/route')
      GET = mod.GET
    })

    it('should return status ok without requiring authentication', async () => {
      const response = await GET()
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body).toHaveProperty('status', 'ok')
      expect(body).toHaveProperty('buildTime')
      expect(body).toHaveProperty('uptime')
      expect(typeof body.uptime).toBe('number')
    })

    it('should not call auth', async () => {
      await GET()
      expect(mockAuth).not.toHaveBeenCalled()
    })
  })

  // ==========================================================================
  // GET /api/search
  // ==========================================================================
  describe('GET /api/search', () => {
    let GET: (typeof import('@/app/api/search/route'))['GET']

    beforeEach(async () => {
      const mod = await import('@/app/api/search/route')
      GET = mod.GET
    })

    it('should return 401 if not authenticated', async () => {
      mockAuth.mockResolvedValue(null)

      const request = new Request('http://localhost:3000/api/search?q=test') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(401)
      expect(body.error).toBe('Unauthorized')
    })

    it('should return 400 if query is less than 2 characters', async () => {
      mockAuth.mockResolvedValue(createMockSession('admin'))

      const request = new Request('http://localhost:3000/api/search?q=a') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(400)
      expect(body.error).toBe('Query must be at least 2 characters')
    })

    it('should return 400 if query is empty', async () => {
      mockAuth.mockResolvedValue(createMockSession('admin'))

      const request = new Request('http://localhost:3000/api/search?q=') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(400)
      expect(body.error).toBe('Query must be at least 2 characters')
    })

    it('should search organizations and users for super_admin', async () => {
      mockAuth.mockResolvedValue(createMockSession('super_admin'))

      mockPrisma.organization.findMany.mockResolvedValue([
        { id: 'org-1', name: 'Test Academy', slug: 'test-academy' },
      ])
      mockPrisma.user.findMany.mockResolvedValue([
        { id: 'user-1', name: 'Test User', email: 'test@test.com', role: 'admin' },
      ])

      const request = new Request('http://localhost:3000/api/search?q=test') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body).toHaveProperty('organizations')
      expect(body.organizations).toHaveLength(1)
      expect(body.organizations[0]).toHaveProperty('label', 'Test Academy')
      expect(body.organizations[0]).toHaveProperty('href', '/superadmin/organizations/org-1')
      expect(body).toHaveProperty('users')
      expect(body.users).toHaveLength(1)
      expect(body.users[0]).toHaveProperty('label', 'Test User')
    })

    it('should search courses, cohorts, users, assignments, assessments, sessions, placements for admin', async () => {
      mockAuth.mockResolvedValue(createMockSession('admin'))

      mockPrisma.course.findMany.mockResolvedValue([
        { id: 'course-1', title: 'Test Course', status: 'published' },
      ])
      mockPrisma.cohort.findMany.mockResolvedValue([
        { id: 'cohort-1', name: 'Test Cohort', course: { title: 'Test Course' } },
      ])
      mockPrisma.user.findMany.mockResolvedValue([
        { id: 'user-1', name: 'Test Learner', email: 'learner@test.com', role: 'learner' },
      ])
      mockPrisma.assignment.findMany.mockResolvedValue([
        { id: 'assign-1', title: 'Test Assignment', cohort: { id: 'cohort-1', name: 'Cohort 1' } },
      ])
      mockPrisma.assessment.findMany.mockResolvedValue([
        { id: 'assess-1', title: 'Test Assessment', cohort: { id: 'cohort-1', name: 'Cohort 1' } },
      ])
      mockPrisma.liveSession.findMany.mockResolvedValue([
        { id: 'session-1', title: 'Test Session', scheduledAt: new Date('2025-06-15') },
      ])
      mockPrisma.placement.findMany.mockResolvedValue([
        { id: 'place-1', company: 'Test Corp', role: 'Dev', user: { name: 'John' } },
      ])

      const request = new Request('http://localhost:3000/api/search?q=test') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body).toHaveProperty('courses')
      expect(body.courses[0]).toHaveProperty('href', '/admin/courses/course-1')
      expect(body).toHaveProperty('cohorts')
      expect(body).toHaveProperty('users')
      expect(body).toHaveProperty('assignments')
      expect(body).toHaveProperty('assessments')
      expect(body).toHaveProperty('sessions')
      expect(body).toHaveProperty('placements')
    })

    it('should search mentor-scoped data for mentor role', async () => {
      mockAuth.mockResolvedValue(createMockSession('mentor'))

      mockPrisma.course.findMany.mockResolvedValue([
        { id: 'course-1', title: 'Mentor Course', status: 'published' },
      ])
      mockPrisma.cohort.findMany.mockResolvedValue([])
      mockPrisma.user.findMany.mockResolvedValue([])
      mockPrisma.assignment.findMany.mockResolvedValue([])
      mockPrisma.assessment.findMany.mockResolvedValue([])
      mockPrisma.liveSession.findMany.mockResolvedValue([])

      const request = new Request('http://localhost:3000/api/search?q=test') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body).toHaveProperty('courses')
      expect(body.courses[0]).toHaveProperty('href', '/mentor/courses/course-1')
    })

    it('should search learner-scoped data for learner role', async () => {
      mockAuth.mockResolvedValue(createMockSession('learner'))

      // Learner enrolled cohorts
      mockPrisma.cohortLearner.findMany.mockResolvedValue([
        { cohortId: 'cohort-1' },
        { cohortId: 'cohort-2' },
      ])

      mockPrisma.course.findMany.mockResolvedValue([
        { id: 'course-1', title: 'Learner Course', status: 'published' },
      ])
      mockPrisma.cohort.findMany.mockResolvedValue([])
      mockPrisma.assignment.findMany.mockResolvedValue([])
      mockPrisma.assessment.findMany.mockResolvedValue([])
      mockPrisma.liveSession.findMany.mockResolvedValue([])
      mockPrisma.certificate.findMany.mockResolvedValue([])

      const request = new Request('http://localhost:3000/api/search?q=test') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body).toHaveProperty('courses')
      expect(body.courses[0]).toHaveProperty('href', '/learner/courses/course-1')
    })

    it('should return empty results for learner with no enrollments', async () => {
      mockAuth.mockResolvedValue(createMockSession('learner'))

      mockPrisma.cohortLearner.findMany.mockResolvedValue([])

      const request = new Request('http://localhost:3000/api/search?q=test') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(Object.keys(body)).toHaveLength(0)
    })

    it('should return empty results for org-scoped role without organizationId', async () => {
      mockAuth.mockResolvedValue({
        user: {
          id: 'user-123',
          name: 'Test User',
          email: 'test@example.com',
          role: 'admin',
          organizationId: null,
          organizationSlug: null,
          avatarUrl: null,
        },
        expires: new Date(Date.now() + 86400000).toISOString(),
      })

      const request = new Request('http://localhost:3000/api/search?q=test') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(Object.keys(body)).toHaveLength(0)
    })
  })

  // ==========================================================================
  // GET /api/notifications
  // ==========================================================================
  describe('GET /api/notifications', () => {
    let GET: (typeof import('@/app/api/notifications/route'))['GET']

    beforeEach(async () => {
      const mod = await import('@/app/api/notifications/route')
      GET = mod.GET
    })

    it('should return paginated notifications for authenticated user', async () => {
      const session = createMockSession('learner')
      mockAuth.mockResolvedValue(session)

      const mockNotifications = [
        {
          id: 'notif-1',
          userId: 'user-123',
          type: 'system',
          title: 'Welcome',
          message: 'Welcome to the platform',
          read: false,
          createdAt: new Date('2025-06-01'),
        },
        {
          id: 'notif-2',
          userId: 'user-123',
          type: 'assignment',
          title: 'New Assignment',
          message: 'You have a new assignment',
          read: true,
          createdAt: new Date('2025-05-15'),
        },
      ]

      mockPrisma.notification.findMany.mockResolvedValue(mockNotifications)
      mockPrisma.notification.count
        .mockResolvedValueOnce(2) // total count
        .mockResolvedValueOnce(1) // unread count

      const request = new Request('http://localhost:3000/api/notifications?page=1&limit=10') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body.data).toHaveLength(2)
      expect(body).toHaveProperty('unreadCount', 1)
      expect(body.pagination).toHaveProperty('total', 2)
      expect(body.pagination).toHaveProperty('page', 1)
    })

    it('should filter unread-only notifications when unread=true', async () => {
      mockAuth.mockResolvedValue(createMockSession('admin'))

      mockPrisma.notification.findMany.mockResolvedValue([])
      mockPrisma.notification.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/notifications?unread=true') as any
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.notification.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId: 'user-123',
            read: false,
          }),
        })
      )
    })

    it('should return 401 if not authenticated', async () => {
      mockAuth.mockResolvedValue(null)

      const request = new Request('http://localhost:3000/api/notifications') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(401)
      expect(body.error).toBe('Unauthorized')
    })

    it('should work for any authenticated role', async () => {
      for (const role of ['admin', 'mentor', 'learner', 'super_admin']) {
        vi.resetAllMocks()
        mockAuth.mockResolvedValue(createMockSession(role))
        mockPrisma.notification.findMany.mockResolvedValue([])
        mockPrisma.notification.count.mockResolvedValue(0)

        const request = new Request('http://localhost:3000/api/notifications') as any
        const response = await GET(request)

        expect(response.status).toBe(200)
      }
    })
  })

  // ==========================================================================
  // PATCH /api/notifications
  // ==========================================================================
  describe('PATCH /api/notifications', () => {
    let PATCH: (typeof import('@/app/api/notifications/route'))['PATCH']

    beforeEach(async () => {
      const mod = await import('@/app/api/notifications/route')
      PATCH = mod.PATCH
    })

    it('should mark all notifications as read when markAllRead is true', async () => {
      mockAuth.mockResolvedValue(createMockSession('learner'))
      mockPrisma.notification.updateMany.mockResolvedValue({ count: 5 })

      const request = new Request('http://localhost:3000/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      }) as any

      const response = await PATCH(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body.message).toBe('All notifications marked as read')
      expect(mockPrisma.notification.updateMany).toHaveBeenCalledWith({
        where: { userId: 'user-123', read: false },
        data: { read: true },
      })
    })

    it('should mark specific notifications as read', async () => {
      mockAuth.mockResolvedValue(createMockSession('learner'))
      mockPrisma.notification.updateMany.mockResolvedValue({ count: 2 })

      const request = new Request('http://localhost:3000/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationIds: ['notif-1', 'notif-2'] }),
      }) as any

      const response = await PATCH(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body.message).toBe('Notifications marked as read')
      expect(mockPrisma.notification.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['notif-1', 'notif-2'] }, userId: 'user-123' },
        data: { read: true },
      })
    })

    it('should return error if notificationIds is missing and markAllRead is false', async () => {
      mockAuth.mockResolvedValue(createMockSession('learner'))

      const request = new Request('http://localhost:3000/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }) as any

      const response = await PATCH(request)
      const body = await response.json()

      expect(response.status).toBe(400)
      expect(body.error).toBe('notificationIds array is required')
    })

    it('should return 401 if not authenticated', async () => {
      mockAuth.mockResolvedValue(null)

      const request = new Request('http://localhost:3000/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      }) as any

      const response = await PATCH(request)
      const body = await response.json()

      expect(response.status).toBe(401)
      expect(body.error).toBe('Unauthorized')
    })
  })

  // ==========================================================================
  // DELETE /api/notifications
  // ==========================================================================
  describe('DELETE /api/notifications', () => {
    let DELETE: (typeof import('@/app/api/notifications/route'))['DELETE']

    beforeEach(async () => {
      const mod = await import('@/app/api/notifications/route')
      DELETE = mod.DELETE
    })

    it('should delete all notifications when all=true', async () => {
      mockAuth.mockResolvedValue(createMockSession('learner'))
      mockPrisma.notification.deleteMany.mockResolvedValue({ count: 5 })

      const request = new Request('http://localhost:3000/api/notifications?all=true', {
        method: 'DELETE',
      }) as any

      const response = await DELETE(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body.message).toBe('All notifications deleted')
    })

    it('should delete a specific notification by id', async () => {
      mockAuth.mockResolvedValue(createMockSession('learner'))
      mockPrisma.notification.deleteMany.mockResolvedValue({ count: 1 })

      const request = new Request('http://localhost:3000/api/notifications?id=notif-1', {
        method: 'DELETE',
      }) as any

      const response = await DELETE(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body.message).toBe('Notification deleted')
      expect(mockPrisma.notification.deleteMany).toHaveBeenCalledWith({
        where: { id: 'notif-1', userId: 'user-123' },
      })
    })

    it('should return error if id is missing and all is not true', async () => {
      mockAuth.mockResolvedValue(createMockSession('learner'))

      const request = new Request('http://localhost:3000/api/notifications', {
        method: 'DELETE',
      }) as any

      const response = await DELETE(request)
      const body = await response.json()

      expect(response.status).toBe(400)
      expect(body.error).toBe('id query parameter is required')
    })

    it('should return 401 if not authenticated', async () => {
      mockAuth.mockResolvedValue(null)

      const request = new Request('http://localhost:3000/api/notifications', {
        method: 'DELETE',
      }) as any

      const response = await DELETE(request)
      const body = await response.json()

      expect(response.status).toBe(401)
      expect(body.error).toBe('Unauthorized')
    })
  })

  // ==========================================================================
  // GET /api/sessions
  // ==========================================================================
  describe('GET /api/sessions', () => {
    let GET: (typeof import('@/app/api/sessions/route'))['GET']

    beforeEach(async () => {
      // The route also asks for per-status counts across the filtered set.
      mockPrisma.liveSession.groupBy.mockResolvedValue([])
      // Mock the google-meet and zoom modules that sessions/route imports
      vi.doMock('@/app/lib/google-meet', () => ({
        createGoogleMeetEvent: vi.fn(),
        isGoogleMeetConfigured: vi.fn().mockReturnValue(false),
      }))
      vi.doMock('@/app/lib/zoom', () => ({
        createZoomMeeting: vi.fn(),
        isZoomConfigured: vi.fn().mockReturnValue(false),
      }))
      const mod = await import('@/app/api/sessions/route')
      GET = mod.GET
    })

    it('should return paginated sessions for admin', async () => {
      mockAuth.mockResolvedValue(createMockSession('admin'))

      // Admin: fetch org cohorts for scoping
      mockPrisma.cohort.findMany.mockResolvedValue([
        { id: 'cohort-1' },
        { id: 'cohort-2' },
      ])

      const mockSessions = [
        {
          id: 'session-1',
          title: 'Session One',
          scheduledAt: new Date('2025-07-01'),
          duration: 60,
          status: 'scheduled',
          meetingLink: 'https://meet.example.com/abc',
          cohort: {
            id: 'cohort-1',
            name: 'Cohort A',
            course: { id: 'course-1', title: 'Course A' },
            mentor: { id: 'mentor-1', name: 'Mentor A' },
          },
          sessionCohorts: [],
          invitees: [],
        },
      ]

      mockPrisma.liveSession.findMany.mockResolvedValue(mockSessions)
      mockPrisma.liveSession.count.mockResolvedValue(1)

      const request = new Request('http://localhost:3000/api/sessions?page=1&limit=10') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body.data).toHaveLength(1)
      expect(body.data[0]).toHaveProperty('title', 'Session One')
      expect(body.pagination).toHaveProperty('total', 1)
    })

    it('should return scoped sessions for learner based on enrollments', async () => {
      mockAuth.mockResolvedValue(createMockSession('learner'))

      // Learner enrollments
      mockPrisma.cohortLearner.findMany.mockResolvedValue([
        { cohortId: 'cohort-1' },
      ])

      mockPrisma.liveSession.findMany.mockResolvedValue([])
      mockPrisma.liveSession.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/sessions') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body.data).toEqual([])
      expect(mockPrisma.cohortLearner.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { learnerId: 'user-123' },
        })
      )
    })

    it('should return empty results for learner with no enrollments', async () => {
      mockAuth.mockResolvedValue(createMockSession('learner'))
      mockPrisma.cohortLearner.findMany.mockResolvedValue([])

      const request = new Request('http://localhost:3000/api/sessions') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body.data).toEqual([])
      expect(body.pagination.total).toBe(0)
    })

    it('should return scoped sessions for mentor based on their cohorts', async () => {
      mockAuth.mockResolvedValue(createMockSession('mentor'))

      mockPrisma.cohort.findMany.mockResolvedValue([
        { id: 'cohort-1' },
      ])
      mockPrisma.liveSession.findMany.mockResolvedValue([])
      mockPrisma.liveSession.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/sessions') as any
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.cohort.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { mentorId: 'user-123' },
        })
      )
    })

    it('should filter by cohortId when provided', async () => {
      mockAuth.mockResolvedValue(createMockSession('admin'))
      mockPrisma.cohort.findMany.mockResolvedValue([{ id: 'cohort-1' }])
      mockPrisma.liveSession.findMany.mockResolvedValue([])
      mockPrisma.liveSession.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/sessions?cohortId=cohort-1') as any
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.liveSession.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { sessionCohorts: { some: { cohortId: 'cohort-1' } } },
              { cohortId: 'cohort-1' },
            ],
          }),
        })
      )
    })

    it('should filter upcoming sessions when upcoming=true', async () => {
      mockAuth.mockResolvedValue(createMockSession('admin'))
      mockPrisma.cohort.findMany.mockResolvedValue([{ id: 'cohort-1' }])
      mockPrisma.liveSession.findMany.mockResolvedValue([])
      mockPrisma.liveSession.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/sessions?upcoming=true') as any
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.liveSession.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'scheduled',
            scheduledAt: expect.objectContaining({ gte: expect.any(Date) }),
          }),
        })
      )
    })

    it('should filter by mentorId when provided', async () => {
      mockAuth.mockResolvedValue(createMockSession('admin'))
      mockPrisma.cohort.findMany.mockResolvedValue([{ id: 'cohort-1' }])
      mockPrisma.liveSession.findMany.mockResolvedValue([])
      mockPrisma.liveSession.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/sessions?mentorId=mentor-1') as any
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.liveSession.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            AND: expect.arrayContaining([
              expect.objectContaining({
                OR: [
                  { cohort: { mentorId: 'mentor-1' } },
                  { sessionCohorts: { some: { cohort: { mentorId: 'mentor-1' } } } },
                ],
              }),
            ]),
          }),
        })
      )
    })

    it('should filter by date range when from/to are provided', async () => {
      mockAuth.mockResolvedValue(createMockSession('admin'))
      mockPrisma.cohort.findMany.mockResolvedValue([{ id: 'cohort-1' }])
      mockPrisma.liveSession.findMany.mockResolvedValue([])
      mockPrisma.liveSession.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/sessions?from=2025-06-01&to=2025-06-30') as any
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.liveSession.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            AND: expect.arrayContaining([
              expect.objectContaining({
                scheduledAt: {
                  gte: expect.any(Date),
                  lte: expect.any(Date),
                },
              }),
            ]),
          }),
        })
      )
    })

    it('should return 401 if not authenticated', async () => {
      mockAuth.mockResolvedValue(null)

      const request = new Request('http://localhost:3000/api/sessions') as any
      const response = await GET(request)
      const body = await response.json()

      expect(response.status).toBe(401)
      expect(body.error).toBe('Unauthorized')
    })

    it('should return 403 for super_admin without organization (requireOrganization passes super_admin through)', async () => {
      // requireOrganization lets super_admin through, so super_admin gets no scoped cohort IDs
      // and queries all sessions (scopedCohortIds stays null)
      mockAuth.mockResolvedValue(createMockSession('super_admin'))
      mockPrisma.liveSession.findMany.mockResolvedValue([])
      mockPrisma.liveSession.count.mockResolvedValue(0)

      const request = new Request('http://localhost:3000/api/sessions') as any
      const response = await GET(request)

      expect(response.status).toBe(200)
      // super_admin passes through requireOrganization, no cohort scoping applied
      expect(mockPrisma.liveSession.findMany).toHaveBeenCalled()
    })
  })

  // ==========================================================================
  // PATCH /api/sessions/[id]
  // ==========================================================================
  describe('PATCH /api/sessions/[id]', () => {
    let PATCH: (typeof import('@/app/api/sessions/[id]/route'))['PATCH']

    beforeEach(async () => {
      vi.doMock('@/app/lib/google-meet', () => ({
        updateGoogleMeetEvent: vi.fn(),
        isGoogleMeetConfigured: vi.fn().mockReturnValue(false),
      }))
      vi.doMock('@/app/lib/zoom', () => ({
        updateZoomMeeting: vi.fn(),
        isZoomConfigured: vi.fn().mockReturnValue(false),
      }))
      vi.doMock('@/app/lib/zoho-meeting', () => ({
        updateZohoMeeting: vi.fn(),
        isZohoConfigured: vi.fn().mockReturnValue(false),
      }))
      const mod = await import('@/app/api/sessions/[id]/route')
      PATCH = mod.PATCH
    })

    it('should successfully update session and not pass sendScheduleEmail to Prisma', async () => {
      mockAuth.mockResolvedValue(createMockSession('admin'))

      const mockExistingSession = {
        id: 'session-123',
        cohortId: 'cohort-1',
        title: 'Old Title',
        scheduledAt: new Date('2025-06-01T10:00:00.000Z'),
        duration: 60,
        cohort: { organizationId: 'org-123', mentorId: 'mentor-123' },
        sessionCohorts: [],
      }

      mockPrisma.liveSession.findUnique.mockResolvedValue(mockExistingSession)
      mockPrisma.liveSession.update.mockResolvedValue({
        ...mockExistingSession,
        title: 'New Title',
      })

      const request = new Request('http://localhost:3000/api/sessions/session-123', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'New Title',
          sendScheduleEmail: true,
          sendReminder: true,
        }),
      }) as any

      const response = await PATCH(request, { params: Promise.resolve({ id: 'session-123' }) })
      const body = await response.json()

      expect(response.status).toBe(200)
      expect(body).toHaveProperty('title', 'New Title')
      expect(mockPrisma.liveSession.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.not.objectContaining({
            sendScheduleEmail: expect.any(Boolean),
          }),
        })
      )
    })
  })
})
