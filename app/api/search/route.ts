import { NextRequest } from 'next/server'
import prisma from '@/app/lib/prisma'
import { withApiHandler, requireAuth, successResponse, errorResponse } from '@/app/lib/api-utils'

const MAX_RESULTS = 5

interface SearchResult {
  id: string
  label: string
  description: string
  href: string
}

type SearchResults = Record<string, SearchResult[]>

export async function GET(request: NextRequest) {
  return withApiHandler(async () => {
    const session = await requireAuth()
    const { searchParams } = new URL(request.url)
    const q = searchParams.get('q')?.trim() || ''

    if (q.length < 2) {
      return errorResponse('Query must be at least 2 characters', 400)
    }

    const role = session.user.role
    const userId = session.user.id
    const orgId = session.user.organizationId
    const contains = { contains: q, mode: 'insensitive' as const }

    const results: SearchResults = {}

    if (role === 'super_admin') {
      const [organizations, users] = await Promise.all([
        prisma.organization.findMany({
          where: { OR: [{ name: contains }, { slug: contains }] },
          take: MAX_RESULTS,
          select: { id: true, name: true, slug: true },
        }),
        prisma.user.findMany({
          where: { OR: [{ name: contains }, { email: contains }] },
          take: MAX_RESULTS,
          select: { id: true, name: true, email: true, role: true },
        }),
      ])

      if (organizations.length) {
        results.organizations = organizations.map((o) => ({
          id: o.id,
          label: o.name,
          description: o.slug,
          href: `/superadmin/organizations/${o.id}`,
        }))
      }
      if (users.length) {
        results.users = users.map((u) => ({
          id: u.id,
          label: u.name,
          description: `${u.email} (${u.role})`,
          href: `/superadmin/users`,
        }))
      }

      return successResponse(results)
    }

    // For org-scoped roles (admin, mentor, learner)
    if (!orgId) {
      return successResponse(results)
    }

    if (role === 'admin') {
      const [courses, cohorts, users, assignments, assessments, sessions, placements] = await Promise.all([
        prisma.course.findMany({
          where: { organizationId: orgId, OR: [{ title: contains }, { description: contains }] },
          take: MAX_RESULTS,
          select: { id: true, title: true, status: true },
        }),
        prisma.cohort.findMany({
          where: { organizationId: orgId, name: contains },
          take: MAX_RESULTS,
          select: { id: true, name: true, course: { select: { title: true } } },
        }),
        prisma.user.findMany({
          where: { organizationId: orgId, OR: [{ name: contains }, { email: contains }] },
          take: MAX_RESULTS,
          select: { id: true, name: true, email: true, role: true },
        }),
        prisma.assignment.findMany({
          where: { cohort: { organizationId: orgId }, title: contains },
          take: MAX_RESULTS,
          select: { id: true, title: true, cohort: { select: { id: true, name: true } } },
        }),
        prisma.assessment.findMany({
          where: { cohort: { organizationId: orgId }, title: contains },
          take: MAX_RESULTS,
          select: { id: true, title: true, cohort: { select: { id: true, name: true } } },
        }),
        prisma.liveSession.findMany({
          where: {
            OR: [
              { cohort: { organizationId: orgId }, title: contains },
              { sessionCohorts: { some: { cohort: { organizationId: orgId } } }, title: contains },
            ],
          },
          take: MAX_RESULTS,
          select: { id: true, title: true, scheduledAt: true },
        }),
        prisma.placement.findMany({
          where: { course: { organizationId: orgId }, OR: [{ company: contains }, { role: contains }] },
          take: MAX_RESULTS,
          select: { id: true, company: true, role: true, user: { select: { name: true } } },
        }),
      ])

      if (courses.length) {
        results.courses = courses.map((c) => ({
          id: c.id,
          label: c.title,
          description: c.status,
          href: `/admin/courses/${c.id}`,
        }))
      }
      if (cohorts.length) {
        results.cohorts = cohorts.map((c) => ({
          id: c.id,
          label: c.name,
          description: c.course.title,
          href: `/admin/cohorts/${c.id}`,
        }))
      }
      if (users.length) {
        results.users = users.map((u) => ({
          id: u.id,
          label: u.name,
          description: `${u.email} (${u.role})`,
          href: `/admin/users`,
        }))
      }
      if (assignments.length) {
        results.assignments = assignments.map((a) => ({
          id: a.id,
          label: a.title,
          description: a.cohort?.name ?? 'Course Assignment',
          href: a.cohort ? `/admin/cohorts/${a.cohort.id}` : `/admin/assignments`,
        }))
      }
      if (assessments.length) {
        results.assessments = assessments.map((a) => ({
          id: a.id,
          label: a.title,
          description: a.cohort.name,
          href: `/admin/assessments`,
        }))
      }
      if (sessions.length) {
        results.sessions = sessions.map((s) => ({
          id: s.id,
          label: s.title,
          description: s.scheduledAt ? new Date(s.scheduledAt).toLocaleDateString() : '',
          href: `/admin/sessions`,
        }))
      }
      if (placements.length) {
        results.placements = placements.map((p) => ({
          id: p.id,
          label: `${p.user.name} — ${p.company}`,
          description: p.role,
          href: `/admin/placements`,
        }))
      }

      return successResponse(results)
    }

    if (role === 'mentor') {
      const [courses, cohorts, users, assignments, assessments, sessions] = await Promise.all([
        prisma.course.findMany({
          where: { organizationId: orgId, OR: [{ title: contains }, { description: contains }] },
          take: MAX_RESULTS,
          select: { id: true, title: true, status: true },
        }),
        prisma.cohort.findMany({
          where: { mentorId: userId, name: contains },
          take: MAX_RESULTS,
          select: { id: true, name: true, course: { select: { title: true } } },
        }),
        prisma.user.findMany({
          where: {
            role: 'learner',
            enrollments: { some: { cohort: { mentorId: userId } } },
            OR: [{ name: contains }, { email: contains }],
          },
          take: MAX_RESULTS,
          select: { id: true, name: true, email: true },
        }),
        prisma.assignment.findMany({
          where: { cohort: { mentorId: userId }, title: contains },
          take: MAX_RESULTS,
          select: { id: true, title: true, cohort: { select: { id: true, name: true } } },
        }),
        prisma.assessment.findMany({
          where: { cohort: { mentorId: userId }, title: contains },
          take: MAX_RESULTS,
          select: { id: true, title: true, cohort: { select: { id: true, name: true } } },
        }),
        prisma.liveSession.findMany({
          where: {
            OR: [
              { cohort: { mentorId: userId }, title: contains },
              { sessionCohorts: { some: { cohort: { mentorId: userId } } }, title: contains },
            ],
          },
          take: MAX_RESULTS,
          select: { id: true, title: true, scheduledAt: true },
        }),
      ])

      if (courses.length) {
        results.courses = courses.map((c) => ({
          id: c.id,
          label: c.title,
          description: c.status,
          href: `/mentor/courses/${c.id}`,
        }))
      }
      if (cohorts.length) {
        results.cohorts = cohorts.map((c) => ({
          id: c.id,
          label: c.name,
          description: c.course.title,
          href: `/mentor/cohorts/${c.id}`,
        }))
      }
      if (users.length) {
        results.users = users.map((u) => ({
          id: u.id,
          label: u.name,
          description: u.email,
          href: `/mentor/learners`,
        }))
      }
      if (assignments.length) {
        results.assignments = assignments.map((a) => ({
          id: a.id,
          label: a.title,
          description: a.cohort?.name ?? 'Course Assignment',
          href: `/mentor/assignments`,
        }))
      }
      if (assessments.length) {
        results.assessments = assessments.map((a) => ({
          id: a.id,
          label: a.title,
          description: a.cohort.name,
          href: `/mentor/assessments`,
        }))
      }
      if (sessions.length) {
        results.sessions = sessions.map((s) => ({
          id: s.id,
          label: s.title,
          description: s.scheduledAt ? new Date(s.scheduledAt).toLocaleDateString() : '',
          href: `/mentor/sessions`,
        }))
      }

      return successResponse(results)
    }

    if (role === 'learner') {
      const enrolledCohortIds = (
        await prisma.cohortLearner.findMany({
          where: { learnerId: userId },
          select: { cohortId: true },
        })
      ).map((e) => e.cohortId)

      if (enrolledCohortIds.length === 0) {
        return successResponse(results)
      }

      const [courses, cohorts, assignments, assessments, sessions, certificates] = await Promise.all([
        prisma.course.findMany({
          where: {
            cohorts: { some: { id: { in: enrolledCohortIds } } },
            OR: [{ title: contains }, { description: contains }],
          },
          take: MAX_RESULTS,
          select: { id: true, title: true, status: true },
        }),
        prisma.cohort.findMany({
          where: { id: { in: enrolledCohortIds }, name: contains },
          take: MAX_RESULTS,
          select: { id: true, name: true, course: { select: { title: true } } },
        }),
        prisma.assignment.findMany({
          where: { cohortId: { in: enrolledCohortIds }, title: contains },
          take: MAX_RESULTS,
          select: { id: true, title: true, cohort: { select: { id: true, name: true } } },
        }),
        prisma.assessment.findMany({
          where: { cohortId: { in: enrolledCohortIds }, status: 'published', title: contains },
          take: MAX_RESULTS,
          select: { id: true, title: true, cohort: { select: { id: true, name: true } } },
        }),
        prisma.liveSession.findMany({
          where: {
            OR: [
              { cohortId: { in: enrolledCohortIds }, title: contains },
              { sessionCohorts: { some: { cohortId: { in: enrolledCohortIds } } }, title: contains },
            ],
          },
          take: MAX_RESULTS,
          select: { id: true, title: true, scheduledAt: true },
        }),
        prisma.certificate.findMany({
          where: { learnerId: userId, certificateNumber: contains },
          take: MAX_RESULTS,
          select: { id: true, certificateNumber: true, cohortId: true, status: true },
        }),
      ])

      if (courses.length) {
        results.courses = courses.map((c) => ({
          id: c.id,
          label: c.title,
          description: c.status,
          href: `/learner/courses/${c.id}`,
        }))
      }
      if (cohorts.length) {
        results.cohorts = cohorts.map((c) => ({
          id: c.id,
          label: c.name,
          description: c.course.title,
          href: `/learner/cohorts/${c.id}`,
        }))
      }
      if (assignments.length) {
        results.assignments = assignments.map((a) => ({
          id: a.id,
          label: a.title,
          description: a.cohort?.name ?? 'Course Assignment',
          href: `/learner/assignments`,
        }))
      }
      if (assessments.length) {
        results.assessments = assessments.map((a) => ({
          id: a.id,
          label: a.title,
          description: a.cohort.name,
          href: `/learner/assessments`,
        }))
      }
      if (sessions.length) {
        results.sessions = sessions.map((s) => ({
          id: s.id,
          label: s.title,
          description: s.scheduledAt ? new Date(s.scheduledAt).toLocaleDateString() : '',
          href: `/learner/calendar`,
        }))
      }
      if (certificates.length) {
        results.certificates = certificates.map((c) => ({
          id: c.id,
          label: c.certificateNumber,
          description: c.status,
          href: `/learner/certificates`,
        }))
      }

      return successResponse(results)
    }

    return successResponse(results)
  })
}
