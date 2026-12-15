import { describe, it, expect, beforeEach, vi } from 'vitest'
import { auth } from '@/app/lib/auth'
import prisma from '@/app/lib/prisma'

// Type the mocked modules
const mockAuth = auth as ReturnType<typeof vi.fn>
const mockPrisma = prisma as unknown as Record<string, Record<string, ReturnType<typeof vi.fn>>>

// Helper: learner session
function learnerSession() {
  return {
    user: {
      id: 'learner-123',
      name: 'Test Learner',
      email: 'learner@test.com',
      role: 'learner',
      organizationId: 'org-123',
      organizationSlug: 'test-org',
      avatarUrl: null,
    },
    expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  }
}

// Helper: admin session (wrong role for learner routes)
function adminSession() {
  return {
    user: {
      id: 'admin-456',
      name: 'Test Admin',
      email: 'admin@test.com',
      role: 'admin',
      organizationId: 'org-123',
      organizationSlug: 'test-org',
      avatarUrl: null,
    },
    expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  }
}

beforeEach(() => {
  vi.resetAllMocks()
})

// ---------------------------------------------------------------------------
// 1. GET /api/learner/dashboard
// ---------------------------------------------------------------------------
describe('GET /api/learner/dashboard', () => {
  let GET: () => Promise<Response>

  beforeEach(async () => {
    const mod = await import('@/app/api/learner/dashboard/route')
    GET = mod.GET
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null)

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.error).toBe('Unauthorized')
  })

  it('returns 404 when user not found in database', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.user.findUnique.mockResolvedValue(null)

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(404)
    expect(body.error).toBe('User not found')
  })

  it('returns empty enrollments when learner has no cohort enrollments', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'learner-123',
      name: 'Test Learner',
      email: 'learner@test.com',
      avatarUrl: null,
    })
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.user.id).toBe('learner-123')
    expect(body.enrollments).toEqual([])
    expect(body.summary).toEqual({
      totalCourses: 0,
      activeCourses: 0,
      completedCourses: 0,
      overallProgress: 0,
    })
  })

  it('returns dashboard data with enrollments for authenticated learner', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'learner-123',
      name: 'Test Learner',
      email: 'learner@test.com',
      avatarUrl: null,
    })

    const now = new Date()
    const futureDate = new Date(now.getTime() + 86400000)
    const pastDate = new Date(now.getTime() - 86400000)

    mockPrisma.cohortLearner.findMany.mockResolvedValue([
      {
        id: 'cl-1',
        cohortId: 'cohort-1',
        learnerId: 'learner-123',
        progress: 50,
        score: 80,
        status: 'active',
        enrolledAt: pastDate,
        completedAt: null,
        cohort: {
          id: 'cohort-1',
          name: 'Cohort A',
          status: 'active',
          courseId: 'course-1',
          startDate: pastDate,
          endDate: futureDate,
          mentor: { id: 'mentor-1', name: 'Mentor A', avatarUrl: null },
          course: {
            id: 'course-1',
            title: 'Course 1',
            description: 'A test course',
            thumbnailUrl: null,
            modules: [
              {
                id: 'mod-1',
                title: 'Module 1',
                order: 1,
                contents: [
                  { id: 'content-1', title: 'Lesson 1', type: 'video', duration: '30' },
                  { id: 'content-2', title: 'Lesson 2', type: 'document', duration: null },
                ],
              },
            ],
          },
          liveSessions: [
            {
              id: 'session-1',
              title: 'Live Session 1',
              scheduledAt: futureDate,
              duration: 60,
              meetingLink: 'https://meet.example.com/1',
              status: 'scheduled',
            },
          ],
          assignments: [
            {
              id: 'assign-1',
              title: 'Assignment 1',
              dueDate: futureDate,
            },
          ],
          assessments: [],
          announcements: [],
        },
      },
    ])

    // Content progress: content-1 completed
    mockPrisma.contentProgress.findMany.mockResolvedValue([
      {
        contentId: 'content-1',
        isCompleted: true,
        content: { module: { courseId: 'course-1' } },
      },
    ])

    // No submissions
    mockPrisma.submission.findMany.mockResolvedValue([])

    // No assessment attempts
    mockPrisma.assessmentAttempt.findMany.mockResolvedValue([])

    // No attendance records
    mockPrisma.attendanceRecord.findMany.mockResolvedValue([])

    // No held sessions — attendance is computed from liveSession.findMany
    mockPrisma.liveSession.findMany.mockResolvedValue([])

    // No certificates
    mockPrisma.certificate.findMany.mockResolvedValue([])

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.user.id).toBe('learner-123')
    expect(body.enrollments).toHaveLength(1)

    // Regression (Bug 2): attendance denominator must count only held
    // (completed) sessions — scheduled/postponed future sessions previously
    // deflated every learner's percentage.
    expect(mockPrisma.liveSession.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: { in: ['completed'] } }),
      })
    )

    const enrollment = body.enrollments[0]
    expect(enrollment.cohort.course.title).toBe('Course 1')
    expect(enrollment.contentProgress.completed).toBe(1)
    expect(enrollment.contentProgress.total).toBe(2)
    expect(enrollment.contentProgress.percentage).toBe(50)
    expect(enrollment.upcomingSession).not.toBeNull()
    expect(enrollment.upcomingSession.title).toBe('Live Session 1')

    expect(body.summary.totalCourses).toBe(1)
    expect(body.summary.activeCourses).toBe(1)
    expect(body.summary.completedCourses).toBe(0)
  })

  // Note: These routes do not check user.role at the handler level.
  // Role enforcement is handled by middleware.ts.
  // An admin session that reaches the handler directly will still be processed.
  it('does not enforce role check at handler level (middleware responsibility)', async () => {
    mockAuth.mockResolvedValue(adminSession())
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'admin-456',
      name: 'Test Admin',
      email: 'admin@test.com',
      avatarUrl: null,
    })
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])

    const res = await GET()
    const body = await res.json()

    // Handler does not return 403 for non-learner roles
    expect(res.status).toBe(200)
    expect(body.enrollments).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. GET /api/learner/courses
