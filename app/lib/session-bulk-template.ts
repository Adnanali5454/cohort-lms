/**
 * Bulk-session XLSX template — schema, types, and validator shared by:
 *   • GET /api/sessions/template          (writes the empty template)
 *   • POST /api/sessions/bulk             (validates incoming rows)
 *   • BulkSessionModal (client preview)   (parses + previews the upload)
 *
 * Single source of truth so column order, names, and validation rules can't
 * drift between the template the admin downloads and what the server accepts.
 *
 * All-or-nothing: validateRows() returns either { ok: true, rows: [...] } or
 * { ok: false, errors: [{ row, message }] } — if any row is invalid the API
 * rejects the upload and creates nothing.
 */

export const BULK_COLUMNS = [
  'Title',
  'Description',
  'ScheduledAt',
  'Duration',
  'CohortIds',
  'MeetingProvider',
  'MeetingLink',
  'SendScheduleEmail',
  'SendReminder',
] as const

export type BulkColumn = (typeof BULK_COLUMNS)[number]

export const VALID_PROVIDERS = ['google_meet', 'zoom', 'zoho', 'custom'] as const
export type MeetingProvider = (typeof VALID_PROVIDERS)[number]

/** Max rows accepted in a single bulk upload. Sequential provider API calls
 * (~2-5s each) make larger imports impractical and risk request timeouts. */
export const BULK_ROW_LIMIT = 50

/** Shape passed to the server after a row passes validation. */
export interface ValidatedBulkRow {
  rowNumber: number // 1-based, matches the row label in Excel (header = row 1)
  title: string
  description: string | null
  scheduledAt: string // ISO 8601, UTC
  duration: number // minutes
  cohortIds: string[]
  meetingProvider: MeetingProvider
  meetingLink: string | null
  sendScheduleEmail: boolean
  sendReminder: boolean
}

export interface BulkRowError {
  row: number // 1-based row label (header = 1, first data row = 2)
  message: string
}

export type BulkValidationResult =
  | { ok: true; rows: ValidatedBulkRow[] }
  | { ok: false; errors: BulkRowError[] }

// ── Helpers ─────────────────────────────────────────────────────────────────

const BOOL_TRUE = new Set(['true', 'yes', 'y', '1'])
const BOOL_FALSE = new Set(['false', 'no', 'n', '0'])

function parseBool(value: unknown, defaultValue: boolean): boolean | undefined {
  if (value === undefined || value === null || value === '') return defaultValue
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  const v = String(value).trim().toLowerCase()
  if (BOOL_TRUE.has(v)) return true
  if (BOOL_FALSE.has(v)) return false
  return undefined // signal invalid
}

function normalizeProvider(value: unknown): MeetingProvider | null {
  if (value === undefined || value === null) return null
  const v = String(value).trim().toLowerCase().replace(/\s+|-/g, '_')
  if ((VALID_PROVIDERS as readonly string[]).includes(v)) return v as MeetingProvider
  // Common aliases
  if (v === 'meet' || v === 'googlemeet' || v === 'google') return 'google_meet'
  if (v === 'zoom_meeting' || v === 'zoom_us') return 'zoom'
  if (v === 'zoho_meeting' || v === 'zohomeeting') return 'zoho'
  if (v === 'manual' || v === 'link') return 'custom'
  return null
}

/**
 * Parse a cell value into an ISO-8601 UTC string. Accepts:
 *   • Date object (date-typed cells, already in local time, see rowsFromSheet)
 *   • "YYYY-MM-DDTHH:mm[:ss]" — interpreted in user's local timezone (matches
 *     how the single-create modal's <input type="datetime-local"> behaves)
 *   • "YYYY-MM-DD HH:mm[:ss]" — same as above, with space separator
 */
function parseScheduledAt(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null

  if (value instanceof Date) {
    if (isNaN(value.getTime())) return null
    return value.toISOString()
  }

  const s = String(value).trim().replace(' ', 'T')
  const d = new Date(s)
  if (isNaN(d.getTime())) return null
  return d.toISOString()
}

function parseCohortIds(value: unknown): string[] {
  if (value === undefined || value === null) return []
  return String(value)
    .split(/[,;\s]+/)
    .map((x) => x.trim())
    .filter((x) => x.length > 0)
}

function parseInteger(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null
  const n = typeof value === 'number' ? value : parseInt(String(value).trim(), 10)
  if (!Number.isFinite(n) || !Number.isInteger(n)) return null
  return n
}

// ── Reading the sheet ───────────────────────────────────────────────────────

