import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { Prisma } from '@prisma/client'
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
import { createNotification, bulkNotify, NOTIFICATION_TYPES } from '@/app/lib/notifications'
import { buildWelcomeEmailHtml } from '@/app/lib/email'
import { sendMailchimpHTMLEmails } from '@/app/lib/mailchimp'

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const search = searchParams.get('search')
    const status = searchParams.get('status') // on_track, ahead, at_risk
    const cohortId = searchParams.get('cohortId')
    const courseId = searchParams.get('courseId')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')
    const sortBy = searchParams.get('sortBy') || 'name'
    const sortOrder = searchParams.get('sortOrder') || 'asc'

    const statuses = status ? status.split(',').filter(Boolean) : []
    const cohortIds = cohortId ? cohortId.split(',').filter(Boolean) : []
    const courseIds = courseId ? courseId.split(',').filter(Boolean) : []

    // Build where clause for users
    const userWhere: Record<string, unknown> = {
      organizationId,
      role: 'learner' as const,
      status: 'active' as const,
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { email: { contains: search, mode: 'insensitive' as const } },
          { phone: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
      ...(dateFrom && { createdAt: { gte: new Date(dateFrom) } }),
      ...(dateTo && {
        createdAt: {
          ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
          lte: new Date(dateTo + 'T23:59:59.999Z'),
        },
      }),
    }

    // If filtering by cohort, course, or enrollment status, we need to filter through enrollments
    if (cohortIds.length > 0 || courseIds.length > 0 || statuses.length > 0) {
      const enrollmentWhere: Record<string, unknown> = {
        cohort: {
          organizationId,
          ...(courseIds.length > 0 && { courseId: { in: courseIds } }),
        },
        ...(cohortIds.length > 0 && { cohortId: { in: cohortIds } }),
        ...(statuses.length > 0 && { status: { in: statuses } }),
        learner: {
          organizationId,
          role: 'learner',
          status: 'active',
          ...(search && {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
              { phone: { contains: search, mode: 'insensitive' as const } },
            ],
          }),
          ...(dateFrom && { createdAt: { gte: new Date(dateFrom) } }),
          ...(dateTo && {
            createdAt: {
              ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
              lte: new Date(dateTo + 'T23:59:59.999Z'),
            },
          }),
        },
      }

      // Determine safe orderBy for enrollment path
      const enrollmentOrderBy: Record<string, unknown> =
        sortBy === 'enrolledAt'
          ? { enrolledAt: sortOrder as 'asc' | 'desc' }
          : ['name', 'email', 'createdAt', 'lastLogin'].includes(sortBy)
            ? { learner: { [sortBy]: sortOrder } }
            : { learner: { name: 'asc' } }

      const [enrollments, total] = await Promise.all([
        prisma.cohortLearner.findMany({
          where: enrollmentWhere,
          skip,
          take: limit,
          include: {
            learner: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                phone: true,
                createdAt: true,
                lastLogin: true,
                enrollments: {
                  select: {
                    cohortId: true,
                    progress: true,
                    score: true,
                    status: true,
                    enrolledAt: true,
                    totalFeesPaid: true,
                    isFeesFullyPaid: true,
                    cohort: {
                      select: {
                        id: true,
                        name: true,
                        course: { select: { id: true, title: true } },
                      },
                    },
                  },
                },
                _count: {
                  select: {
                    enrollments: true,
                    submissions: true,
                    certificates: true,
                  },
                },
              },
            },
            cohort: {
              select: {
                id: true,
                name: true,
                course: { select: { id: true, title: true } },
              },
            },
          },
          orderBy: enrollmentOrderBy,
        }),
        prisma.cohortLearner.count({ where: enrollmentWhere }),
      ])

      return successResponse(
        paginatedResponse(
          enrollments.map((e) => {
            const allEnrollments = e.learner.enrollments
            const normalizedEnrollments = allEnrollments.map((en) => ({
              cohortId: en.cohort.id,
              cohortName: en.cohort.name,
              courseId: en.cohort.course.id,
              courseName: en.cohort.course.title,
              progress: en.progress,
              score: en.score,
              status: en.status,
              enrolledAt: en.enrolledAt,
              totalFeesPaid: en.totalFeesPaid,
              isFeesFullyPaid: en.isFeesFullyPaid,
            }))
            const avgProgress =
              allEnrollments.length > 0
                ? allEnrollments.reduce((sum, en) => sum + en.progress, 0) / allEnrollments.length
                : 0
            const avgScore =
              allEnrollments.length > 0
                ? allEnrollments.reduce((sum, en) => sum + en.score, 0) / allEnrollments.length
                : 0
            const atRiskCount = allEnrollments.filter((en) => en.status === 'at_risk').length

            return {
              id: e.learner.id,
              name: e.learner.name,
              email: e.learner.email,
              phone: e.learner.phone,
              avatarUrl: e.learner.avatarUrl,
              createdAt: e.learner.createdAt,
              lastLogin: e.learner.lastLogin,
              enrollmentCount: e.learner._count.enrollments,
              submissionCount: e.learner._count.submissions,
              certificateCount: e.learner._count.certificates,
              avgProgress,
              avgScore,
              atRiskCount,
              enrollments: normalizedEnrollments,
              enrollment: {
                cohortId: e.cohort.id,
                cohortName: e.cohort.name,
                courseId: e.cohort.course.id,
                courseName: e.cohort.course.title,
                progress: e.progress,
                score: e.score,
                status: e.status,
                enrolledAt: e.enrolledAt,
                totalFeesPaid: e.totalFeesPaid,
                isFeesFullyPaid: e.isFeesFullyPaid,
              },
            }
          }),
          total,
          page,
          limit
        )
      )
    }

    // Build orderBy based on sortBy parameter
    const orderBy: Record<string, string> = {}
    if (['name', 'email', 'createdAt', 'lastLogin'].includes(sortBy)) {
      orderBy[sortBy] = sortOrder
    } else {
      orderBy.name = 'asc'
    }

    // No specific filters - get all learners
    const [learners, total] = await Promise.all([
      prisma.user.findMany({
        where: userWhere,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatarUrl: true,
          createdAt: true,
          lastLogin: true,
          enrollments: {
            select: {
              progress: true,
              score: true,
              status: true,
              enrolledAt: true,
              totalFeesPaid: true,
              isFeesFullyPaid: true,
              cohort: {
                select: {
                  id: true,
                  name: true,
                  course: { select: { id: true, title: true } },
                },
              },
            },
          },
          _count: {
            select: {
              enrollments: true,
              submissions: true,
              certificates: true,
            },
          },
        },
      }),
      prisma.user.count({ where: userWhere }),
    ])

    const learnersWithStats = learners.map((l) => {
      const avgProgress =
        l.enrollments.length > 0
          ? l.enrollments.reduce((sum, e) => sum + e.progress, 0) /
            l.enrollments.length
          : 0

      const avgScore =
        l.enrollments.length > 0
          ? l.enrollments.reduce((sum, e) => sum + e.score, 0) /
            l.enrollments.length
          : 0

      const atRiskCount = l.enrollments.filter(
        (e) => e.status === 'at_risk'
      ).length
      const normalizedEnrollments = l.enrollments.map((e) => ({
        cohortId: e.cohort.id,
        cohortName: e.cohort.name,
        courseId: e.cohort.course.id,
        courseName: e.cohort.course.title,
        progress: e.progress,
        score: e.score,
        status: e.status,
        enrolledAt: e.enrolledAt,
        totalFeesPaid: e.totalFeesPaid,
        isFeesFullyPaid: e.isFeesFullyPaid,
      }))

      return {
        id: l.id,
        name: l.name,
        email: l.email,
        phone: l.phone,
        avatarUrl: l.avatarUrl,
        createdAt: l.createdAt,
        lastLogin: l.lastLogin,
        enrollmentCount: l._count.enrollments,
        submissionCount: l._count.submissions,
        certificateCount: l._count.certificates,
        avgProgress,
        avgScore,
        atRiskCount,
        enrollments: normalizedEnrollments,
      }
    })

    return successResponse(paginatedResponse(learnersWithStats, total, page, limit))
  })
}