// ---------------------------------------------------------------------------
describe('GET /api/learner/courses', () => {
  let GET: () => Promise<Response>

  beforeEach(async () => {
    const mod = await import('@/app/api/learner/courses/route')
    GET = mod.GET
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null)

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.error).toBe('Unauthorized')
  })

  it('returns empty courses when learner has no enrollments', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])
    mockPrisma.contentProgress.findMany.mockResolvedValue([])

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.courses).toEqual([])
    expect(body.summary).toEqual({
      total: 0,
      active: 0,
      completed: 0,
      upcoming: 0,
    })
  })

  it('returns enrolled courses with progress information', async () => {
    const now = new Date()
    const futureDate = new Date(now.getTime() + 86400000)
    const pastDate = new Date(now.getTime() - 86400000)

    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([
      {
        id: 'cl-1',
        cohortId: 'cohort-1',
        learnerId: 'learner-123',
        score: 85,
        status: 'active',
        enrolledAt: pastDate,
        completedAt: null,
        cohort: {
          id: 'cohort-1',
          name: 'Cohort A',
          status: 'active',
          courseId: 'course-1',
          startDate: pastDate,
          endDate: futureDate,
          mentor: { id: 'mentor-1', name: 'Mentor A', avatarUrl: null },
          course: {
            id: 'course-1',
            title: 'JavaScript Basics',
            description: 'Learn JS',
            duration: '8 weeks',
            type: 'self_paced',
            thumbnailUrl: null,
            modules: [
              {
                id: 'mod-1',
                contents: [
                  { id: 'c-1' },
                  { id: 'c-2' },
                  { id: 'c-3' },
                ],
              },
            ],
          },
        },
      },
    ])

    mockPrisma.contentProgress.findMany.mockResolvedValue([
      { contentId: 'c-1', isCompleted: true },
      { contentId: 'c-2', isCompleted: true },
    ])

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.courses).toHaveLength(1)
    expect(body.courses[0].title).toBe('JavaScript Basics')
    expect(body.courses[0].enrollment.progress).toBe(67) // 2/3 = 66.67 -> 67
    expect(body.courses[0].cohort.status).toBe('active')

    expect(body.summary.total).toBe(1)
    expect(body.summary.active).toBe(1)
    expect(body.summary.completed).toBe(0)
  })

  it('does not enforce role check at handler level', async () => {
    mockAuth.mockResolvedValue(adminSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])
    mockPrisma.contentProgress.findMany.mockResolvedValue([])

    const res = await GET()
    expect(res.status).toBe(200)
  })
})

