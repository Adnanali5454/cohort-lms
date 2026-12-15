import Anthropic from '@anthropic-ai/sdk'
import prisma from '@/app/lib/prisma'
import { notifyOrgAdmins } from '@/app/lib/notifications'
import { logAudit } from '@/app/lib/audit'

// ─── Tool Definitions ────────────────────────────────────────────────────────

export function getToolDefinitions(): Anthropic.Tool[] {
  return [
    // ── Read Tools ──────────────────────────────────────────────────────────
    {
      name: 'get_enrollment_details',
      description:
        'Get the learner\'s enrollment details including cohort, course, mentor, batch info, and enrollment status.',
      input_schema: {
        type: 'object' as const,
        properties: {},
        required: [],
      },
    },
    {
      name: 'get_upcoming_sessions',
      description:
        'Get the learner\'s upcoming live sessions with titles, scheduled times, and meeting links.',
      input_schema: {
        type: 'object' as const,
        properties: {
          limit: {
            type: 'number',
            description: 'Number of upcoming sessions to return. Defaults to 5.',
          },
        },
        required: [],
      },
    },
    {
      name: 'get_attendance_summary',
      description:
        'Get the learner\'s attendance statistics and per-session breakdown.',
      input_schema: {
        type: 'object' as const,
        properties: {},
        required: [],
      },
    },
    {
      name: 'get_assignments_status',
      description:
        'Get all assignments for the learner with submission status, scores, and deadlines.',
      input_schema: {
        type: 'object' as const,
        properties: {},
        required: [],
      },
    },
    {
      name: 'get_certificate_status',
      description:
        'Check whether a certificate is available for the learner, their progress, and what is needed to earn it.',
      input_schema: {
        type: 'object' as const,
        properties: {},
        required: [],
      },
    },
    {
      name: 'get_course_progress',
      description:
        'Get module-by-module progress breakdown for the learner\'s enrolled course.',
      input_schema: {
        type: 'object' as const,
        properties: {},
        required: [],
      },
    },
    {
      name: 'get_session_recordings',
      description:
        'Get past completed sessions that have recording URLs available.',
      input_schema: {
        type: 'object' as const,
        properties: {
          limit: {
            type: 'number',
            description: 'Number of recordings to return. Defaults to 10.',
          },
        },
        required: [],
      },
    },

    // ── Write Tools (Admin Notification Requests) ───────────────────────────
    {
      name: 'request_cohort_change',
      description:
        'Submit a request for the learner to change their batch/cohort. Creates a notification to org admins.',
      input_schema: {
        type: 'object' as const,
        properties: {
          reason: {
            type: 'string',
            description: 'Reason for the cohort change request.',
          },
          preferred_batch: {
            type: 'string',
            description: 'Preferred batch/cohort name or timing if specified by the learner.',
          },
        },
        required: ['reason'],
      },
    },
    {
      name: 'request_mentor_session',
      description:
        'Submit a request for a 1-on-1 mentor/doubt-clearing session. Creates a notification to org admins.',
      input_schema: {
        type: 'object' as const,
        properties: {
          topic: {
            type: 'string',
            description: 'Topic or subject the learner needs help with.',
          },
          preferred_time: {
            type: 'string',
            description: 'Preferred timing for the session if specified.',
          },
        },
        required: ['topic'],
      },
    },
    {
      name: 'request_attendance_correction',
      description:
        'Submit a request to correct attendance for a specific session. Creates a notification to org admins.',
      input_schema: {
        type: 'object' as const,
        properties: {
          session_title: {
            type: 'string',
            description: 'Title or description of the session for which attendance needs correction.',
          },
          reason: {
            type: 'string',
            description: 'Reason for the attendance correction request.',
          },
        },
        required: ['session_title', 'reason'],
      },
    },
    {
      name: 'request_assignment_extension',
      description:
        'Submit a request for an assignment deadline extension. Creates a notification to org admins.',
      input_schema: {
        type: 'object' as const,
        properties: {
          assignment_title: {
            type: 'string',
            description: 'Title of the assignment needing extension.',
          },
          reason: {
            type: 'string',
            description: 'Reason for requesting the extension.',
          },
          requested_date: {
            type: 'string',
            description: 'Requested new deadline if specified.',
          },
        },
        required: ['assignment_title', 'reason'],
      },
    },
    {
      name: 'request_certificate',
      description:
        'Submit a request for certificate generation or download. Creates a notification to org admins.',
      input_schema: {
        type: 'object' as const,
        properties: {
          notes: {
            type: 'string',
            description: 'Any additional notes about the certificate request.',
          },
        },
        required: [],
      },
    },
    {
      name: 'escalate_to_admin',
      description:
        'Escalate any query to org admins that the assistant cannot directly resolve. Use for fee/payment queries, placement/internship inquiries, software license requests (Figma EDU, etc.), password resets, or any other administrative matter.',
      input_schema: {
        type: 'object' as const,
        properties: {
          category: {
            type: 'string',
            description: 'Category of the request: fee_payment, placement, software_license, password_reset, or other.',
          },
          details: {
            type: 'string',
            description: 'Detailed description of what the learner needs.',
          },
        },
        required: ['category', 'details'],
      },
    },
  ]
}

