import writeExcelFile, { type SheetData } from 'write-excel-file/node'

export interface WorkbookSheet {
  name: string
  columns: { header: string; width: number }[]
  rows: Record<string, string | number | boolean>[]
}

/** Build an .xlsx download. Each sheet gets a header row, then one row per object. */
export async function xlsxResponse(fileName: string, sheets: WorkbookSheet[]): Promise<Response> {
  const buffer = await writeExcelFile(
    sheets.map(({ name, columns, rows }) => ({
      sheet: name,
      columns: columns.map(({ width }) => ({ width })),
      data: [
        columns.map(({ header }) => header),
        ...rows.map((row) => columns.map(({ header }) => row[header] ?? null)),
      ] as SheetData,
    }))
  ).toBuffer()

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'content-disposition': `attachment; filename="${fileName}"`,
      'cache-control': 'no-store',
    },
  })
}
