// The dates a revenue question names ("last month", "this quarter", "in November"), as the filters the
// dashboard's own date rules read (src/stores/dashboards/period.ts). Pure — unit-tested under
// `node --test` (tests/davinci/revenuePeriod.test.ts). Every question used to be answered for the last
// 7 days, whatever it asked.

import { isoDate, windowsIn, type DescribedWindow } from '../segments/describedDates.ts'
import { addDays, shortDate } from '../stores/dashboards/period.ts'
import type { DashboardDatePreset, DashboardFilterState } from '../stores/dashboards/types.ts'

export interface RevenuePeriod {
  /** "last month", "in November", "in the last 7 days": as the answer says it. */
  phrase: string
  filters: DashboardFilterState
}

const preset = (phrase: string, rangePreset: DashboardDatePreset): RevenuePeriod =>
  ({ phrase, filters: { rangePreset, grain: 'daily', comparison: 'previous_period' } })

const dates = (phrase: string, start: Date, end: Date): RevenuePeriod =>
  ({ phrase, filters: { rangePreset: 'custom', startDate: isoDate(start), endDate: isoDate(end), grain: 'daily', comparison: 'previous_period' } })

const lastWeek = (now: Date) => {
  const monday = addDays(now, -((now.getDay() + 6) % 7) - 7)
  return dates('last week', monday, addDays(monday, 6))
}
const lastQuarter = (now: Date) => {
  const first = Math.floor(now.getMonth() / 3) * 3 - 3
  return dates('last quarter', new Date(now.getFullYear(), first, 1), new Date(now.getFullYear(), first + 3, 0))
}

/** Calendar names. The rest ("the last 30 days", "in November") are read as a segment's description is. */
const NAMED: [RegExp, (now: Date) => RevenuePeriod][] = [
  [/\bblack friday\b|\bcyber monday\b|\bbfcm\b/, () => preset('from Black Friday to Cyber Monday', 'black_friday_cyber_monday')],
  [/\btoday\b/, () => preset('today', 'today')],
  [/\byesterday\b/, () => preset('yesterday', 'yesterday')],
  [/\b(?:this|current) month\b|\bmonth to date\b|\bmtd\b/, () => preset('this month so far', 'month_to_date')],
  [/\b(?:this|current) quarter\b|\bquarter to date\b|\bqtd\b/, () => preset('this quarter so far', 'quarter_to_date')],
  [/\b(?:this|current) year\b|\byear to date\b|\bytd\b/, () => preset('this year so far', 'year_to_date')],
  [/\b(?:last|previous) week\b/, lastWeek],
  [/\b(?:last|previous) month\b/, (now) => dates('last month', new Date(now.getFullYear(), now.getMonth() - 1, 1), new Date(now.getFullYear(), now.getMonth(), 0))],
  [/\b(?:last|previous) quarter\b/, lastQuarter],
  [/\b(?:last|previous) year\b/, (now) => dates('last year', new Date(now.getFullYear() - 1, 0, 1), new Date(now.getFullYear() - 1, 11, 31))],
]

const dayOf = (iso: string) => new Date(`${iso}T00:00:00`)

function fromWindow(w: DescribedWindow, now: Date): RevenuePeriod | null {
  const from = w.recency === 'In The Past' || !w.value ? now : dayOf(w.value)
  const year = (date: Date) => (date.getFullYear() === now.getFullYear() ? '' : ` ${date.getFullYear()}`)
  const day = (date: Date) => shortDate(date) + (year(date) && `,${year(date)}`)
  switch (w.recency) {
    case 'In The Past': return Number(w.value) === 7 ? null : dates(Number(w.value) === 1 ? 'in the last day' : `in the last ${w.value} days`, addDays(now, 1 - Number(w.value)), now)
    case 'On': return dates(`on ${day(from)}`, from, from)
    case 'After': return dates(`since ${day(addDays(from, 1))}`, addDays(from, 1), now)
    case 'Between': {
      const to = dayOf(w.valueTo!)
      const nextDay = addDays(to, 1)
      if (from.getDate() === 1 && nextDay.getDate() === 1 && from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear()) {
        const month = `in ${from.toLocaleDateString('en-US', { month: 'long' })}${year(from)}`
        return to > now ? preset(`${month} so far`, 'month_to_date') : dates(month, from, to)
      }
      const wholeYear = from.getMonth() === 0 && from.getDate() === 1 && to.getMonth() === 11 && to.getDate() === 31 && from.getFullYear() === to.getFullYear()
      if (wholeYear && to > now) return preset('this year so far', 'year_to_date')
      return dates(wholeYear ? `in ${from.getFullYear()}` : `from ${day(from)} to ${day(to)}`, from, to < now ? to : now)
    }
    default: return null
  }
}

/** The period a question names, the first one when it names two; the last 7 days when it names none. */
export function revenuePeriod(text: string, now: Date = new Date()): RevenuePeriod {
  const t = text.toLowerCase().replace(/\s+/g, ' ')
  const named = NAMED.map(([pattern, period]) => ({ at: t.search(pattern), period })).filter((n) => n.at >= 0).sort((a, b) => a.at - b.at)[0]
  if (named) return named.period(now)
  for (const window of windowsIn(t, now)) {
    const period = fromWindow(window, now)
    if (period) return period
  }
  return preset('in the last 7 days', 'last_7_days')
}