// ─── Tool Handler Dispatcher ─────────────────────────────────────────────────

export async function handleToolCall(
  toolName: string,
  toolInput: Record<string, unknown>,
  userId: string,
  organizationId: string
): Promise<string> {
  switch (toolName) {
    case 'get_enrollment_details':
      return getEnrollmentDetails(userId)
    case 'get_upcoming_sessions':
      return getUpcomingSessions(userId, (toolInput.limit as number) || 5)
    case 'get_attendance_summary':
      return getAttendanceSummary(userId)
    case 'get_assignments_status':
      return getAssignmentsStatus(userId)
    case 'get_certificate_status':
      return getCertificateStatus(userId)
    case 'get_course_progress':
      return getCourseProgress(userId)
    case 'get_session_recordings':
      return getSessionRecordings(userId, (toolInput.limit as number) || 10)
    case 'request_cohort_change':
      return requestCohortChange(userId, organizationId, toolInput as { reason: string; preferred_batch?: string })
    case 'request_mentor_session':
      return requestMentorSession(userId, organizationId, toolInput as { topic: string; preferred_time?: string })
    case 'request_attendance_correction':
      return requestAttendanceCorrection(userId, organizationId, toolInput as { session_title: string; reason: string })
    case 'request_assignment_extension':
      return requestAssignmentExtension(userId, organizationId, toolInput as { assignment_title: string; reason: string; requested_date?: string })
    case 'request_certificate':
      return requestCertificate(userId, organizationId, toolInput as { notes?: string })
    case 'escalate_to_admin':
      return escalateToAdmin(userId, organizationId, toolInput as { category: string; details: string })
    default:
      return JSON.stringify({ error: `Unknown tool: ${toolName}` })
  }
}

// ─── Helper: Get active enrollments for a learner ────────────────────────────

async function getActiveEnrollments(userId: string) {
  return prisma.cohortLearner.findMany({
    where: { learnerId: userId, status: { not: 'dropped' } },
    include: {
      cohort: {
        include: {
          course: { select: { id: true, title: true } },
          mentor: { select: { id: true, name: true, email: true } },
        },
      },
    },
    orderBy: { enrolledAt: 'desc' },
  })
}

async function getLearnerName(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true },
  })
  return user?.name || 'Learner'
}

// ─── Read Tool Handlers ──────────────────────────────────────────────────────

