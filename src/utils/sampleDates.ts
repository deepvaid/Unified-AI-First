// Sample data dated from today, so the demo account never looks abandoned: no campaign "scheduled"
// for a month that has passed, no inbox whose newest ticket is a season old. Commerce orders were
// already dated this way; these helpers do the same for records written with fixed dates.
//
// Pure, and imports by relative `.ts` path so node:test can load it (tests/sample/).

import { localDateKey, parseLocalDateKey } from './localDate.ts'

const DAY_MS = 86_400_000

/** Whole days that bring `anchor` (the newest record of a set) to within a day before `now`. Never negative. */
export function daysToNow(anchor: string, now: number = Date.now()): number {
  return Math.max(0, Math.floor((now - Date.parse(anchor)) / DAY_MS))
}

/** A timestamp moved forward by whole days: the time of day and the gaps between records stay. */
export function shiftDays(timestamp: string, days: number): Date {
  return new Date(Date.parse(timestamp) + days * DAY_MS)
}

/** A date key ("2026-07-10") moved forward by whole days. */
export function shiftDateKey(key: string, days: number): string {
  const date = parseLocalDateKey(key)
  date.setDate(date.getDate() + days)
  return localDateKey(date)
}

/** The same month and day in `year`. */
const inYear = (key: string, year: number): Date => {
  const date = parseLocalDateKey(key)
  return new Date(year, date.getMonth(), date.getDate())
}

/**
 * The latest date with this month and day that is not after today: a "Black Friday" send stays in
 * late November and is this year's once it has passed, last year's before.
 */
export function lastOccurrence(key: string, today: Date): string {
  const thisYear = inYear(key, today.getFullYear())
  return localDateKey(thisYear.getTime() <= today.getTime() ? thisYear : inYear(key, today.getFullYear() - 1))
}

/** The next date with this month and day after today: something "scheduled" is always ahead. */
export function nextOccurrence(key: string, today: Date): string {
  const thisYear = inYear(key, today.getFullYear())
  return localDateKey(thisYear.getTime() > today.getTime() ? thisYear : inYear(key, today.getFullYear() + 1))
}
