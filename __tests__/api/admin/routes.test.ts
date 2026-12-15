import { describe, it, expect, vi, beforeEach } from 'vitest'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'
import { createMockSession } from '@/__tests__/setup'

// Import route handlers
import { GET as getCourses, POST as postCourse } from '@/app/api/admin/courses/route'
import { GET as getDashboard } from '@/app/api/admin/dashboard/route'

const mockedAuth = vi.mocked(auth)
const mockedPrisma = vi.mocked(prisma, true)

// Helpers
function adminSession() {
  return createMockSession('admin', {
    name: 'Test Admin',
    email: 'admin@test.com',
  })
}

function makeGetRequest(url: string) {
  return new Request(url)
}

function makePostRequest(url: string, body: unknown) {
  return new Request(url, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

// ─── Test data factories ────────────────────────────────────────────────────

function makeCourse(overrides = {}) {
  return {
    id: 'course-1',
    title: 'Test Course',
    description: 'A test course',
    duration: '12 weeks',
    type: 'live',
    status: 'active',
    thumbnailUrl: null,
    organizationId: 'org-123',
    totalLearners: 25,
    completionRate: 80,
    avgRating: 4.5,
    createdAt: new Date('2026-01-01'),
    _count: { cohorts: 2, modules: 3, placements: 1 },
    ...overrides,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/courses
// ─────────────────────────────────────────────────────────────────────────────
describe('GET /api/admin/courses', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns paginated courses for an admin', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)

    const courses = [makeCourse(), makeCourse({ id: 'course-2', title: 'Course 2' })]
    mockedPrisma.course.findMany.mockResolvedValue(courses as never)
    mockedPrisma.course.count.mockResolvedValue(2 as never)

    const request = makeGetRequest('http://localhost:3000/api/admin/courses?page=1&limit=10')
    const response = await getCourses(request)
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.data).toHaveLength(2)
    expect(json.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 2,
      totalPages: 1,
      hasMore: false,
    })
    expect(json.data[0].title).toBe('Test Course')
    expect(json.data[0].moduleCount).toBe(3)
    expect(json.data[0].cohortCount).toBe(2)
    expect(json.data[0].placementsCount).toBe(1)
  })

  it('passes status filter to prisma query', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)
    mockedPrisma.course.findMany.mockResolvedValue([] as never)
    mockedPrisma.course.count.mockResolvedValue(0 as never)

    const request = makeGetRequest('http://localhost:3000/api/admin/courses?status=draft')
    await getCourses(request)

    const findManyCall = mockedPrisma.course.findMany.mock.calls[0][0] as {
      where: { status?: string }
    }
    expect(findManyCall.where.status).toBe('draft')
  })

  it('passes type filter to prisma query', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)
    mockedPrisma.course.findMany.mockResolvedValue([] as never)
    mockedPrisma.course.count.mockResolvedValue(0 as never)

    const request = makeGetRequest('http://localhost:3000/api/admin/courses?type=hybrid')
    await getCourses(request)

    const findManyCall = mockedPrisma.course.findMany.mock.calls[0][0] as {
      where: { type?: string }
    }
    expect(findManyCall.where.type).toBe('hybrid')
  })

  it('passes search filter to prisma query', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)
    mockedPrisma.course.findMany.mockResolvedValue([] as never)
    mockedPrisma.course.count.mockResolvedValue(0 as never)

    const request = makeGetRequest('http://localhost:3000/api/admin/courses?search=javascript')
    await getCourses(request)

    const findManyCall = mockedPrisma.course.findMany.mock.calls[0][0] as {
      where: { OR?: Array<{ title?: unknown; description?: unknown }> }
    }
    expect(findManyCall.where.OR).toBeDefined()
    expect(findManyCall.where.OR).toHaveLength(2)
  })

  it('handles pagination with page and limit params', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)
    mockedPrisma.course.findMany.mockResolvedValue([] as never)
    mockedPrisma.course.count.mockResolvedValue(50 as never)

    const request = makeGetRequest('http://localhost:3000/api/admin/courses?page=3&limit=5')
    const response = await getCourses(request)
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.pagination).toEqual({
      page: 3,
      limit: 5,
      total: 50,
      totalPages: 10,
      hasMore: true,
    })

    const findManyCall = mockedPrisma.course.findMany.mock.calls[0][0] as {
      skip: number
      take: number
    }
    expect(findManyCall.skip).toBe(10) // (3 - 1) * 5
    expect(findManyCall.take).toBe(5)
  })

  it('defaults to page 1 and limit 10 when not provided', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)
    mockedPrisma.course.findMany.mockResolvedValue([] as never)
    mockedPrisma.course.count.mockResolvedValue(0 as never)

    const request = makeGetRequest('http://localhost:3000/api/admin/courses')
    const response = await getCourses(request)
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.pagination.page).toBe(1)
    expect(json.pagination.limit).toBe(10)
  })

  it('returns 401 when not authenticated', async () => {
    mockedAuth.mockResolvedValue(null as never)

    const request = makeGetRequest('http://localhost:3000/api/admin/courses')
    const response = await getCourses(request)
    const json = await response.json()

    expect(response.status).toBe(401)
    expect(json.error).toBe('Unauthorized')
  })

  it('returns 403 when user is not an admin', async () => {
    mockedAuth.mockResolvedValue(createMockSession('learner') as never)

    const request = makeGetRequest('http://localhost:3000/api/admin/courses')
    const response = await getCourses(request)
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toBe('Forbidden')
  })

  it('returns 403 when user has no organization', async () => {
    const session = createMockSession('admin', { organizationId: null })
    mockedAuth.mockResolvedValue(session as never)

    const request = makeGetRequest('http://localhost:3000/api/admin/courses')
    const response = await getCourses(request)
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toBe('User not associated with an organization')
  })

  it('returns empty data array when no courses exist', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)
    mockedPrisma.course.findMany.mockResolvedValue([] as never)
    mockedPrisma.course.count.mockResolvedValue(0 as never)

    const request = makeGetRequest('http://localhost:3000/api/admin/courses')
    const response = await getCourses(request)
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.data).toEqual([])
    expect(json.pagination.total).toBe(0)
  })

  it('scopes query by organizationId', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)
    mockedPrisma.course.findMany.mockResolvedValue([] as never)
    mockedPrisma.course.count.mockResolvedValue(0 as never)

    const request = makeGetRequest('http://localhost:3000/api/admin/courses')
    await getCourses(request)

    const findManyCall = mockedPrisma.course.findMany.mock.calls[0][0] as {
      where: { organizationId: string }
    }
    expect(findManyCall.where.organizationId).toBe('org-123')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/admin/courses
