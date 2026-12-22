/**
 * GET /api/sessions/cohort-reference
 *
 * Returns an XLSX file listing every cohort the caller is allowed to schedule
 * sessions for, so they can copy the IDs into the CohortIds column of the
 * bulk template.
 *
 * Scope:
 *   • admin/super_admin → all cohorts in their organization (or all, for
 *     super_admin without an org)
 *   • mentor            → only cohorts they're assigned to
 *
 * The columns mirror what an admin looking at the sessions page already sees,
 * plus the ID column which is the whole point of this download.
 */

import prisma from '@/app/lib/prisma'
import { requireRole } from '@/app/lib/api-utils'
import { xlsxResponse } from '@/app/lib/xlsx-file'

export async function GET() {
  const session = await requireRole(['admin', 'mentor', 'super_admin'])

  // Scope by role — matches the rules in app/api/sessions/route.ts
  const where: Record<string, unknown> = {}
  if (session.user.role === 'mentor') {
    where.mentorId = session.user.id
  } else if (session.user.role === 'admin' && session.user.organizationId) {
    where.organizationId = session.user.organizationId
  }
  // super_admin: no filter — sees everything.

  const cohorts = await prisma.cohort.findMany({
    where,
    select: {
      id: true,
      name: true,
      status: true,
      course: { select: { title: true } },
      mentor: { select: { name: true } },
      _count: { select: { learners: true } },
    },
    orderBy: [{ status: 'asc' }, { name: 'asc' }],
  })

  const rows = cohorts.map((c) => ({
    'Cohort ID': c.id,
    'Cohort Name': c.name,
    Course: c.course?.title ?? '',
    Mentor: c.mentor?.name ?? '—',
    Status: c.status,
    'Enrolled Learners': c._count.learners,
  }))

  return xlsxResponse('cohort-lms-cohorts.xlsx', [
    {
      name: 'Cohorts',
      columns: [
        { header: 'Cohort ID', width: 30 },
        { header: 'Cohort Name', width: 36 },
        { header: 'Course', width: 36 },
        { header: 'Mentor', width: 24 },
        { header: 'Status', width: 12 },
        { header: 'Enrolled Learners', width: 18 },
      ],
      rows,
    },
  ])
}
