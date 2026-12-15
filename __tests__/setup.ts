import { vi } from 'vitest'

// Mock NextAuth
vi.mock('@/app/lib/auth', () => ({
  auth: vi.fn(),
}))

// Shared mock for both default and named exports of @/app/lib/prisma.
// The module exports `prisma` (named) and `default` pointing to the
// same client — tests must mock both to support either import style.
// Wrapped in vi.hoisted because vi.mock factories run before regular
// top-level statements.
const { prismaMockClient } = vi.hoisted(() => ({
  prismaMockClient: {
    user: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    organization: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    course: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    module: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    content: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    cohort: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    cohortLearner: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
      count: vi.fn(),
    },
    assignment: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    submission: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    liveSession: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
    sessionCohort: {
      findMany: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    attendanceRecord: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    assessment: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    assessmentAttempt: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    feedback: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    placement: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    notification: {
      findMany: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
      count: vi.fn(),
    },
    announcement: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    announcementRead: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
    certificate: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    aiConversation: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    aiMessage: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
    auditLog: {
      findMany: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
    },
    subscription: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    subscriptionPlan: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    mentorProfile: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    learnerProfile: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    mentorNote: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
    contentProgress: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      upsert: vi.fn(),
      count: vi.fn(),
    },
    featureFlag: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      upsert: vi.fn(),
    },
    integration: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      upsert: vi.fn(),
    },
    fileUpload: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
    userPreference: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    $transaction: vi.fn((arg: any) => {
      if (typeof arg === 'function') {
        return arg({
          course: { create: vi.fn(), findUnique: vi.fn() },
          module: { createMany: vi.fn() },
          cohortLearner: { create: vi.fn(), deleteMany: vi.fn() },
          user: { update: vi.fn() },
        })
      }
      return Promise.all(arg)
    }),
    $executeRaw: vi.fn(),
    $queryRaw: vi.fn(),
  },
}))

vi.mock('@/app/lib/prisma', () => ({
  default: prismaMockClient,
  prisma: prismaMockClient,
}))

// Mock next/headers
vi.mock('next/headers', () => ({
  headers: vi.fn(() => ({
    get: vi.fn(() => null),
  })),
  cookies: vi.fn(() => ({
    get: vi.fn(() => null),
  })),
}))

// Mock audit and notifications (used in many routes)
vi.mock('@/app/lib/audit', () => ({
  logAudit: vi.fn(),
  AUDIT_ACTIONS: {
    USER_CREATED: 'USER_CREATED',
    USER_UPDATED: 'USER_UPDATED',
    USER_DELETED: 'USER_DELETED',
    USER_ROLE_CHANGED: 'USER_ROLE_CHANGED',
    COURSE_CREATED: 'COURSE_CREATED',
    COURSE_UPDATED: 'COURSE_UPDATED',
    COURSE_DELETED: 'COURSE_DELETED',
    MODULE_CREATED: 'MODULE_CREATED',
    MODULE_UPDATED: 'MODULE_UPDATED',
    MODULE_DELETED: 'MODULE_DELETED',
    COHORT_CREATED: 'COHORT_CREATED',
    COHORT_UPDATED: 'COHORT_UPDATED',
    COHORT_DELETED: 'COHORT_DELETED',
    MENTOR_ASSIGNED: 'MENTOR_ASSIGNED',
    LEARNER_ENROLLED: 'LEARNER_ENROLLED',
    LEARNER_UNENROLLED: 'LEARNER_UNENROLLED',
    ASSIGNMENT_CREATED: 'ASSIGNMENT_CREATED',
    ASSIGNMENT_UPDATED: 'ASSIGNMENT_UPDATED',
    ASSIGNMENT_DELETED: 'ASSIGNMENT_DELETED',
    SUBMISSION_GRADED: 'SUBMISSION_GRADED',
    ATTENDANCE_OVERRIDE: 'ATTENDANCE_OVERRIDE',
    ANNOUNCEMENT_CREATED: 'ANNOUNCEMENT_CREATED',
    ORGANIZATION_CREATED: 'ORGANIZATION_CREATED',
    ORGANIZATION_UPDATED: 'ORGANIZATION_UPDATED',
    ORGANIZATION_SUSPENDED: 'ORGANIZATION_SUSPENDED',
    ORGANIZATION_ACTIVATED: 'ORGANIZATION_ACTIVATED',
    ORGANIZATION_DELETED: 'ORGANIZATION_DELETED',
    SETTINGS_UPDATED: 'SETTINGS_UPDATED',
    PLATFORM_SETTINGS_UPDATED: 'PLATFORM_SETTINGS_UPDATED',
    PLACEMENT_CREATED: 'PLACEMENT_CREATED',
    PLACEMENT_UPDATED: 'PLACEMENT_UPDATED',
    PLACEMENT_DELETED: 'PLACEMENT_DELETED',
    FEEDBACK_RESPONDED: 'FEEDBACK_RESPONDED',
    FEEDBACK_CREATED: 'FEEDBACK_CREATED',
  },
  ENTITY_TYPES: {
    USER: 'User',
    COURSE: 'Course',
    MODULE: 'Module',
    COHORT: 'Cohort',
    ASSIGNMENT: 'Assignment',
    SUBMISSION: 'Submission',
    ATTENDANCE: 'AttendanceRecord',
    ANNOUNCEMENT: 'Announcement',
    ORGANIZATION: 'Organization',
    PLACEMENT: 'Placement',
    FEEDBACK: 'Feedback',
    SETTINGS: 'Settings',
    PLATFORM_SETTINGS: 'PlatformSetting',
  },
}))

vi.mock('@/app/lib/notifications', () => ({
  createNotification: vi.fn(),
  bulkNotify: vi.fn(),
  notifyCohortLearners: vi.fn(),
  notifyOrgAdmins: vi.fn(),
  notifyOrgMentors: vi.fn(),
  notifyOrgUsersByRole: vi.fn(),
  NOTIFICATION_TYPES: {
    SUBMISSION_GRADED: 'grade',
    ANNOUNCEMENT_POSTED: 'announcement',
    ATTENDANCE_UPDATED: 'session',
    ASSIGNMENT_DUE: 'assignment',
    ENROLLMENT_CONFIRMED: 'system',
    NEW_SUBMISSION: 'assignment',
    COHORT_ASSIGNED: 'system',
    NEW_COURSE: 'system',
    NEW_USER: 'system',
    NEW_FEEDBACK: 'system',
    COURSE_CREATED: 'system',
    COHORT_CREATED: 'system',
    WELCOME: 'system',
  },
}))

// Mock email
vi.mock('@/app/lib/email', () => ({
  sendAdminWelcomeEmail: vi.fn(),
  sendUserInviteEmail: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
}))

// Helper to create mock sessions for different roles
export function createMockSession(role: string, overrides = {}) {
  return {
    user: {
      id: 'user-123',
      name: 'Test User',
      email: 'test@example.com',
      role,
      organizationId: role === 'super_admin' ? null : 'org-123',
      organizationSlug: role === 'super_admin' ? null : 'test-org',
      avatarUrl: null,
      ...overrides,
    },
    expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  }
}