// ─────────────────────────────────────────────────────────────────────────────
describe('POST /api/admin/courses', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates a course successfully', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)

    const createdCourse = {
      id: 'new-course-1',
      title: 'New Course',
      description: 'Course description',
      duration: '8 weeks',
      type: 'live',
      status: 'draft',
      thumbnailUrl: null,
      organizationId: 'org-123',
      modules: [],
      createdAt: new Date(),
    }

    mockedPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        course: { create: vi.fn().mockResolvedValue({ id: 'new-course-1' }) },
        module: { createMany: vi.fn().mockResolvedValue({ count: 0 }) },
      }
      return fn(tx)
    })
    mockedPrisma.course.findUnique.mockResolvedValue(createdCourse as never)

    const request = makePostRequest('http://localhost:3000/api/admin/courses', {
      title: 'New Course',
      description: 'Course description',
      duration: '8 weeks',
      type: 'live',
    })
    const response = await postCourse(request)
    const json = await response.json()

    expect(response.status).toBe(201)
    expect(json.id).toBe('new-course-1')
    expect(json.title).toBe('New Course')
  })

  it('creates a course with modules', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)

    const modules = [
      { title: 'Module 1', description: 'First module' },
      { title: 'Module 2', description: 'Second module' },
    ]

    const createdCourse = {
      id: 'new-course-2',
      title: 'Course With Modules',
      description: null,
      duration: '12 weeks',
      type: 'live',
      status: 'draft',
      organizationId: 'org-123',
      modules: [
        { id: 'mod-1', title: 'Module 1', description: 'First module', order: 1 },
        { id: 'mod-2', title: 'Module 2', description: 'Second module', order: 2 },
      ],
      createdAt: new Date(),
    }

    const mockCreateMany = vi.fn().mockResolvedValue({ count: 2 })
    mockedPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        course: { create: vi.fn().mockResolvedValue({ id: 'new-course-2' }) },
        module: { createMany: mockCreateMany },
      }
      return fn(tx)
    })
    mockedPrisma.course.findUnique.mockResolvedValue(createdCourse as never)

    const request = makePostRequest('http://localhost:3000/api/admin/courses', {
      title: 'Course With Modules',
      modules,
    })
    const response = await postCourse(request)
    const json = await response.json()

    expect(response.status).toBe(201)
    expect(json.modules).toHaveLength(2)
    expect(json.modules[0].title).toBe('Module 1')
  })

  it('returns 400 when title is missing', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)

    const request = makePostRequest('http://localhost:3000/api/admin/courses', {
      description: 'No title provided',
    })
    const response = await postCourse(request)
    const json = await response.json()

    expect(response.status).toBe(400)
    expect(json.error).toBe('Title is required')
  })

  it('returns 401 when not authenticated', async () => {
    mockedAuth.mockResolvedValue(null as never)

    const request = makePostRequest('http://localhost:3000/api/admin/courses', {
      title: 'Test',
    })
    const response = await postCourse(request)
    const json = await response.json()

    expect(response.status).toBe(401)
    expect(json.error).toBe('Unauthorized')
  })

  it('returns 403 when user is not an admin', async () => {
    mockedAuth.mockResolvedValue(createMockSession('mentor') as never)

    const request = makePostRequest('http://localhost:3000/api/admin/courses', {
      title: 'Test',
    })
    const response = await postCourse(request)
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toBe('Forbidden')
  })

  it('returns 403 when user has no organization', async () => {
    const session = createMockSession('admin', { organizationId: null })
    mockedAuth.mockResolvedValue(session as never)

    const request = makePostRequest('http://localhost:3000/api/admin/courses', {
      title: 'Test',
    })
    const response = await postCourse(request)
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toBe('User not associated with an organization')
  })

  it('returns 500 when course creation fails (findUnique returns null)', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)

    mockedPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        course: { create: vi.fn().mockResolvedValue({ id: 'ghost-course' }) },
        module: { createMany: vi.fn() },
      }
      return fn(tx)
    })
    mockedPrisma.course.findUnique.mockResolvedValue(null as never)

    const request = makePostRequest('http://localhost:3000/api/admin/courses', {
      title: 'Ghost Course',
    })
    const response = await postCourse(request)
    const json = await response.json()

    expect(response.status).toBe(500)
    expect(json.error).toBe('Failed to create course')
  })

  it('applies default values for optional fields', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)

    let capturedCreateData: Record<string, unknown> = {}
    mockedPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        course: {
          create: vi.fn().mockImplementation(({ data }) => {
            capturedCreateData = data
            return { id: 'new-course-3' }
          }),
        },
        module: { createMany: vi.fn() },
      }
      return fn(tx)
    })
    mockedPrisma.course.findUnique.mockResolvedValue({
      id: 'new-course-3',
      title: 'Minimal Course',
      description: null,
      duration: '12 weeks',
      type: 'live',
      status: 'draft',
      organizationId: 'org-123',
      modules: [],
      createdAt: new Date(),
    } as never)

    const request = makePostRequest('http://localhost:3000/api/admin/courses', {
      title: 'Minimal Course',
    })
    await postCourse(request)

    expect(capturedCreateData.duration).toBe('12 weeks')
    expect(capturedCreateData.type).toBe('live')
    expect(capturedCreateData.status).toBe('draft')
    expect(capturedCreateData.description).toBeNull()
    expect(capturedCreateData.thumbnailUrl).toBeNull()
    expect(capturedCreateData.moduleCount).toBe(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/dashboard
// ─────────────────────────────────────────────────────────────────────────────
describe('GET /api/admin/dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function setupDashboardMocks() {
    mockedPrisma.user.findUnique.mockResolvedValue({
      onboardingCompleted: true,
    } as never)

    mockedPrisma.user.findMany.mockResolvedValue([
      { id: 'u1', name: 'Admin', email: 'admin@test.com', role: 'admin', status: 'active', avatarUrl: null, createdAt: new Date('2026-01-01'), lastLogin: new Date('2026-03-01') },
      { id: 'u2', name: 'Mentor 1', email: 'mentor@test.com', role: 'mentor', status: 'active', avatarUrl: null, createdAt: new Date('2026-01-02'), lastLogin: null },
      { id: 'u3', name: 'Learner 1', email: 'learner@test.com', role: 'learner', status: 'active', avatarUrl: null, createdAt: new Date('2026-01-03'), lastLogin: null },
      { id: 'u4', name: 'Learner 2', email: 'learner2@test.com', role: 'learner', status: 'active', avatarUrl: null, createdAt: new Date('2026-01-04'), lastLogin: null },
    ] as never)

    mockedPrisma.course.findMany.mockResolvedValue([
      {
        id: 'c1',
        title: 'Course 1',
        description: 'Desc',
        duration: '8 weeks',
        type: 'live',
        status: 'active',
        assignmentCount: 5,
        activeCohorts: 1,
        totalLearners: 10,
        createdAt: new Date('2026-01-01'),
        _count: { modules: 4, cohorts: 2 },
        cohorts: [{ _count: { learners: 5 } }],
      },
    ] as never)

    mockedPrisma.cohort.findMany.mockResolvedValue([
      {
        id: 'ch1',
        name: 'Cohort A',
        courseId: 'c1',
        course: { id: 'c1', title: 'Course 1' },
        mentorId: 'u2',
        mentor: { id: 'u2', name: 'Mentor 1' },
        startDate: new Date('2026-02-01'),
        endDate: new Date('2026-06-01'),
        status: 'active',
        avgProgress: 60,
        attendanceRate: 85,
        _count: { learners: 10 },
      },
    ] as never)

    mockedPrisma.feedback.findMany.mockResolvedValue([
      {
        id: 'f1',
        userId: 'u3',
        user: { id: 'u3', name: 'Learner 1' },
        type: 'course',
        targetId: 'c1',
        rating: 4,
        npsScore: 8,
        comment: 'Great course',
        createdAt: new Date('2026-03-01'),
      },
    ] as never)

    mockedPrisma.placement.findMany.mockResolvedValue([
      {
        id: 'p1',
        userId: 'u3',
        user: { id: 'u3', name: 'Learner 1' },
        courseId: 'c1',
        course: { id: 'c1', title: 'Course 1' },
        cohortName: 'Cohort A',
        company: 'TechCorp',
        role: 'SDE',
        ctc: '1200000',
        placementDate: new Date('2026-03-15'),
      },
    ] as never)

    // BT-256 Item 2: dashboard now invokes the analytics util, which
    // queries liveSession + cohortLearner for attendance. Default both
    // to empty so tests focusing on overview/cohort/placement metrics
    // don't blow up on the analytics path. Detailed analytics math has
    // its own coverage in __tests__/lib/analytics.test.ts.
    mockedPrisma.liveSession.findMany.mockResolvedValue([] as never)
    mockedPrisma.cohortLearner.findMany.mockResolvedValue([] as never)
  }

  it('returns full dashboard data for an admin', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)
    setupDashboardMocks()

    const response = await getDashboard()
    const json = await response.json()

    expect(response.status).toBe(200)

    // User info
    expect(json.user.id).toBe('user-123')
    expect(json.user.role).toBe('admin')
    expect(json.user.onboardingCompleted).toBe(true)

    // Users list
    expect(json.users).toHaveLength(4)

    // Courses
    expect(json.courses).toHaveLength(1)
    expect(json.courses[0].title).toBe('Course 1')
    expect(json.courses[0].moduleCount).toBe(4)

    // Cohorts
    expect(json.cohorts).toHaveLength(1)
    expect(json.cohorts[0].name).toBe('Cohort A')
    expect(json.cohorts[0].courseName).toBe('Course 1')
    expect(json.cohorts[0].mentorName).toBe('Mentor 1')
    expect(json.cohorts[0].learnerCount).toBe(10)

    // Feedback
    expect(json.feedback).toHaveLength(1)
    expect(json.feedback[0].rating).toBe(4)

    // Placements
    expect(json.placements).toHaveLength(1)
    expect(json.placements[0].company).toBe('TechCorp')

    // Reports overview
    expect(json.reports.overview.totalUsers).toBe(4)
    expect(json.reports.overview.totalLearners).toBe(2)
    expect(json.reports.overview.totalMentors).toBe(1)
    expect(json.reports.overview.totalAdmins).toBe(1)
    expect(json.reports.overview.activeCourses).toBe(1)
    expect(json.reports.overview.activeCohorts).toBe(1)
    expect(json.reports.overview.totalPlacements).toBe(1)
  })

  it('returns correct completion metrics', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)
    setupDashboardMocks()

    const response = await getDashboard()
    const json = await response.json()

    expect(json.reports.completionMetrics.averageCompletionRate).toBe(60)
    // averageAttendance / averageNps / averageCsat are now driven by the
    // shared analytics util (BT-256 Item 2). With this test's fixtures —
    // no LiveSession rows and only a course-type feedback row — all three
    // are expected to be 0. Detailed math is verified in
    // __tests__/lib/analytics.test.ts.
    expect(json.reports.completionMetrics.averageAttendance).toBe(0)
    expect(json.reports.completionMetrics.averageNps).toBe(0)
    expect(json.reports.completionMetrics.averageCsat).toBe(0)
  })

  it('returns 401 when not authenticated', async () => {
    mockedAuth.mockResolvedValue(null as never)

    const response = await getDashboard()
    const json = await response.json()

    expect(response.status).toBe(401)
    expect(json.error).toBe('Unauthorized')
  })

  it('returns 403 when user is a learner', async () => {
    mockedAuth.mockResolvedValue(createMockSession('learner') as never)

    const response = await getDashboard()
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toBe('Forbidden')
  })

  it('returns 403 when user is a mentor', async () => {
    mockedAuth.mockResolvedValue(createMockSession('mentor') as never)

    const response = await getDashboard()
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toBe('Forbidden')
  })

  it('handles empty data gracefully', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)

    mockedPrisma.user.findUnique.mockResolvedValue({ onboardingCompleted: false } as never)
    mockedPrisma.user.findMany.mockResolvedValue([] as never)
    mockedPrisma.course.findMany.mockResolvedValue([] as never)
    mockedPrisma.cohort.findMany.mockResolvedValue([] as never)
    mockedPrisma.feedback.findMany.mockResolvedValue([] as never)
    mockedPrisma.placement.findMany.mockResolvedValue([] as never)

    const response = await getDashboard()
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.users).toEqual([])
    expect(json.courses).toEqual([])
    expect(json.cohorts).toEqual([])
    expect(json.feedback).toEqual([])
    expect(json.placements).toEqual([])
    expect(json.reports.overview.totalUsers).toBe(0)
    expect(json.reports.completionMetrics.averageCompletionRate).toBe(0)
    expect(json.reports.completionMetrics.averageAttendance).toBe(0)
    expect(json.reports.completionMetrics.averageNps).toBe(0)
    expect(json.reports.completionMetrics.averageCsat).toBe(0)
    expect(json.user.onboardingCompleted).toBe(false)
  })

  it('scopes all queries by organizationId', async () => {
    mockedAuth.mockResolvedValue(adminSession() as never)
    setupDashboardMocks()

    await getDashboard()

    // Users query should be scoped
    const usersFindMany = mockedPrisma.user.findMany.mock.calls[0][0] as {
      where: { organizationId: string }
    }
    expect(usersFindMany.where.organizationId).toBe('org-123')

    // Courses query should be scoped
    const coursesFindMany = mockedPrisma.course.findMany.mock.calls[0][0] as {
      where: { organizationId: string }
    }
    expect(coursesFindMany.where.organizationId).toBe('org-123')

    // Cohorts query should be scoped
    const cohortsFindMany = mockedPrisma.cohort.findMany.mock.calls[0][0] as {
      where: { organizationId: string }
    }
    expect(cohortsFindMany.where.organizationId).toBe('org-123')
  })

  it('returns 400 for super_admin without organization context', async () => {
    mockedAuth.mockResolvedValue(createMockSession('super_admin') as never)

    const response = await getDashboard()
    const json = await response.json()

    // Dashboard route requires organizationId even for super_admin
    expect(response.status).toBe(400)
    expect(json.error).toBe('Organization context required')
  })
})
