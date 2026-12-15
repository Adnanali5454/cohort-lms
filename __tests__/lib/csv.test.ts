import { describe, it, expect } from 'vitest'
import { buildCsv } from '@/app/lib/csv'

describe('buildCsv', () => {
  it('joins headers with commas', () => {
    const out = buildCsv(['a', 'b', 'c'], [])
    expect(out).toBe('a,b,c')
  })

  it('writes one row per data array using CRLF separators', () => {
    const out = buildCsv(['x', 'y'], [
      ['1', '2'],
      ['3', '4'],
    ])
    expect(out).toBe('x,y\r\n1,2\r\n3,4')
  })

  it('quotes a cell that contains a comma', () => {
    const out = buildCsv(['a'], [['hello, world']])
    expect(out).toBe('a\r\n"hello, world"')
  })

  it('escapes embedded double-quotes by doubling them', () => {
    const out = buildCsv(['a'], [['she said "hi"']])
    expect(out).toBe('a\r\n"she said ""hi"""')
  })

  it('quotes cells containing newline characters', () => {
    const out = buildCsv(['a'], [['line1\nline2']])
    expect(out).toBe('a\r\n"line1\nline2"')
  })

  it('quotes cells containing carriage returns', () => {
    const out = buildCsv(['a'], [['line1\rline2']])
    expect(out).toBe('a\r\n"line1\rline2"')
  })

  it('leaves simple cells unquoted', () => {
    const out = buildCsv(['name', 'role'], [['Priya', 'mentor']])
    expect(out).toBe('name,role\r\nPriya,mentor')
  })

  it('handles empty cells', () => {
    const out = buildCsv(['a', 'b'], [['', 'value']])
    expect(out).toBe('a,b\r\n,value')
  })

  it('handles rows of varying value types serialised to strings', () => {
    // Sanity check that the function does no implicit number conversion;
    // it's the caller's job to stringify everything first.
    const out = buildCsv(
      ['Session Name', 'Date of Session', 'Taken By', 'Duration'],
      [
        ['JavaScript Fundamentals Review', '17 Feb 2026, 12:43 AM', 'Rahul Mehta', '60 min'],
        ['Presentations, Final', '5 Apr 2026, 09:00 PM', 'Aishwarya', '60 min'],
      ]
    )
    expect(out).toContain('Session Name,Date of Session,Taken By,Duration')
    // The second row's title has a comma so must be quoted.
    expect(out).toContain('"Presentations, Final"')
  })
})
