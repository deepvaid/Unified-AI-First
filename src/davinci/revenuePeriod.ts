// The dates a revenue question names ("last month", "this quarter", "in November"), as the filters the
// dashboard's own date rules read (src/stores/dashboards/period.ts). Pure — unit-tested under
// `node --test` (tests/davinci/revenuePeriod.test.ts). Every question used to be answered for the last
// 7 days, whatever it asked.

import { MONTH, isoDate, windowsIn, type DescribedWindow } from '../segments/describedDates.ts'
import { WEEKDAYS, inOneForm, withoutSlips } from './datesWritten.ts'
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

/** Black Friday to Cyber Monday: the latest that has begun, the one a year before that ("last year"), or that of the year given. */
const isPast = (year: string | undefined) => !!year && year !== 'this year'
const blackFriday = (now: Date, year?: string) => {
  const window = getDateWindow(preset('', 'black_friday_cyber_monday').filters, now)
  const wanted = year === 'last year' ? window.currentStart.getFullYear() - 1 : /^\d/.test(year ?? '') ? Number(year) : null
  return wanted ? getDateWindow(preset('', 'black_friday_cyber_monday').filters, new Date(wanted, 11, 31)) : window
}
/** The first day of a month by its name: the latest one that has begun, or of the year given. */
function firstOfMonth(name: string, year: string | undefined, now: Date): Date | null {
  const [window] = windowsIn(`in ${name}${year ? ` ${year}` : ''}`, now)
  return window?.value ? dayOf(window.value) : null
}

/** Holidays with a day of their own. */
const HOLIDAYS: [string, number, number][] = [
  ['christmas eve', 11, 24], ['(?:christmas|xmas)(?: day)?', 11, 25], ['boxing day', 11, 26], ["new year(?:'|’)?s eve", 11, 31], ["new year(?:'|’)?s(?: day)?", 0, 1],
]