async function getEnrollmentDetails(userId: string): Promise<string> {
  const enrollments = await getActiveEnrollments(userId)

  if (enrollments.length === 0) {
    return JSON.stringify({ message: 'No active enrollments found.' })
  }

  const details = enrollments.map((e) => ({
    cohortName: e.cohort.name,
    courseName: e.cohort.course.title,
    mentorName: e.cohort.mentor?.name || 'Not assigned',
    mentorEmail: e.cohort.mentor?.email || null,
    progress: `${e.progress}%`,
    score: e.score,
    status: e.status,
    enrolledAt: e.enrolledAt.toISOString().split('T')[0],
    cohortStartDate: e.cohort.startDate?.toISOString().split('T')[0] || null,
    cohortEndDate: e.cohort.endDate?.toISOString().split('T')[0] || null,
  }))

  return JSON.stringify({ enrollments: details })
}

async function getUpcomingSessions(userId: string, limit: number): Promise<string> {
  const enrollments = await getActiveEnrollments(userId)
  const cohortIds = enrollments.map((e) => e.cohortId)

  if (cohortIds.length === 0) {
    return JSON.stringify({ message: 'No active enrollments found.' })
  }

  // Find sessions via both legacy cohortId and new SessionCohort junction
  const sessions = await prisma.liveSession.findMany({
    where: {
      scheduledAt: { gte: new Date() },
      status: 'scheduled',
      OR: [
        { cohortId: { in: cohortIds } },
        { sessionCohorts: { some: { cohortId: { in: cohortIds } } } },
      ],
    },
    orderBy: { scheduledAt: 'asc' },
    take: limit,
    select: {
      id: true,
      title: true,
      description: true,
      scheduledAt: true,
      duration: true,
      meetingLink: true,
      meetingProvider: true,
    },
  })

  if (sessions.length === 0) {
    return JSON.stringify({ message: 'No upcoming sessions found.' })
  }

  const result = sessions.map((s) => ({
    title: s.title,
    description: s.description,
    scheduledAt: s.scheduledAt.toISOString(),
    duration: `${s.duration} minutes`,
    meetingLink: s.meetingLink || 'Link will be shared before the session',
    meetingProvider: s.meetingProvider || 'Not specified',
  }))

  return JSON.stringify({ upcomingSessions: result })
}

async function getAttendanceSummary(userId: string): Promise<string> {
  const enrollments = await getActiveEnrollments(userId)
  const cohortIds = enrollments.map((e) => e.cohortId)

  if (cohortIds.length === 0) {
    return JSON.stringify({ message: 'No active enrollments found.' })
  }

  // Get all completed sessions for the learner's cohorts
  const completedSessions = await prisma.liveSession.findMany({
    where: {
      status: 'completed',
      OR: [
        { cohortId: { in: cohortIds } },
        { sessionCohorts: { some: { cohortId: { in: cohortIds } } } },
      ],
    },
    select: { id: true, title: true, scheduledAt: true },
    orderBy: { scheduledAt: 'desc' },
  })

  const sessionIds = completedSessions.map((s) => s.id)

  // Get attendance records for this learner
  const attendanceRecords = await prisma.attendanceRecord.findMany({
    where: {
      learnerId: userId,
      sessionId: { in: sessionIds },
    },
    select: {
      sessionId: true,
      duration: true,
      joinedAt: true,
    },
  })

  const attendedSessionIds = new Set(attendanceRecords.map((a) => a.sessionId))
  const totalSessions = completedSessions.length
  const attended = attendedSessionIds.size
  const missed = totalSessions - attended
  const attendancePercentage = totalSessions > 0 ? Math.round((attended / totalSessions) * 100) : 0

  // Per-session breakdown (last 10)
  const breakdown = completedSessions.slice(0, 10).map((s) => {
    const record = attendanceRecords.find((a) => a.sessionId === s.id)
    return {
      title: s.title,
      date: s.scheduledAt.toISOString().split('T')[0],
      attended: !!record,
      durationAttended: record?.duration ? `${record.duration} min` : null,
    }
  })

  return JSON.stringify({
    summary: {
      totalSessions,
      attended,
      missed,
      attendancePercentage: `${attendancePercentage}%`,
    },
    recentSessions: breakdown,
  })
}

