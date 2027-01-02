// Works out a built widget's figures (query.ts) from its records, and hands them to the dashboard's own
// widgets in the shape each of them takes.
//
// Every figure is kept as what it is made of (a sum, what it is divided by, the different people in it)
// until the end, so an average over "All others", a week or the whole period is that average, and never
// an average of averages.
//
// Pure: no `@/` imports, so node:test can load it (tests/dashboards/).

import { addDays, daysAgo, figureChange, groupDays, isGoodChange, shortDate, type DateWindow } from '../stores/dashboards/period.ts'
import { hourLabel, spreadAcrossHours } from '../stores/dashboards/hours.ts'
import type { DashboardDateGrain, DashboardMetricUnit, DashboardTableData, DashboardWidgetData } from '../stores/dashboards/types'
import { formatCurrency, formatCurrencyCents } from '../utils/formatCurrency.ts'
import { MAX_PARTS, TIME, addsUp, canShowChange, fieldOf, filterText, isFilled, measuresOf, rankingOf, type BuilderFilter, type BuilderMeasure, type Fact, type WidgetQuery } from './query.ts'

export const NOT_SET = 'Not set'
export const ALL_OTHERS = 'All others'

// ── A figure while it is being added up ──────────────────────────────────────

interface Tally { sum: number; over: number; each: Set<unknown> | null }
const emptyTally = (): Tally => ({ sum: 0, over: 0, each: null })

function count(tally: Tally, measure: BuilderMeasure, fact: Fact): void {
  if (measure.where && !fact[measure.where]) return
  if (measure.sum) tally.sum += measure.sum === 'rows' ? 1 : Number(fact[measure.sum] ?? 0)
  if (measure.over) tally.over += measure.over === 'rows' ? 1 : Number(fact[measure.over] ?? 0)
  const each = measure.each ?? measure.overEach
  if (each && fact[each] !== null) (tally.each ??= new Set()).add(fact[each])
}

/** The figure, or null where there is nothing to divide by. */
function valueOf(tally: Tally, measure: BuilderMeasure): number | null {
  const people = tally.each?.size ?? 0
  if (measure.each) return people
  if (!measure.over && !measure.overEach) return tally.sum
  const by = measure.overEach ? people : tally.over
  return by ? (tally.sum / by) * (measure.unit === 'percent' ? 100 : 1) : null
}

// ── The result ───────────────────────────────────────────────────────────────

export interface ResultRow {
  label: string
  /** One for each measure; null where there is nothing to work it out from. */
  values: Array<number | null>
  /** The first measure in the period compared with. Undefined with no comparison. */
  before?: number | null
  /** The first measure for each part of the breakdown, in the order of `parts`. */
  cells?: Array<number | null>
}

export interface QueryResult {
  rows: ResultRow[]
  total: ResultRow
  /** The breakdown's values. */
  parts?: string[]
  /** What a row of a split over time covers. */
  grain?: DashboardDateGrain | 'hourly'
  /** The first measure a day, or an hour of a single day, for a single figure's small line. */
  trend?: number[]
  /** How many values are in "All others". */
  others: number
  /** How many records the figures are made of: none is not the same as a figure of 0. */
  matched: number
}

export interface RunOptions {
  window: DateWindow
  grain: DashboardDateGrain
  /** The records reach back to the period compared with, and a comparison is asked for. */
  comparable: boolean
  now?: Date
}

/** The records of a period, given as the days ago it ends and how long it is. They may hold more than the period. */
export type ReadFacts = (to: number, days: number) => readonly Fact[]

const textOf = (fact: Fact, field: string): string => {
  const value = fact[field]
  return value === null || value === undefined || value === '' ? NOT_SET : String(value)
}

function passes(fact: Fact, filters: readonly BuilderFilter[]): boolean {
  return filters.every((filter) => {
    if (filter.op === 'over') return Number(fact[filter.field] ?? 0) > filter.amount!
    if (filter.op === 'under') return Number(fact[filter.field] ?? 0) < filter.amount!
    return filter.values.includes(textOf(fact, filter.field)) === (filter.op === 'is')
  })
}

