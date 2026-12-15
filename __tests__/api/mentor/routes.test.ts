import { describe, it, expect, beforeEach, vi } from 'vitest'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'
import { logAudit } from '@/app/lib/audit'
import { notifyCohortLearners } from '@/app/lib/notifications'

// Type the mocks
const mockAuth = vi.mocked(auth)
const mockPrisma = vi.mocked(prisma)

// Mentor session fixture
const mentorSession = {
  user: {
    id: 'mentor-123',
    name: 'Test Mentor',
    email: 'mentor@test.com',
    role: 'mentor' as const,
    organizationId: 'org-123',
    organizationSlug: 'test-org',
    avatarUrl: null,
  },
  expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
}

// Admin session fixture (wrong role for some tests)
const adminSession = {
  user: {
    id: 'admin-456',
    name: 'Test Admin',
    email: 'admin@test.com',
    role: 'admin' as const,
    organizationId: 'org-123',
    organizationSlug: 'test-org',
    avatarUrl: null,
  },
  expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
}

// Learner session fixture (forbidden role)
const learnerSession = {
  user: {
    id: 'learner-789',
    name: 'Test Learner',
    email: 'learner@test.com',
    role: 'learner' as const,
    organizationId: 'org-123',
    organizationSlug: 'test-org',
    avatarUrl: null,
  },
  expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
}

beforeEach(() => {
  vi.resetAllMocks()
})

// ─────────────────────────────────────────────────────────────
// GET /api/mentor/dashboard
// ─────────────────────────────────────────────────────────────
describe('GET /api/mentor/dashboard', () => {
  async function callDashboard() {
    // Dynamic import so mocks are in place before module resolution
    const { GET } = await import('@/app/api/mentor/dashboard/route')
    return GET()
  }

  it('returns mentor dashboard data successfully', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    const now = new Date()
    const pastDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

    // Mock cohort.findMany with full nested data
    mockPrisma.cohort.findMany.mockResolvedValue([
      {
        id: 'cohort-1',
        name: 'Cohort Alpha',
        status: 'active',
        startDate: pastDate,
        endDate: futureDate,
        avgProgress: 65,
        attendanceRate: 80,
        course: { id: 'course-1', title: 'Web Development' },
        _count: { learners: 5, assignments: 2, assessments: 1, liveSessions: 3 },
        learners: [
          {
            learner: { id: 'l-1', name: 'Learner One', email: 'l1@test.com', avatarUrl: null },
            progress: 70,
            status: 'on_track',
          },
        ],
        assignments: [
          {
            id: 'assign-1',
            title: 'Assignment 1',
            dueDate: pastDate,
            submissionType: 'file',
            submissions: [
              {
                id: 'sub-1',
                learnerId: 'l-1',
                learner: { id: 'l-1', name: 'Learner One', avatarUrl: null },
                submittedAt: pastDate,
                status: 'pending_review',
                content: 'http://example.com/file.pdf',
                fileUrl: null,
                score: null,
                feedback: null,
              },
            ],
          },
        ],
        liveSessions: [
          {
            id: 'session-1',
            title: 'Live Session 1',
            description: 'Intro session',
            scheduledAt: futureDate,
            duration: 60,
            meetingLink: 'https://meet.example.com/123',
            status: 'scheduled',
            attendeeCount: 5,
          },
        ],
        announcements: [
          {
            id: 'ann-1',
            title: 'Welcome',
            content: 'Welcome to the cohort!',
            createdAt: pastDate,
          },
        ],
      },
    ] as any)

    // Mock cohortLearner.count for at-risk and total
    mockPrisma.cohortLearner.count
      .mockResolvedValueOnce(1) // at-risk count
      .mockResolvedValueOnce(5) // total learners count

    const response = await callDashboard()
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.user.id).toBe('mentor-123')
    expect(json.user.role).toBe('mentor')
    expect(json.stats.totalCohorts).toBe(1)
    expect(json.stats.activeCohorts).toBe(1)
    expect(json.stats.totalLearners).toBe(5)
    expect(json.stats.atRiskLearners).toBe(1)
    expect(json.stats.pendingSubmissions).toBe(1)
    expect(json.cohorts).toHaveLength(1)
    expect(json.cohorts[0].name).toBe('Cohort Alpha')
    expect(json.cohorts[0].courseName).toBe('Web Development')
    expect(json.learners).toHaveLength(1)
    expect(json.sessions).toHaveLength(1)
    expect(json.submissions).toHaveLength(1)
    expect(json.announcements).toHaveLength(1)
    expect(json.upcomingSessions).toHaveLength(1)
  })

  it('returns empty dashboard when mentor has no cohorts', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    mockPrisma.cohort.findMany.mockResolvedValue([])
    mockPrisma.cohortLearner.count
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)

    const response = await callDashboard()
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.stats.totalCohorts).toBe(0)
    expect(json.stats.activeCohorts).toBe(0)
    expect(json.stats.totalLearners).toBe(0)
    expect(json.stats.atRiskLearners).toBe(0)
    expect(json.stats.pendingSubmissions).toBe(0)
    expect(json.cohorts).toEqual([])
    expect(json.learners).toEqual([])
    expect(json.sessions).toEqual([])
    expect(json.submissions).toEqual([])
    expect(json.announcements).toEqual([])
    expect(json.upcomingSessions).toEqual([])
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null as any)

    const response = await callDashboard()
    const json = await response.json()

    expect(response.status).toBe(401)
    expect(json.error).toBe('Unauthorized')
  })

  it('returns 403 when user has learner role', async () => {
    mockAuth.mockResolvedValue(learnerSession as any)

    const response = await callDashboard()
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toBe('Forbidden')
  })
})

