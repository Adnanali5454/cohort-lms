import { NextResponse } from 'next/server'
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

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const { searchParams } = new URL(request.url)
    const { page, limit, skip } = getPaginationParams(searchParams)

    const type = searchParams.get('type') // course, session
    const isTestimonial = searchParams.get('isTestimonial')
    const isPublished = searchParams.get('isPublished')
    const submitterRole = searchParams.get('role') // learner | mentor
    const cohortId = searchParams.get('cohortId')
    const mentorId = searchParams.get('mentorId')

    // Get all feedback from users in this organization
    const where: Record<string, unknown> = {
      user: {
        organizationId,
        ...(submitterRole ? { role: submitterRole } : {}),
      },
      ...(type && { type: type as 'course' | 'session' }),
      ...(isTestimonial !== null && isTestimonial !== undefined && {
        isTestimonial: isTestimonial === 'true',
      }),
      ...(isPublished !== null && isPublished !== undefined && {
        isPublished: isPublished === 'true',
      }),
    }

    // Derived, target-based filters (cohort / mentor). Composed with AND so they
    // combine, and each resolves to the actual sessions/course involved.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const and: any[] = []

    // Cohort filter — session feedback whose session is attached to the cohort
    // (legacy cohortId OR the SessionCohort junction), plus course feedback for
    // the cohort's course by an enrolled learner.
    if (cohortId) {
      const [cohort, cohortSessions, enrolled] = await Promise.all([
        prisma.cohort.findFirst({
          where: { id: cohortId, organizationId },
          select: { courseId: true },
        }),
        prisma.liveSession.findMany({
          where: { OR: [{ cohortId }, { sessionCohorts: { some: { cohortId } } }] },
          select: { id: true },
        }),
        prisma.cohortLearner.findMany({ where: { cohortId }, select: { learnerId: true } }),
      ])
      const sessionIds = cohortSessions.map((s) => s.id)
      const learnerIds = enrolled.map((e) => e.learnerId)
      and.push({
        OR: [
          { type: 'session', targetId: { in: sessionIds } },
          ...(cohort?.courseId
            ? [{ type: 'course', targetId: cohort.courseId, userId: { in: learnerIds } }]
            : []),
        ],
      })
    }

    // Mentor filter — session feedback for sessions taught by this mentor
    // (session mentor, or the mentor of any cohort the session is attached to).
    if (mentorId) {
      const mentorSessions = await prisma.liveSession.findMany({
        where: {
          OR: [
            { mentorId },
            { cohort: { mentorId } },
            { sessionCohorts: { some: { cohort: { mentorId } } } },
          ],
        },
        select: { id: true },
      })
      and.push({ type: 'session', targetId: { in: mentorSessions.map((s) => s.id) } })
    }

    if (and.length) where.AND = and

    const [feedbacks, total, allCohorts, allMentors, scoredForStats] = await Promise.all([
      prisma.feedback.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
              role: true,
              enrollments: {
                where: { cohort: { organizationId } },
                take: 1,
                select: {
                  cohort: { select: { id: true, name: true } },
                },
              },
            },
          },
        },
      }),
      prisma.feedback.count({ where }),
      prisma.cohort.findMany({
        where: { organizationId },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      prisma.user.findMany({
        where: { organizationId, role: 'mentor' },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      // Every feedback matching the current filters (all pages) — used to
      // compute the CSAT / NSAT summary over the whole filtered set.
      prisma.feedback.findMany({ where, select: { answers: true } }),
    ])

    // CSAT = average of the four 0–10 satisfaction ratings across responses.
    // NSAT = % satisfied (avg ≥ 8) − % dissatisfied (avg < 5), range −100…100.
    let csatSum = 0
    let scored = 0
    let satisfied = 0
    let dissatisfied = 0
    for (const fb of scoredForStats) {
      const a = fb.answers as Record<string, number> | null
      if (!a) continue
      const nums = [a.npsClass, a.npsLms, a.facultyApproachable, a.mentorClarity].filter(
        (v) => typeof v === 'number'
      )
      if (nums.length === 0) continue
      const avg = nums.reduce((s, v) => s + v, 0) / nums.length
      csatSum += avg
      scored++
      if (avg >= 8) satisfied++
      else if (avg < 5) dissatisfied++
    }
    const stats = {
      responses: scored,
      csat: scored > 0 ? Math.round((csatSum / scored) * 10) / 10 : 0,
      nsat:
        scored > 0
          ? Math.round((satisfied / scored) * 100) - Math.round((dissatisfied / scored) * 100)
          : 0,
    }

    // Mentor Feedback — per-mentor average of the "how clearly did the mentor
    // explain" rating (answers.mentorClarity) from session feedback, attributed
    // to the session's mentor, over the current filter set.
    const sessionFeedback = await prisma.feedback.findMany({
      where: { ...where, type: 'session' },
      select: { answers: true, targetId: true },
    })
    const sessIds = [...new Set(sessionFeedback.map((f) => f.targetId))]
    const sessMentors = sessIds.length
      ? await prisma.liveSession.findMany({
          where: { id: { in: sessIds } },
          select: {
            id: true,
            mentor: { select: { id: true, name: true } },
            cohort: { select: { mentor: { select: { id: true, name: true } } } },
          },
        })
      : []
    const mentorBySession = new Map<string, { id: string; name: string } | null>(
      sessMentors.map((s) => [s.id, s.mentor ?? s.cohort?.mentor ?? null])
    )
    const mentorAgg = new Map<string, { name: string; sum: number; count: number }>()
    for (const f of sessionFeedback) {
      const a = f.answers as Record<string, number> | null
      const rating = a?.mentorClarity
      if (typeof rating !== 'number') continue
      const m = mentorBySession.get(f.targetId)
      if (!m) continue
      const cur = mentorAgg.get(m.id) ?? { name: m.name, sum: 0, count: 0 }
      cur.sum += rating
      cur.count += 1
      mentorAgg.set(m.id, cur)
    }
    const mentorFeedback = [...mentorAgg.entries()]
      .map(([mentorId, v]) => ({
        mentorId,
        mentorName: v.name,
        avgRating: Math.round((v.sum / v.count) * 10) / 10,
        responses: v.count,
      }))
      .sort((a, b) => b.avgRating - a.avgRating)

    // Enrich feedback with target info (course or session)
    const enrichedFeedbacks = await Promise.all(
      feedbacks.map(async (f) => {
        let targetInfo = null
        // Cohort is derived from what the feedback is actually about:
        //   - course feedback → the learner's enrollment in that course's cohort
        //   - session feedback → the session's own cohort
        let cohortInfo: { id: string; name: string } | null = null

        if (f.type === 'course') {
          const course = await prisma.course.findUnique({
            where: { id: f.targetId },
            select: { id: true, title: true },
          })
          targetInfo = course
          const enrollment = await prisma.cohortLearner.findFirst({
            where: {
              learnerId: f.userId,
              cohort: { courseId: f.targetId, organizationId },
            },
            select: { cohort: { select: { id: true, name: true } } },
          })
          cohortInfo = enrollment?.cohort ?? null
        } else if (f.type === 'session') {
          const liveSession = await prisma.liveSession.findUnique({
            where: { id: f.targetId },
            select: {
              id: true,
              title: true,
              cohort: { select: { id: true, name: true } },
              sessionCohorts: {
                take: 1,
                select: { cohort: { select: { id: true, name: true } } },
              },
            },
          })
          targetInfo = liveSession ? { id: liveSession.id, title: liveSession.title } : null
          cohortInfo =
            liveSession?.cohort ?? liveSession?.sessionCohorts?.[0]?.cohort ?? null
        }

        const { enrollments: _enrollments, ...userWithoutEnrollments } = f.user

        return {
          id: f.id,
          type: f.type,
          rating: f.rating,
          npsScore: f.npsScore,
          comment: f.comment,
          answers: f.answers ?? null,
          linkedinUrl: f.linkedinUrl,
          isTestimonial: f.isTestimonial,
          testimonialType: f.testimonialType,
          isPublished: f.isPublished,
          publishedAt: f.publishedAt,
          adminResponse: f.adminResponse,
          respondedAt: f.respondedAt,
          createdAt: f.createdAt,
          user: userWithoutEnrollments,
          submitterRole: f.user.role,
          target: targetInfo,
          cohort: cohortInfo,
        }
      })
    )

    return successResponse({
      ...paginatedResponse(enrichedFeedbacks, total, page, limit),
      cohorts: allCohorts,
      mentors: allMentors,
      stats,
      mentorFeedback,
    })
  })
}

