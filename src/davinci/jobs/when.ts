// The day a request names: "Friday", "March 20", "tomorrow", "in two weeks". Shared by the jobs that read one: a coupon's
// last day, a shipment's, the day a campaign goes out. Pure — see tests/davinci/jobs.test.ts.

import { isoDate } from '../../segments/describedDates.ts'
import { plain } from './words.ts'

export const addDays = (date: Date, days: number): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

export const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
export const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
export const MONTH_NAME = '(january|february|march|april|may|june|july|august|september|october|november|december)'
export const SHORT_MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const NUMBER: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10 }
export const count = (word: string) => NUMBER[word] ?? Number(word)

/** The next day a date to come means: "Sunday", "31 December", "Dec 31", "12/31", "tomorrow". Null when it is none. */
export function dayToCome(text: string, now: Date): string | null {
  const t = plain(text).toLowerCase()
  if (/^today\b|^tonight\b/.test(t)) return isoDate(now)
  if (/^tomorrow\b/.test(t)) return isoDate(addDays(now, 1))
  if (/^(?:the )?end of (?:the |this )?week\b/.test(t)) return isoDate(addDays(now, (7 - now.getDay()) % 7))
  const later = /^in (a|an|one|two|three|four|five|six|seven|ten|\d{1,3}) (day|week|month)s?\b/.exec(t)
  if (later) return isoDate(later[2] === 'month' ? new Date(now.getFullYear(), now.getMonth() + count(later[1]!), now.getDate()) : addDays(now, count(later[1]!) * (later[2] === 'week' ? 7 : 1)))
  const nth = /^(?:the )?(\d{1,2})(?:st|nd|rd|th)\b(?! (?:of )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/.exec(t)
  if (nth) {
    const date = new Date(now.getFullYear(), now.getMonth() + (Number(nth[1]) < now.getDate() ? 1 : 0), Number(nth[1]))
    return date.getDate() === Number(nth[1]) ? isoDate(date) : null
  }
  if (/^(?:the )?end of (?:the |this )?month\b/.test(t)) return isoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0))
  const endOf = new RegExp(`^(?:the )?end of (?:the month of )?${MONTH_NAME}\\b`).exec(t)
  if (endOf) {
    const at = MONTHS.indexOf(endOf[1]!.slice(0, 3))
    return isoDate(new Date(now.getFullYear() + (at < now.getMonth() ? 1 : 0), at + 1, 0))
  }
  if (/^(?:the )?end of (?:the |this )?year\b/.test(t)) return isoDate(new Date(now.getFullYear(), 11, 31))
  if (/^new year'?s'? eve\b/.test(t)) return isoDate(new Date(now.getFullYear(), 11, 31))
  if (/^(?:the )?new year(?:'?s'?)?(?: day)?\b/.test(t)) return coming(0, 1, now)
  if (/^christmas eve\b/.test(t)) return coming(11, 24, now)
  if (/^christmas(?: day)?\b/.test(t)) return coming(11, 25, now)
  const weekday = /^(?:next |this )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/.exec(t)
  if (weekday) return isoDate(addDays(now, (WEEKDAYS.indexOf(weekday[1]!) - now.getDay() + 7) % 7 || 7))
  const iso = /^(20\d\d)-(\d\d)-(\d\d)\b/.exec(t)
  if (iso) return real(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
  const slashed = /^(\d{1,2})\/(\d{1,2})(?:\/(?:20)?(\d\d))?\b/.exec(t)
  // The month first, as the app writes dates; 31/12 can only be the day first.
  if (slashed && Number(slashed[1]) > 12) [slashed[1], slashed[2]] = [slashed[2]!, slashed[1]!]
  if (slashed) return slashed[3] ? real(2000 + Number(slashed[3]), Number(slashed[1]) - 1, Number(slashed[2])) : coming(Number(slashed[1]) - 1, Number(slashed[2]), now)
  const named = new RegExp(`^(?:(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${SHORT_MONTH})|(${SHORT_MONTH}) (\\d{1,2})(?:st|nd|rd|th)?(?!\\s?(?:%|percent|per cent)|[\\d.,]*\\d))(?:,? (20\\d\\d))?\\b`).exec(t)
  if (!named) return null
  const month = MONTHS.indexOf((named[2] ?? named[3])!.slice(0, 3))
  const day = Number(named[1] ?? named[4])
  if (month < 0) return null
  return named[5] ? real(Number(named[5]), month, day) : coming(month, day, now)
}
function real(year: number, month: number, day: number): string | null {
  const date = new Date(year, month, day)
  return date.getMonth() === month && date.getDate() === day ? isoDate(date) : null
}
/** This year's, or next year's once it has passed. */
function coming(month: number, day: number, now: Date): string | null {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return real(now.getFullYear() + (new Date(now.getFullYear(), month, day) < today ? 1 : 0), month, day)
}