async function getAssignmentsStatus(userId: string): Promise<string> {
  const enrollments = await getActiveEnrollments(userId)
  const cohortIds = enrollments.map((e) => e.cohortId)

  if (cohortIds.length === 0) {
    return JSON.stringify({ message: 'No active enrollments found.' })
  }

  const assignments = await prisma.assignment.findMany({
    where: { cohortId: { in: cohortIds } },
    include: {
      submissions: {
        where: { learnerId: userId },
        select: {
          status: true,
          score: true,
          submittedAt: true,
          feedback: true,
        },
      },
    },
    orderBy: { dueDate: 'asc' },
  })

  const now = new Date()
  const result = assignments.map((a) => {
    const submission = a.submissions[0]
    const isPastDue = a.dueDate < now
    let status: string
    if (submission) {
      status = submission.status === 'graded'
        ? `Graded (${submission.score}/${a.maxScore})`
        : 'Submitted - Pending Review'
    } else {
      status = isPastDue ? 'Overdue - Not Submitted' : 'Pending'
    }

    return {
      title: a.title,
      dueDate: a.dueDate.toISOString().split('T')[0],
      maxScore: a.maxScore,
      status,
      score: submission?.score ?? null,
      feedback: submission?.feedback ?? null,
      submittedAt: submission?.submittedAt?.toISOString().split('T')[0] ?? null,
      isPastDue,
    }
  })

  const pending = result.filter((r) => r.status === 'Pending').length
  const overdue = result.filter((r) => r.status.startsWith('Overdue')).length
  const graded = result.filter((r) => r.status.startsWith('Graded')).length

  return JSON.stringify({
    summary: { total: result.length, pending, overdue, graded },
    assignments: result,
  })
}

async function getCertificateStatus(userId: string): Promise<string> {
  const enrollments = await getActiveEnrollments(userId)

  if (enrollments.length === 0) {
    return JSON.stringify({ message: 'No active enrollments found.' })
  }

  const results = await Promise.all(
    enrollments.map(async (e) => {
      const certificate = await prisma.certificate.findFirst({
        where: { learnerId: userId, cohortId: e.cohortId },
        select: {
          status: true,
          certificateNumber: true,
          issuedAt: true,
          downloadUrl: true,
        },
      })

      return {
        courseName: e.cohort.course.title,
        cohortName: e.cohort.name,
        progress: `${e.progress}%`,
        hasCertificate: !!certificate,
        certificateStatus: certificate?.status || 'not_generated',
        certificateNumber: certificate?.certificateNumber || null,
        issuedAt: certificate?.issuedAt?.toISOString().split('T')[0] || null,
        downloadUrl: certificate?.downloadUrl || null,
      }
    })
  )

  return JSON.stringify({ certificates: results })
}

async function getCourseProgress(userId: string): Promise<string> {
  const enrollments = await getActiveEnrollments(userId)

  if (enrollments.length === 0) {
    return JSON.stringify({ message: 'No active enrollments found.' })
  }

  const results = await Promise.all(
    enrollments.map(async (e) => {
      const modules = await prisma.module.findMany({
        where: { courseId: e.cohort.course.id },
        include: {
          contents: {
            select: { id: true },
            where: { audience: { in: ['all', 'learner'] } },
          },
        },
        orderBy: { order: 'asc' },
      })

      const contentIds = modules.flatMap((m) => m.contents.map((c) => c.id))

      const completedContent = await prisma.contentProgress.findMany({
        where: {
          learnerId: userId,
          contentId: { in: contentIds },
          isCompleted: true,
        },
        select: { contentId: true },
      })

      const completedIds = new Set(completedContent.map((c) => c.contentId))

      const moduleProgress = modules.map((m) => {
        const totalItems = m.contents.length
        const completedItems = m.contents.filter((c) => completedIds.has(c.id)).length
        const percent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0
        return {
          moduleName: m.title,
          totalItems,
          completedItems,
          progress: `${percent}%`,
        }
      })

      return {
        courseName: e.cohort.course.title,
        overallProgress: `${e.progress}%`,
        modules: moduleProgress,
      }
    })
  )

  return JSON.stringify({ courseProgress: results })
}

