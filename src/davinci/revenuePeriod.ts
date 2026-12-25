// The dates a revenue question names ("last month", "this quarter", "in November"), as the filters the
// dashboard's own date rules read (src/stores/dashboards/period.ts). Pure — unit-tested under
// `node --test` (tests/davinci/revenuePeriod.test.ts). Every question used to be answered for the last
// 7 days, whatever it asked.

import { MONTH, isoDate, windowsIn, type DescribedWindow } from '../segments/describedDates.ts'
import { addDays, shortDate } from '../stores/dashboards/period.ts'
import type { DashboardDatePreset, DashboardFilterState } from '../stores/dashboards/types.ts'

export interface RevenuePeriod {
  /** "last month", "in November", "in the last 7 days": as the answer says it. */
  phrase: string
  filters: DashboardFilterState
  /** The other dates of a comparison ("this month compared to last month"). */
  against?: RevenuePeriod
  /** Dates the question names that are not understood ("last summer"): the answer says so, and is not for them. */
  unread?: string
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

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const oneDay = (date: Date, now: Date, phrase?: string) => dates(phrase ?? `on ${dayName(date, now)}`, date, date)
const dayName = (date: Date, now: Date) => shortDate(date) + (date.getFullYear() === now.getFullYear() ? '' : `, ${date.getFullYear()}`)

/** Saturday and Sunday: of this week once Saturday has come, else the ones just gone. "Last" is always gone. */
const weekend = (now: Date, last: boolean) => {
  const sinceSaturday = (now.getDay() + 1) % 7
  const inWeekend = sinceSaturday < 2
  const saturday = addDays(now, -sinceSaturday - (last && inWeekend ? 7 : 0))
  const sunday = addDays(saturday, 1)
  return dates(last || !inWeekend ? 'last weekend' : 'this weekend', saturday, sunday < now ? sunday : now)
}
/** The latest one that has begun: 25 December asked about on the 24th is last year's. */
const latest = (month: number, day: number, now: Date) => new Date(now.getFullYear() - (new Date(now.getFullYear(), month, day) > now ? 1 : 0), month, day)

/** Dates that need a word of the question to be read. In this order: "last Friday" before "Friday". */
const WORKED_OUT: [RegExp, (match: RegExpExecArray, now: Date) => RevenuePeriod | null][] = [
  [/\b(?:(last|past|previous) |(?:this |over )?(?:the )?)weekend\b/, (m, now) => weekend(now, !!m[1])],
  [new RegExp(`(?<!black |cyber |good )\\b(?:on |last |this )?(?<!black |cyber |good )(${WEEKDAYS.join('|')})\\b`), (m, now) => {
    const back = (now.getDay() - WEEKDAYS.indexOf(m[1]!) + 7) % 7
    const day = addDays(now, -(back || (/^last/.test(m[0]) ? 7 : 0)))
    return oneDay(day, now, `on ${m[1]![0]!.toUpperCase()}${m[1]!.slice(1)}, ${dayName(day, now)}`)
  }],
  [/\bq([1-4])(?: (?:of )?(20\d\d))?\b/, (m, now) => {
    const first = (Number(m[1]) - 1) * 3
    const year = m[2] ? Number(m[2]) : now.getFullYear() - (new Date(now.getFullYear(), first, 1) > now ? 1 : 0)
    const end = new Date(year, first + 3, 0)
    return dates(`in Q${m[1]} ${year}`, new Date(year, first, 1), end < now ? end : now)
  }],
  // Written with the month first, as the rest of the app writes dates.
  [/\b(1[0-2]|0?[1-9])\/(3[01]|[12]\d|0?[1-9])(?:\/(20)?(\d\d))?\b/, (m, now) => {
    const month = Number(m[1]) - 1
    const day = m[4] ? new Date(2000 + Number(m[4]), month, Number(m[2])) : latest(month, Number(m[2]), now)
    return day.getMonth() === month ? oneDay(day, now) : null
  }],
  [/\bchristmas eve\b/, (_, now) => oneDay(latest(11, 24, now), now)],
  [/\b(?:christmas|xmas)(?: day)?\b/, (_, now) => oneDay(latest(11, 25, now), now)],
  [/\bnew year(?:'|’)?s eve\b/, (_, now) => oneDay(latest(11, 31, now), now)],
  [/\bnew year(?:'|’)?s(?: day)?\b/, (_, now) => oneDay(latest(0, 1, now), now)],
  [/\b(?:last|past) 24 hours\b/, () => preset('today', 'today')],
]
/** A time of the year with no dates of its own here. */
const UNREAD = /\b(?:(?:last|this|next|over|during|since) (?:the )?)?(?:easter|thanksgiving|halloween|valentine(?:'|’)?s(?: day)?|holidays?(?: season)?|summer|winter|spring|autumn|fall)\b/

/** Any date a question can name: what tells "sales on 12/10" from "sales are slow". */
export const NAMES_DATES = new RegExp(
  `${[...WORKED_OUT.map(([pattern]) => pattern.source), UNREAD.source].join('|')}|\\b(?:last|past) (?:\\d+|two|three|four|five|six|few) (?:day|week|month)s?\\b|\\b(?:in |during |for )?20\\d\\d\\b`,
)

/** Calendar names. The rest ("the last 30 days", "in November") are read as a segment's description is. */
const NAMED: [RegExp, (now: Date) => RevenuePeriod][] = [
  [/\b(?:this|current) week\b/, () => preset('in the last 7 days', 'last_7_days')],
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

const COMPARES = /\b(?:compared?|comparing|comparison|vs\.?|versus|against|than|difference between)\b/

/** Every period a question names, in the order it names them. */
function periodsIn(t: string, now: Date): RevenuePeriod[] {
  const found: { from: number; to: number; period: RevenuePeriod }[] = []
  const add = (from: number, length: number, period: RevenuePeriod | null) => {
    if (period && !found.some((other) => from < other.to && other.from < from + length)) found.push({ from, to: from + length, period })
  }
  for (const [pattern, period] of WORKED_OUT) {
    const match = pattern.exec(t)
    if (match) add(match.index, match[0].length, period(match, now))
  }
  for (const [pattern, period] of NAMED) {
    const match = pattern.exec(t)
    if (match) add(match.index, match[0].length, period(now))
  }
  // The rest ("the last 30 days", "in November") are read as a segment's description is.
  for (const window of windowsIn(t, now)) add(window.start, window.end - window.start, fromWindow(window, now))
  // "October and November": the preposition is said once, or not at all.
  if (COMPARES.test(t)) for (const match of t.matchAll(new RegExp(`\\b${MONTH}(?: 20\\d\\d)?`, 'g'))) {
    const [window] = windowsIn(`in ${match[0]}`, now)
    if (window) add(match.index, match[0].length, fromWindow(window, now))
  }
  return found.sort((a, b) => a.from - b.from).map(({ period }) => period)
}

/** The period a question names, the first one when it names two; the last 7 days when it names none. */
export function revenuePeriod(text: string, now: Date = new Date()): RevenuePeriod {
  const t = text.toLowerCase().replace(/\s+/g, ' ')
  const [first, second] = periodsIn(t, now)
  // "This week compared to last week" is what the answer for this week says anyway: against the 7 days before.
  const weeks = first?.filters.rangePreset === 'last_7_days' && second?.phrase === 'last week'
  if (first) return second && COMPARES.test(t) && second.phrase !== first.phrase && !weeks ? { ...first, against: second } : first
  const unread = UNREAD.exec(t)?.[0]
  return { ...preset('in the last 7 days', 'last_7_days'), ...(unread ? { unread } : {}) }
}