export function runQuery(query: WidgetQuery, read: ReadFacts, { window, grain, comparable, now = new Date() }: RunOptions): QueryResult {
  const measures = measuresOf(query)
  const first = measures[0]!
  const filters = query.filters.filter(isFilled)
  const { days } = window
  const to = daysAgo(window.currentEnd, now)
  const toBefore = daysAgo(window.previousEnd, now)
  const daysBefore = daysAgo(window.previousStart, now) - toBefore + 1
  const compared = comparable && query.compare && canShowChange(query)
  const overTime = query.by === TIME

  /** Calls `take` with each record a measure counts in a period, and its place from the period's first day (below 0: before it). */
  const each = (end: number, length: number, measure: BuilderMeasure, take: (fact: Fact, day: number) => void) => {
    for (const fact of read(end, length)) {
      if (fact.day < end || (!measure.toDate && fact.day >= end + length) || !passes(fact, filters)) continue
      take(fact, end + length - 1 - fact.day)
    }
  }
  const whole = (end: number, length: number, measure: BuilderMeasure): number | null => {
    const tally = emptyTally()
    each(end, length, measure, (fact) => count(tally, measure, fact))
    return valueOf(tally, measure)
  }
  let matched = 0
  each(to, days, first, () => { matched += 1 })
  const total: ResultRow = {
    label: 'Total',
    values: measures.map((measure) => whole(to, days, measure)),
    ...(compared ? { before: whole(toBefore, daysBefore, first) } : {}),
  }

  /** The breakdown's values, largest first, and which one a record is in. */
  const partsOf = (): { parts: string[]; placeOf: (fact: Fact) => number } | null => {
    if (!query.breakdown) return null
    const field = query.breakdown
    const sizes = new Map<string, Tally>()
    each(to, days, first, (fact) => count(mapTally(sizes, textOf(fact, field)), first, fact))
    const names = ordered(sizes, query.source, field, (tally) => valueOf(tally, first) ?? 0)
    const shown = names.length > MAX_PARTS + 1 ? names.slice(0, MAX_PARTS) : names
    const places = new Map(shown.map((name, place) => [name, place]))
    const parts = shown.length < names.length ? [...shown, ALL_OTHERS] : shown
    return { parts, placeOf: (fact) => places.get(textOf(fact, field)) ?? shown.length }
  }
  const split = partsOf()

  if (!query.by) {
    // An average has no shape within a day.
    const shape = days > 1 ? line(first, to, days, groupDays(window, 'daily').groups) : addsUp(first) ? hours(first, to) : undefined
    return { rows: [total], total, others: 0, matched, trend: shape?.map((value) => value ?? 0) }
  }

  /** A measure at each point of a period. One that counts everyone so far runs on from what was there before. */
  function line(measure: BuilderMeasure, end: number, length: number, groups: ReadonlyArray<{ from: number; to: number }>, only?: (fact: Fact) => boolean): Array<number | null> {
    const points = groups.map(emptyTally)
    each(end, length, measure, (fact, day) => {
      if (only && !only(fact)) return
      // Everyone so far: a record counts at its own point and at every later one.
      const place = measure.toDate ? groups.findIndex((group) => day < group.to) : groups.findIndex((group) => day >= group.from && day < group.to)
      for (let at = place; at >= 0 && at < points.length; at += measure.toDate ? 1 : points.length) count(points[at]!, measure, fact)
    })
    return points.map((tally) => valueOf(tally, measure))
  }

  /**
   * A single day is drawn by the hour, as the ready-made widgets draw it: one point is not a trend. The
   * records keep the day alone, so what adds up is spread over its hours and an average is the day's own.
   */
  function hours(measure: BuilderMeasure, end: number, only?: (fact: Fact) => boolean): Array<number | null> {
    const wholeDay = [{ from: 0, to: 1 }]
    const day = line(measure, end, 1, wholeDay, only)[0]!
    if (!addsUp(measure)) return Array.from({ length: 24 }, () => day)
    if (!measure.toDate) return spreadAcrossHours(day ?? 0)
    const joined = line({ ...measure, toDate: false }, end, 1, wholeDay, only)[0] ?? 0
    let running = (day ?? 0) - joined
    return spreadAcrossHours(joined).map((more) => (running += more))
  }

  if (overTime) {
    const byHour = days === 1
    const { labels, groups, grain: drawn } = byHour
      ? { labels: Array.from({ length: 24 }, (_, hour) => hourLabel(hour)), groups: [], grain: 'hourly' as const }
      : groupDays(window, grain)
    const pointsOf = (measure: BuilderMeasure, end: number, length: number, only?: (fact: Fact) => boolean) =>
      (byHour ? hours(measure, end, only) : line(measure, end, length, groups, only))
    const lines = measures.map((measure) => pointsOf(measure, to, days))
    const before = compared ? pointsOf(first, toBefore, daysBefore) : null
    const cells = split?.parts.map((_, place) => pointsOf(first, to, days, (fact) => split.placeOf(fact) === place))
    return {
      rows: labels.map((label, at) => ({
        label,
        values: lines.map((values) => values[at]!),
        ...(before ? { before: before[at]! } : {}),
        ...(cells ? { cells: cells.map((values) => values[at]!) } : {}),
      })),
      total,
      parts: split?.parts,
      grain: drawn,
      others: 0,
      matched,
    }
  }

  // ── Split by a field ──
  const field = query.by
  interface Group { tallies: Tally[]; before: Tally; cells: Tally[] }
  const groups = new Map<string, Group>()
  const newGroup = (): Group => ({ tallies: measures.map(emptyTally), before: emptyTally(), cells: split?.parts.map(emptyTally) ?? [] })
  const groupOf = (name: string): Group => {
    let group = groups.get(name)
    if (!group) groups.set(name, (group = newGroup()))
    return group
  }
  measures.forEach((measure, place) => each(to, days, measure, (fact) => {
    const group = groupOf(textOf(fact, field))
    count(group.tallies[place]!, measure, fact)
    if (split && !place) count(group.cells[split.placeOf(fact)]!, measure, fact)
  }))
  const { sort, limit, rest: withRest } = rankingOf(query)
  const names = ordered(new Map([...groups].map(([name, group]) => [name, group.tallies[0]!])), query.source, field, (tally) => valueOf(tally, first) ?? 0, sort)
  // One value past the limit is shown as itself: "All others" would only hide its name.
  const shown = names.slice(0, withRest && names.length === limit + 1 ? names.length : limit)
  const isShown = new Set(shown)
  if (compared) {
    each(toBefore, daysBefore, first, (fact) => {
      const name = textOf(fact, field)
      // A value that was only there before still belongs to "All others".
      count(groupOf(name).before, first, fact)
    })
  }
  const rowOf = (label: string, group: Group): ResultRow => ({
    label,
    values: group.tallies.map((tally, place) => valueOf(tally, measures[place]!)),
    ...(compared ? { before: valueOf(group.before, first) } : {}),
    ...(split ? { cells: group.cells.map((tally) => valueOf(tally, first)) } : {}),
  })
  const rows = shown.map((name) => rowOf(name, groups.get(name)!))
  const others = names.length - shown.length
  if (others > 0 && withRest) {
    const rest = newGroup()
    for (const [name, group] of groups) {
      if (isShown.has(name)) continue
      group.tallies.forEach((tally, place) => merge(rest.tallies[place]!, tally))
      group.cells.forEach((tally, place) => merge(rest.cells[place]!, tally))
      merge(rest.before, group.before)
    }
    rows.push(rowOf(ALL_OTHERS, rest))
  }
  return { rows, total, parts: split?.parts, others, matched }
}

