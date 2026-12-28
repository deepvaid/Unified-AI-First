// The dates a sentence names: "in the last 30 days", "before 1 November 2026", "in May", "more than
// 90 days ago". Each comes back as the builder's Recency says it, with its place in the text. Pure:
// used by the segment reader (fromDescription.ts) and Da Vinci's revenue answer
// (src/davinci/revenuePeriod.ts).

export interface DescribedWindow {
  start: number
  end: number
  /** A Recency of the builder, or '' for a time it has no word for ("in the next 30 days", "a week"). */
  recency: '' | 'Today' | 'Before' | 'After' | 'Between' | 'More Than' | 'In The Past' | 'On'
  /** Days, or a date (yyyy-mm-dd). */
  value: string
  valueTo?: string
}

export const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const NUMBER_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirty: 30, sixty: 60, ninety: 90,
}
const UNIT_DAYS: Record<string, number> = { day: 1, week: 7, month: 30, quarter: 90, year: 365 }
const NUMBER = `(?:\\d{1,3}|${Object.keys(NUMBER_WORDS).join('|')})`
const UNIT = '(?:day|week|month|quarter|year)'
const daysOf = (amount: string, unit: string) => (/^\d/.test(amount) ? Number(amount) : NUMBER_WORDS[amount] ?? 1) * UNIT_DAYS[unit]!

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
export const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b'
const DATE = `(?:\\d{4}-\\d{2}-\\d{2}\\b|\\d{1,2}(?:st|nd|rd|th)? (?:of )?${MONTH}(?:,? \\d{4}\\b)?|${MONTH} \\d{1,2}(?:st|nd|rd|th)?\\b(?:,? \\d{4}\\b)?|(?:the month of )?${MONTH}(?: \\d{4}\\b)?|20\\d{2}\\b)`

/** The first and last day a DATE means; with no year, the latest one that has started by `today`. Null for 31 February. */
function daysOfDate(text: string, today: Date): [Date, Date] | null {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  const named = new RegExp(MONTH).exec(text)
  const month = iso ? Number(iso[2]) - 1 : named ? MONTHS.indexOf(named[0].slice(0, 3)) : null
  const given = /\b(\d{4})\b/.exec(text)?.[1]
  if (month === null) return [new Date(Number(given), 0, 1), new Date(Number(given), 11, 31)]
  const day = iso ? Number(iso[3]) : Number(/\b(\d{1,2})(?:st|nd|rd|th)?\b/.exec(text)?.[1] ?? 0)
  let year = given ? Number(given) : today.getFullYear()
  if (!given && new Date(year, month, day || 1) > today) year -= 1
  if (!day) return [new Date(year, month, 1), new Date(year, month + 1, 0)]
  const date = new Date(year, month, day)
  return date.getMonth() === month && date.getDate() === day ? [date, date] : null
}

const dayBeside = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

type Read = (match: RegExpExecArray, today: Date) => Omit<DescribedWindow, 'start' | 'end'>
const UNSAID = { recency: '', value: '' } as const
const inThePast = (days: number) => ({ recency: 'In The Past', value: String(days) }) as const

/** In this order: a longer form before one inside it. */
const FORMS: [string, Read][] = [
  // Times the builder has no word for. Read here so that the "30 days" in them is not taken for the past.
  [`\\b(?:(?:between|from) )?${NUMBER} ?(?:and|to|-) ?${NUMBER} ${UNIT}s?\\b(?: ago\\b)?`, () => UNSAID],
  [`\\b(?:(?:in|within|over|during) )?(?:the )?(?:next|coming|following|upcoming|first|every|each|per) (?:${NUMBER} )?${UNIT}s?\\b`, () => UNSAID],
  [`(?<!\\b(?:last|past|previous) )\\b(?:within )?${NUMBER} ${UNIT}s? (?:after|before|of|from|later|old)\\b`, () => UNSAID],
  [`\\b(?:between|from) (?:the )?(${DATE}) (?:and|to|until|through) (?:the )?(${DATE})`, (m, today) => {
    const to = daysOfDate(m[2]!, today)
    let from = to && daysOfDate(m[1]!, today)
    if (!to || !from) return UNSAID
    if (from[0] > to[1]) from = [new Date(from[0].getFullYear() - 1, from[0].getMonth(), from[0].getDate()), from[1]]
    return { recency: 'Between', value: isoDate(from[0]), valueTo: isoDate(to[1]) }
  }],
  [`\\b(before|after|since|on|until|till|up to|in|during|throughout|from) (?:the )?((?:month of )?${DATE})`, (m, today) => {
    const days = daysOfDate(m[2]!.replace('month of ', ''), today)
    if (!days) return UNSAID
    const [first, last] = days
    if (m[1] === 'before') return { recency: 'Before', value: isoDate(first) }
    if (m[1] === 'after') return { recency: 'After', value: isoDate(last) }
    // "since 1 November" counts that day; After does not.
    if (m[1] === 'since' || m[1] === 'from') return { recency: 'After', value: isoDate(dayBeside(first, -1)) }
    if (/^(?:until|till|up to)$/.test(m[1]!)) return { recency: 'Before', value: isoDate(dayBeside(last, 1)) }
    if (first.getTime() === last.getTime()) return { recency: 'On', value: isoDate(first) }
    return { recency: 'Between', value: isoDate(first), valueTo: isoDate(last) }
  }],
  [`(?:\\b(in|within|over|during|for|since) )?\\b(?:the )?(?:(more than|over|longer than|at least|less than|under|fewer than|up to) )?(?:the )?(?:(last|past|previous) )?(${NUMBER})(?: ?\\+| or more)?[- ]?(${UNIT})s?\\b(?: or (?:more|longer)\\b)?( ago\\b)?`, (m) => {
    const [, lead, compared, last, amount, unit, ago] = m
    const past = inThePast(daysOf(amount!, unit!))
    if (ago) {
      if (/^(?:more|over|longer|at least)/.test(compared ?? '') || (lead === 'over' && !last)) return { ...past, recency: 'More Than' }
      return compared || lead === 'within' ? past : UNSAID
    }
    // "a week" on its own is how often, not when ("once a week").
    return /^an?$/.test(amount!) && !lead && !last && !compared ? UNSAID : past
  }],
  [`(?:\\b(?:in|within|over|during|for) )?\\b(?:the )?(?:this|last|past|previous|current) (week|month|quarter|year)\\b`, (m) => inThePast(UNIT_DAYS[m[1]!]!)],
  // "Haven't bought in a while": as long as it takes to be lapsed. The words were dropped, and that was everyone who never bought.
  ['\\b(?:in|for) (?:a (?:(?:very )?long |good )?(?:while|time)|ages|some time)\\b', () => inThePast(90)],
  ['\\btoday\\b', () => ({ recency: 'Today', value: '' })],
  ['\\byesterday\\b', (_, today) => ({ recency: 'On', value: isoDate(dayBeside(today, -1)) })],
]

/** Every time `text` (lower case, single spaces) names, each part of it read once. */
export function windowsIn(text: string, today: Date): DescribedWindow[] {
  let rest = text
  const found: DescribedWindow[] = []
  for (const [pattern, read] of FORMS) {
    for (const match of [...rest.matchAll(new RegExp(pattern, 'g'))]) {
      const start = match.index
      const end = start + match[0].length
      found.push({ start, end, ...read(match as RegExpExecArray, today) })
      rest = rest.slice(0, start) + '#'.repeat(end - start) + rest.slice(end)
    }
  }
  return found.sort((a, b) => a.start - b.start)
}