/**
 * Turn the rows of a sheet (first row = column names) into raw rows. Blank rows
 * are skipped. Excel has no time zones: the reader returns date cells as if they
 * were UTC, so they are moved to the user's own time zone, the same reading that
 * text dates get in parseScheduledAt().
 */
export function rowsFromSheet(data: unknown[][]): RawBulkRow[] {
  const [header = [], ...rows] = data
  return rows
    .filter((row) => row.some((cell) => cell !== null && cell !== ''))
    .map((row) =>
      Object.fromEntries(
        header.map((name, i) => {
          const cell = row[i] ?? ''
          return [String(name ?? '').trim(), cell instanceof Date ? utcFieldsAsLocal(cell) : cell]
        })
      )
    )
}

function utcFieldsAsLocal(d: Date): Date {
  // Rounded to the second: Excel stores times as fractions of a day
  const r = new Date(Math.round(d.getTime() / 1000) * 1000)
  return new Date(
    r.getUTCFullYear(), r.getUTCMonth(), r.getUTCDate(),
    r.getUTCHours(), r.getUTCMinutes(), r.getUTCSeconds()
  )
}

// ── Row validation ──────────────────────────────────────────────────────────

export interface RawBulkRow {
  Title?: unknown
  Description?: unknown
  ScheduledAt?: unknown
  Duration?: unknown
  CohortIds?: unknown
  MeetingProvider?: unknown
  MeetingLink?: unknown
  SendScheduleEmail?: unknown
  SendReminder?: unknown
}

/**
 * Validate one row. `rowNumber` is the 1-based label as it appears in Excel
 * (so the first data row is 2 — error messages reference that for usability).
 */
export function validateRow(
  raw: RawBulkRow,
  rowNumber: number
): { ok: true; data: ValidatedBulkRow } | { ok: false; errors: BulkRowError[] } {
  const errors: BulkRowError[] = []
  const push = (message: string) => errors.push({ row: rowNumber, message })

  const title = typeof raw.Title === 'string' ? raw.Title.trim() : ''
  if (!title) push('Title is required.')
  if (title.length > 200) push('Title must be 200 characters or fewer.')

  const description =
    typeof raw.Description === 'string' && raw.Description.trim().length > 0
      ? raw.Description.trim()
      : null

  const scheduledAt = parseScheduledAt(raw.ScheduledAt)
  if (!scheduledAt) {
    push(
      'ScheduledAt is required and must be a date — use Excel date formatting, or "YYYY-MM-DD HH:mm".'
    )
  } else if (new Date(scheduledAt).getTime() < Date.now() - 60_000) {
    push('ScheduledAt must be in the future.')
  }

  let duration = parseInteger(raw.Duration)
  if (duration === null) duration = 60 // default
  if (duration < 5 || duration > 24 * 60) {
    push('Duration must be between 5 and 1440 minutes.')
  }

  const cohortIds = parseCohortIds(raw.CohortIds)
  if (cohortIds.length === 0) {
    push('CohortIds is required — paste one or more IDs separated by commas.')
  }

  const meetingProvider = normalizeProvider(raw.MeetingProvider)
  if (!meetingProvider) {
    push(
      `MeetingProvider is required — must be one of: ${VALID_PROVIDERS.join(', ')}.`
    )
  }

  const meetingLink =
    typeof raw.MeetingLink === 'string' && raw.MeetingLink.trim().length > 0
      ? raw.MeetingLink.trim()
      : null

  if (meetingProvider === 'custom' && !meetingLink) {
    push('MeetingLink is required when MeetingProvider is "custom".')
  }
  if (meetingLink && !/^https?:\/\//i.test(meetingLink)) {
    push('MeetingLink must start with http:// or https://.')
  }

  const sendScheduleEmail = parseBool(raw.SendScheduleEmail, true)
  if (sendScheduleEmail === undefined) {
    push('SendScheduleEmail must be true/false (or yes/no, 1/0).')
  }
  const sendReminder = parseBool(raw.SendReminder, true)
  if (sendReminder === undefined) {
    push('SendReminder must be true/false (or yes/no, 1/0).')
  }

  if (errors.length > 0) return { ok: false, errors }

  return {
    ok: true,
    data: {
      rowNumber,
      title,
      description,
      scheduledAt: scheduledAt!,
      duration,
      cohortIds,
      meetingProvider: meetingProvider!,
      meetingLink,
      sendScheduleEmail: sendScheduleEmail!,
      sendReminder: sendReminder!,
    },
  }
}

/**
 * Validate every row. All-or-nothing: if any row has errors, the whole batch
 * is rejected (no rows returned). Caller never gets a partial success here.
 */