// ---------------------------------------------------------------------------
// 3. GET /api/learner/assignments
// ---------------------------------------------------------------------------
describe('GET /api/learner/assignments', () => {
  let GET: (request: Request) => Promise<Response>

  beforeEach(async () => {
    const mod = await import('@/app/api/learner/assignments/route')
    GET = mod.GET
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null)

    const req = new Request('http://localhost:3000/api/learner/assignments')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.error).toBe('Unauthorized')
  })

  it('returns empty assignments when learner has no enrollments', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])

    const req = new Request('http://localhost:3000/api/learner/assignments')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.assignments).toEqual([])
  })

  it('returns assignments with correct status computation', async () => {
    const now = new Date()
    const futureDate = new Date(now.getTime() + 86400000)
    const pastDate = new Date(now.getTime() - 86400000)

    mockAuth.mockResolvedValue(learnerSession())

    // Learner is enrolled in one cohort
    mockPrisma.cohortLearner.findMany.mockResolvedValue([
      { cohortId: 'cohort-1' },
    ])

    // That cohort belongs to a course
    mockPrisma.cohort.findMany.mockResolvedValue([
      { courseId: 'course-1' },
    ])

    // Two assignments: one pending (future due date, no submission), one overdue (past due date)
    mockPrisma.assignment.findMany.mockResolvedValue([
      {
        id: 'a-1',
        title: 'Pending Assignment',
        description: 'Do this',
        dueDate: futureDate,
        maxScore: 100,
        submissionType: 'file',
        cohort: { id: 'cohort-1', name: 'Cohort A', course: { id: 'course-1', title: 'JS Course' } },
        course: null,
        submissions: [],
      },
      {
        id: 'a-2',
        title: 'Overdue Assignment',
        description: 'Past due',
        dueDate: pastDate,
        maxScore: 50,
        submissionType: 'text',
        cohort: { id: 'cohort-1', name: 'Cohort A', course: { id: 'course-1', title: 'JS Course' } },
        course: null,
        submissions: [],
      },
      {
        id: 'a-3',
        title: 'Graded Assignment',
        description: 'Already graded',
        dueDate: pastDate,
        maxScore: 100,
        submissionType: 'file',
        cohort: { id: 'cohort-1', name: 'Cohort A', course: { id: 'course-1', title: 'JS Course' } },
        course: null,
        submissions: [
          {
            id: 'sub-1',
            submittedAt: pastDate,
            status: 'graded',
            score: 90,
            feedback: 'Good work',
            fileUrl: null,
          },
        ],
      },
    ])

    const req = new Request('http://localhost:3000/api/learner/assignments')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.assignments).toHaveLength(3)

    const statuses = body.assignments.map((a: { status: string }) => a.status)
    expect(statuses).toContain('pending')
    expect(statuses).toContain('overdue')
    expect(statuses).toContain('graded')

    expect(body.summary.total).toBe(3)
    expect(body.summary.pending).toBe(1)
    expect(body.summary.overdue).toBe(1)
    expect(body.summary.graded).toBe(1)
  })

  it('filters assignments by status query param', async () => {
    const futureDate = new Date(Date.now() + 86400000)
    const pastDate = new Date(Date.now() - 86400000)

    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([
      { cohortId: 'cohort-1' },
    ])
    mockPrisma.cohort.findMany.mockResolvedValue([
      { courseId: 'course-1' },
    ])
    mockPrisma.assignment.findMany.mockResolvedValue([
      {
        id: 'a-1',
        title: 'Pending',
        description: '',
        dueDate: futureDate,
        maxScore: 100,
        submissionType: 'file',
        cohort: { id: 'cohort-1', name: 'Cohort A', course: { id: 'course-1', title: 'Course' } },
        course: null,
        submissions: [],
      },
      {
        id: 'a-2',
        title: 'Overdue',
        description: '',
        dueDate: pastDate,
        maxScore: 100,
        submissionType: 'file',
        cohort: { id: 'cohort-1', name: 'Cohort A', course: { id: 'course-1', title: 'Course' } },
        course: null,
        submissions: [],
      },
    ])

    // Filter for pending only
    const req = new Request('http://localhost:3000/api/learner/assignments?status=pending')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    // Only the pending assignment should be in the filtered list
    expect(body.assignments).toHaveLength(1)
    expect(body.assignments[0].status).toBe('pending')
    // Summary still reflects all assignments
    expect(body.summary.total).toBe(2)
  })

  it('does not enforce role check at handler level', async () => {
    mockAuth.mockResolvedValue(adminSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])

    const req = new Request('http://localhost:3000/api/learner/assignments')
    const res = await GET(req)

    expect(res.status).toBe(200)
  })
})