function mapTally(tallies: Map<string, Tally>, name: string): Tally {
  let tally = tallies.get(name)
  if (!tally) tallies.set(name, (tally = emptyTally()))
  return tally
}

function merge(into: Tally, from: Tally): void {
  into.sum += from.sum
  into.over += from.over
  if (from.each) from.each.forEach((value) => (into.each ??= new Set()).add(value))
}

/** The names in the field's own order where it has one, else by size or by name. */
function ordered(tallies: Map<string, Tally>, source: WidgetQuery['source'], field: string, sizeOf: (tally: Tally) => number, sort: WidgetQuery['sort'] = 'high'): string[] {
  const order = fieldOf(source, field)?.order
  const names = [...tallies.keys()]
  if (order) {
    const place = (name: string) => (order.includes(name) ? order.indexOf(name) : order.length)
    return names.sort((a, b) => place(a) - place(b) || a.localeCompare(b))
  }
  if (sort === 'name') return names.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  const size = new Map([...tallies].map(([name, tally]) => [name, sizeOf(tally)]))
  return names.sort((a, b) => (sort === 'low' ? size.get(a)! - size.get(b)! : size.get(b)! - size.get(a)!) || a.localeCompare(b))
}

// ── For the dashboard's widgets ──────────────────────────────────────────────

/** "$31,065", "$53.99", "42.3%", "1,284", "1.8". A dash where there is nothing to work it out from. */
export function figureText(value: number | null, unit: DashboardMetricUnit): string {
  if (value === null) return '—'
  if (unit === 'currency') return Math.abs(value) >= 100 ? formatCurrency(value) : formatCurrencyCents(value)
  if (unit === 'percent') return `${value.toFixed(1)}%`
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 1 }).format(value)
}

const changeOf = (row: ResultRow, measure: BuilderMeasure) => figureChange(row.values[0] ?? 0, row.before ?? null, measure.unit)
/** The change as a list or a legend shows it; empty with nothing to compare. */
export const changeText = (row: ResultRow, measure: BuilderMeasure): string => {
  if (row.before === undefined || row.values[0] === null) return ''
  const change = changeOf(row, measure)
  return change.delta === null ? 'New' : change.label
}