// POST /api/admin/feedback - Create a feedback/testimonial
export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = await requireRole(['admin'])
    await requireOrganization()

    const organizationId = session.user.organizationId!
    const body = await request.json()

    const {
      userId,
      type,
      targetId,
      rating,
      npsScore,
      comment,
      linkedinUrl,
      isTestimonial,
      testimonialType,
      isPublished,
    } = body

    if (!userId || !type || !targetId) {
      return errorResponse('User, type, and target are required')
    }

    // Verify user belongs to organization
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user || user.organizationId !== organizationId) {
      return errorResponse('User not found')
    }

    // Verify target exists and belongs to organization
    if (type === 'course') {
      const course = await prisma.course.findUnique({
        where: { id: targetId },
      })
      if (!course || course.organizationId !== organizationId) {
        return errorResponse('Course not found')
      }
    } else if (type === 'session') {
      const liveSession = await prisma.liveSession.findUnique({
        where: { id: targetId },
        include: { cohort: true },
      })
      if (!liveSession || !liveSession.cohort || liveSession.cohort.organizationId !== organizationId) {
        return errorResponse('Session not found')
      }
    }

    const feedback = await prisma.feedback.create({
      data: {
        userId,
        type: type as 'course' | 'session',
        targetId,
        rating: rating ?? 0,
        npsScore: npsScore ?? null,
        comment: comment || null,
        linkedinUrl: linkedinUrl || null,
        isTestimonial: isTestimonial || false,
        testimonialType: testimonialType || null,
        isPublished: isPublished || false,
        publishedAt: isPublished ? new Date() : null,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    })

    await logAudit({
      userId: session.user.id,
      organizationId,
      action: AUDIT_ACTIONS.FEEDBACK_CREATED,
      entityType: ENTITY_TYPES.FEEDBACK,
      entityId: feedback.id,
      description: `Created ${isTestimonial ? 'testimonial' : 'feedback'} from ${user.name}`,
    })

    return successResponse(feedback, 201)
  })
}
