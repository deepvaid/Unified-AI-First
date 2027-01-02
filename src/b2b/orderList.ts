// A list somebody pastes or uploads: a part number and how many, one to a line. Pure rules: no Vue, no Pinia, no `@/`
// imports (`npm run test:b2b`). Also what reads the products in an emailed order (emailOrder.ts).
//
// People write it in many ways: "10 x TQ-BRK-4471", "TQ-BRK-4471 10", "TQ-BRK-4471, 10", or a name. A line that is not
// clear is never guessed: it offers what it could be.

import { findQuickOrderRows } from './ordering.ts'

/** What a list is read against: a row of Quick order. */
export interface ListRow { key: string; name: string; variantTitle: string; sku: string }
export interface ListLine<R extends ListRow = ListRow> {
  /** Its line in what was pasted, from 1. */
  at: number
  text: string
  /** Null when the line does not say. */
  qty: number | null
  row?: R
  /** What it could be, when it is not clear. */
  options: R[]
}

export const plainCode = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, '')
const UNITS = '(?:pcs?|pieces?|ea|each|units?|sets?|boxes|box|packs?|bottles?)'

/** What a line asks for, and how many: every way to read it, the likeliest first. */
function readings(line: string): { what: string; qty: number | null }[] {
  const found: { what: string; qty: number | null }[] = [{ what: line, qty: null }]
  const add = (what: string | undefined, qty: string | undefined) => { if (what?.trim() && qty) found.push({ what: what.trim(), qty: Number(qty) }) }
  const cells = line.split(/[\t;,]/).map((cell) => cell.trim()).filter(Boolean)
  const number = cells.findIndex((cell) => /^\d+$/.test(cell))
  if (cells.length > 1 && number >= 0) add(cells.filter((_, index) => index !== number)[0], cells[number])
  const first = new RegExp(`^(\\d+)\\s*(?:[x×*]|${UNITS}(?:\\s+of)?)?\\s+(.+)$`, 'i').exec(line)
  if (first) add(first[2], first[1])
  const last = new RegExp(`^(.+?)\\s*(?:[x×*:]\\s*|\\s)(\\d+)\\s*${UNITS}?$`, 'i').exec(line)
  if (last) add(last[1], last[2])
  return found
}

/** How many letters two codes differ by, up to 3. */
function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return Math.min(3, row[b.length]!)
}

/** Reads a list against what can be ordered. Blank lines and a heading ("SKU, Qty") are left out. */
export function readOrderList<R extends ListRow>(text: string, rows: readonly R[]): ListLine<R>[] {
  const bySku = new Map(rows.map((row) => [plainCode(row.sku), row]))
  const lines = text.split(/\r?\n/).map((line, index) => ({ at: index + 1, text: line.trim().replace(/^[-•*]\s+/, '') })).filter(({ text: line }) => line)
  return lines.filter(({ text: line }, index) => index > 0 || /\d/.test(line) || !/\b(sku|part|item|product|qty|quantity)\b/i.test(line)).map(({ at, text: line }) => {
    const ways = readings(line)
    for (const { what, qty } of ways) {
      const row = bySku.get(plainCode(what))
      if (row) return { at, text: line, qty, row, options: [] }
    }
    const { what, qty } = ways.find((way) => way.qty !== null) ?? ways[0]!
    const named = findQuickOrderRows(rows, what)
    if (named.length === 1) return { at, text: line, qty, row: named[0]!, options: [] }
    const code = plainCode(what)
    const close = named.length ? named : rows.map((row) => ({ row, off: distance(plainCode(row.sku), code) })).filter(({ off }) => off < 3).sort((a, b) => a.off - b.off).map(({ row }) => row)
    return { at, text: line, qty, options: close.slice(0, 4) }
  })
}

/** What is left to settle on a line before it can be ordered; '' when nothing is. */
export const listProblem = (line: Pick<ListLine, 'row' | 'qty' | 'options'>): string => {
  if (!line.row) return line.options.length ? 'Which one is it?' : 'No product has this number or name.'
  return line.qty === null ? 'How many?' : line.qty < 1 ? 'Enter 1 or more.' : ''
}
/** The quantities of the lines that are clear, by row: the same product twice is one row with both. */
export function listQuantities(lines: readonly ListLine[]): Record<string, number> {
  const quantities: Record<string, number> = {}
  for (const line of lines) if (line.row && line.qty && !listProblem(line)) quantities[line.row.key] = (quantities[line.row.key] ?? 0) + line.qty
  return quantities
}
