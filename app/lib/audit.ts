import prisma from './prisma'
import { headers } from 'next/headers'
import type { Prisma } from '@prisma/client'

export type AuditLogPayload = {
  userId?: string
  organizationId?: string
  action: string
  entityType: string
  entityId?: string
  description: string
  metadata?: Record<string, unknown>
}

/**
 * Log an audit event
 */
export async function logAudit(payload: AuditLogPayload) {
  let ipAddress: string | undefined
  let userAgent: string | undefined

  try {
    const headersList = await headers()
    ipAddress =
      headersList.get('x-forwarded-for')?.split(',')[0] ||
      headersList.get('x-real-ip') ||
      undefined
    userAgent = headersList.get('user-agent') || undefined
  } catch {
    // Headers not available (e.g., in non-request context)
  }

  return await prisma.auditLog.create({
    data: {
      userId: payload.userId,
      organizationId: payload.organizationId,
      action: payload.action,
      entityType: payload.entityType,
      entityId: payload.entityId,
      description: payload.description,
      metadata: payload.metadata as Prisma.InputJsonValue | undefined,
      ipAddress,
      userAgent,
    },
  })
}

// Audit action constants
export const AUDIT_ACTIONS = {
  // User actions
  USER_CREATED: 'USER_CREATED',
  USER_UPDATED: 'USER_UPDATED',
  USER_DELETED: 'USER_DELETED',
  USER_ROLE_CHANGED: 'USER_ROLE_CHANGED',
  USER_STATUS_CHANGED: 'USER_STATUS_CHANGED',
  USER_LOGIN: 'USER_LOGIN',
  USER_LOGOUT: 'USER_LOGOUT',

  // Course actions
  COURSE_CREATED: 'COURSE_CREATED',
  COURSE_UPDATED: 'COURSE_UPDATED',
  COURSE_DELETED: 'COURSE_DELETED',
  COURSE_PUBLISHED: 'COURSE_PUBLISHED',
  COURSE_ARCHIVED: 'COURSE_ARCHIVED',

  // Module actions
  MODULE_CREATED: 'MODULE_CREATED',
  MODULE_UPDATED: 'MODULE_UPDATED',
  MODULE_DELETED: 'MODULE_DELETED',

  // Cohort actions
  COHORT_CREATED: 'COHORT_CREATED',
  COHORT_UPDATED: 'COHORT_UPDATED',
  COHORT_DELETED: 'COHORT_DELETED',
  MENTOR_ASSIGNED: 'MENTOR_ASSIGNED',
  LEARNER_ENROLLED: 'LEARNER_ENROLLED',
  LEARNER_UNENROLLED: 'LEARNER_UNENROLLED',

  // Assignment actions
  ASSIGNMENT_CREATED: 'ASSIGNMENT_CREATED',
  ASSIGNMENT_UPDATED: 'ASSIGNMENT_UPDATED',
  ASSIGNMENT_DELETED: 'ASSIGNMENT_DELETED',
  SUBMISSION_GRADED: 'SUBMISSION_GRADED',

  // Attendance actions
  ATTENDANCE_OVERRIDE: 'ATTENDANCE_OVERRIDE',

  // Announcement actions
  ANNOUNCEMENT_CREATED: 'ANNOUNCEMENT_CREATED',
  ANNOUNCEMENT_UPDATED: 'ANNOUNCEMENT_UPDATED',
  ANNOUNCEMENT_DELETED: 'ANNOUNCEMENT_DELETED',

  // Organization actions
  ORGANIZATION_CREATED: 'ORGANIZATION_CREATED',
  ORGANIZATION_UPDATED: 'ORGANIZATION_UPDATED',
  ORGANIZATION_SUSPENDED: 'ORGANIZATION_SUSPENDED',
  ORGANIZATION_ACTIVATED: 'ORGANIZATION_ACTIVATED',
  ORGANIZATION_DELETED: 'ORGANIZATION_DELETED',
  ORG_CREATED: 'ORG_CREATED',
  ORG_UPDATED: 'ORG_UPDATED',
  ORG_SUSPENDED: 'ORG_SUSPENDED',
  ORG_ACTIVATED: 'ORG_ACTIVATED',
  ORG_DELETED: 'ORG_DELETED',

  // Settings actions
  SETTINGS_UPDATED: 'SETTINGS_UPDATED',
  PLATFORM_SETTINGS_UPDATED: 'PLATFORM_SETTINGS_UPDATED',

  // Placement actions
  PLACEMENT_CREATED: 'PLACEMENT_CREATED',
  PLACEMENT_UPDATED: 'PLACEMENT_UPDATED',
  PLACEMENT_DELETED: 'PLACEMENT_DELETED',

  // Feedback actions
  FEEDBACK_CREATED: 'FEEDBACK_CREATED',
  FEEDBACK_UPDATED: 'FEEDBACK_UPDATED',
  FEEDBACK_RESPONDED: 'FEEDBACK_RESPONDED',
  FEEDBACK_DELETED: 'FEEDBACK_DELETED',

  // Testimonial actions
  TESTIMONIAL_CREATED: 'TESTIMONIAL_CREATED',
  TESTIMONIAL_PUBLISHED: 'TESTIMONIAL_PUBLISHED',

  // Teaching Deck actions (BT-341)
  TEACHING_SECTION_CREATED: 'TEACHING_SECTION_CREATED',
  TEACHING_SECTION_UPDATED: 'TEACHING_SECTION_UPDATED',
  TEACHING_SECTION_DELETED: 'TEACHING_SECTION_DELETED',
  TEACHING_MATERIAL_CREATED: 'TEACHING_MATERIAL_CREATED',
  TEACHING_MATERIAL_UPDATED: 'TEACHING_MATERIAL_UPDATED',
  TEACHING_MATERIAL_DELETED: 'TEACHING_MATERIAL_DELETED',
}

// Entity type constants
export const ENTITY_TYPES = {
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
  TEACHING_SECTION: 'TeachingSection',
  TEACHING_MATERIAL: 'TeachingMaterial',
}
