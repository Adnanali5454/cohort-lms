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

import { requireRole } from '@/app/lib/api-utils'
import { xlsxResponse } from '@/app/lib/xlsx-file'
import {
  type BulkColumn,
  TEMPLATE_EXAMPLE_ROWS,
  TEMPLATE_NOTES,
} from '@/app/lib/session-bulk-template'

export async function GET() {
  // Role check — same as POST /api/sessions
  await requireRole(['admin', 'mentor', 'super_admin'])

  // Column widths keep the template readable when first opened.
  const widths: Record<BulkColumn, number> = {
    Title: 36,
    Description: 50,
    ScheduledAt: 20,
    Duration: 10,
    CohortIds: 40,
    MeetingProvider: 16,
    MeetingLink: 50,
    SendScheduleEmail: 18,
    SendReminder: 14,
  }

  return xlsxResponse('cohort-lms-sessions-template.xlsx', [
    {
      name: 'Sessions', // header + example rows
      columns: Object.entries(widths).map(([header, width]) => ({ header, width })),
      rows: TEMPLATE_EXAMPLE_ROWS,
    },
    {
      name: 'Notes', // what each column means
      columns: [
        { header: 'Column', width: 20 },
        { header: 'Required', width: 30 },
        { header: 'Notes', width: 90 },
      ],
      rows: TEMPLATE_NOTES,
    },
  ])
}
