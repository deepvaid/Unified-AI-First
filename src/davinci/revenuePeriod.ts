// The dates a revenue question names ("last month", "this quarter", "in November"), as the filters the
// dashboard's own date rules read (src/stores/dashboards/period.ts). Pure — unit-tested under
// `node --test` (tests/davinci/revenuePeriod.test.ts). Every question used to be answered for the last
// 7 days, whatever it asked.

import { MONTH, isoDate, windowsIn, type DescribedWindow } from '../segments/describedDates.ts'
import { addDays, getDateWindow, shortDate } from '../stores/dashboards/period.ts'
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

/** Holidays with a day of their own. */
const HOLIDAYS: [string, number, number][] = [
  ['christmas eve', 11, 24], ['(?:christmas|xmas)(?: day)?', 11, 25], ['boxing day', 11, 26], ["new year(?:'|’)?s eve", 11, 31], ["new year(?:'|’)?s(?: day)?", 0, 1],
]

/** Dates that need a word of the question to be read. In this order: "last Friday" before "Friday". */
const WORKED_OUT: [RegExp, (match: RegExpExecArray, now: Date) => RevenuePeriod | null][] = [
  [/\bblack friday (?:weekend|(?:to|through|until) cyber monday)\b/, () => preset('from Black Friday to Cyber Monday', 'black_friday_cyber_monday')],
  [/\b(?:(last|past|previous) |(?:this |over )?(?:the )?)weekend\b/, (m, now) => weekend(now, !!m[1])],
  [/\bthe day before yesterday\b/, (_, now) => oneDay(addDays(now, -2), now)],
  [/\b(?:the )?week before last\b/, (_, now) => {
    const monday = addDays(now, -((now.getDay() + 6) % 7) - 14)
    return dates(`from ${dayName(monday, now)} to ${dayName(addDays(monday, 6), now)}`, monday, addDays(monday, 6))
  }],
  [/\b(?:this time|today|(?:on )?this day|the same (?:day|time)) last year\b/, (_, now) => oneDay(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()), now)],
  [/\b(?:of |for |in )?all[- ]time\b|\bsince (?:the (?:start|beginning)|we (?:started|opened|launched)|launch)\b/, (_, now) => dates('in all', new Date(2000, 0, 1), now)],
  [/\bon cyber monday\b|\bcyber monday(?= sales| revenue|$)/, (_, now) => oneDay(getDateWindow(preset('', 'black_friday_cyber_monday').filters, now).currentEnd, now, 'on Cyber Monday')],
  [/\bon black friday\b|\bblack friday(?=(?: sales| revenue)? (?:vs\.?|versus|against|compared)\b)/, (_, now) => oneDay(getDateWindow(preset('', 'black_friday_cyber_monday').filters, now).currentStart, now, 'on Black Friday')],
  [new RegExp(`(?<!black |cyber |good )\\b(?:on |last |this |(next ))?(?<!black |cyber |good )(${WEEKDAYS.join('|')})\\b`), (m, now) => {
    if (m[1]) {
      const ahead = addDays(now, (WEEKDAYS.indexOf(m[2]!) - now.getDay() + 7) % 7 || 7)
      return oneDay(ahead, now)
    }
    m = Object.assign([...m.slice(0, 1), ...m.slice(2)], { index: m.index, input: m.input }) as RegExpExecArray
    const back = (now.getDay() - WEEKDAYS.indexOf(m[1]!) + 7) % 7
    const day = addDays(now, -(back || (/^last/.test(m[0]) ? 7 : 0)))
    return oneDay(day, now, `on ${m[1]![0]!.toUpperCase()}${m[1]!.slice(1)}, ${dayName(day, now)}`)
  }],
  [/\b(?:q([1-4])|(?:the )?(first|second|third|fourth|1st|2nd|3rd|4th) quarter)(?: (?:of )?(20\d\d))?\b/, (m, now) => {
    m = Object.assign([m[0], m[1] ?? String(['first', 'second', 'third', 'fourth', '1st', '2nd', '3rd', '4th'].indexOf(m[2]!) % 4 + 1), m[3]], { index: m.index, input: m.input }) as RegExpExecArray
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
  ...HOLIDAYS.map(([words, month, day]): [RegExp, (match: RegExpExecArray, now: Date) => RevenuePeriod] => [
    new RegExp(`\\b(?:(last) )?(?:${words})(?: (20\\d\\d))?\\b`),
    // "Last Christmas", asked on Christmas Day, is the one before.
    (m, now) => {
      const date = m[2] ? new Date(Number(m[2]), month, day) : latest(month, day, now)
      return oneDay(m[1] && !m[2] && isoDate(date) === isoDate(now) ? new Date(date.getFullYear() - 1, month, day) : date, now)
    },
  ]),
  [/\b(?:on )?the (\d{1,2})(?:st|nd|rd|th)\b(?! (?:of|week|month|quarter|century|order|customer))/, (m, now) => {
    const day = Number(m[1])
    const date = new Date(now.getFullYear(), now.getMonth() - (day > now.getDate() ? 1 : 0), day)
    return date.getDate() === day ? oneDay(date, now) : null
  }],
  [/\b(?:in |over |for )?(?:the )?(?:last|past) (?:12|twelve) months\b/, (_, now) => dates('in the last 12 months', new Date(now.getFullYear() - 1, now.getMonth(), now.getDate() + 1), now)],
  [/\b(?:last|past) 24 hours\b/, () => preset('today', 'today')],
  [/\b(\d{1,3}|two|three|four|five|six) days? ago\b/, (m, now) => oneDay(addDays(now, -(Number(m[1]) || ['two', 'three', 'four', 'five', 'six'].indexOf(m[1]!) + 2)), now)],
]
/** "Since Monday", "from Monday to Wednesday", "12/1-12/7": from the first day it names to the last, today when it names one. */
const A_DAY = `(?:(?:last |this )?(?:${WEEKDAYS.join('|')})|${MONTH} \\d{1,2}(?:st|nd|rd|th)?(?!\\d)|\\d{1,2}(?:st|nd|rd|th)? (?:of )?${MONTH}|black friday|cyber monday|(?:1[0-2]|0?[1-9])\\/(?:3[01]|[12]\\d|0?[1-9])(?:\\/(?:20)?\\d\\d)?|(?:christmas|xmas)(?: eve| day)?|new year'?s(?: eve| day)?|boxing day|yesterday)`
const SPAN = new RegExp(`\\b(?:(since|after)|from|between) (${A_DAY})(?: ?(?:to|and|until|till|through|thru|-|–) ?(${A_DAY}|today|now))?(?![\\w/])|(?<![\\w/])(${A_DAY}) ?(?:to|until|through|thru|-|–) ?(${A_DAY}|today|now)(?![\\w/])`)

/** The day a word of `SPAN` names, the latest one that has been. */
function dayNamed(said: string, now: Date): Date | null {
  if (/^(?:today|now)$/.test(said)) return now
  if (said === 'yesterday') return addDays(now, -1)
  if (/^(?:black friday|cyber monday)$/.test(said)) {
    const both = getDateWindow(preset('', 'black_friday_cyber_monday').filters, now)
    return said === 'black friday' ? both.currentStart : both.currentEnd
  }
  const [named] = new RegExp(MONTH).test(said) ? windowsIn(`on ${said}`, now) : []
  if (named?.recency === 'On' && named.value) return dayOf(named.value)
  for (const [pattern, read] of WORKED_OUT) {
    const match = pattern.exec(said)
    const day = match && read(match, now)?.filters.startDate
    if (day) return dayOf(day)
  }
  return null
}

function spanOf(match: RegExpExecArray, now: Date): RevenuePeriod | null {
  const last = match[3] ?? match[5]
  const to = last ? dayNamed(last, now) : now
  let from = dayNamed(match[2] ?? match[4]!, now)
  if (!from || !to) return null
  if (match[1] === 'after') from = addDays(from, 1)
  // "From Friday to Tuesday" on a Wednesday: the Friday before that Tuesday.
  if (from > to) from = addDays(from, /\//.test(match[0]) ? -365 : -7)
  return dates(last ? `from ${dayName(from, now)} to ${dayName(to, now)}` : `since ${dayName(from, now)}`, from, to)
}

/** "Dec 1-10", "1 to 15 December": the month is said once. */
const IN_ONE_MONTH = new RegExp(`\\b(?:from |between )?(?:(${MONTH}) (\\d{1,2})(?:st|nd|rd|th)? ?(?:-|–|to|and|through|until) ?(\\d{1,2})(?:st|nd|rd|th)?(?![\\d/])|(\\d{1,2})(?:st|nd|rd|th)? ?(?:-|–|to|and|through|until) ?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?(${MONTH}))`)
function inOneMonth(m: RegExpExecArray, now: Date): RevenuePeriod | null {
  const month = m[1] ?? m[6]!
  const [from, to] = [m[2] ?? m[4]!, m[3] ?? m[5]!].map((day) => dayNamed(`${month} ${day}`, now))
  if (!from || !to || from > to) return null
  return dates(`from ${dayName(from, now)} to ${dayName(to, now)}`, from, to)
}

/** "The week of December 14" from its Monday, "the week before Christmas" up to the day before, "until yesterday" from the first of that month. */
const BESIDE_A_DAY = new RegExp(`\\b(?:(?:the )?week (of|before|after)|(until|till|up to|through|(?<!day )before)) (?:the )?(${A_DAY})(?![\\w/])`)
function besideADay(m: RegExpExecArray, now: Date): RevenuePeriod | null {
  const day = dayNamed(m[3]!, now)
  if (!day) return null
  const span = (from: Date, to: Date) => dates(`from ${dayName(from, now)} to ${dayName(to, now)}`, from, to > now ? now : to)
  if (m[1] === 'of') return span(addDays(day, -((day.getDay() + 6) % 7)), addDays(day, 6 - ((day.getDay() + 6) % 7)))
  if (m[1] === 'before') return span(addDays(day, -7), addDays(day, -1))
  if (m[1] === 'after') return span(addDays(day, 1), addDays(day, 7))
  const last = m[2] === 'before' ? addDays(day, -1) : day
  return span(new Date(last.getFullYear(), last.getMonth(), 1), last)
}

/** "In December last year", "Monday of last week": the dates before it, that much earlier. */
const A_YEAR_BACK = /^,? (?:of )?(?:last|the previous) year\b/
const A_WEEK_BACK = /^,? (?:of )?last week\b/
const back = (period: RevenuePeriod, days: 'year' | 'week', now: Date): RevenuePeriod => {
  const window = getDateWindow(period.filters, now)
  const moved = (date: Date) => (days === 'week' ? addDays(date, -7) : new Date(now.getFullYear() - 1, date.getMonth(), date.getDate()))
  const start = moved(window.currentStart)
  // A month under way was cut at today: the one of last year is whole.
  const whole = window.currentStart.getDate() === 1 && days === 'year' && /^in [A-Z]/.test(period.phrase)
  const end = whole ? new Date(start.getFullYear(), start.getMonth() + 1, 0) : moved(window.currentEnd)
  if (whole) return dates(`in ${start.toLocaleDateString('en-US', { month: 'long' })} ${start.getFullYear()}`, start, end)
  return isoDate(start) === isoDate(end) ? oneDay(start, now) : dates(`from ${dayName(start, now)} to ${dayName(end, now)}`, start, end)
}

/** A time of the year with no dates of its own here. */
const UNREAD = /\b(?:(?:last|this|next|over|during|since) (?:the )?)?(?:easter|thanksgiving|halloween|valentine(?:'|’)?s(?: day)?|holidays?(?: season)?|summer|winter|spring|autumn|fall)\b/

/** Calendar names. The rest ("the last 30 days", "in November") are read as a segment's description is. */
const NAMED: [RegExp, (now: Date) => RevenuePeriod][] = [
  [/\b(?:this|current) week\b|\b(?:this |the )?past week\b/, () => preset('in the last 7 days', 'last_7_days')],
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
    case 'In The Past': return Number(w.value) === 7 ? preset('in the last 7 days', 'last_7_days') : dates(Number(w.value) === 1 ? 'in the last day' : `in the last ${w.value} days`, addDays(now, 1 - Number(w.value)), now)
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

const BARE_DATE = new RegExp(`\\b(?!may (?:i|we|you|be|have|not)\\b)(?:${MONTH} \\d{1,2}(?:st|nd|rd|th)?(?!\\d)(?:,? 20\\d\\d)?|\\d{1,2}(?:st|nd|rd|th)? (?:of )?${MONTH}(?: 20\\d\\d)?|${MONTH}(?: 20\\d\\d)?|20\\d\\d)\\b`, 'g')
/** Words that say when, left over after everything that could be read: "the first week of December", "a while ago". */
const LEFT_OVER = new RegExp(`\\b(?:(?:first|second|third|last|final) (?:week|weekend|half|days?|\\d+ days?) (?:of|in) (?:the )?[\\w ]{3,14}|(?:a while|a few \\w+|\\w+ (?:hours?|weeks?|months?|quarters?|years?)) ago|the other day)\\b`)
const COMPARES = /\b(?:compared?|comparing|comparison|vs\.?|versus|against|than|difference between)\b/

/** Right before the dates that the present is set beside: "up compared to last month", "better than in November". Not "compare Amazon and eBay last month". */
const THAN = /\b(?:compared? (?:it |that |this |them )?(?:to|with)|than|vs\.?|versus|against)(?: (?:in|on|the|for|it was|we (?:did|made)|sales|revenue|those of))* ?$/

/** Any date a question can name: what tells "sales on 12/10" from "sales are slow". */
export const NAMES_DATES = new RegExp(
  `${[...WORKED_OUT.map(([pattern]) => pattern.source), SPAN.source, BARE_DATE.source, LEFT_OVER.source, UNREAD.source].join('|')}|\\b(?:last|past) (?:\\d+|two|three|four|five|six|few) (?:day|week|month)s?\\b|\\b(?:in |during |for )?20\\d\\d\\b`,
)

interface Found { from: number; to: number; period: RevenuePeriod }

/** Every period a question names, in the order it names them, and where. */
function periodsIn(t: string, now: Date): Found[] {
  const found: Found[] = []
  const add = (from: number, length: number, period: RevenuePeriod | null) => {
    if (period && !found.some((other) => from < other.to && other.from < from + length)) found.push({ from, to: from + length, period })
  }
  const month = IN_ONE_MONTH.exec(t)
  if (month) add(month.index, month[0].length, inOneMonth(month, now))
  const beside = BESIDE_A_DAY.exec(t)
  if (beside) add(beside.index, beside[0].length, besideADay(beside, now))
  const span = SPAN.exec(t)
  if (span) add(span.index, span[0].length, spanOf(span, now))
  for (const [pattern, read] of WORKED_OUT) for (const match of t.matchAll(new RegExp(pattern, 'g'))) add(match.index, match[0].length, read(match as RegExpExecArray, now))
  for (const [pattern, period] of NAMED) {
    const match = pattern.exec(t)
    if (match) add(match.index, match[0].length, period(now))
  }
  // The rest ("the last 30 days", "in November") are read as a segment's description is.
  for (const window of windowsIn(t, now)) add(window.start, window.end - window.start, fromWindow(window, now))
  // "October and November", "November sales", "revenue Dec 10", "sales 2025": the preposition is said once, or not at all.
  for (const match of t.matchAll(BARE_DATE)) {
    const [window] = windowsIn(`${/\d/.test(match[0].replace(/ ?20\d\d$/, '')) ? 'on' : 'in'} ${match[0]}`, now)
    if (window) add(match.index, match[0].length, fromWindow(window, now))
  }
  // Asked in December, "last December" is the one before.
  for (const one of found) if (/\blast $/.test(t.slice(0, one.from)) && / so far$/.test(one.period.phrase) && one.period.phrase.startsWith('in ')) one.period = back(one.period, 'year', now)
  found.sort((a, b) => a.from - b.from)
  // "Last year" after a date is that date a year earlier, not a period of its own.
  return found.flatMap((one, i) => {
    const { to, period } = one
    const after = t.slice(to)
    const next = found[i + 1]
    const by = A_YEAR_BACK.test(after) ? 'year' as const : A_WEEK_BACK.test(after) ? 'week' as const : null
    if (by && next && next.from - to < 8 && !period.phrase.startsWith('this')) { next.period = back(period, by, now); next.from = one.from; return [] }
    return [one]
  })
}

/** Dates as they are mistyped: "lastmonth", "yestarday", "novmber". Only where a date can stand, so that "match" is no March. */
const DATE_WORDS = ['yesterday', 'today', 'tomorrow', 'weekend', 'month', 'week', 'quarter', 'year', ...WEEKDAYS, 'january', 'february', 'march', 'april', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'christmas']
/** Words that are one slip from a date and are none. */
const NO_DATE = /^(?:match|money|moth|weak|weeks|months|years|days|quarters|years|marketing|market|store|stores|sales|days|sunny|years|must|just|may|more|most|much|weekly|monthly|yearly|quarterly|weekday|weekdays|weekends|sundays|mondays|tuesdays|wednesdays|thursdays|fridays|saturdays)$/
function slips(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  let before = row
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j]!, before[j - 2]! + 1) // two letters swapped
    }
    before = row
    row = next
  }
  return row[b.length]!
}
export function withDatesSpelled(text: string): string {
  const t = text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
    .replace(/\b(last|this|next)(week|month|year|quarter|weekend)\b/g, '$1 $2').replace(/\bblackfriday\b/g, 'black friday').replace(/\bcybermonday\b/g, 'cyber monday')
  return t.replace(/[a-z']+/g, (word, at: number) => {
    if (word.length < 4 || DATE_WORDS.includes(word) || NO_DATE.test(word) && !(word === 'moth' && /\b(?:last|this|next|a|per) $/.test(t.slice(0, at)))) return word
    const placed = /\b(?:last|this|next|in|on|since|until|for|from|during|of|to|and|per|a|before|after) $/.test(t.slice(0, at))
    const close = DATE_WORDS.find((date) => Math.abs(date.length - word.length) < 3 && date[0] === word[0] && slips(word, date) <= (date.length > 7 ? 2 : 1))
    return close && (placed || close.length > 7) ? close : word
  })
}

/** Words that point to a time and were not read: "last night", "this morning", "since the move". */
const POINTS_TO_TIME = /\b(?:(?:last|this|next|past|previous) (?!#|one\b|time\b|store\b|shop\b|account\b|channel\b|product\b|order\b|is\b|was\b|to\b|far\b|and\b)[a-z']+(?: [a-z']+)?|tonight|(?:in|on|at) the (?:morning|afternoon|evening|night)|(?:since|until|till) (?!#|then\b|now\b)[a-z']+(?: [a-z']+){0,2})/

/** What a question says beside the dates it names: each date that was read is a `#`. */
export function withoutDates(text: string, now: Date = new Date()): string {
  const t = withDatesSpelled(text)
  let left = ''
  let at = 0
  for (const { from, to } of periodsIn(t, now)) {
    if (from < at) continue
    left += `${t.slice(at, from)}#`
    at = to
  }
  return (left + t.slice(at)).replace(/# (?:last|the previous) year\b/g, '#').replace(/\bso far\b|\bto date\b/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Whether a question names dates of its own. */
export const namesPeriod = (text: string, now: Date = new Date()): boolean => periodsIn(withDatesSpelled(text), now).length > 0

/** What the question compares the present with, when it names only that: "up compared to last month" is about this month. */
function present(than: RevenuePeriod): RevenuePeriod {
  switch (than.phrase) {
    case 'yesterday': return preset('today', 'today')
    case 'last week': return preset('in the last 7 days', 'last_7_days')
    case 'last quarter': return preset('this quarter so far', 'quarter_to_date')
    case 'last year': return preset('this year so far', 'year_to_date')
    default: return preset('this month so far', 'month_to_date')
  }
}

/** The period a question names, the first one when it names two; the last 7 days when it names none. */
export function revenuePeriod(text: string, now: Date = new Date()): RevenuePeriod {
  const t = withDatesSpelled(text)
  const week = preset('in the last 7 days', 'last_7_days')
  // Part of a period ("the first week of December") is not the whole of it.
  const found = periodsIn(t, now)
  const beyond = withoutDates(text, now)
  const part = LEFT_OVER.exec(t)?.[0]
  if (part && !found.some(({ from, to }) => t.slice(from, to).includes(part))) return { ...week, unread: part }
  const [first, second] = found.map(({ period }) => period)
  const compares = COMPARES.exec(t)
  if (!first) {
    const unread = (UNREAD.exec(t) ?? POINTS_TO_TIME.exec(beyond))?.[0]
    return { ...week, ...(unread ? { unread } : {}) }
  }
  // Something else that says when is left beside the dates that were read: the whole is not understood.
  const strange = POINTS_TO_TIME.exec(beyond)?.[0]
  if (strange && !compares) return { ...week, unread: strange }
  if (!second) {
    if (!THAN.test(t.slice(0, found[0]!.from))) return first
    const now7 = present(first)
    // Against the week before is what the answer for the last 7 days says anyway.
    return now7.filters.rangePreset === 'last_7_days' ? now7 : { ...now7, against: first }
  }
  // "October, November and December" is one span; "October and December" are two to set side by side.
  if (!compares) {
    const spans = found.map(({ period }) => getDateWindow(period.filters, now))
    const joined = spans.every((span, i) => i === 0 || isoDate(addDays(spans[i - 1]!.currentEnd, 1)) === isoDate(span.currentStart))
    if (joined) return dates(`from ${dayName(spans[0]!.currentStart, now)} to ${dayName(spans[spans.length - 1]!.currentEnd, now)}`, spans[0]!.currentStart, spans[spans.length - 1]!.currentEnd)
  }
  // "This week compared to last week" is what the answer for this week says anyway: against the 7 days before.
  const weeks = first.filters.rangePreset === 'last_7_days' && second.phrase === 'last week'
  return second.phrase !== first.phrase && !weeks ? { ...first, against: second } : first
}