async function getSessionRecordings(userId: string, limit: number): Promise<string> {
  const enrollments = await getActiveEnrollments(userId)
  const cohortIds = enrollments.map((e) => e.cohortId)

  if (cohortIds.length === 0) {
    return JSON.stringify({ message: 'No active enrollments found.' })
  }

  const sessions = await prisma.liveSession.findMany({
    where: {
      status: 'completed',
      recordingUrl: { not: null },
      OR: [
        { cohortId: { in: cohortIds } },
        { sessionCohorts: { some: { cohortId: { in: cohortIds } } } },
      ],
    },
    orderBy: { scheduledAt: 'desc' },
    take: limit,
    select: {
      title: true,
      scheduledAt: true,
      duration: true,
      recordingUrl: true,
    },
  })

  if (sessions.length === 0) {
    return JSON.stringify({ message: 'No session recordings available yet.' })
  }

  const result = sessions.map((s) => ({
    title: s.title,
    date: s.scheduledAt.toISOString().split('T')[0],
    duration: `${s.duration} minutes`,
    recordingUrl: s.recordingUrl,
  }))

  return JSON.stringify({ recordings: result })
}

// ─── Write Tool Handlers (Admin Notifications) ──────────────────────────────

async function requestCohortChange(
  userId: string,
  organizationId: string,
  input: { reason: string; preferred_batch?: string }
): Promise<string> {
  const learnerName = await getLearnerName(userId)

  await notifyOrgAdmins(
    organizationId,
    'system',
    `Cohort Change Request from ${learnerName}`,
    `${learnerName} has requested a cohort/batch change. Reason: ${input.reason}${input.preferred_batch ? `. Preferred batch: ${input.preferred_batch}` : ''}`,
    { type: 'cohort_change_request', learnerId: userId, learnerName, reason: input.reason, preferredBatch: input.preferred_batch }
  )

  await logAudit({
    userId,
    organizationId,
    action: 'AI_COHORT_CHANGE_REQUEST',
    entityType: 'CohortLearner',
    description: `Learner ${learnerName} requested cohort change via AI assistant. Reason: ${input.reason}`,
    metadata: { reason: input.reason, preferredBatch: input.preferred_batch },
  })

  return JSON.stringify({ success: true, message: 'Your cohort change request has been submitted to the admin team. They will review it and get back to you.' })
}

async function requestMentorSession(
  userId: string,
  organizationId: string,
  input: { topic: string; preferred_time?: string }
): Promise<string> {
  const learnerName = await getLearnerName(userId)

  await notifyOrgAdmins(
    organizationId,
    'system',
    `1-on-1 Session Request from ${learnerName}`,
    `${learnerName} has requested a 1-on-1 mentor session. Topic: ${input.topic}${input.preferred_time ? `. Preferred time: ${input.preferred_time}` : ''}`,
    { type: 'mentor_session_request', learnerId: userId, learnerName, topic: input.topic, preferredTime: input.preferred_time }
  )

  await logAudit({
    userId,
    organizationId,
    action: 'AI_MENTOR_SESSION_REQUEST',
    entityType: 'LiveSession',
    description: `Learner ${learnerName} requested 1-on-1 session via AI assistant. Topic: ${input.topic}`,
    metadata: { topic: input.topic, preferredTime: input.preferred_time },
  })

  return JSON.stringify({ success: true, message: 'Your request for a 1-on-1 mentor session has been submitted. The admin team will schedule it and notify you.' })
}

async function requestAttendanceCorrection(
  userId: string,
  organizationId: string,
  input: { session_title: string; reason: string }
): Promise<string> {
  const learnerName = await getLearnerName(userId)

  await notifyOrgAdmins(
    organizationId,
    'system',
    `Attendance Correction Request from ${learnerName}`,
    `${learnerName} is requesting an attendance correction for session "${input.session_title}". Reason: ${input.reason}`,
    { type: 'attendance_correction_request', learnerId: userId, learnerName, sessionTitle: input.session_title, reason: input.reason }
  )

  await logAudit({
    userId,
    organizationId,
    action: 'AI_ATTENDANCE_CORRECTION_REQUEST',
    entityType: 'AttendanceRecord',
    description: `Learner ${learnerName} requested attendance correction via AI assistant for session "${input.session_title}". Reason: ${input.reason}`,
    metadata: { sessionTitle: input.session_title, reason: input.reason },
  })

  return JSON.stringify({ success: true, message: 'Your attendance correction request has been submitted to the admin team. They will review and update your attendance record.' })
}