/** The result in the shape the chosen chart's widget takes. `against` names the period compared with. */
export function widgetDataOf(query: WidgetQuery, result: QueryResult, window: DateWindow, against = ''): DashboardWidgetData {
  const measures = measuresOf(query)
  const first = measures[0]!
  const { rows, total, parts } = result
  const number = (value: number | null) => value ?? 0

  switch (query.chart) {
    case 'kpi': {
      const change = changeOf(total, first)
      const { trend } = result
      const byHour = window.days === 1
      return {
        kind: 'kpi',
        unit: first.unit,
        value: number(total.values[0]!),
        formattedValue: figureText(total.values[0]!, first.unit),
        delta: total.values[0] === null ? null : change.delta,
        deltaLabel: total.before === undefined ? 'No comparison' : change.label,
        previousValue: total.before ?? undefined,
        helperText: filterText(query) || (first.help ?? first.label),
        ...(trend ? { sparkline: trend, sparklineLabels: trend.map((_, at) => (byHour ? hourLabel(at) : shortDate(addDays(window.currentStart, at)))), peakLabel: byHour ? 'Peak hour' : 'Peak' } : {}),
      }
    }
    case 'donut':
      return {
        kind: 'donut',
        variant: 'ring',
        segments: rows.map((row) => {
          const change = changeText(row, first)
          return {
            label: row.label,
            value: Math.max(0, number(row.values[0]!)),
            formattedValue: figureText(row.values[0]!, first.unit),
            ...(change ? { delta: change, deltaPositive: isGoodChange(changeOf(row, first).delta ?? 0, first.lowerIsBetter) } : {}),
          }
        }),
        centerValue: figureText(total.values[0]!, first.unit),
        centerCaption: first.unit === 'currency' ? 'total' : first.label.toLowerCase(),
        ...(total.before !== undefined && against ? { comparedWith: against } : {}),
      }
    case 'list': {
      const largest = Math.max(...rows.filter((row) => row.label !== ALL_OTHERS).map((row) => number(row.values[0]!)), 0) || 1
      return {
        kind: 'bar_list',
        rows: rows.map((row) => {
          const share = addsUp(first) && total.values[0] ? `${((number(row.values[0]!) / total.values[0]) * 100).toFixed(1)}% of total` : ''
          const change = changeText(row, first)
          return {
            label: row.label,
            value: figureText(row.values[0]!, first.unit),
            pct: Math.max(0, Math.min(100, Math.round((number(row.values[0]!) / largest) * 100))),
            ...(share || change ? { meta: [share, change].filter(Boolean).join(' · ') } : {}),
          }
        }),
      }
    }
    case 'table':
      return tableOf(query, result)
    default: {
      const series = parts
        ? parts.map((name, place) => ({ name, data: rows.map((row) => number(row.cells![place]!)) }))
        : measures.map((measure, place) => ({ name: measure.label, data: rows.map((row) => number(row.values[place]!)) }))
      const compares = total.before !== undefined && query.by === TIME
      return {
        kind: 'series',
        unit: first.unit,
        labels: rows.map((row) => row.label),
        series: compares ? [...series, { name: 'Period before', data: rows.map((row) => number(row.before ?? null)), isComparison: true }] : series,
        ...(series.length > 1 ? { peers: true } : {}),
        ...(result.grain ? { grain: result.grain } : {}),
        ...(compares && against ? { comparedWith: against } : {}),
      }
    }
  }
}

/** Every figure as rows and columns, whichever chart is chosen: the Table widget, and "The figures" under the builder's preview. */
export function tableOf(query: WidgetQuery, result: QueryResult): DashboardTableData {
  const measures = measuresOf(query)
  const first = measures[0]!
  const { rows, total, parts } = result
  const compares = total.before !== undefined
  const label = query.by === TIME
    ? { hourly: 'Hour', daily: 'Day', weekly: 'Week from', monthly: 'Month' }[result.grain ?? 'daily']
    : fieldOf(query.source, query.by)?.label ?? 'Figure'
  const lines = query.by ? [...rows, ...(rows.length > 1 && !parts ? [total] : [])] : [{ ...total, label: first.label }]
  return {
    kind: 'table',
    columns: [
      { key: 'label', label },
      ...(parts
        ? parts.map((name, place) => ({ key: `c${place}`, label: name, align: 'end' as const }))
        : measures.map((measure, place) => ({ key: `c${place}`, label: query.by ? measure.label : 'Value', align: 'end' as const }))),
      ...(compares ? [{ key: 'before', label: 'Period before', align: 'end' as const }, { key: 'change', label: 'Change', align: 'end' as const }] : []),
    ],
    rows: lines.map((row) => ({
      label: row.label,
      ...Object.fromEntries((parts ? row.cells ?? [] : row.values).map((value, place) => [`c${place}`, figureText(value, parts ? first.unit : measures[place]!.unit)])),
      ...(compares ? { before: figureText(row.before ?? null, first.unit), change: changeText(row, first) || '—' } : {}),
    })),
  }
}