// ─────────────────────────────────────────────────────────────
// GET /api/mentor/cohorts
// ─────────────────────────────────────────────────────────────
describe('GET /api/mentor/cohorts', () => {
  async function callCohorts(queryString = '') {
    const { GET } = await import('@/app/api/mentor/cohorts/route')
    return GET(new Request(`http://localhost:3000/api/mentor/cohorts${queryString}`))
  }

  it('returns paginated cohorts for authenticated mentor', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    const mockCohorts = [
      {
        id: 'cohort-1',
        name: 'Cohort Alpha',
        status: 'active',
        startDate: new Date('2026-01-01'),
        endDate: new Date('2026-06-01'),
        avgProgress: 50,
        avgScore: 75,
        attendanceRate: 85,
        course: { id: 'course-1', title: 'Web Dev', thumbnailUrl: null },
        _count: { learners: 10, assignments: 5, liveSessions: 8 },
      },
      {
        id: 'cohort-2',
        name: 'Cohort Beta',
        status: 'completed',
        startDate: new Date('2025-06-01'),
        endDate: new Date('2025-12-01'),
        avgProgress: 100,
        avgScore: 88,
        attendanceRate: 92,
        course: { id: 'course-2', title: 'Data Science', thumbnailUrl: 'http://img.example.com/ds.png' },
        _count: { learners: 8, assignments: 4, liveSessions: 6 },
      },
    ]

    mockPrisma.cohort.findMany.mockResolvedValue(mockCohorts as any)
    mockPrisma.cohort.count.mockResolvedValue(2)

    const response = await callCohorts()
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.data).toHaveLength(2)
    expect(json.pagination.total).toBe(2)
    expect(json.pagination.page).toBe(1)
    expect(json.pagination.limit).toBe(10)
    expect(json.data[0].id).toBe('cohort-1')
    expect(json.data[0].name).toBe('Cohort Alpha')
    expect(json.data[0].course.title).toBe('Web Dev')
    expect(json.data[0].learnerCount).toBe(10)
    expect(json.data[0].assignmentCount).toBe(5)
    expect(json.data[0].sessionCount).toBe(8)
    expect(json.data[1].id).toBe('cohort-2')
  })

  it('filters cohorts by status query param', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    mockPrisma.cohort.findMany.mockResolvedValue([])
    mockPrisma.cohort.count.mockResolvedValue(0)

    await callCohorts('?status=active')

    // Verify the where clause passed to findMany includes status
    expect(mockPrisma.cohort.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { mentorId: 'mentor-123', status: 'active' },
      })
    )
    expect(mockPrisma.cohort.count).toHaveBeenCalledWith({
      where: { mentorId: 'mentor-123', status: 'active' },
    })
  })

  it('applies pagination params', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    mockPrisma.cohort.findMany.mockResolvedValue([])
    mockPrisma.cohort.count.mockResolvedValue(25)

    const response = await callCohorts('?page=3&limit=5')
    const json = await response.json()

    expect(mockPrisma.cohort.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10, // (3-1) * 5
        take: 5,
      })
    )
    expect(json.pagination.page).toBe(3)
    expect(json.pagination.limit).toBe(5)
    expect(json.pagination.total).toBe(25)
    expect(json.pagination.totalPages).toBe(5)
    expect(json.pagination.hasMore).toBe(true)
  })

  it('returns empty data when mentor has no cohorts', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    mockPrisma.cohort.findMany.mockResolvedValue([])
    mockPrisma.cohort.count.mockResolvedValue(0)

    const response = await callCohorts()
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.data).toEqual([])
    expect(json.pagination.total).toBe(0)
    expect(json.pagination.hasMore).toBe(false)
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null as any)

    const response = await callCohorts()
    const json = await response.json()

    expect(response.status).toBe(401)
    expect(json.error).toBe('Unauthorized')
  })

  it('returns 403 when user has learner role', async () => {
    mockAuth.mockResolvedValue(learnerSession as any)

    const response = await callCohorts()
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toBe('Forbidden')
  })
})

