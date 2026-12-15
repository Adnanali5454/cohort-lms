/**
 * Build a UTF-8 CSV string from a header row + data rows.
 * Cells containing commas, double-quotes, or newlines are double-quoted
 * and internal double-quotes are doubled per RFC 4180.
 */
export function buildCsv(headers: string[], rows: string[][]): string {
  const escape = (cell: string) => {
    if (/[",\n\r]/.test(cell)) return `"${cell.replace(/"/g, '""')}"`
    return cell
  }
  const out: string[] = []
  out.push(headers.map(escape).join(','))
  for (const r of rows) out.push(r.map(escape).join(','))
  return out.join('\r\n')
}
