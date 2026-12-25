// Bookings a store takes: what can be booked, when each week, how many people fit, what it costs
// and what the form asks. Pure rules: no Vue, no Pinia, no `@/` imports, so `npm run test:bookings`
// runs them in Node. The bookings people make are in bookings.ts; what a merchant's sentence says
// about any of this is in read.ts.

/** One time in the week: Saturday (6) at "10:00", in the shop's own time. */
export interface WeekTime {
  /** 0 is Sunday. */
  day: number
  /** "HH:MM", 24 hours. */
  time: string
}

export type Asked = 'off' | 'optional' | 'required'

export interface BookingSetup {
  /** What people book, one of them: "class", "pottery class". */
  what: string
  /** A line about it in the merchant's words. Empty: nothing is said. */
  about: string
  week: WeekTime[]
  /** How many people fit at one time. */
  seats: number
  /** What one person pays, in the store's currency; null when it is free. */
  price: number | null
  /** How long it takes; null while nobody has said. */
  minutes: number | null
  phone: Asked
  /** An extra question on the form, always optional to answer. Empty: none. */
  question: string
  /** False while the shop takes no new bookings: the page says so, and what was booked stands. */
  open: boolean
}

export const USUAL_QUESTION = 'Anything we should know?'
export const MAX_SEATS = 500
export const MAX_WEEK = 60
export const WHAT_MAX = 40

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
/** The days as a week reads, Monday first. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

const minutesOf = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/** Each time once, Monday first and early first. */
export function inOrder(week: readonly WeekTime[]): WeekTime[] {
  const seen = new Set<string>()
  return [...week]
    .filter(({ day, time }) => !seen.has(`${day} ${time}`) && !!seen.add(`${day} ${time}`))
    .sort((a, b) => WEEK_ORDER.indexOf(a.day) - WEEK_ORDER.indexOf(b.day) || minutesOf(a.time) - minutesOf(b.time))
}

const listed = (words: readonly string[]): string => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0] ?? '')

/** "10 AM", "2:30 PM", "noon". */
export function timeText(time: string): string {
  if (time === '12:00') return 'noon'
  const hour = Number(time.slice(0, 2))
  const minutes = time.slice(3, 5)
  return `${hour % 12 || 12}${minutes === '00' ? '' : `:${minutes}`} ${hour < 12 ? 'AM' : 'PM'}`
}

/** "10 AM and 2 PM"; a run of hours or half hours is "every hour from 9 AM to 4 PM". */
export function timesText(times: readonly string[]): string {
  const step = times.length > 3 ? minutesOf(times[1]!) - minutesOf(times[0]!) : 0
  const run = (step === 60 || step === 30) && times.every((time, index) => !index || minutesOf(time) - minutesOf(times[index - 1]!) === step)
  return run ? `every ${step === 30 ? 'half ' : ''}hour from ${timeText(times[0]!)} to ${timeText(times[times.length - 1]!)}` : listed(times.map(timeText))
}

/** "Saturdays", "Monday to Friday", "every day". */
export function daysText(days: readonly number[]): string {
  const week = WEEK_ORDER.filter((day) => days.includes(day))
  if (week.length === 7) return 'every day'
  const from = WEEK_ORDER.indexOf(week[0]!)
  const run = week.length > 2 && week.every((day, index) => WEEK_ORDER.indexOf(day) === from + index)
  return run ? `${DAYS[week[0]!]} to ${DAYS[week[week.length - 1]!]}` : listed(week.map((day) => `${DAYS[day]}s`))
}

/** "Saturdays at 10 AM and 2 PM, Sundays at 11 AM". Days with the same times are named together. */
export function weekText(week: readonly WeekTime[]): string {
  const groups: { times: string[]; days: number[] }[] = []
  for (const day of WEEK_ORDER) {
    const times = inOrder(week).filter((slot) => slot.day === day).map((slot) => slot.time)
    if (!times.length) continue
    const same = groups.find((group) => group.times.join() === times.join())
    if (same) same.days.push(day)
    else groups.push({ times, days: [day] })
  }
  return groups.map(({ days, times }) => `${daysText(days)}${/^every /.test(timesText(times)) ? ', ' : ' at '}${timesText(times)}`).join('; ')
}

/** "90 minutes", "2 hours", "an hour". */
export function lengthText(minutes: number): string {
  if (minutes === 60) return 'an hour'
  return minutes % 60 === 0 ? `${minutes / 60} hours` : minutes === 90 ? 'an hour and a half' : `${minutes} minutes`
}

/** "one person at a time", "up to 8 people". */
export const seatsText = (seats: number): string => (seats === 1 ? 'one person at a time' : `up to ${seats} people`)

/** "Book a class", "Book an appointment". */
export const bookTitle = (what: string): string => `Book ${/^[aeiou]/i.test(what) ? 'an' : 'a'} ${what}`

const isTime = (value: unknown): value is string => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)
const isAsked = (value: unknown): value is Asked => value === 'off' || value === 'optional' || value === 'required'

/** A saved setup is only read back while it still looks like one. */
export function isBookingSetup(value: unknown): value is BookingSetup {
  const setup = value as BookingSetup | null
  return !!setup && typeof setup === 'object' && typeof setup.what === 'string' && !!setup.what && typeof setup.about === 'string'
    && Array.isArray(setup.week) && setup.week.length > 0 && setup.week.every((slot) => Number.isInteger(slot?.day) && slot.day >= 0 && slot.day <= 6 && isTime(slot.time))
    && Number.isInteger(setup.seats) && setup.seats >= 1
    && (setup.price === null || (typeof setup.price === 'number' && setup.price > 0)) && (setup.minutes === null || (typeof setup.minutes === 'number' && setup.minutes > 0))
    && isAsked(setup.phone) && typeof setup.question === 'string' && typeof setup.open === 'boolean'
}