// ─────────────────────────────────────────────────────────────
// GET /api/mentor/assignments
// ─────────────────────────────────────────────────────────────
describe('GET /api/mentor/assignments', () => {
  async function callAssignmentsGET(queryString = '') {
    const { GET } = await import('@/app/api/mentor/assignments/route')
    return GET(new Request(`http://localhost:3000/api/mentor/assignments${queryString}`))
  }

  it('returns paginated assignments for mentor cohorts', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    const pastDue = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
    const futureDue = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

    // Mock mentor's cohorts
    mockPrisma.cohort.findMany.mockResolvedValue([
      { id: 'cohort-1' },
      { id: 'cohort-2' },
    ] as any)

    // Mock assignments query
    const mockAssignments = [
      {
        id: 'assign-1',
        title: 'Assignment 1',
        description: 'First assignment',
        dueDate: pastDue,
        maxScore: 100,
        submissionType: 'file',
        cohort: { id: 'cohort-1', name: 'Cohort Alpha' },
        _count: { submissions: 3 },
      },
      {
        id: 'assign-2',
        title: 'Assignment 2',
        description: 'Second assignment',
        dueDate: futureDue,
        maxScore: 50,
        submissionType: 'link',
        cohort: { id: 'cohort-2', name: 'Cohort Beta' },
        _count: { submissions: 0 },
      },
    ]

    mockPrisma.assignment.findMany.mockResolvedValue(mockAssignments as any)
    mockPrisma.assignment.count.mockResolvedValue(2)

    // Mock submission counts for each assignment
    // assign-1: pendingCount=1, lateCount=1
    // assign-2: pendingCount=0, lateCount=0
    mockPrisma.submission.count
      .mockResolvedValueOnce(1)  // assign-1 pending
      .mockResolvedValueOnce(1)  // assign-1 late
      .mockResolvedValueOnce(0)  // assign-2 pending
      .mockResolvedValueOnce(0)  // assign-2 late

    const response = await callAssignmentsGET()
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.data).toHaveLength(2)
    expect(json.pagination.total).toBe(2)

    // First assignment
    expect(json.data[0].id).toBe('assign-1')
    expect(json.data[0].submissionsCount).toBe(3)
    expect(json.data[0].pendingCount).toBe(1)
    expect(json.data[0].gradedCount).toBe(2) // 3 total - 1 pending
    expect(json.data[0].lateCount).toBe(1)
    expect(json.data[0].isPastDue).toBe(true)

    // Second assignment
    expect(json.data[1].id).toBe('assign-2')
    expect(json.data[1].submissionsCount).toBe(0)
    expect(json.data[1].pendingCount).toBe(0)
    expect(json.data[1].isPastDue).toBe(false)
  })

  it('filters by cohortId and verifies mentor access', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    // Mentor owns cohort-1 but not cohort-99
    mockPrisma.cohort.findMany.mockResolvedValue([{ id: 'cohort-1' }] as any)

    mockPrisma.assignment.findMany.mockResolvedValue([])
    mockPrisma.assignment.count.mockResolvedValue(0)

    const response = await callAssignmentsGET('?cohortId=cohort-1')
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(mockPrisma.assignment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { cohortId: 'cohort-1' },
      })
    )
  })

  it('returns 403 when cohortId is not assigned to mentor', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    // Mentor only owns cohort-1
    mockPrisma.cohort.findMany.mockResolvedValue([{ id: 'cohort-1' }] as any)

    const response = await callAssignmentsGET('?cohortId=cohort-99')
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toBe('You are not assigned to this cohort')
  })

  it('returns empty assignments when mentor has no cohorts', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    mockPrisma.cohort.findMany.mockResolvedValue([])
    mockPrisma.assignment.findMany.mockResolvedValue([])
    mockPrisma.assignment.count.mockResolvedValue(0)

    const response = await callAssignmentsGET()
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.data).toEqual([])
    expect(json.pagination.total).toBe(0)
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null as any)

    const response = await callAssignmentsGET()
    const json = await response.json()

    expect(response.status).toBe(401)
    expect(json.error).toBe('Unauthorized')
  })

  it('returns 403 when user has learner role', async () => {
    mockAuth.mockResolvedValue(learnerSession as any)

    const response = await callAssignmentsGET()
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toBe('Forbidden')
  })
})