// ---------------------------------------------------------------------------
// 4. GET /api/learner/assessments
// ---------------------------------------------------------------------------
describe('GET /api/learner/assessments', () => {
  let GET: (request: Request) => Promise<Response>

  beforeEach(async () => {
    const mod = await import('@/app/api/learner/assessments/route')
    GET = mod.GET
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null)

    const req = new Request('http://localhost:3000/api/learner/assessments')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.error).toBe('Unauthorized')
  })

  it('returns empty assessments when learner has no enrollments', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])

    const req = new Request('http://localhost:3000/api/learner/assessments')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.assessments).toEqual([])
  })

  it('returns assessments with availability and attempt data', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([
      { cohortId: 'cohort-1' },
    ])

    mockPrisma.assessment.findMany.mockResolvedValue([
      {
        id: 'assess-1',
        title: 'Quiz 1',
        description: 'Test quiz',
        type: 'quiz',
        duration: 30,
        passingScore: 70,
        maxAttempts: 3,
        availableFrom: null,
        availableUntil: null,
        status: 'published',
        cohort: {
          id: 'cohort-1',
          name: 'Cohort A',
          course: { id: 'course-1', title: 'JS Course' },
        },
        _count: { questions: 10 },
        attempts: [
          {
            id: 'att-1',
            status: 'submitted',
            score: 80,
            percentage: 80,
            passed: true,
            startedAt: new Date(),
            submittedAt: new Date(),
            createdAt: new Date(),
            assessmentId: 'assess-1',
          },
        ],
      },
      {
        id: 'assess-2',
        title: 'Final Exam',
        description: 'Final',
        type: 'exam',
        duration: 120,
        passingScore: 60,
        maxAttempts: 1,
        availableFrom: null,
        availableUntil: null,
        status: 'published',
        cohort: {
          id: 'cohort-1',
          name: 'Cohort A',
          course: { id: 'course-1', title: 'JS Course' },
        },
        _count: { questions: 20 },
        attempts: [],
      },
    ])

    const req = new Request('http://localhost:3000/api/learner/assessments')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.assessments).toHaveLength(2)

    // First assessment: 1 attempt done out of 3, can still attempt
    const quiz = body.assessments[0]
    expect(quiz.title).toBe('Quiz 1')
    expect(quiz.questionCount).toBe(10)
    expect(quiz.attemptsUsed).toBe(1)
    expect(quiz.canAttempt).toBe(true)
    expect(quiz.bestAttempt).not.toBeNull()
    expect(quiz.bestAttempt.percentage).toBe(80)

    // Second assessment: no attempts, available
    const exam = body.assessments[1]
    expect(exam.title).toBe('Final Exam')
    expect(exam.status).toBe('available')
    expect(exam.canAttempt).toBe(true)
    expect(exam.attemptsUsed).toBe(0)

    expect(body.summary.total).toBe(2)
    expect(body.summary.available).toBe(2)
  })

  it('marks assessment as unavailable when past availableUntil', async () => {
    const pastDate = new Date(Date.now() - 86400000)

    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([
      { cohortId: 'cohort-1' },
    ])

    mockPrisma.assessment.findMany.mockResolvedValue([
      {
        id: 'assess-1',
        title: 'Expired Quiz',
        description: 'Too late',
        type: 'quiz',
        duration: 30,
        passingScore: 70,
        maxAttempts: 2,
        availableFrom: null,
        availableUntil: pastDate,
        status: 'published',
        cohort: {
          id: 'cohort-1',
          name: 'Cohort A',
          course: { id: 'course-1', title: 'Course' },
        },
        _count: { questions: 5 },
        attempts: [],
      },
    ])

    const req = new Request('http://localhost:3000/api/learner/assessments')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.assessments[0].status).toBe('unavailable')
    expect(body.assessments[0].available).toBe(false)
    expect(body.assessments[0].canAttempt).toBe(false)
    expect(body.assessments[0].availabilityMessage).toBe('Assessment period has ended')
  })

  it('does not enforce role check at handler level', async () => {
    mockAuth.mockResolvedValue(adminSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])

    const req = new Request('http://localhost:3000/api/learner/assessments')
    const res = await GET(req)

    expect(res.status).toBe(200)
  })
})

