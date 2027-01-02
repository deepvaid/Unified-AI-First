// The same order again on a schedule. Pure rules: no Vue, no Pinia, no `@/` imports (`npm run test:b2b`). Prices are
// those of the day each order is placed, like every order's.

import { isKeptLines } from './savedLists.ts'
import type { KeptLine } from './savedLists.ts'

export const RHYTHMS = [
  { value: 'week', title: 'Every week', days: 7 },
  { value: '2-weeks', title: 'Every 2 weeks', days: 14 },
  { value: '4-weeks', title: 'Every 4 weeks', days: 28 },
  { value: 'month', title: 'Every month', months: 1 },
  { value: 'quarter', title: 'Every 3 months', months: 3 },
] as const
export type Rhythm = (typeof RHYTHMS)[number]['value']
export const rhythmTitle = (rhythm: Rhythm): string => RHYTHMS.find(({ value }) => value === rhythm)!.title

export interface RepeatOrder {
  id: string
  companyId: string
  name: string
  by: string
  byName: string
  rhythm: Rhythm
  lines: KeptLine[]
  /** The day the next one is placed, "YYYY-MM-DD". */
  next: string
  /** The day of the month it started on, so that the 31st comes back after February. */
  day: number
  poNumber: string
  /** Placed by itself on the day, or only once the buyer says so. */
  ask: boolean
  status: 'Active' | 'Paused' | 'Ended'
  /** The orders it has placed, the last first. */
  orders: { id: number; date: string }[]
}

const DAY = 86_400_000
const parts = (date: string): [number, number, number] => date.split('-').map(Number) as [number, number, number]
const key = (ms: number): string => new Date(ms).toISOString().slice(0, 10)

/** The day after `date` that the rhythm gives. A month without the day gives its last one. */
export function nextDay(date: string, rhythm: Rhythm, day = parts(date)[2]): string {
  const [year, month, at] = parts(date)
  const one = RHYTHMS.find(({ value }) => value === rhythm)!
  if ('days' in one) return key(Date.UTC(year, month - 1, at) + one.days * DAY)
  const last = new Date(Date.UTC(year, month - 1 + one.months + 1, 0)).getUTCDate()
  return key(Date.UTC(year, month - 1 + one.months, Math.min(day, last)))
}
/** The next days it is placed, the first first. None while it is paused or over. */
export function comingDays({ status, next, rhythm, day }: Pick<RepeatOrder, 'status' | 'next' | 'rhythm' | 'day'>, count: number): string[] {
  if (status !== 'Active') return []
  const days = [next]
  while (days.length < count) days.push(nextDay(days[days.length - 1]!, rhythm, day))
  return days
}
export const skipNext = (order: RepeatOrder): RepeatOrder => ({ ...order, next: nextDay(order.next, order.rhythm, order.day) })
/** After a pause it goes on with the first day of its rhythm from `today` on. */
export function resume(order: RepeatOrder, today: string): RepeatOrder {
  let next = order.next
  while (next < today) next = nextDay(next, order.rhythm, order.day)
  return { ...order, status: 'Active', next }
}
export const placed = (order: RepeatOrder, id: number, date: string): RepeatOrder => ({ ...skipNext(order), orders: [{ id, date }, ...order.orders] })
export const repeatProblems = ({ name, next, lines }: Pick<RepeatOrder, 'name' | 'next' | 'lines'>, today: string): Partial<Record<'name' | 'next' | 'lines', string>> => ({
  ...(name.trim() ? {} : { name: 'Give it a name.' }), ...(!next ? { next: 'Choose the first day.' } : next < today ? { next: 'Choose today or later.' } : {}), ...(lines.length ? {} : { lines: 'Add a product.' }),
})
export const isRepeats = (value: unknown): value is RepeatOrder[] => Array.isArray(value) && value.every((one: Partial<RepeatOrder> | null) => !!one && typeof one.id === 'string' && typeof one.companyId === 'string'
  && RHYTHMS.some(({ value: rhythm }) => rhythm === one.rhythm) && /^\d{4}-\d{2}-\d{2}$/.test(one.next ?? '') && ['Active', 'Paused', 'Ended'].includes(one.status ?? '') && isKeptLines(one.lines) && Array.isArray(one.orders))
