/**
 * GET /api/sessions/template
 *
 * Streams the bulk-session XLSX template back to the admin/mentor. The file
 * has two sheets:
 *   • "Sessions" — the empty form they fill in (header + 2 example rows)
 *   • "Notes"    — column reference (required/optional + format hints)
 *
 * Generated on the fly so any schema change in session-bulk-template.ts is
 * picked up immediately.
 */

import * as XLSX from 'xlsx'
import { requireRole } from '@/app/lib/api-utils'
import {
  BULK_COLUMNS,
  TEMPLATE_EXAMPLE_ROWS,
  TEMPLATE_NOTES,
} from '@/app/lib/session-bulk-template'

export async function GET() {
  // Role check — same as POST /api/sessions
  await requireRole(['admin', 'mentor', 'super_admin'])

  const workbook = XLSX.utils.book_new()

  // Sheet 1: Sessions form (header + example rows)
  const sessionsSheet = XLSX.utils.json_to_sheet(TEMPLATE_EXAMPLE_ROWS, {
    header: [...BULK_COLUMNS],
  })
  // Reasonable column widths so the template is readable when first opened.
  sessionsSheet['!cols'] = [
    { wch: 36 }, // Title
    { wch: 50 }, // Description
    { wch: 20 }, // ScheduledAt
    { wch: 10 }, // Duration
    { wch: 40 }, // CohortIds
    { wch: 16 }, // MeetingProvider
    { wch: 50 }, // MeetingLink
    { wch: 18 }, // SendScheduleEmail
    { wch: 14 }, // SendReminder
  ]
  XLSX.utils.book_append_sheet(workbook, sessionsSheet, 'Sessions')

  // Sheet 2: Column notes
  const notesSheet = XLSX.utils.json_to_sheet(TEMPLATE_NOTES, {
    header: ['Column', 'Required', 'Notes'],
  })
  notesSheet['!cols'] = [{ wch: 20 }, { wch: 30 }, { wch: 90 }]
  XLSX.utils.book_append_sheet(workbook, notesSheet, 'Notes')

  const buffer: Buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'content-type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'content-disposition':
        'attachment; filename="cohort-lms-sessions-template.xlsx"',
      'cache-control': 'no-store',
    },
  })
}