// ---------------------------------------------------------------------------
// 5. GET /api/learner/certificates
// ---------------------------------------------------------------------------
describe('GET /api/learner/certificates', () => {
  let GET: () => Promise<Response>

  beforeEach(async () => {
    const mod = await import('@/app/api/learner/certificates/route')
    GET = mod.GET
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null)

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.error).toBe('Unauthorized')
  })

  it('returns empty certificates when learner has none', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.certificate.findMany.mockResolvedValue([])
    mockPrisma.cohort.findMany.mockResolvedValue([])
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.certificates).toEqual([])
    expect(body.eligibleCohorts).toEqual([])
    expect(body.summary.total).toBe(0)
    expect(body.summary.issued).toBe(0)
  })

  it('returns certificates with cohort and course information', async () => {
    const issuedDate = new Date()

    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.certificate.findMany.mockResolvedValue([
      {
        id: 'cert-1',
        certificateNumber: 'CERT-001',
        status: 'issued',
        issuedAt: issuedDate,
        expiresAt: null,
        downloadUrl: 'https://s3.example.com/cert-1.pdf',
        finalScore: 92,
        cohortId: 'cohort-1',
        learnerId: 'learner-123',
      },
    ])

    mockPrisma.cohort.findMany.mockResolvedValue([
      {
        id: 'cohort-1',
        name: 'Cohort A',
        course: {
          id: 'course-1',
          title: 'JavaScript Basics',
          thumbnailUrl: null,
        },
      },
    ])

    // No eligible cohorts (no completed enrollments without certificates)
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.certificates).toHaveLength(1)
    expect(body.certificates[0].certificateNumber).toBe('CERT-001')
    expect(body.certificates[0].course.title).toBe('JavaScript Basics')
    expect(body.certificates[0].cohort.name).toBe('Cohort A')
    expect(body.certificates[0].finalScore).toBe(92)

    expect(body.summary.total).toBe(1)
    expect(body.summary.issued).toBe(1)
  })

  it('returns eligible cohorts for certificate generation', async () => {
    const completedDate = new Date()

    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.certificate.findMany.mockResolvedValue([])
    mockPrisma.cohort.findMany.mockResolvedValue([])

    // Learner completed a course with 100% progress but has no certificate
    mockPrisma.cohortLearner.findMany.mockResolvedValue([
      {
        cohortId: 'cohort-2',
        progress: 100,
        completedAt: completedDate,
        score: 95,
        cohort: {
          name: 'Cohort B',
          course: {
            id: 'course-2',
            title: 'Advanced React',
            thumbnailUrl: null,
          },
        },
      },
    ])

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.eligibleCohorts).toHaveLength(1)
    expect(body.eligibleCohorts[0].cohortName).toBe('Cohort B')
    expect(body.eligibleCohorts[0].course.title).toBe('Advanced React')
  })

  it('does not enforce role check at handler level', async () => {
    mockAuth.mockResolvedValue(adminSession())
    mockPrisma.certificate.findMany.mockResolvedValue([])
    mockPrisma.cohort.findMany.mockResolvedValue([])
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])

    const res = await GET()
    expect(res.status).toBe(200)
  })
})