/** Dates that need a word of the question to be read. In this order: "last Friday" before "Friday". */
const WORKED_OUT: [RegExp, (match: RegExpExecArray, now: Date) => RevenuePeriod | null][] = [
  [/\bblack friday (?:weekend|(?:to|and|&|through|until|\/|-) ?cyber monday)\b/, () => preset('from Black Friday to Cyber Monday', 'black_friday_cyber_monday')],
  [/\bsince (?:the |last |this |the last )?weekend\b/, (_, now) => {
    const saturday = dayOf(weekend(now, false).filters.startDate!)
    return dates(`since ${dayName(saturday, now)}`, saturday, now)
  }],
  [new RegExp(`\\bsince (last )?(${MONTH})(?: (20\\d\\d))?(?! \\d)`), (m, now) => {
    const latestOne = firstOfMonth(m[2]!, m[3], now)
    // "Since last December", asked in December, is the one before.
    const from = latestOne && m[1] && !m[3] && latestOne.getMonth() === now.getMonth() && latestOne.getFullYear() === now.getFullYear() ? new Date(now.getFullYear() - 1, now.getMonth(), 1) : latestOne
    return from && dates(`since ${dayName(from, now)}`, from, now)
  }],
  [/\b(?:the )?weekend before last\b/, (_, now) => {
    const saturday = addDays(dayOf(weekend(now, true).filters.startDate!), -7)
    return dates(`from ${dayName(saturday, now)} to ${dayName(addDays(saturday, 1), now)}`, saturday, addDays(saturday, 1))
  }],
  [/\b(?:next|coming) weekend\b/, (_, now) => dates('next weekend', addDays(now, (13 - now.getDay()) % 7 || 7), addDays(now, ((13 - now.getDay()) % 7 || 7) + 1))],
  [/\b(?:(last|past|previous) |(?:this |over )?(?:the )?)weekend\b/, (m, now) => weekend(now, !!m[1])],
  [/\bthe day before yesterday\b/, (_, now) => oneDay(addDays(now, -2), now)],
  [/\b(?:the )?week before last\b/, (_, now) => {
    const monday = addDays(now, -((now.getDay() + 6) % 7) - 14)
    return dates(`from ${dayName(monday, now)} to ${dayName(addDays(monday, 6), now)}`, monday, addDays(monday, 6))
  }],
  [/\b(?:this time|today|(?:on )?this day|the same (?:day|time)) last year\b|\blast year on (?:this|the same) day\b/, (_, now) => oneDay(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()), now)],
  [/\b(?:since|from) (?:the )?(?:start|beginning) of (?:the |this )?(month|quarter|year)\b/, (m) => m[1] === 'month' ? preset('this month so far', 'month_to_date') : m[1] === 'quarter' ? preset('this quarter so far', 'quarter_to_date') : preset('this year so far', 'year_to_date')],
  [new RegExp(`\\b(?:since|from) (?:the )?(?:start|beginning) of (${MONTH})(?: (20\\d\\d))?`), (m, now) => {
    const from = firstOfMonth(m[1]!, m[2], now)
    return from && dates(`since ${dayName(from, now)}`, from, now)
  }],
  [new RegExp(`\\b(?:from |since )?(${MONTH})(?: (20\\d\\d))? (?:to|until|till|through) yesterday\\b`), (m, now) => {
    const from = firstOfMonth(m[1]!, m[2], now)
    return from && dates(`from ${dayName(from, now)} to yesterday`, from, addDays(now, -1))
  }],
  [new RegExp(`\\b(?:before|until|till|up to) (${MONTH})(?: (20\\d\\d))?(?! \\d)`), (m, now) => {
    const first = firstOfMonth(m[1]!, m[2], now)
    const to = first && addDays(first, -1)
    return to && dates(`up to ${dayName(to, now)}`, new Date(to.getFullYear(), 0, 1), to)
  }],
  [new RegExp(`\\bthrough (${MONTH})(?: (20\\d\\d))?(?! \\d)`), (m, now) => {
    const first = firstOfMonth(m[1]!, m[2], now)
    return first && dates(`up to the end of ${first.toLocaleDateString('en-US', { month: 'long' })}`, new Date(first.getFullYear(), 0, 1), new Date(first.getFullYear(), first.getMonth() + 1, 0) < now ? new Date(first.getFullYear(), first.getMonth() + 1, 0) : now)
  }],
  [/(?<!\b(?:up|down|higher|lower|better|worse|changed) )\bsince last (week|month|quarter|year)\b/, (m, now) => {
    const from = m[1] === 'week' ? addDays(now, -((now.getDay() + 6) % 7) - 7) : m[1] === 'month' ? new Date(now.getFullYear(), now.getMonth() - 1, 1) : m[1] === 'quarter' ? new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 - 3, 1) : new Date(now.getFullYear() - 1, 0, 1)
    return dates(`since ${dayName(from, now)}`, from, now)
  }],
  [/\b(?:this time|the same (?:day|time)) last week\b/, (_, now) => oneDay(addDays(now, -7), now)],
  [/\b(?:of |for |in )?all[- ]time\b|\bin total(?=[?.!]*$)|\btotal \w+ to date\b|\bsince (?:the (?:start|beginning)(?! of)|we (?:started|opened|launched)|launch)\b/, (_, now) => dates('in all', new Date(2000, 0, 1), now)],
  [/\b(?:on )?cyber monday(?: (last year|this year|20\d\d))?\b/, (m, now) => oneDay(blackFriday(now, m[1]).currentEnd, now, isPast(m[1]) ? undefined : 'on Cyber Monday')],
  [/\bon black friday(?: (last year|this year|20\d\d))?\b|\bblack friday (last year|this year|20\d\d)\b|\bblack friday(?=(?: sales| revenue)? (?:vs\.?|versus|against|compared)\b)|(?<=(?:vs\.?|versus|against|compared to|compared with|than) )black friday\b/, (m, now) => oneDay(blackFriday(now, m[1] ?? m[2]).currentStart, now, isPast(m[1] ?? m[2]) ? undefined : 'on Black Friday')],
  [new RegExp(`(?<!black |cyber |good )\\b(?:on |last |this |(next ))?(?<!black |cyber |good )(${WEEKDAYS.join('|')})\\b(?!,? (?:the )?(?:${MONTH} \\d|\\d{1,2}(?:st|nd|rd|th)?(?: (?:of )?${MONTH}|\\b(?!\\w))))`), (m, now) => {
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
const A_DAY = `(?:(?:last |this )?(?:${WEEKDAYS.join('|')})|${MONTH} \\d{1,2}(?:st|nd|rd|th)?(?!\\d)(?:,? 20\\d\\d)?|\\d{1,2}(?:st|nd|rd|th)? (?:of )?${MONTH}(?:,? 20\\d\\d)?|the \\d{1,2}(?:st|nd|rd|th)|black friday|cyber monday|(?:1[0-2]|0?[1-9])\\/(?:3[01]|[12]\\d|0?[1-9])(?:\\/(?:20)?\\d\\d)?|(?:last )?(?:christmas|xmas)(?: eve| day)?|new year'?s(?: eve| day)?|boxing day|yesterday)`
const SPAN = new RegExp(`\\b(?:(since|(?<!(?:weeks?|weekend|${WEEKDAYS.join('|')}|days?) )after)|from|between) (${A_DAY})(?: ?(?:to|and|until|till|through|thru|-|–) ?(${A_DAY}|today|now))?(?![\\w/])|(?<![\\w/])(${A_DAY}) ?(?:to|until|through|thru|-|–) ?(${A_DAY}|today|now)(?![\\w/])`)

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
  if (from > to) from = /day$/.test(match[2] ?? match[4]!) ? addDays(from, -7) : /^the /.test(match[2] ?? match[4]!) ? new Date(from.getFullYear(), from.getMonth() - 1, from.getDate()) : new Date(from.getFullYear() - 1, from.getMonth(), from.getDate())
  if (from > to) return null
  return dates(last ? `from ${dayName(from, now)} to ${dayName(to, now)}` : `since ${dayName(from, now)}`, from, to)
}

/** "Dec 1-10", "1 to 15 December": the month is said once. */
const IN_ONE_MONTH = new RegExp(`\\b(?:from |between )?(?:(${MONTH}) (\\d{1,2})(?:st|nd|rd|th)? ?(?:-|–|to|and|through|until) ?(\\d{1,2})(?:st|nd|rd|th)?(?![\\d/])(?:,? (20\\d\\d))?|(\\d{1,2})(?:st|nd|rd|th)? ?(?:-|–|to|and|through|until) ?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?(${MONTH})(?:,? (20\\d\\d))?)`)
function inOneMonth(m: RegExpExecArray, now: Date): RevenuePeriod | null {
  const month = m[1] ?? m[7]!
  const year = m[4] ?? m[8]
  const [from, to] = [m[2] ?? m[5]!, m[3] ?? m[6]!].map((day) => dayNamed(`${month} ${day}${year ? ` ${year}` : ''}`, now))
  if (!from || !to || from > to) return null
  return dates(`from ${dayName(from, now)} to ${dayName(to, now)}`, from, to)
}

/**
 * "The week of December 14" from its Monday, "the day after Black Friday", "the two weeks before Christmas",
 * "the week ending December 20", and "until yesterday" from the first of that month.
 */
const HOW_LONG = '(?:(\\d{1,3}|two|three|four|five|six) (day|week)s?|(day|week)(?!s))'
const BESIDE_A_DAY = new RegExp(`\\b(?:(?:in |over |during )?(?:the )?${HOW_LONG} (of|before|after|leading up to|starting|beginning|commencing|ending)(?: on)?|(until|till|up to|(?<!came |come |went |go |goes |going |gone |got |put )through|(?<!(?:days|weeks|weekend|${WEEKDAYS.join('|')}) )before)) (?:the )?(${A_DAY})(?![\\w/])`)
function besideADay(m: RegExpExecArray, now: Date): RevenuePeriod | null {
  const day = dayNamed(m[6]!, now)
  const [, many, unitOfMany, unitOfOne, how, bare] = m
  const unit = unitOfMany ?? unitOfOne
  if (!day) return null
  const span = (from: Date, to: Date) => (isoDate(from) === isoDate(to) ? oneDay(from, now) : dates(`from ${dayName(from, now)} to ${dayName(to, now)}`, from, to > now ? now : to))
  if (unit) {
    const count = many ? Number(many) || ['two', 'three', 'four', 'five', 'six'].indexOf(many) + 2 : 1
    const length = count * (unit === 'week' ? 7 : 1)
    if (how === 'of') return unit === 'week' && !many ? span(addDays(day, -((day.getDay() + 6) % 7)), addDays(day, 6 - ((day.getDay() + 6) % 7))) : null
    if (how === 'after') return span(addDays(day, 1), addDays(day, length))
    if (how === 'ending') return span(addDays(day, 1 - length), day)
    if (/^(?:before|leading)/.test(how!)) return span(addDays(day, -length), addDays(day, -1))
    return span(day, addDays(day, length - 1))
  }
  const last = bare === 'before' ? addDays(day, -1) : day
  return span(new Date(last.getFullYear(), last.getMonth(), 1), last)
}

/** "The Friday before Christmas", "the weekend after Black Friday", "the last Friday of November". */
const NEAREST = new RegExp(`\\b(?:on )?(?:the )?(?:(weekend|${WEEKDAYS.join('|')}) (before|after) (?:the )?(${A_DAY})|last (${WEEKDAYS.join('|')}) (?:of|in) (${MONTH}(?: 20\\d\\d)?))(?![\\w/])`)
function nearest(m: RegExpExecArray, now: Date): RevenuePeriod | null {
  const [, kind, side, beside, lastOne, month] = m
  if (lastOne) {
    const first = firstOfMonth(month!.replace(/ 20\d\d$/, ''), / (20\d\d)$/.exec(month!)?.[1], now)
    if (!first) return null
    const end = new Date(first.getFullYear(), first.getMonth() + 1, 0)
    return oneDay(addDays(end, -((end.getDay() - WEEKDAYS.indexOf(lastOne) + 7) % 7)), now)
  }
  const day = dayNamed(beside!, now)
  if (!day) return null
  const wanted = kind === 'weekend' ? 6 : WEEKDAYS.indexOf(kind!)
  const near = side === 'after' ? addDays(day, (wanted - day.getDay() + 7) % 7 || 7) : addDays(day, -((day.getDay() - wanted + 7) % 7 || 7))
  return kind === 'weekend' ? dates(`from ${dayName(near, now)} to ${dayName(addDays(near, 1), now)}`, near, addDays(near, 1)) : oneDay(near, now)
}

/** "In December last year", "Monday of last week": the dates before it, that much earlier. */
const A_YEAR_BACK = /^,? (?:of )?(?:last|the previous) year\b/
const A_WEEK_BACK = /^,? (?:of )?last week\b/
const back = (period: RevenuePeriod, days: 'year' | 'week', now: Date): RevenuePeriod => {
  const window = getDateWindow(period.filters, now)
  const moved = (date: Date) => (days === 'week' ? addDays(date, -7) : new Date(now.getFullYear() - 1, date.getMonth(), date.getDate()))
  const start = moved(window.currentStart)
  if (/^since /.test(period.phrase)) return dates(`since ${dayName(start, now)}`, start, now)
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
const LEFT_OVER = new RegExp(`\\b(?:(?:start|beginning|middle|end) of (?:the )?(?:${MONTH}|month|quarter|year)|(?:early|mid|late)[- ]?${MONTH}|(?:first|second|third|last|final) (?:week|weekend|half|days?|\\d+ days?) (?:of|in) (?:the |this |last )?(?:${MONTH}|month|quarter|year)|(?:a while|a few \\w+|\\w+ (?:hours?|weeks?|months?|quarters?|years?)) ago|the other day)\\b`)
const COMPARES = /\b(?:or|better|worse|higher|lower|compared?|comparing|comparison|vs\.?|versus|against|than|difference)\b/

/** Right before the dates that the present is set beside: "up compared to last month", "better than in November". Not "compare Amazon and eBay last month". */
const THAN = /\b(?:compared? (?:it |that |this |them )?(?:to|with)|than|vs\.?|versus|against)(?: (?:in|on|the|for|it was|we (?:did|made|had)|that of|those of))* ?$|\b(?:up|down)(?: or (?:up|down))? (?:on|from|since)(?: the)? ?$|\b(?:gone|went|been|is|are) (?:up|down|higher|lower) (?:since|from)(?: the)? ?$/

/** Any date a question can name: what tells "sales on 12/10" from "sales are slow". */
export const NAMES_DATES = new RegExp(
  `${[...WORKED_OUT.map(([pattern]) => pattern.source), SPAN.source, BARE_DATE.source, LEFT_OVER.source, UNREAD.source].join('|')}|\\b(?:last|past) (?:\\d+|two|three|four|five|six|few) (?:day|week|month)s?\\b|\\b(?:in |during |for )?20\\d\\d\\b`,
)

const MONTH_SPAN = new RegExp(`\\b(?:from |between )?(${MONTH})(?: (20\\d\\d))? ?(?:to|until|till|through|-|–) ?(${MONTH})(?: (20\\d\\d))?(?! \\d)`)
function monthSpan(m: RegExpExecArray, now: Date): RevenuePeriod | null {
  const last = firstOfMonth(m[3]!, m[4], now)
  let first = firstOfMonth(m[1]!, m[2], now)
  if (!first || !last) return null
  if (first > last) first = new Date(first.getFullYear() - 1, first.getMonth(), 1)
  const end = new Date(last.getFullYear(), last.getMonth() + 1, 0)
  const to = end < now ? end : now
  return dates(`from ${dayName(first, now)} to ${dayName(to, now)}`, first, to)
}

interface Found { from: number; to: number; period: RevenuePeriod }

/** Every period a question names, in the order it names them, and where. */
function periodsIn(t: string, now: Date): Found[] {
  const found: Found[] = []
  const add = (from: number, length: number, period: RevenuePeriod | null) => {
    if (period && !found.some((other) => from < other.to && other.from < from + length)) found.push({ from, to: from + length, period })
  }
  // Each kind as often as it is said: "December 1-7 vs December 8-14" are two spans.
  const every = (pattern: RegExp, read: (match: RegExpExecArray, now: Date) => RevenuePeriod | null, only: (match: RegExpExecArray) => boolean = () => true) => {
    for (const match of t.matchAll(new RegExp(pattern, 'g'))) if (only(match as RegExpExecArray)) add(match.index, match[0].length, read(match as RegExpExecArray, now))
  }
  every(NEAREST, nearest)
  every(IN_ONE_MONTH, inOneMonth)
  every(BESIDE_A_DAY, besideADay, (match) => !!(match[2] ?? match[3]))
  every(SPAN, spanOf)
  // "Jan to Mar", "June-August": from the first day of the one to the last of the other.
  every(MONTH_SPAN, monthSpan)
  every(BESIDE_A_DAY, besideADay)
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

/** The question with its dates in one form (src/davinci/datesWritten.ts), and spelled right when it names none as typed. */
function withDatesSpelled(text: string, now: Date): string {
  const typed = inOneForm(text, now)
  // A sentence that names a date needs no other word of it turned into one: "merch in November", "sold to Jane last month".
  return periodsIn(typed, now).length ? typed : withoutSlips(typed)
}

/** Words that point to a time and were not read: "last night", "this morning", "the last few days". */
const TIME_WORD = '(?:nights?|mornings?|afternoons?|evenings?|few|couple|summer|winter|spring|autumn|fall|season|half|fortnight|decade|century|holidays?|lunch(?:time)?|hours?|term|semester|day|days|period)'
const POINTS_TO_TIME = new RegExp(`\\b(?:last|this|next|past|previous|that) (?:(?:very|same|whole) )?${TIME_WORD}\\b(?: (?:days?|weeks?|months?|hours?|of \\w+))?|\\btonight\\b|\\b(?:in|on|at) the (?:morning|afternoon|evening|night)\\b`)
/**
 * What is left of a date after it was read, with the date itself as `#`: "the first two weeks of #", "# morning",
 * "the day before #", "the 10th", "november", "thanksgiving". The date that was read is then not the one meant,
 * and a figure for it would be a wrong one given with confidence.
 */
const NTH_PART = '(?:first|second|third|fourth|last|final|1st|2nd|3rd|4th)'
const LEFT_OF_A_DATE = [
  `\\b(?:the )?${NTH_PART} (?:(?:few|couple(?: of)?|two|three|four|five|six|\\d+|half) )?(?:days?|weeks?|weekends?|half|hours?|months?)(?: (?:of|in)(?: the)?)? #`,
  '\\b(?:the )?(?:early|mid|middle|late|start|beginning|end|half|part|rest|remainder)(?: (?:of|in)(?: the)?)?[ -]#',
  '\\b(?:the )?(?:(?:few|two|three|\\d+) )?(?:days?|weeks?|weekends?|months?|quarters?|years?|nights?|mornings?|evenings?|hours?) (?:before|after|leading up to|following|prior to|starting|beginning|ending|until)(?: the)? #',
  '# (?:before|after|of) (?:the )?#',
  // The day that was to be left out is never the answer.
  '\\b(?:excluding|except(?: for)?|without|not including|not counting|apart from|other than|but not|minus|leaving out) (?:the )?#',
  '# (?:week|period|season|holidays?|time|weekend)\\b',
  '#(?:, \\d{1,2})*(?:,| and| &) \\d{1,2}\\b(?! ?(?:%|percent|orders|sales|days|weeks|months|dollars))',
  '#(?: at| in the)? (?:mornings?|afternoons?|evenings?|nights?|noon|midnight|lunch(?:time)?)\\b',
  `\\b(?:the )?(?:day|week|weekend|month|quarter|year|${WEEKDAYS.join('|')}) (?:before|after)\\b`,
  '\\b(?:the )?\\d{1,2}(?:st|nd|rd|th)\\b',
  '\\b(?:january|february|april|june|july|august|september|october|november|december|jan|feb|apr|jun|jul|aug|sept?|oct|nov|dec)\\b',
  `\\b(?:on |every )?(?:${WEEKDAYS.join('|')})s?\\b|\\b(?:on|at|over|every) week(?:ends|days)\\b`,
  '\\b(?:easter|thanksgiving|halloween|valentine\'?s?(?: day)?|(?:mother|father|president|veteran)\'?s\'? day|labou?r day|memorial day|independence day|prime day|ramadan|diwali|hanukkah|eid|lunar new year)\\b',
  '\\b(?:last|this|next|past|over|during|since|for|every) (?:the )?(?:summer|winter|spring|autumn|fall|holidays?(?: season)?)\\b(?! [a-z]+s\\b)|\\b(?:in|over|during) the (?:summer|winter|spring|autumn|fall|holidays?(?: season)?)\\b',
  '\\bh[12]\\b',
].map((source) => new RegExp(source))
/** "Since the move", with no date anywhere in the question. */
const SINCE_SOMETHING = /\b(?:since|until|till) (?!#|then\b|now\b)[a-z']+(?: [a-z']+){0,2}/

/** "The same day last week", "a year earlier", "the weekend before", "the previous month": counted from the dates it is set beside. */
const UNIT = `(week|month|quarter|year|weekend|day|one|${WEEKDAYS.join('|')})`
const EARLIER = new RegExp(`\\b(?:compared? (?:it |that |this |them )?(?:to|with)|vs\\.?|versus|against|than)(?: (?:in|on|for|over|it was|we (?:did|made|had)|that of|those of))* (?:(?:the )?(?:same|this) (?:day|days|time|dates?|period|week|month|quarter|one)(?: (?:in|of))?(?: the)? (?:last|previous|prior) (week|month|quarter|year)|(?:a|one) (week|month|quarter|year) (?:earlier|before|ago)|the ${UNIT} before(?! \\w)|(?:the )?(?:previous|prior|preceding) ${UNIT})\\b`)
function earlierBy(first: RevenuePeriod, unit: string, sameDays: boolean, now: Date): RevenuePeriod {
  if (unit === 'year') return back(first, 'year', now)
  const { currentStart, currentEnd } = getDateWindow(first.filters, now)
  const between = (from: Date, to: Date) => (isoDate(from) === isoDate(to) ? oneDay(from, now) : dates(`from ${dayName(from, now)} to ${dayName(to, now)}`, from, to))
  if (unit === 'day') return between(addDays(currentStart, -1), addDays(currentEnd, -1))
  if (unit !== 'month' && unit !== 'quarter') return between(addDays(currentStart, -7), addDays(currentEnd, -7))
  const months = unit === 'month' ? 1 : 3
  // A month that starts on its first day is set beside the whole month before it.
  const running = addDays(currentEnd, 1).getDate() !== 1
  if (currentStart.getDate() === 1 && !(sameDays && running)) {
    const from = new Date(currentStart.getFullYear(), currentStart.getMonth() - months, 1)
    const to = new Date(from.getFullYear(), from.getMonth() + months, 0)
    return months === 1 ? dates(`in ${from.toLocaleDateString('en-US', { month: 'long' })}${from.getFullYear() === now.getFullYear() ? '' : ` ${from.getFullYear()}`}`, from, to) : between(from, to)
  }
  const moved = (date: Date) => new Date(date.getFullYear(), date.getMonth() - months, date.getDate())
  return between(moved(currentStart), moved(currentEnd))
}

/** What a question says beside the dates it names: each date that was read is a `#`. */
export function withoutDates(text: string, now: Date = new Date()): string {
  return beside(withDatesSpelled(text, now), now).left.replace(/# (?:last|the previous) year\b/g, '#').replace(/#'s\b/g, '#').replace(new RegExp(`\\b(?:${WEEKDAYS.join('|')}),? (?:the )?#`, 'g'), '#').replace(/\bso far\b|\bto date\b/g, ' ').replace(/\s+/g, ' ').trim()
}
/** The same, and the words each `#` stands for. */
function beside(t: string, now: Date): { left: string; dates: string[] } {
  let left = ''
  let at = 0
  const said: string[] = []
  const earlier = EARLIER.exec(t)
  const found = periodsIn(t, now).map(({ from, to }) => ({ from, to })).filter(({ from }) => !earlier || from < earlier.index || from >= earlier.index + earlier[0].length)
  if (earlier) found.push({ from: earlier.index, to: earlier.index + earlier[0].length })
  for (const { from, to } of found.sort((a, b) => a.from - b.from)) {
    if (from < at) continue
    left += `${t.slice(at, from)}#`
    said.push(t.slice(from, to))
    at = to
  }
  return { left: left + t.slice(at), dates: said }
}
/** The words of a question that say when and were not understood, as they were said. */
function leftOfADate(t: string, now: Date): string | null {
  const { left, dates } = beside(t, now)
  const tidy = left.replace(/# (?:last|the previous) year\b/g, '#').replace(new RegExp(`\\b(?:${WEEKDAYS.join('|')}),? (?:the )?#`, 'g'), '#')
  for (const words of LEFT_OF_A_DATE) {
    const match = words.exec(tidy)
    if (!match) continue
    let nth = (tidy.slice(0, match.index).match(/#/g) ?? []).length
    return match[0].replace(/#/g, () => dates[nth++] ?? '').trim()
  }
  return null
}

/** Whether a question names dates of its own. */
export const namesPeriod = (text: string, now: Date = new Date()): boolean => periodsIn(withDatesSpelled(text, now), now).length > 0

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
  const t = withDatesSpelled(text, now)
  const week = preset('in the last 7 days', 'last_7_days')
  // Part of a period ("the first week of December") is not the whole of it.
  const found = periodsIn(t, now)
  const beyond = withoutDates(text, now)
  const part = LEFT_OVER.exec(t)?.[0]
  if (part && !found.some(({ from, to }) => t.slice(from, to).includes(part))) return { ...week, unread: part }
  // "Yesterday vs the same day last week": the other dates are counted from the first, not from today.
  const earlier = EARLIER.exec(t)
  if (earlier) {
    const head = `${t.slice(0, earlier.index)}${t.slice(earlier.index + earlier[0].length)}`
    const own = revenuePeriod(head, now)
    const said = earlier.slice(1).find(Boolean)!
    // "Last month compared to the one before": the month before.
    const unit = said !== 'one' ? said : /month|^in [A-Z][a-z]+(?: 20\d\d)?$/.test(own.phrase) ? 'month' : /week(?!end)|7 days/.test(own.phrase) ? 'week' : /quarter/.test(own.phrase) ? 'quarter' : /year/.test(own.phrase) ? 'year' : 'day'
    if (own.unread) return own
    const first = periodsIn(head, now).length ? own : present({ phrase: `last ${unit}`, filters: week.filters })
    return first.filters.rangePreset === 'last_7_days' && unit === 'week' ? first : { ...first, against: earlierBy(first, unit, !!earlier[1], now) }
  }
  const [first, second] = found.map(({ period }) => period)
  const compares = COMPARES.exec(t)
  if (!first) {
    const unread = UNREAD.exec(t)?.[0] ?? leftOfADate(t, now) ?? (POINTS_TO_TIME.exec(beyond) ?? SINCE_SOMETHING.exec(beyond))?.[0]
    return { ...week, ...(unread ? { unread } : {}) }
  }
  // Something else that says when is left beside the dates that were read: the whole is not understood.
  const strange = leftOfADate(t, now) ?? POINTS_TO_TIME.exec(beyond)?.[0]
  if (strange) return { ...week, unread: strange }
  if (!second) {
    if (!THAN.test(t.slice(0, found[0]!.from))) return first
    const now7 = present(first)
    // Against the week before is what the answer for the last 7 days says anyway.
    return now7.filters.rangePreset === 'last_7_days' ? now7 : { ...now7, against: first }
  }
  // "October, November and December" is one span; "October and December" are two to set side by side.
  if (!compares) {
    const spans = found.map(({ period }) => getDateWindow(period.filters, now))
    const [one, two] = spans as [typeof spans[0], typeof spans[0]]
    // The same days said twice ("Monday, December 21"), or one inside the other: the narrower is what is meant.
    if (one.currentStart <= two.currentStart && one.currentEnd >= two.currentEnd) return second
    if (two.currentStart <= one.currentStart && two.currentEnd >= one.currentEnd) return first
    const linked = found.every(({ from }, i) => i === 0 || /^[ ,&+–-]*(?:and|to|through|plus|,|&|\+|–|-)?[ ,]*$/.test(t.slice(found[i - 1]!.to, from)))
    const joined = linked && spans.every((span, i) => i === 0 || isoDate(addDays(spans[i - 1]!.currentEnd, 1)) === isoDate(span.currentStart))
    if (joined) return dates(`from ${dayName(spans[0]!.currentStart, now)} to ${dayName(spans[spans.length - 1]!.currentEnd, now)}`, spans[0]!.currentStart, spans[spans.length - 1]!.currentEnd)
  }
  // "This month compared to last year" is beside the same days a year ago, not beside the whole of it.
  if (second.phrase === 'last year' && !/year/.test(first.phrase)) return { ...first, against: back(first, 'year', now) }
  // "This week compared to last week" is what the answer for this week says anyway: against the 7 days before.
  const weeks = first.filters.rangePreset === 'last_7_days' && second.phrase === 'last week'
  return second.phrase !== first.phrase && !weeks ? { ...first, against: second } : first
}