async function requestAssignmentExtension(
  userId: string,
  organizationId: string,
  input: { assignment_title: string; reason: string; requested_date?: string }
): Promise<string> {
  const learnerName = await getLearnerName(userId)

  await notifyOrgAdmins(
    organizationId,
    'system',
    `Assignment Extension Request from ${learnerName}`,
    `${learnerName} is requesting a deadline extension for "${input.assignment_title}". Reason: ${input.reason}${input.requested_date ? `. Requested new deadline: ${input.requested_date}` : ''}`,
    { type: 'assignment_extension_request', learnerId: userId, learnerName, assignmentTitle: input.assignment_title, reason: input.reason, requestedDate: input.requested_date }
  )

  await logAudit({
    userId,
    organizationId,
    action: 'AI_ASSIGNMENT_EXTENSION_REQUEST',
    entityType: 'Assignment',
    description: `Learner ${learnerName} requested assignment extension via AI assistant for "${input.assignment_title}". Reason: ${input.reason}`,
    metadata: { assignmentTitle: input.assignment_title, reason: input.reason, requestedDate: input.requested_date },
  })

  return JSON.stringify({ success: true, message: 'Your assignment extension request has been submitted. The admin team will review it and update the deadline if approved.' })
}

async function requestCertificate(
  userId: string,
  organizationId: string,
  input: { notes?: string }
): Promise<string> {
  const learnerName = await getLearnerName(userId)

  await notifyOrgAdmins(
    organizationId,
    'system',
    `Certificate Request from ${learnerName}`,
    `${learnerName} has requested certificate generation/download.${input.notes ? ` Notes: ${input.notes}` : ''}`,
    { type: 'certificate_request', learnerId: userId, learnerName, notes: input.notes }
  )

  await logAudit({
    userId,
    organizationId,
    action: 'AI_CERTIFICATE_REQUEST',
    entityType: 'Certificate',
    description: `Learner ${learnerName} requested certificate via AI assistant.${input.notes ? ` Notes: ${input.notes}` : ''}`,
    metadata: { notes: input.notes },
  })

  return JSON.stringify({ success: true, message: 'Your certificate request has been submitted to the admin team. They will process it and notify you when it\'s ready.' })
}

async function escalateToAdmin(
  userId: string,
  organizationId: string,
  input: { category: string; details: string }
): Promise<string> {
  const learnerName = await getLearnerName(userId)

  const categoryLabels: Record<string, string> = {
    fee_payment: 'Fee/Payment Query',
    placement: 'Placement/Internship Query',
    software_license: 'Software License Request',
    password_reset: 'Password Reset Request',
    other: 'General Query',
  }

  const categoryLabel = categoryLabels[input.category] || input.category

  await notifyOrgAdmins(
    organizationId,
    'system',
    `${categoryLabel} from ${learnerName}`,
    `${learnerName} needs help with: ${input.details}`,
    { type: 'admin_escalation', learnerId: userId, learnerName, category: input.category, details: input.details }
  )

  await logAudit({
    userId,
    organizationId,
    action: 'AI_ADMIN_ESCALATION',
    entityType: 'User',
    entityId: userId,
    description: `Learner ${learnerName} escalated "${categoryLabel}" to admin via AI assistant: ${input.details}`,
    metadata: { category: input.category, details: input.details },
  })

  return JSON.stringify({ success: true, message: `Your ${categoryLabel.toLowerCase()} has been forwarded to the admin team. They will get back to you shortly.` })
}