// ---------------------------------------------------------------------------
// 6. GET /api/learner/attendance
// ---------------------------------------------------------------------------
describe('GET /api/learner/attendance', () => {
  let GET: (request: Request) => Promise<Response>

  beforeEach(async () => {
    const mod = await import('@/app/api/learner/attendance/route')
    GET = mod.GET
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null)

    const req = new Request('http://localhost:3000/api/learner/attendance')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.error).toBe('Unauthorized')
  })

  it('returns empty attendance when learner has no enrollments', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])

    const req = new Request('http://localhost:3000/api/learner/attendance')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.attendance).toEqual([])
    expect(body.summary.overall).toBe(0)
  })

  it('returns attendance records with summary statistics', async () => {
    const sessionDate = new Date()
    const joinedDate = new Date(sessionDate.getTime() + 60000)

    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([
      { cohortId: 'cohort-1' },
    ])

    mockPrisma.liveSession.findMany.mockResolvedValue([
      {
        id: 'session-1',
        title: 'Session 1',
        scheduledAt: sessionDate,
        duration: 60,
        status: 'completed',
        cohortId: 'cohort-1',
        cohort: {
          id: 'cohort-1',
          name: 'Cohort A',
          course: { title: 'JS Course' },
        },
        attendance: [
          {
            joinedAt: joinedDate,
            leftAt: null,
            duration: 55,
          },
        ],
      },
      {
        id: 'session-2',
        title: 'Session 2',
        scheduledAt: sessionDate,
        duration: 60,
        status: 'completed',
        cohortId: 'cohort-1',
        cohort: {
          id: 'cohort-1',
          name: 'Cohort A',
          course: { title: 'JS Course' },
        },
        attendance: [],
      },
    ])

    const req = new Request('http://localhost:3000/api/learner/attendance')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.attendance).toHaveLength(2)

    // First session: attended
    expect(body.attendance[0].attendance.attended).toBe(true)
    expect(body.attendance[0].attendance.durationAttended).toBe(55)

    // Second session: not attended
    expect(body.attendance[1].attendance.attended).toBe(false)

    // Summary: 1 out of 2 completed sessions attended = 50%
    expect(body.summary.overall).toBe(50)
    expect(body.summary.totalSessions).toBe(2)
    expect(body.summary.attendedSessions).toBe(1)
    expect(body.summary.byCohort).toHaveLength(1)
    expect(body.summary.byCohort[0].percentage).toBe(50)
  })

  it('counts multi-cohort sessions for a secondary-cohort learner (regression: attendance blindness)', async () => {
    // Learner is enrolled only in cohort-B. The session was created for
    // cohort-A (so liveSession.cohortId === 'cohort-A') and attached to cohort-B
    // via the SessionCohort junction. The old cohortId-only query dropped this
    // session entirely for cohort-B learners.
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([{ cohortId: 'cohort-B' }])

    mockPrisma.liveSession.findMany.mockResolvedValue([
      {
        id: 'shared-session',
        title: 'Shared Session',
        scheduledAt: new Date(),
        duration: 60,
        status: 'completed',
        cohortId: 'cohort-A',
        cohort: { id: 'cohort-A', name: 'Cohort A', course: { title: 'JS' } },
        sessionCohorts: [{ cohortId: 'cohort-B', cohort: { name: 'Cohort B' } }],
        attendance: [{ joinedAt: new Date(), leftAt: null, duration: 50 }],
      },
    ])

    const req = new Request('http://localhost:3000/api/learner/attendance')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    // The session is now visible to the cohort-B learner and counted.
    expect(body.attendance).toHaveLength(1)
    expect(body.summary.overall).toBe(100)
    // Attributed to the learner's enrolled cohort (B), not the legacy cohort (A).
    expect(body.summary.byCohort).toHaveLength(1)
    expect(body.summary.byCohort[0].cohortId).toBe('cohort-B')
    // The query must match via the SessionCohort junction, not just cohortId.
    expect(mockPrisma.liveSession.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([
            expect.objectContaining({ sessionCohorts: { some: { cohortId: { in: ['cohort-B'] } } } }),
          ]),
        }),
      })
    )
  })

  it('filters attendance by cohortId query param', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([
      { cohortId: 'cohort-1' },
    ])
    mockPrisma.liveSession.findMany.mockResolvedValue([])

    const req = new Request('http://localhost:3000/api/learner/attendance?cohortId=cohort-1')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    // Verify that cohortLearner.findMany was called with the cohortId filter
    expect(mockPrisma.cohortLearner.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          cohortId: 'cohort-1',
        }),
      })
    )
  })

  it('does not enforce role check at handler level', async () => {
    mockAuth.mockResolvedValue(adminSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])

    const req = new Request('http://localhost:3000/api/learner/attendance')
    const res = await GET(req)

    expect(res.status).toBe(200)
  })
})