// ─────────────────────────────────────────────────────────────
// POST /api/mentor/assignments
// ─────────────────────────────────────────────────────────────
describe('POST /api/mentor/assignments', () => {
  const validBody = {
    cohortId: 'cohort-1',
    title: 'New Assignment',
    description: 'Build a REST API',
    dueDate: '2026-04-15T23:59:59.000Z',
    maxScore: 100,
    submissionType: 'file',
  }

  async function callAssignmentsPOST(body: Record<string, unknown>) {
    const { POST } = await import('@/app/api/mentor/assignments/route')
    return POST(
      new Request('http://localhost:3000/api/mentor/assignments', {
        method: 'POST',
        body: JSON.stringify(body),
        headers: { 'Content-Type': 'application/json' },
      })
    )
  }

  it('creates an assignment successfully', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    // Cohort belongs to this mentor
    mockPrisma.cohort.findUnique.mockResolvedValue({
      id: 'cohort-1',
      mentorId: 'mentor-123',
      name: 'Cohort Alpha',
      organizationId: 'org-123',
    } as any)

    const createdAssignment = {
      id: 'assign-new',
      cohortId: 'cohort-1',
      title: 'New Assignment',
      description: 'Build a REST API',
      dueDate: new Date('2026-04-15T23:59:59.000Z'),
      maxScore: 100,
      submissionType: 'file',
      createdBy: 'mentor-123',
      moduleId: null,
    }

    mockPrisma.assignment.create.mockResolvedValue(createdAssignment as any)

    const response = await callAssignmentsPOST(validBody)
    const json = await response.json()

    expect(response.status).toBe(201)
    expect(json.id).toBe('assign-new')
    expect(json.title).toBe('New Assignment')

    // Verify assignment.create was called with correct data.
    // `attachmentUrls` defaults to [] (added in BT-246).
    expect(mockPrisma.assignment.create).toHaveBeenCalledWith({
      data: {
        cohortId: 'cohort-1',
        title: 'New Assignment',
        description: 'Build a REST API',
        dueDate: new Date('2026-04-15T23:59:59.000Z'),
        maxScore: 100,
        submissionType: 'file',
        createdBy: 'mentor-123',
        moduleId: null,
        attachmentUrls: [],
      },
    })

    // Verify audit log was called
    expect(logAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'mentor-123',
        organizationId: 'org-123',
        entityId: 'assign-new',
        description: expect.stringContaining('New Assignment'),
      })
    )

    // Verify learners were notified
    expect(notifyCohortLearners).toHaveBeenCalledWith(
      'cohort-1',
      expect.anything(),
      'New Assignment Posted',
      expect.stringContaining('New Assignment'),
      { assignmentId: 'assign-new' }
    )
  })

  it('creates assignment with minimal fields (only required)', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    mockPrisma.cohort.findUnique.mockResolvedValue({
      id: 'cohort-1',
      mentorId: 'mentor-123',
      name: 'Cohort Alpha',
      organizationId: 'org-123',
    } as any)

    mockPrisma.assignment.create.mockResolvedValue({
      id: 'assign-minimal',
      cohortId: 'cohort-1',
      title: 'Quick Task',
      description: null,
      dueDate: new Date('2026-05-01'),
      maxScore: 100,
      submissionType: 'file',
      createdBy: 'mentor-123',
      moduleId: null,
    } as any)

    const response = await callAssignmentsPOST({
      cohortId: 'cohort-1',
      title: 'Quick Task',
      dueDate: '2026-05-01',
    })
    const json = await response.json()

    expect(response.status).toBe(201)
    expect(json.id).toBe('assign-minimal')

    // Defaults applied: maxScore=100, submissionType='file', description=null
    expect(mockPrisma.assignment.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        maxScore: 100,
        submissionType: 'file',
        description: null,
        moduleId: null,
      }),
    })
  })

  it('returns 400 when cohortId is missing', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    const response = await callAssignmentsPOST({
      title: 'No Cohort',
      dueDate: '2026-04-15',
    })
    const json = await response.json()

    expect(response.status).toBe(400)
    expect(json.error).toContain('required')
  })

  it('returns 400 when title is missing', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    const response = await callAssignmentsPOST({
      cohortId: 'cohort-1',
      dueDate: '2026-04-15',
    })
    const json = await response.json()

    expect(response.status).toBe(400)
    expect(json.error).toContain('required')
  })

  it('returns 400 when dueDate is missing', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    const response = await callAssignmentsPOST({
      cohortId: 'cohort-1',
      title: 'No Date',
    })
    const json = await response.json()

    expect(response.status).toBe(400)
    expect(json.error).toContain('required')
  })

  it('returns 404 when cohort does not exist', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    mockPrisma.cohort.findUnique.mockResolvedValue(null)

    const response = await callAssignmentsPOST(validBody)
    const json = await response.json()

    expect(response.status).toBe(404)
    expect(json.error).toBe('Cohort not found')
  })

  it('returns 403 when mentor is not assigned to the cohort', async () => {
    mockAuth.mockResolvedValue(mentorSession as any)

    // Cohort belongs to a different mentor
    mockPrisma.cohort.findUnique.mockResolvedValue({
      id: 'cohort-1',
      mentorId: 'other-mentor-456',
      name: 'Cohort Alpha',
      organizationId: 'org-123',
    } as any)

    const response = await callAssignmentsPOST(validBody)
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toBe('You are not assigned to this cohort')
  })

  it('allows admin to create assignment for any cohort', async () => {
    mockAuth.mockResolvedValue(adminSession as any)

    // Cohort belongs to a different mentor, but admin can override
    mockPrisma.cohort.findUnique.mockResolvedValue({
      id: 'cohort-1',
      mentorId: 'other-mentor-456',
      name: 'Cohort Alpha',
      organizationId: 'org-123',
    } as any)

    mockPrisma.assignment.create.mockResolvedValue({
      id: 'assign-admin',
      cohortId: 'cohort-1',
      title: 'Admin Assignment',
      description: null,
      dueDate: new Date('2026-04-15'),
      maxScore: 100,
      submissionType: 'file',
      createdBy: 'admin-456',
      moduleId: null,
    } as any)

    const response = await callAssignmentsPOST({
      ...validBody,
      title: 'Admin Assignment',
    })
    const json = await response.json()

    expect(response.status).toBe(201)
    expect(json.id).toBe('assign-admin')
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null as any)

    const response = await callAssignmentsPOST(validBody)
    const json = await response.json()

    expect(response.status).toBe(401)
    expect(json.error).toBe('Unauthorized')
  })

  it('returns 403 when user has learner role', async () => {
    mockAuth.mockResolvedValue(learnerSession as any)

    const response = await callAssignmentsPOST(validBody)
    const json = await response.json()

    expect(response.status).toBe(403)
    expect(json.error).toBe('Forbidden')
  })
})
