import { NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'
import {
  withApiHandler,
  requireRole,
  successResponse,
  errorResponse,
  forbiddenResponse,
  getPaginationParams,
  paginatedResponse,
} from '@/app/lib/api-utils'
import { logAudit, AUDIT_ACTIONS, ENTITY_TYPES } from '@/app/lib/audit'
import { notifyCohortLearners, NOTIFICATION_TYPES } from '@/app/lib/notifications'
import { sendAssignmentEmail } from '@/app/lib/email'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const mentorId = session.user.id
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const cohortId = searchParams.get('cohortId')
    const status = searchParams.get('status') // 'pending', 'graded', 'all'
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Get mentor's cohort IDs
    const mentorCohorts = await prisma.cohort.findMany({
      where: { mentorId },
      select: { id: true },
    })
    const cohortIds = mentorCohorts.map((c) => c.id)

    // If cohortId provided, verify mentor has access
    if (cohortId && !cohortIds.includes(cohortId)) {
      return forbiddenResponse('You are not assigned to this cohort')
    }

    const where: any = {
      cohortId: cohortId ? cohortId : { in: cohortIds },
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
          cohort: {
            select: { id: true, name: true },
          },
          _count: {
            select: { submissions: true },
          },
        },
      }),
      prisma.assignment.count({ where }),
    ])

    // Get pending, graded, and late counts
    const assignmentsWithStatus = await Promise.all(
      assignments.map(async (a) => {
        const [pendingCount, lateCount] = await Promise.all([
          prisma.submission.count({
            where: { assignmentId: a.id, status: 'pending_review' },
          }),
          prisma.submission.count({
            where: {
              assignmentId: a.id,
              submittedAt: { gt: a.dueDate },
            },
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

    // Filter by status if needed
    let filteredAssignments = assignmentsWithStatus
    if (status === 'pending') {
      filteredAssignments = assignmentsWithStatus.filter((a) => a.pendingCount > 0)
    } else if (status === 'graded') {
      filteredAssignments = assignmentsWithStatus.filter(
        (a) => a.pendingCount === 0 && a.submissionsCount > 0
      )
    }

    return successResponse(
      paginatedResponse(filteredAssignments, total, page, limit)
    )
  })
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['mentor', 'admin'])
    const mentorId = session.user.id
    const body = await request.json()

    const { cohortId, title, description, dueDate, maxScore, submissionType, attachmentUrls } = body

    if (!cohortId || !title || !dueDate) {
      return errorResponse('Cohort ID, title, and due date are required')
    }

    // Verify mentor has access to this cohort
    const cohort = await prisma.cohort.findUnique({
      where: { id: cohortId },
      select: { id: true, mentorId: true, name: true, organizationId: true },
    })

    if (!cohort) {
      return errorResponse('Cohort not found', 404)
    }

    if (cohort.mentorId !== mentorId && session.user.role !== 'admin') {
      return forbiddenResponse('You are not assigned to this cohort')
    }

    const assignment = await prisma.assignment.create({
      data: {
        cohortId,
        title,
        description: description || null,
        dueDate: new Date(dueDate),
        maxScore: maxScore || 100,
        submissionType: submissionType || 'file',
        attachmentUrls: Array.isArray(attachmentUrls) ? attachmentUrls : [],
        createdBy: mentorId,
        moduleId: body.moduleId || null,
      },
    })

    // Log audit
    await logAudit({
      userId: session.user.id,
      organizationId: cohort.organizationId,
      action: AUDIT_ACTIONS.ASSIGNMENT_CREATED,
      entityType: ENTITY_TYPES.ASSIGNMENT,
      entityId: assignment.id,
      description: `Created assignment "${title}" for cohort "${cohort.name}"`,
    })

    // Notify cohort learners
    await notifyCohortLearners(
      cohortId,
      NOTIFICATION_TYPES.ASSIGNMENT_DUE,
      'New Assignment Posted',
      `A new assignment "${title}" has been posted. Due: ${new Date(dueDate).toLocaleDateString()}`,
      { assignmentId: assignment.id }
    )

    // Email notifications for assignment creation (fire-and-forget)
    const assignmentDashboardUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/login`
    ;(async () => {
      try {
        const enrollments = await prisma.cohortLearner.findMany({
          where: { cohortId: cohortId },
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
      } catch (err) {
        console.error('Failed to send assignment notification emails:', err)
      }
    })()

    return successResponse(assignment, 201)
  })
}
