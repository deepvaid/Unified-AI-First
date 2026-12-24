// The rules every dashboard widget reads the date menu by: the dates on screen, the ones they are
// compared with, how a figure's change is stated, how days group into weeks and months, and how far a
// card's line goes. One place, so two cards side by side never answer for different dates.
//
// Pure: type-only imports, so node:test can load it (tests/dashboards/).

import type { DashboardDateGrain, DashboardFilterState, DashboardMetricUnit } from './types'

const MS_PER_DAY = 24 * 60 * 60 * 1000

// ── The dates on screen, and the ones before ─────────────────────────────────

export interface DateWindow {
  currentStart: Date
  currentEnd: Date
  /** The dates `filters.comparison` asks for. With no comparison, the ones just before. */
  previousStart: Date
  previousEnd: Date
  days: number
}

export function startOfDay(date: Date): Date {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

function endOfDay(date: Date): Date {
  const next = new Date(date)
  next.setHours(23, 59, 59, 999)
  return next
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

/** `months` months earlier, on the same day or the last one that month has. */
function monthsBefore(date: Date, months: number): Date {
  const lastDay = new Date(date.getFullYear(), date.getMonth() - months + 1, 0).getDate()
  return new Date(date.getFullYear(), date.getMonth() - months, Math.min(date.getDate(), lastDay))
}

function parseDateInput(value: string | undefined, fallback: Date): Date {
  if (!value) return fallback
  const parsed = new Date(`${value}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? fallback : parsed
}

/** Whole days from `date` to `today`: 0 is today. */
export function daysAgo(date: Date, today: Date): number {
  return Math.round((startOfDay(today).getTime() - startOfDay(date).getTime()) / MS_PER_DAY)
}

/** The dates a filter covers, and the ones they are compared with: what every widget reads, and what the dashboard's date menu shows. */
export function getDateWindow(filters: DashboardFilterState, now: Date = new Date()): DateWindow {
  const today = startOfDay(now)
  let currentStart = addDays(today, -29)
  let currentEnd = today

  switch (filters.rangePreset) {
    case 'today':
      currentStart = today
      currentEnd = today
      break
    case 'yesterday':
      currentStart = addDays(today, -1)
      currentEnd = addDays(today, -1)
      break
    case 'last_7_days':
      currentStart = addDays(today, -6)
      currentEnd = today
      break
    case 'last_90_days':
      currentStart = addDays(today, -89)
      currentEnd = today
      break
    case 'month_to_date':
      currentStart = new Date(today.getFullYear(), today.getMonth(), 1)
      currentEnd = today
      break
    case 'quarter_to_date': {
      const quarterStartMonth = Math.floor(today.getMonth() / 3) * 3
      currentStart = new Date(today.getFullYear(), quarterStartMonth, 1)
      currentEnd = today
      break
    }
    case 'year_to_date':
      currentStart = new Date(today.getFullYear(), 0, 1)
      currentEnd = today
      break
    case 'black_friday_cyber_monday': {
      // Black Friday is the day after the fourth Thursday of November; the range runs to Cyber Monday.
      const blackFriday = (year: number) => {
        const firstThursday = 1 + ((4 - new Date(year, 10, 1).getDay() + 7) % 7)
        return new Date(year, 10, firstThursday + 22)
      }
      const thisYear = blackFriday(today.getFullYear())
      currentStart = today >= thisYear ? thisYear : blackFriday(today.getFullYear() - 1)
      currentEnd = addDays(currentStart, 3)
      break
    }
    case 'custom':
      currentStart = parseDateInput(filters.startDate, currentStart)
      currentEnd = parseDateInput(filters.endDate, currentEnd)
      break
    case 'last_30_days':
    default:
      currentStart = addDays(today, -29)
      currentEnd = today
      break
  }

  if (currentStart > currentEnd) {
    const previous = currentStart
    currentStart = currentEnd
    currentEnd = previous
  }

  const days = daysAgo(currentStart, currentEnd) + 1
  const [previousStart, previousEnd] = previousDates(filters, currentStart, currentEnd, days)
  return {
    currentStart: startOfDay(currentStart),
    currentEnd: endOfDay(currentEnd),
    previousStart: startOfDay(previousStart),
    previousEnd: endOfDay(previousEnd),
    days,
  }
}

function previousDates(filters: DashboardFilterState, start: Date, end: Date, days: number): [Date, Date] {
  if (filters.comparison === 'previous_year') return [monthsBefore(start, 12), monthsBefore(end, 12)]
  // This month so far is read against the same days of last month, as the Profit report does.
  if (filters.rangePreset === 'month_to_date') return [monthsBefore(start, 1), monthsBefore(end, 1)]
  return [addDays(start, -days), addDays(start, -1)]
}

/** Whether there is anything to compare with: a comparison is asked for, and `historyDays` of records reach back to its first day. */
export function canCompare(filters: DashboardFilterState, window: DateWindow, historyDays: number, now: Date = new Date()): boolean {
  return filters.comparison !== 'none' && daysAgo(window.previousStart, now) < historyDays
}

// ── In words ─────────────────────────────────────────────────────────────────

export function shortDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/** "Nov 1–22", "Nov 23 – Dec 22", "Dec 22". */
export function dateSpan(start: Date, end: Date): string {
  if (daysAgo(start, end) === 0) return shortDate(start)
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()
  return sameMonth ? `${shortDate(start)}–${end.getDate()}` : `${shortDate(start)} – ${shortDate(end)}`
}

const FULL_DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/** A range with its year: "Nov 9 – Dec 8, 2026", "Dec 8, 2026", or both years when it crosses one. */
export function rangeText(start: Date, end: Date): string {
  if (daysAgo(start, end) === 0) return FULL_DATE.format(end)
  const from = start.getFullYear() === end.getFullYear() ? shortDate(start) : FULL_DATE.format(start)
  return `${from} – ${FULL_DATE.format(end)}`
}

/** What a change is measured against: `short` on a card ("prev 30d"), `long` in a sentence ("previous 30 days"). Empty with no comparison. */
export function comparedWith(filters: DashboardFilterState, window: DateWindow): { short: string; long: string } {
  const same = (text: string) => ({ short: text, long: text })
  if (filters.comparison === 'none') return same('')
  if (filters.comparison === 'previous_year') return same('previous year')
  if (filters.rangePreset === 'today') return same('yesterday')
  if (filters.rangePreset === 'month_to_date') return same(dateSpan(window.previousStart, window.previousEnd))
  if (window.days === 1) return same('the day before')
  return { short: `prev ${window.days}d`, long: `previous ${window.days} days` }
}

// ── How a figure changed ─────────────────────────────────────────────────────

export interface FigureChange {
  /** Percent for an amount or a count, percentage points for a rate. Null with nothing to compare. */
  delta: number | null
  label: string
}

/** `value` against `previous` (null: nothing to compare with). A rate moves by points: 51% after 47% is up 4, not 8%. */
export function figureChange(value: number, previous: number | null, unit: DashboardMetricUnit): FigureChange {
  if (previous === null) return { delta: null, label: 'No comparison' }
  if (unit !== 'percent' && previous === 0) return value === 0 ? { delta: 0, label: 'No change' } : { delta: null, label: 'New in range' }
  const delta = unit === 'percent' ? value - previous : ((value - previous) / previous) * 100
  if (Math.abs(delta) < 0.05) return { delta: 0, label: 'No change' }
  return { delta, label: `${delta > 0 ? '+' : ''}${delta.toFixed(1)}${unit === 'percent' ? ' pp' : '%'}` }
}

/** Whether a change is good news. Fewer open tickets is. */
export function isGoodChange(delta: number, lowerIsBetter = false): boolean {
  return lowerIsBetter ? delta <= 0 : delta >= 0
}

// ── Days as weeks and months ─────────────────────────────────────────────────

export interface DayGroups {
  /** What the points are. Asking for months of a week gives days: one point is not a trend. */
  grain: DashboardDateGrain
  labels: string[]
  /** Each point's days, as places in the period: `from` (inclusive) to `to` (exclusive), 0 is its first day. */
  groups: Array<{ from: number; to: number }>
}

/**
 * The period's days as the points of a chart. Weeks are seven days ending with the period, and a part
 * week at its start is left out, or the line would open on a dip. Months are the calendar's; a part
 * month says which days it holds.
 */
export function groupDays(window: DateWindow, grain: DashboardDateGrain): DayGroups {
  const { days } = window
  const day = (index: number) => addDays(window.currentStart, index)
  if (grain === 'monthly') {
    const groups: DayGroups['groups'] = []
    for (let from = 0; from < days;) {
      const date = day(from)
      const nextMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1)
      const to = Math.min(days, daysAgo(window.currentStart, nextMonth))
      groups.push({ from, to })
      from = to
    }
    if (groups.length < 2) return groupDays(window, 'weekly')
    const label = ({ from, to }: { from: number; to: number }) => {
      const whole = day(from).getDate() === 1 && day(to).getDate() === 1
      return whole ? day(from).toLocaleDateString('en-US', { month: 'short' }) : dateSpan(day(from), day(to - 1))
    }
    return { grain, labels: groups.map(label), groups }
  }
  const step = grain === 'weekly' && days >= 14 ? 7 : 1
  const points = Math.floor(days / step)
  const first = days - points * step
  const groups = Array.from({ length: points }, (_, index) => ({ from: first + index * step, to: first + (index + 1) * step }))
  return { grain: step === 7 ? 'weekly' : 'daily', labels: groups.map(({ from }) => shortDate(day(from))), groups }
}

/** A figure a day as a figure a group: added up, or for a running total the last day's. */
export function groupValues(daily: readonly number[], groups: DayGroups['groups'], how: 'sum' | 'last' = 'sum'): number[] {
  return groups.map(({ from, to }) => (how === 'last' ? daily[to - 1] ?? 0 : daily.slice(from, to).reduce((sum, value) => sum + value, 0)))
}

// ── The line on a profit card ────────────────────────────────────────────────

/** The days a profit figure's own line covers at the least (`viewFor` in useProfit, WINDOW_DAYS in ownerView). */
const PROFIT_LINE_DAYS = 30

export interface CardLine {
  sparkline: number[]
  sparklineLabels: string[]
  /** What the highest point is: "Peak". */
  peakLabel: string
}

/**
 * A profit figure's line (OwnerKpi.series: a point a day over the last 30 days or, for a longer
 * period, a week's average day) cut to the period on screen, each point named by its own dates. One
 * day is no line, so it keeps its 30 days and says so.
 */
export function profitLine(series: readonly number[], amount: number, window: DateWindow): CardLine {
  const { days, currentEnd } = window
  const covered = Math.max(days, PROFIT_LINE_DAYS)
  if (series.length < covered) {
    return {
      sparkline: [...series],
      sparklineLabels: series.map((_, index) => {
        const back = (series.length - 1 - index) * 7
        return `${dateSpan(addDays(currentEnd, -Math.min(back + 6, days - 1)), addDays(currentEnd, -back))}, daily average`
      }),
      peakLabel: 'Best week avg.',
    }
  }
  // The day itself is the card's own figure: a line of 30 days estimates a missing cost price from all 30.
  const line = days === 1 ? [...series.slice(0, -1), amount] : series.slice(-days)
  return {
    sparkline: line,
    sparklineLabels: line.map((_, index) => shortDate(addDays(currentEnd, index - line.length + 1))),
    peakLabel: days === 1 ? `${PROFIT_LINE_DAYS}-day peak` : 'Peak',
  }
}