// ---------------------------------------------------------------------------
// 7. GET /api/learner/progress
// ---------------------------------------------------------------------------
describe('GET /api/learner/progress', () => {
  let GET: (request: Request) => Promise<Response>

  beforeEach(async () => {
    const mod = await import('@/app/api/learner/progress/route')
    GET = mod.GET
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null)

    const req = new Request('http://localhost:3000/api/learner/progress')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.error).toBe('Unauthorized')
  })

  it('returns empty progress when learner has no enrollments', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])
    mockPrisma.contentProgress.findMany.mockResolvedValue([])

    const req = new Request('http://localhost:3000/api/learner/progress')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.progress).toEqual([])
    expect(body.summary.totalCourses).toBe(0)
    expect(body.summary.averageProgress).toBe(0)
  })

  it('returns progress with module and content breakdown', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([
      {
        cohortId: 'cohort-1',
        learnerId: 'learner-123',
        cohort: {
          name: 'Cohort A',
          courseId: 'course-1',
          course: {
            id: 'course-1',
            title: 'JavaScript Basics',
            modules: [
              {
                id: 'mod-1',
                title: 'Intro',
                order: 1,
                contents: [
                  { id: 'c-1', title: 'What is JS', type: 'video', duration: '15 min' },
                  { id: 'c-2', title: 'Setup', type: 'document', duration: '10 min' },
                ],
              },
              {
                id: 'mod-2',
                title: 'Variables',
                order: 2,
                contents: [
                  { id: 'c-3', title: 'let and const', type: 'video', duration: '20 min' },
                ],
              },
            ],
          },
        },
      },
    ])

    mockPrisma.contentProgress.findMany.mockResolvedValue([
      {
        contentId: 'c-1',
        isCompleted: true,
        progress: 100,
        lastPosition: null,
        completedAt: new Date(),
        content: {
          module: { course: { id: 'course-1', title: 'JavaScript Basics' } },
        },
      },
      {
        contentId: 'c-2',
        isCompleted: false,
        progress: 50,
        lastPosition: '5:30',
        completedAt: null,
        content: {
          module: { course: { id: 'course-1', title: 'JavaScript Basics' } },
        },
      },
    ])

    const req = new Request('http://localhost:3000/api/learner/progress')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.progress).toHaveLength(1)

    const courseProgress = body.progress[0]
    expect(courseProgress.courseTitle).toBe('JavaScript Basics')
    expect(courseProgress.totalContent).toBe(3)
    expect(courseProgress.completedContent).toBe(1)
    expect(courseProgress.overallProgress).toBe(33) // 1/3 = 33.33 -> 33

    expect(courseProgress.modules).toHaveLength(2)
    expect(courseProgress.modules[0].completedContent).toBe(1)
    expect(courseProgress.modules[0].totalContent).toBe(2)
    expect(courseProgress.modules[0].progress).toBe(50)

    expect(courseProgress.modules[1].completedContent).toBe(0)
    expect(courseProgress.modules[1].progress).toBe(0)

    expect(body.summary.totalCourses).toBe(1)
    expect(body.summary.averageProgress).toBe(33)
  })

  it('filters progress by courseId query param', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([
      {
        cohortId: 'cohort-1',
        cohort: {
          name: 'Cohort A',
          courseId: 'course-1',
          course: {
            id: 'course-1',
            title: 'Course 1',
            modules: [],
          },
        },
      },
      {
        cohortId: 'cohort-2',
        cohort: {
          name: 'Cohort B',
          courseId: 'course-2',
          course: {
            id: 'course-2',
            title: 'Course 2',
            modules: [],
          },
        },
      },
    ])
    mockPrisma.contentProgress.findMany.mockResolvedValue([])

    const req = new Request('http://localhost:3000/api/learner/progress?courseId=course-1')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    // Only course-1 should appear
    expect(body.progress).toHaveLength(1)
    expect(body.progress[0].courseId).toBe('course-1')
    expect(body.summary.totalCourses).toBe(1)
  })

  it('does not enforce role check at handler level', async () => {
    mockAuth.mockResolvedValue(adminSession())
    mockPrisma.cohortLearner.findMany.mockResolvedValue([])
    mockPrisma.contentProgress.findMany.mockResolvedValue([])

    const req = new Request('http://localhost:3000/api/learner/progress')
    const res = await GET(req)

    expect(res.status).toBe(200)
  })
})

