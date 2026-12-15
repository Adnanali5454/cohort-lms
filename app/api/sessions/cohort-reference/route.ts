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

import * as XLSX from 'xlsx'
import prisma from '@/app/lib/prisma'
import { requireRole } from '@/app/lib/api-utils'

interface CohortRow {
  'Cohort ID': string
  'Cohort Name': string
  Course: string
  Mentor: string
  Status: string
  'Enrolled Learners': number
}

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

  const rows: CohortRow[] = cohorts.map((c) => ({
    'Cohort ID': c.id,
    'Cohort Name': c.name,
    Course: c.course?.title ?? '',
    Mentor: c.mentor?.name ?? '—',
    Status: c.status,
    'Enrolled Learners': c._count.learners,
  }))

  const workbook = XLSX.utils.book_new()
  const sheet = XLSX.utils.json_to_sheet(rows, {
    header: ['Cohort ID', 'Cohort Name', 'Course', 'Mentor', 'Status', 'Enrolled Learners'],
  })
  sheet['!cols'] = [
    { wch: 30 }, // Cohort ID
    { wch: 36 }, // Cohort Name
    { wch: 36 }, // Course
    { wch: 24 }, // Mentor
    { wch: 12 }, // Status
    { wch: 18 }, // Enrolled Learners
  ]
  XLSX.utils.book_append_sheet(workbook, sheet, 'Cohorts')

  const buffer: Buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'content-type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'content-disposition':
        'attachment; filename="cohort-lms-cohorts.xlsx"',
      'cache-control': 'no-store',
    },
  })
}
