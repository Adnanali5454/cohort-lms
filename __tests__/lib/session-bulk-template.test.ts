import { describe, it, expect } from 'vitest'
import writeExcelFile from 'write-excel-file/node'
import { readSheet } from 'read-excel-file/node'
import { rowsFromSheet, validateRows, BULK_COLUMNS, TEMPLATE_EXAMPLE_ROWS } from '@/app/lib/session-bulk-template'
import { xlsxResponse } from '@/app/lib/xlsx-file'

describe('bulk session spreadsheet', () => {
  it('reads back the template that admins download', async () => {
    const response = await xlsxResponse('template.xlsx', [
      { name: 'Sessions', columns: BULK_COLUMNS.map((header) => ({ header, width: 20 })), rows: TEMPLATE_EXAMPLE_ROWS },
      { name: 'Notes', columns: [{ header: 'Column', width: 20 }], rows: [{ Column: 'Title' }] },
    ])
    const rows = rowsFromSheet(await readSheet(Buffer.from(await response.arrayBuffer())))
    expect(rows).toEqual(TEMPLATE_EXAMPLE_ROWS)
  })

  it('treats date cells and text dates as the same local time, and skips blank rows', async () => {
    const buffer = await writeExcelFile([
      ['Title', 'ScheduledAt', 'CohortIds', 'MeetingProvider'],
      ['Date cell', { type: Date, value: new Date(Date.UTC(2999, 5, 2, 19, 5)), format: 'yyyy-mm-dd hh:mm' }, 'c1', 'zoom'],
      [null, null, null, null],
      ['Text date', '2999-06-02 19:05', 'c1', 'zoom'],
    ]).toBuffer()

    const result = validateRows(rowsFromSheet(await readSheet(buffer)))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.rows).toHaveLength(2)
    expect(result.rows[0].scheduledAt).toBe(result.rows[1].scheduledAt)
    expect(result.rows[0].scheduledAt).toBe(new Date(2999, 5, 2, 19, 5).toISOString())
  })
})
