// What a built widget's figures say, in one sentence, and the same figures short enough to stand beside its
// card. The sentence is only written when it is true and says something; otherwise there is none.
//
// Pure: no `@/` imports, so node:test can load it (tests/dashboards/).

import { figureChange } from '../stores/dashboards/period.ts'
import { TIME, addsUp, fieldOf, inSentence, measuresOf, type WidgetQuery } from './query.ts'
import { ALL_OTHERS, NOT_SET, changeText, figureText, type QueryResult, type ResultRow } from './run.ts'

/** A share in words where a word is truer to how it is read: 49.8% is "about half". */
function shareText(share: number): string {
  if (share >= 99.95) return 'all'
  const words: Array<[from: number, to: number, text: string]> = [[97, 99.95, 'nearly all'], [73, 77, 'about three quarters'], [65, 68.5, 'about two thirds'], [47.5, 52.5, 'about half'], [31.5, 35, 'about a third'], [23.5, 26.5, 'about a quarter']]
  return words.find(([from, to]) => share >= from && share < to)?.[2] ?? (share < 1 ? 'under 1%' : `${Math.round(share)}%`)
}

const named = (label: string) => label !== ALL_OTHERS && label !== NOT_SET

/** The one that stands alone at the top, or at the bottom. Undefined when two share the place. */
function alone<T>(items: readonly T[], sizeOf: (item: T) => number, end: 'high' | 'low' = 'high'): T | undefined {
  const sorted = [...items].sort((a, b) => (end === 'high' ? sizeOf(b) - sizeOf(a) : sizeOf(a) - sizeOf(b)))
  return sorted.length > 1 && sizeOf(sorted[0]!) === sizeOf(sorted[1]!) ? undefined : sorted[0]
}

/** Each part of a breakdown over every row. Null where they would not come to the whole: averages, or rows that are not shown. */
function partSums(query: WidgetQuery, { rows, parts, others }: QueryResult): Array<{ label: string; size: number }> | null {
  const measure = measuresOf(query)[0]!
  const hidden = others > 0 && !rows.some((row) => row.label === ALL_OTHERS)
  if (!parts || !addsUp(measure) || hidden) return null
  const sums = parts.map((label, place) => {
    const cells = rows.map((row) => row.cells?.[place] ?? 0)
    return { label, size: measure.toDate && query.by === TIME ? cells[cells.length - 1] ?? 0 : cells.reduce((sum, cell) => sum + cell, 0) }
  })
  return sums.some((part) => part.size < 0) ? null : sums
}

/** What the figures say. `against` names the period compared with: "previous 30 days". */
export function findingOf(query: WidgetQuery, result: QueryResult, against = ''): string | null {
  const measure = measuresOf(query)[0]!
  const { rows, total, parts, grain, others } = result
  const whole = total.values[0]
  if (!whole) return null
  const name = inSentence(measure.label)
  const sizeOf = (row: ResultRow) => row.values[0]!
  const makesUp = (label: string, size: number) => `${label} makes up ${shareText((size / whole) * 100)} of ${name}`

  if (parts) {
    const sums = partSums(query, result)
    const largest = sums && alone(sums.filter((part) => named(part.label)), (part) => part.size)
    return largest?.size ? makesUp(largest.label, largest.size) : null
  }

  if (!query.by || query.by === TIME) {
    if (total.before !== undefined && against) {
      const { delta } = figureChange(whole, total.before, measure.unit)
      if (delta === null) return null
      // "the previous 30 days", but "yesterday" and "Dec 1–9".
      const then = against.startsWith('previous') ? `the ${against}` : against
      if (delta === 0) return `${measure.label} level with ${then}`
      return `${measure.label} ${delta > 0 ? 'up' : 'down'} ${Math.abs(delta).toFixed(1)}${measure.unit === 'percent' ? ' points' : '%'} on ${then}`
    }
    // A day's hours are spread by rule, and a running total is highest at its end: neither is a finding.
    if (!query.by || measure.toDate || grain === 'hourly') return null
    const best = alone(rows.filter((row) => row.values[0] !== null), sizeOf)
    if (!best) return null
    const at = `at ${figureText(sizeOf(best), measure.unit)}`
    return `${measure.label} peaked ${grain === 'weekly' ? 'in the week from' : grain === 'monthly' ? 'in' : 'on'} ${best.label}, ${at}`
  }

  const known = rows.filter((row) => named(row.label) && row.values[0] !== null)
  const ranked = !fieldOf(query.source, query.by)?.order && query.chart !== 'donut'
  if (ranked && query.sort === 'low') {
    const lowest = known.length > 1 ? alone(known, sizeOf, 'low') : undefined
    return lowest ? `${lowest.label} has the lowest ${name}, at ${figureText(sizeOf(lowest), measure.unit)}` : null
  }
  // By name, the highest may be among the rows that are not shown.
  if (ranked && query.sort === 'name' && others > 0) return null
  const highest = alone(known, sizeOf)
  if (!highest || !sizeOf(highest)) return null
  if (addsUp(measure) && known.every((row) => sizeOf(row) >= 0) && sizeOf(highest) <= whole) return makesUp(highest.label, sizeOf(highest))
  return known.length > 1 ? `${highest.label} has the highest ${name}, at ${figureText(sizeOf(highest), measure.unit)}` : null
}