// ---------------------------------------------------------------------------
// 8. POST /api/learner/progress (mark content as complete)
// ---------------------------------------------------------------------------
describe('POST /api/learner/progress', () => {
  let POST: (request: Request) => Promise<Response>

  beforeEach(async () => {
    const mod = await import('@/app/api/learner/progress/route')
    POST = mod.POST
  })

  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null)

    const req = new Request('http://localhost:3000/api/learner/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentId: 'c-1', isCompleted: true }),
    })

    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.error).toBe('Unauthorized')
  })

  it('returns 400 when contentId is missing', async () => {
    mockAuth.mockResolvedValue(learnerSession())

    const req = new Request('http://localhost:3000/api/learner/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isCompleted: true }),
    })

    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.error).toBe('Content ID required')
  })

  it('returns 404 when content does not exist', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.content.findUnique.mockResolvedValue(null)

    const req = new Request('http://localhost:3000/api/learner/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentId: 'nonexistent', isCompleted: true }),
    })

    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(404)
    expect(body.error).toBe('Content not found')
  })

  it('returns 403 when learner is not enrolled in the course', async () => {
    mockAuth.mockResolvedValue(learnerSession())
    mockPrisma.content.findUnique.mockResolvedValue({
      id: 'c-1',
      module: {
        course: {
          id: 'course-1',
          cohorts: [], // empty means not enrolled
        },
      },
    })

    const req = new Request('http://localhost:3000/api/learner/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentId: 'c-1', isCompleted: true }),
    })

    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(403)
    expect(body.error).toBe('Not enrolled in this course')
  })

  it('marks content as complete and updates overall progress', async () => {
    mockAuth.mockResolvedValue(learnerSession())

    mockPrisma.content.findUnique.mockResolvedValue({
      id: 'c-1',
      module: {
        course: {
          id: 'course-1',
          cohorts: [{ id: 'cohort-1' }],
        },
      },
    })

    const completedAt = new Date()
    mockPrisma.contentProgress.upsert.mockResolvedValue({
      id: 'cp-1',
      contentId: 'c-1',
      progress: 100,
      lastPosition: null,
      isCompleted: true,
      completedAt,
    })

    // Total content in course: 4, completed: 2 (after this one)
    mockPrisma.content.count.mockResolvedValue(4)
    mockPrisma.contentProgress.count.mockResolvedValue(2)

    // Mock cohortLearner.updateMany (not in setup.ts default mock)
    mockPrisma.cohortLearner.updateMany = vi.fn().mockResolvedValue({ count: 1 })

    const req = new Request('http://localhost:3000/api/learner/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentId: 'c-1', isCompleted: true }),
    })

    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.progress.contentId).toBe('c-1')
    expect(body.progress.isCompleted).toBe(true)

    // Verify content progress was upserted
    expect(mockPrisma.contentProgress.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          learnerId_contentId: {
            learnerId: 'learner-123',
            contentId: 'c-1',
          },
        },
      })
    )

    // Verify overall course progress was recalculated (2/4 = 50%)
    expect(mockPrisma.cohortLearner.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          progress: 50,
        }),
      })
    )
  })

  it('updates progress without recalculating when isCompleted is not set', async () => {
    mockAuth.mockResolvedValue(learnerSession())

    mockPrisma.content.findUnique.mockResolvedValue({
      id: 'c-1',
      module: {
        course: {
          id: 'course-1',
          cohorts: [{ id: 'cohort-1' }],
        },
      },
    })

    mockPrisma.contentProgress.upsert.mockResolvedValue({
      id: 'cp-1',
      contentId: 'c-1',
      progress: 60,
      lastPosition: '10:30',
      isCompleted: false,
      completedAt: null,
    })

    const req = new Request('http://localhost:3000/api/learner/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentId: 'c-1', progress: 60, lastPosition: '10:30' }),
    })

    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.progress.progress).toBe(60)
    expect(body.progress.lastPosition).toBe('10:30')
    expect(body.progress.isCompleted).toBe(false)

    // Should NOT recalculate overall progress (no content.count calls)
    expect(mockPrisma.content.count).not.toHaveBeenCalled()
  })

  it('sets completedAt on cohortLearner when reaching 100% progress', async () => {
    mockAuth.mockResolvedValue(learnerSession())

    mockPrisma.content.findUnique.mockResolvedValue({
      id: 'c-last',
      module: {
        course: {
          id: 'course-1',
          cohorts: [{ id: 'cohort-1' }],
        },
      },
    })

    mockPrisma.contentProgress.upsert.mockResolvedValue({
      id: 'cp-last',
      contentId: 'c-last',
      progress: 100,
      lastPosition: null,
      isCompleted: true,
      completedAt: new Date(),
    })

    // All content completed: 5/5
    mockPrisma.content.count.mockResolvedValue(5)
    mockPrisma.contentProgress.count.mockResolvedValue(5)
    mockPrisma.cohortLearner.updateMany = vi.fn().mockResolvedValue({ count: 1 })

    const req = new Request('http://localhost:3000/api/learner/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentId: 'c-last', isCompleted: true }),
    })

    const res = await POST(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)

    // 5/5 = 100% progress, completedAt should be set to a Date
    expect(mockPrisma.cohortLearner.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          progress: 100,
          completedAt: expect.any(Date),
        }),
      })
    )
  })

  it('does not enforce role check at handler level', async () => {
    mockAuth.mockResolvedValue(adminSession())
    mockPrisma.content.findUnique.mockResolvedValue({
      id: 'c-1',
      module: {
        course: {
          id: 'course-1',
          cohorts: [{ id: 'cohort-1' }],
        },
      },
    })
    mockPrisma.contentProgress.upsert.mockResolvedValue({
      id: 'cp-1',
      contentId: 'c-1',
      progress: 100,
      lastPosition: null,
      isCompleted: false,
      completedAt: null,
    })

    const req = new Request('http://localhost:3000/api/learner/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentId: 'c-1', progress: 100 }),
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
  })
})