// POST /api/admin/learners - Create a new learner with optional cohort enrollment
export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()

    const { email, name, phone, password, cohortId, totalFeesPaid, isFeesFullyPaid } = body

    if (!email || !name) {
      return errorResponse('Email and name are required')
    }

    // Validate fees if provided
    if (totalFeesPaid !== undefined && totalFeesPaid !== null && totalFeesPaid < 0) {
      return errorResponse('Total fees paid cannot be negative')
    }

    // Validate phone if provided
    if (phone && !/^\+91[0-9]{10}$/.test(phone)) {
      return errorResponse('Invalid phone number. Must be in format +91XXXXXXXXXX')
    }

    // Check for duplicate email
    const existingEmail = await prisma.user.findUnique({
      where: { email },
    })
    if (existingEmail) {
      return errorResponse('A user with this email already exists', 400)
    }

    // Check for duplicate phone if provided
    if (phone) {
      const existingPhone = await prisma.user.findFirst({
        where: { phone },
      })
      if (existingPhone) {
        return errorResponse('A user with this phone number already exists', 400)
      }
    }

    // Validate cohort if provided
    if (cohortId) {
      const cohort = await prisma.cohort.findUnique({
        where: { id: cohortId },
      })
      if (!cohort || cohort.organizationId !== organizationId) {
        return errorResponse('Invalid cohort')
      }
    }

    // Generate a random password if not provided
    const userPassword = password || Math.random().toString(36).slice(-8) + 'A1!'
    const hashedPassword = await bcrypt.hash(userPassword, 10)

    // Create user and enrollment in a transaction
    let result
    try {
    result = await prisma.$transaction(async (tx) => {
      // Create the learner
      const learner = await tx.user.create({
        data: {
          email,
          name,
          phone: phone || null,
          password: hashedPassword,
          role: 'learner',
          organizationId,
          status: 'active',
        },
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
        },
      })

      // Enroll in cohort if specified
      let enrollment = null
      if (cohortId) {
        enrollment = await tx.cohortLearner.create({
          data: {
            cohortId,
            learnerId: learner.id,
            progress: 0,
            score: 0,
            status: 'on_track',
            ...(totalFeesPaid !== undefined && totalFeesPaid !== null ? { totalFeesPaid: Number(totalFeesPaid) } : {}),
            isFeesFullyPaid: isFeesFullyPaid === true,
          },
          include: {
            cohort: {
              select: {
                id: true,
                name: true,
                course: { select: { id: true, title: true } },
              },
            },
          },
        })

        // Update cohort learner count
        await tx.cohort.update({
          where: { id: cohortId },
          data: { learnerCount: { increment: 1 } },
        })

        // Update course total learners
        await tx.course.update({
          where: { id: enrollment.cohort.course.id },
          data: { totalLearners: { increment: 1 } },
        })
      }

      return { learner, enrollment }
    })
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const target = (err.meta?.target as string[]) ?? []
        const field = target.includes('phone') ? 'phone number' : 'email'
        return errorResponse(`A user with this ${field} already exists`, 400)
      }
      throw err
    }

    if (!result) {
      return errorResponse('Failed to create learner', 500)
    }

    // Log audit
    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.USER_CREATED,
      entityType: ENTITY_TYPES.USER,
      entityId: result.learner.id,
      description: `Created learner ${result.learner.name} (${result.learner.email})${cohortId ? ' and enrolled in cohort' : ''}`,
    })

    // Send welcome notification
    await createNotification({
      userId: result.learner.id,
      type: NOTIFICATION_TYPES.WELCOME,
      title: 'Welcome to the Platform',
      message: `Welcome ${result.learner.name}! Your account has been created.`,
    })

    // Send enrollment notification if enrolled
    if (result.enrollment) {
      await createNotification({
        userId: result.learner.id,
        type: NOTIFICATION_TYPES.ENROLLMENT_CONFIRMED,
        title: 'Enrollment Confirmed',
        message: `You have been enrolled in "${result.enrollment.cohort.name}" for the course "${result.enrollment.cohort.course.title}".`,
        metadata: { cohortId },
      })
    }

    // Send welcome email via Mailchimp (non-blocking — email failure does not affect API response)
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { name: true },
    })
    const loginUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/login`
    const organizationName = organization?.name || 'Your Organization'
    sendMailchimpHTMLEmails(
      [
        {
          name: result.learner.name,
          email: result.learner.email,
          html: buildWelcomeEmailHtml({
            name: result.learner.name,
            email: result.learner.email,
            password: userPassword,
            role: 'learner',
            organizationName,
            loginUrl,
          }),
        },
      ],
      'Welcome to Your Learning Journey with Cohort LMS'
    ).catch((emailError) => {
      console.error('Failed to send welcome email to learner:', emailError)
    })

    return successResponse({
      ...result.learner,
      generatedPassword: !password ? userPassword : undefined,
      enrollment: result.enrollment
        ? {
            cohortId: result.enrollment.cohort.id,
            cohortName: result.enrollment.cohort.name,
            courseName: result.enrollment.cohort.course.title,
          }
        : null,
    }, 201)
  })
}
