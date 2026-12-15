import prisma from './prisma'
import type { NotificationType, Prisma } from '@prisma/client'

export type NotificationPayload = {
  userId: string
  type: NotificationType
  title: string
  message: string
  metadata?: Record<string, unknown>
}

export type BulkNotificationPayload = {
  userIds: string[]
  type: NotificationType
  title: string
  message: string
  metadata?: Record<string, unknown>
}

/**
 * Create a notification for a single user
 */
export async function createNotification(payload: NotificationPayload) {
  return await prisma.notification.create({
    data: {
      userId: payload.userId,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      metadata: payload.metadata as Prisma.InputJsonValue | undefined,
    },
  })
}

/**
 * Create notifications for multiple users
 */
export async function bulkNotify(payload: BulkNotificationPayload) {
  const notifications = payload.userIds.map((userId) => ({
    userId,
    type: payload.type,
    title: payload.title,
    message: payload.message,
    metadata: payload.metadata as Prisma.InputJsonValue | undefined,
  }))

  return await prisma.notification.createMany({
    data: notifications,
  })
}

/**
 * Notify all learners in a cohort
 */
export async function notifyCohortLearners(
  cohortId: string,
  type: NotificationType,
  title: string,
  message: string,
  metadata?: Record<string, unknown>
) {
  const cohortLearners = await prisma.cohortLearner.findMany({
    where: { cohortId },
    select: { learnerId: true },
  })

  const userIds = cohortLearners.map((cl) => cl.learnerId)

  if (userIds.length > 0) {
    return await bulkNotify({ userIds, type, title, message, metadata })
  }
  return null
}

/**
 * Notify organization admins
 */
export async function notifyOrgAdmins(
  organizationId: string,
  type: NotificationType,
  title: string,
  message: string,
  metadata?: Record<string, unknown>
) {
  const admins = await prisma.user.findMany({
    where: {
      organizationId,
      role: 'admin',
      status: 'active',
    },
    select: { id: true },
  })

  const userIds = admins.map((admin) => admin.id)

  if (userIds.length > 0) {
    return await bulkNotify({ userIds, type, title, message, metadata })
  }
  return null
}

/**
 * Notify organization mentors
 */
export async function notifyOrgMentors(
  organizationId: string,
  type: NotificationType,
  title: string,
  message: string,
  metadata?: Record<string, unknown>
) {
  const mentors = await prisma.user.findMany({
    where: {
      organizationId,
      role: 'mentor',
      status: 'active',
    },
    select: { id: true },
  })

  const userIds = mentors.map((mentor) => mentor.id)

  if (userIds.length > 0) {
    return await bulkNotify({ userIds, type, title, message, metadata })
  }
  return null
}

/**
 * Notify all users with specific roles in an organization
 */
export async function notifyOrgUsersByRole(
  organizationId: string,
  roles: ('admin' | 'mentor' | 'learner')[],
  type: NotificationType,
  title: string,
  message: string,
  metadata?: Record<string, unknown>
) {
  const users = await prisma.user.findMany({
    where: {
      organizationId,
      role: { in: roles },
      status: 'active',
    },
    select: { id: true },
  })

  const userIds = users.map((user) => user.id)

  if (userIds.length > 0) {
    return await bulkNotify({ userIds, type, title, message, metadata })
  }
  return null
}

// Notification type constants for easy reference
export const NOTIFICATION_TYPES = {
  // Learner notifications
  SUBMISSION_GRADED: 'grade' as NotificationType,
  ANNOUNCEMENT_POSTED: 'announcement' as NotificationType,
  ATTENDANCE_UPDATED: 'session' as NotificationType,
  ASSIGNMENT_DUE: 'assignment' as NotificationType,
  ENROLLMENT_CONFIRMED: 'system' as NotificationType,

  // Mentor notifications
  NEW_SUBMISSION: 'assignment' as NotificationType,
  COHORT_ASSIGNED: 'system' as NotificationType,
  NEW_COURSE: 'system' as NotificationType,

  // Admin notifications
  NEW_USER: 'system' as NotificationType,
  NEW_FEEDBACK: 'system' as NotificationType,
  COURSE_CREATED: 'system' as NotificationType,
  COHORT_CREATED: 'system' as NotificationType,

  // Session notifications
  NEW_SESSION_SCHEDULED: 'session' as NotificationType,
  SESSION_UPDATED: 'session' as NotificationType,

  // General
  WELCOME: 'system' as NotificationType,
  ORG_CREATED: 'system' as NotificationType,
  ORG_SUSPENDED: 'system' as NotificationType,
  ORG_ACTIVATED: 'system' as NotificationType,
}