const percentText = (share: number): string => (share > 0 && share < 1 ? '<1%' : `${Math.round(share)}%`)

/** Whether the figures have more columns than the side card: one for each part, or more than two measures. */
export const needsTable = (query: WidgetQuery): boolean => !!query.breakdown || query.measures.length > 2

export interface SideRow {
  label: string
  values: string[]
  /** The first figure in the period compared with. */
  before?: string
  /** The change from it, or the row's share of the whole. */
  note?: string
}

/**
 * The figures in the width of a side card: a name, one or two figures and a note. A breakdown has its parts
 * here, and its rows in a table of their own (`needsTable`). Null when nothing fits: more than two figures, or
 * parts that do not come to a whole.
 */
export function sideOf(query: WidgetQuery, result: QueryResult): { heads: string[]; rows: SideRow[]; total?: SideRow } | null {
  const measures = measuresOf(query)
  const first = measures[0]!
  const whole = result.total.values[0]
  if (measures.length > 2) return null
  if (result.parts) {
    const sums = partSums(query, result)
    if (!sums || !whole) return null
    return { heads: [first.label], rows: sums.map(({ label, size }) => ({ label, values: [figureText(size, first.unit)], note: percentText((size / whole) * 100) })), total: { label: 'Total', values: [figureText(whole, first.unit)] } }
  }
  const shares = !!query.by && query.by !== TIME && measures.length === 1 && addsUp(first) && !!whole && result.rows.every((row) => (row.values[0] ?? 0) >= 0)
  const sideRow = (row: ResultRow): SideRow => {
    const share = shares ? ((row.values[0] ?? 0) / whole!) * 100 : null
    return {
      label: row.label,
      values: row.values.map((value, place) => figureText(value, measures[place]!.unit)),
      ...(row.before !== undefined ? { before: figureText(row.before, first.unit), note: changeText(row, first) || '—' } : share !== null ? { note: percentText(share) } : {}),
    }
  }
  const rows = (query.by ? result.rows : [{ ...result.total, label: first.label }]).map(sideRow)
  const { note, ...total } = sideRow(result.total)
  return { heads: measures.map((measure) => measure.label), rows, ...(query.by && rows.length > 1 ? { total: result.total.before !== undefined ? { ...total, note } : total } : {}) }
}

/** The widget's own figures as a few sizes, for the small drawing on each choice of chart. */
export function sketchOf(query: WidgetQuery, result: QueryResult): number[] {
  const sizes = query.by ? result.rows.filter((row) => row.label !== ALL_OTHERS).map((row) => Math.max(0, row.values[0] ?? 0)) : result.trend ?? []
  const points = query.by && query.by !== TIME ? 5 : 12
  if (sizes.length <= points || points === 5) return sizes.slice(0, points)
  return Array.from({ length: points }, (_, place) => sizes[Math.round((place * (sizes.length - 1)) / (points - 1))]!)
}