export function validateRows(rawRows: RawBulkRow[]): BulkValidationResult {
  if (rawRows.length === 0) {
    return { ok: false, errors: [{ row: 0, message: 'The uploaded file has no data rows.' }] }
  }
  if (rawRows.length > BULK_ROW_LIMIT) {
    return {
      ok: false,
      errors: [
        {
          row: 0,
          message: `Too many rows — limit is ${BULK_ROW_LIMIT} sessions per upload.`,
        },
      ],
    }
  }

  const validated: ValidatedBulkRow[] = []
  const errors: BulkRowError[] = []

  rawRows.forEach((raw, idx) => {
    const result = validateRow(raw, idx + 2) // +2: row 1 is the header
    if (result.ok) validated.push(result.data)
    else errors.push(...result.errors)
  })

  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, rows: validated }
}

// ── Example rows for the template ───────────────────────────────────────────

/** Sample rows written into the downloaded template — kept here so the
 *  template generator and any future preview UI share the same examples.
 *  One example per supported MeetingProvider so admins can see all valid
 *  values right in the template without flipping to the Notes sheet. */
export const TEMPLATE_EXAMPLE_ROWS: Record<BulkColumn, string | number | boolean>[] = [
  {
    Title: 'Week 1: Intro to React Hooks',
    Description: 'Live walkthrough of useState, useEffect, and useRef.',
    ScheduledAt: '2026-06-02 19:00',
    Duration: 60,
    CohortIds: 'PASTE_COHORT_ID_HERE',
    MeetingProvider: 'google_meet',
    MeetingLink: '',
    SendScheduleEmail: 'true',
    SendReminder: 'true',
  },
  {
    Title: 'Week 1: Lab — Custom Hooks',
    Description: 'Hands-on session: writing a useDebounce hook.',
    ScheduledAt: '2026-06-03 19:00',
    Duration: 90,
    CohortIds: 'PASTE_COHORT_ID_HERE',
    MeetingProvider: 'zoom',
    MeetingLink: '',
    SendScheduleEmail: 'true',
    SendReminder: 'true',
  },
  {
    Title: 'Week 1: Doubts & QnA',
    Description: 'Open Q&A — bring your blockers.',
    ScheduledAt: '2026-06-04 19:00',
    Duration: 45,
    CohortIds: 'PASTE_COHORT_ID_HERE',
    MeetingProvider: 'zoho',
    MeetingLink: '',
    SendScheduleEmail: 'true',
    SendReminder: 'true',
  },
  {
    Title: 'Week 1: Guest Talk (external link)',
    Description: 'Industry guest joining over a pre-arranged Meet link.',
    ScheduledAt: '2026-06-05 19:00',
    Duration: 60,
    CohortIds: 'COHORT_ID_A,COHORT_ID_B',
    MeetingProvider: 'custom',
    MeetingLink: 'https://meet.example.com/guest-talk',
    SendScheduleEmail: 'true',
    SendReminder: 'false',
  },
]

/** Notes shown on a second sheet — explains each column and the allowed
 *  values, so admins don't have to flip back to the LMS while filling. */
export const TEMPLATE_NOTES: { Column: BulkColumn; Required: string; Notes: string }[] = [
  { Column: 'Title', Required: 'Yes', Notes: 'Session title. Max 200 characters.' },
  { Column: 'Description', Required: 'No', Notes: 'Optional longer description.' },
  {
    Column: 'ScheduledAt',
    Required: 'Yes',
    Notes:
      'Date + time the session starts. Format as an Excel date cell, or paste as "YYYY-MM-DD HH:mm" (interpreted in your browser timezone). Must be in the future.',
  },
  {
    Column: 'Duration',
    Required: 'No (default 60)',
    Notes: 'Length in minutes. Between 5 and 1440.',
  },
  {
    Column: 'CohortIds',
    Required: 'Yes',
    Notes:
      'One or more cohort IDs separated by commas. Download the Cohort Reference file from the import dialog to get the IDs for your org.',
  },
  {
    Column: 'MeetingProvider',
    Required: 'Yes',
    Notes: `One of: ${VALID_PROVIDERS.join(', ')}. Auto-generates the meeting link for google_meet / zoom / zoho. Use "custom" if you want to paste your own link.`,
  },
  {
    Column: 'MeetingLink',
    Required: 'Only when MeetingProvider is "custom"',
    Notes:
      'Full URL starting with http:// or https://. Leave blank for the auto-generated providers.',
  },
  {
    Column: 'SendScheduleEmail',
    Required: 'No (default true)',
    Notes: 'true/false. Whether to send the "session scheduled" email to enrolled learners.',
  },
  {
    Column: 'SendReminder',
    Required: 'No (default true)',
    Notes: 'true/false. Whether to send the "starts in 1 hour" reminder email.',
  },
]
