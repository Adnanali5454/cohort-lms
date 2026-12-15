import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  requireOrganization,
  successResponse,
  errorResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'
import { notifyCohortLearners, NOTIFICATION_TYPES } from '@/app/lib/notifications'
import { sendAssignmentEmail } from '@/app/lib/email'

// GET /api/admin/assignments - List all assignments for the organization
export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)
    const cohortId = searchParams.get('cohortId')
    const courseId = searchParams.get('courseId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Build where clause scoped to the organization
    const where: any = cohortId
      ? { cohort: { organizationId }, cohortId }
      : courseId
        ? {
            OR: [
              { cohort: { organizationId }, courseId },
              { course: { organizationId }, courseId, cohortId: null },
            ],
          }
        : {
            OR: [
              { cohort: { organizationId } },
              { course: { organizationId }, cohortId: null },
            ],
          }

    if (startDate || endDate) {
      where.createdAt = {
        ...(startDate ? { gte: new Date(startDate) } : {}),
        ...(endDate ? { lte: new Date(`${endDate}T23:59:59.999Z`) } : {}),
      }
    }

    const [assignments, total] = await Promise.all([
      prisma.assignment.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }],
        include: {
          cohort: { select: { id: true, name: true, organizationId: true } },
          course: { select: { id: true, title: true } },
          _count: { select: { submissions: true } },
        },
      }),
      prisma.assignment.count({ where }),
    ])

    const assignmentsWithStatus = await Promise.all(
      assignments.map(async (a) => {
        const [pendingCount, lateCount] = await Promise.all([
          prisma.submission.count({
            where: { assignmentId: a.id, status: 'pending_review' },
          }),
          prisma.submission.count({
            where: { assignmentId: a.id, submittedAt: { gt: a.dueDate } },
          }),
        ])
        return {
          ...a,
          submissionsCount: a._count.submissions,
          pendingCount,
          gradedCount: a._count.submissions - pendingCount,
          lateCount,
          isPastDue: new Date() > a.dueDate,
        }
      })
    )

    return successResponse(paginatedResponse(assignmentsWithStatus, total, page, limit))
  })
}

// POST /api/admin/assignments - Create an assignment
export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()
    const { cohortId, courseId, title, description, dueDate, maxScore, submissionType, attachmentUrls } = body

    if (!title || !dueDate) {
      return errorResponse('Title and due date are required')
    }

    if (!cohortId && !courseId) {
      return errorResponse('Either a cohort or a course must be selected')
    }

    let resolvedCohortId: string | undefined = cohortId
    let resolvedCourseId: string | undefined = courseId
    let auditContext = ''

    if (cohortId) {
      // Validate cohort belongs to organization
      const cohort = await prisma.cohort.findUnique({
        where: { id: cohortId },
        select: { id: true, organizationId: true, name: true },
      })
      if (!cohort) return errorResponse('Cohort not found', 404)
      if (cohort.organizationId !== organizationId) {
        return errorResponse('Cohort does not belong to your organization', 403)
      }
      auditContext = `cohort "${cohort.name}"`
    } else if (courseId) {
      // Validate course belongs to organization
      const course = await prisma.course.findUnique({
        where: { id: courseId },
        select: { id: true, organizationId: true, title: true },
      })
      if (!course) return errorResponse('Course not found', 404)
      if (course.organizationId !== organizationId) {
        return errorResponse('Course does not belong to your organization', 403)
      }
      resolvedCohortId = undefined
      auditContext = `course "${course.title}"`
    }

    const assignment = await prisma.assignment.create({
      data: {
        cohortId: resolvedCohortId || null,
        courseId: resolvedCourseId || null,
        title,
        description: description || null,
        dueDate: new Date(dueDate),
        maxScore: maxScore || 100,
        submissionType: submissionType || 'file',
        attachmentUrls: Array.isArray(attachmentUrls) ? attachmentUrls : [],
        createdBy: session.user.id,
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.ASSIGNMENT_CREATED,
      entityType: ENTITY_TYPES.ASSIGNMENT,
      entityId: assignment.id,
      description: `Admin created assignment "${title}" for ${auditContext}`,
    })

    // Notify learners: cohort-based → notify that cohort; course-based → notify all cohorts in the course
    if (resolvedCohortId) {
      await notifyCohortLearners(
        resolvedCohortId,
        NOTIFICATION_TYPES.ASSIGNMENT_DUE,
        'New Assignment Posted',
        `A new assignment "${title}" has been posted. Due: ${new Date(dueDate).toLocaleDateString()}`,
        { assignmentId: assignment.id }
      )
    } else if (resolvedCourseId) {
      const courseCohorts = await prisma.cohort.findMany({
        where: { courseId: resolvedCourseId, organizationId },
        select: { id: true },
      })
      for (const cohort of courseCohorts) {
        await notifyCohortLearners(
          cohort.id,
          NOTIFICATION_TYPES.ASSIGNMENT_DUE,
          'New Assignment Posted',
          `A new assignment "${title}" has been posted. Due: ${new Date(dueDate).toLocaleDateString()}`,
          { assignmentId: assignment.id }
        )
      }
    }

    // Email notifications for assignment creation (fire-and-forget)
    const assignmentDashboardUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/login`
    ;(async () => {
      try {
        if (assignment.cohortId) {
          const cohortData = await prisma.cohort.findUnique({
            where: { id: assignment.cohortId },
            select: { name: true },
          })
          const enrollments = await prisma.cohortLearner.findMany({
            where: { cohortId: assignment.cohortId },
            include: { learner: { select: { name: true, email: true } } },
          })
          await Promise.allSettled(
            enrollments.map((e) =>
              sendAssignmentEmail({
                learnerName: e.learner.name,
                learnerEmail: e.learner.email,
                assignmentTitle: assignment.title,
                dueDate: assignment.dueDate,
                cohortName: cohortData?.name || 'Your Cohort',
                dashboardUrl: assignmentDashboardUrl,
              }).catch((err) =>
                console.error(`Failed to send assignment email to ${e.learner.email}:`, err)
              )
            )
          )
        } else if (assignment.courseId) {
          const courseCohorts = await prisma.cohort.findMany({
            where: { courseId: assignment.courseId, organizationId },
            select: { id: true, name: true },
          })
          for (const cohort of courseCohorts) {
            const enrollments = await prisma.cohortLearner.findMany({
              where: { cohortId: cohort.id },
              include: { learner: { select: { name: true, email: true } } },
            })
            await Promise.allSettled(
              enrollments.map((e) =>
                sendAssignmentEmail({
                  learnerName: e.learner.name,
                  learnerEmail: e.learner.email,
                  assignmentTitle: assignment.title,
                  dueDate: assignment.dueDate,
                  cohortName: cohort.name,
                  dashboardUrl: assignmentDashboardUrl,
                }).catch((err) =>
                  console.error(`Failed to send assignment email to ${e.learner.email}:`, err)
                )
              )
            )
          }
        }
      } catch (err) {
        console.error('Failed to send assignment notification emails:', err)
      }
    })()

    return successResponse(assignment, 201)
  })
}
