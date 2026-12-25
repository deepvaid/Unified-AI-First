// The many ways to write one date, turned into the way the date rules read it (src/davinci/revenuePeriod.ts):
// "last months sales", "the first of december", "on thurs", "1/11 to 30/11", "the 10th of last month", "yestarday".
// Pure — unit-tested with the date rules (tests/davinci/revenuePeriod.test.ts, asAsked.test.ts).

import { MONTH } from '../segments/describedDates.ts'

export const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth', 'twenty[- ]first', 'twenty[- ]second', 'twenty[- ]third', 'twenty[- ]fourth', 'twenty[- ]fifth', 'twenty[- ]sixth', 'twenty[- ]seventh', 'twenty[- ]eighth', 'twenty[- ]ninth', 'thirtieth', 'thirty[- ]first']
/** Longest first: "twenty first" before "first". */
const ORDINAL = `(?:${[...ORDINALS].reverse().join('|')})`
const NTH = '(?:st|nd|rd|th)'
const TO = '(?:to|and|through|thru|until|till|-|–)'
const nth = (word: string): string => `${ORDINALS.findIndex((ordinal) => new RegExp(`^${ordinal}$`).test(word)) + 1}th`

type Rewrite = [RegExp, string | ((...found: string[]) => string)]
const re = (source: string): RegExp => new RegExp(source, 'g')

const REWRITES: Rewrite[] = [
  // "Nov. 27", "2026-12-10".
  [/\b(jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\.(?= ?\d| 20|$)/g, '$1'],
  [/(?<!\bon )\b(20\d\d-\d\d-\d\d)\b/g, 'on $1'],
  // "The first of december", "on the twenty fourth": dictated.
  [re(`\\bthe (${ORDINAL})(?= (?:of )?(?:${MONTH}|(?:last|this|the) month)| ${TO} |[?.!,]|$)`), (_, word) => `the ${nth(word!)}`],
  // "December first", "november fifteenth".
  [re(`\\b(${MONTH}) (${ORDINAL})\\b(?! (?:week|weekend|half|quarter|day|few|\\d))`), (_, month, word) => `${month} ${nth(word!)}`],
  // "The 5th november", "the 5th of november".
  [re(`\\bthe (\\d{1,2})${NTH}? (?:of )?(?=${MONTH})`), '$1 '],
  // "The 1st to the 10th november", "nov 1st through the 15th": the month is said once.
  [re(`\\b(?:the )?(\\d{1,2})${NTH}? ?(${TO}) ?(?=\\d{1,2}${NTH}? ${MONTH})`), '$1 $2 '],
  [re(`\\b(${MONTH}) (\\d{1,2})${NTH}? ?(${TO}) ?the (\\d{1,2})${NTH}(?! (?:of )?${MONTH})`), '$1 $2 $3 $4'],
  // "The 24th and 25th".
  [re(`\\bthe (\\d{1,2}${NTH}) ?(${TO}) ?(?=\\d{1,2}${NTH}\\b(?! (?:of )?${MONTH}))`), 'the $1 $2 the '],
  [re(`\\bon (?=\\d{1,2}${NTH}\\b(?! (?:of )?${MONTH}))`), 'on the '],
  [/\b(the \d{1,2}(?:st|nd|rd|th)) of (?:the|this) month\b/g, '$1'],
  // "Last months sales", "todays revenue", "compared to last months": the apostrophe is dropped. Not "the last months".
  [/(?<!\b(?:the|these|those) )\b(last|this) (week|month|quarter|year|weekend)s\b/g, "$1 $2's"],
  [/\b(today|yesterday)s\b/g, "$1's"],
  [re(`(?<!\\b(?:on|all|most|every|our|quiet|busy) )\\b(${WEEKDAYS.join('|')})s(?= (?:sales|revenue|orders|takings|figures|numbers|total|profit|refunds))`), "$1's"],
  // "On thurs", "last fri", "tues".
  [/\b(on|last|this|next|since|from|to|until|and|vs) (mon|tue|wed|thu|thur|fri|sat|sun)\b(?!-)/g, (_, lead, day) => `${lead} ${WEEKDAYS.find((name) => name.startsWith(day!.slice(0, 3)))}`],
  [/\b(tues|weds|thurs)\b/g, (_, day) => WEEKDAYS.find((name) => name.startsWith(day!.slice(0, 3)))!],
  // "Sales for the month", "all year": the one under way.
  [/\b(?:for|over|during|in) the (month|quarter|year)\b(?! (?:of|before|after|ending|starting|beginning|20))(?: so far)?|\ball (month|quarter|year)\b(?! (?:round|long))/g, (_, one, other) => `this ${one || other}`],
  // "In the last year" is the last 12 months; "last year" is the one before.
  [/\b(?:in|over|during|within) the last (week|month|quarter|year)\b(?! of)/g, (_, unit) => ({ week: 'in the last 7 days', month: 'in the last 30 days', quarter: 'in the last 90 days', year: 'in the last 12 months' })[unit!]!],
  // "Last year to date" is last year up to the same day.
  [/(?<!\b(?:from|between|since) )\b(?:the )?last (week|month|quarter|year) to date\b/g, 'the same period last $1'],
  // "From october to today", "november to date", "from last month to now": since then. "As of today" and "including today" add nothing.
  [re(`\\b(?:from |between )?(${MONTH}(?: 20\\d\\d)?|last (?:week|month|quarter|year)) (?:to|and|until|till|through|-|–) (?:today|now|date)\\b`), 'since $1'],
  [/,? (?:as of|including|incl\.?) (?:today|now)\b/g, ''],
  // The till is the register, not "until".
  [/\b(at|on|in|from|through|by) (the|our|my) tills?\b/g, '$1 $2 register'],
  // "The run-up to Black Friday", "this month until today".
  [/\b(?:in )?the run[- ]?up to\b/g, 'before'],
  [/\b(?:up )?(?:until|till|up to|(?<!\b(?:came|come|coming|went|go|gone|got|put) )through) (?:today|now)\b/g, 'so far'],
  // "By the end of November" is November, "at the end of yesterday" is yesterday, "since the start of last month" is since last month.
  [/\b(?:by|to|until|till|through|up to) (?:the )?end of (?!the\b|day\b)/g, (all) => (/^(?:by|to)/.test(all!) ? 'in ' : 'through ')],
  [/\b(?:at|by) (?:the )?end of (?:the day )?(?=yesterday|today)/g, ''],
  [/\bsince (?:the )?(?:start|beginning) of (?=last (?:week|month|quarter|year)\b)/g, 'since '],
  // "The difference between October and November" sets two beside each other.
  [/\bdifference\b([^.]*?)\bbetween\b/g, 'difference$1'],
]

/** "13/12/2026", "10.12.2026", "1/11 to 30/11": the day comes first when it has to in any of them, and with points. */
function dayFirst(t: string): string {
  const slashed = /(?<![\d/.])(\d{1,2})([./-])(\d{1,2})(?:\2(20\d\d|\d\d))?(?![\d/])/g
  const all = [...t.matchAll(slashed)].filter((m) => m[4] || m[2] === '/')
  const first = all.some((m) => Number(m[1]) > 12 && Number(m[3]) <= 12) && !all.some((m) => Number(m[3]) > 12)
  return t.replace(slashed, (said, a: string, mark: string, b: string, year?: string) => {
    if (!year && mark !== '/') return said
    const turn = first || (mark === '.' && Number(b) <= 12)
    return `${turn ? `${b}/${a}` : `${a}/${b}`}${year ? `/${year}` : ''}`
  })
}

/** Every form as the date rules read it. `now` for the month in "the 10th of last month" and the year in "november this year". */
export function inOneForm(text: string, now: Date): string {
  let t = dayFirst(text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' '))
  for (const [form, plain] of REWRITES) t = t.replace(form, plain as string)
  const month = (back: number) => new Date(now.getFullYear(), now.getMonth() - back, 1).toLocaleDateString('en-US', { month: 'long' }).toLowerCase()
  return t
    .replace(re(`\\b(?:the )?(\\d{1,2})${NTH}?(?: (${TO}) (?:the )?(\\d{1,2})${NTH}?)? of (last|this) month\\b`), (_, from: string, to: string | undefined, last: string | undefined, which: string) => `${month(which === 'last' ? 1 : 0)} ${from}${to ? ` ${to} ${last}` : ''}`)
    .replace(re(`\\b(${MONTH}(?: \\d{1,2}${NTH}?)?),? this year\\b`), `$1 ${now.getFullYear()}`)
}

/** Dates as they are mistyped: "yestarday", "novmber". Only where a date can stand, so that "match" is no March. */
const DATE_WORDS = ['yesterday', 'today', 'tomorrow', 'weekend', 'month', 'week', 'quarter', 'year', ...WEEKDAYS, 'january', 'february', 'march', 'april', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'christmas']
/** One letter from a name or a town: Marc, Avril, Augusta, Jude. Only two letters swapped, or a slip listed here, is the month. */
const SHORT_MONTH = /^(?:march|april|june|july|august)$/
const SHORT_SLIP = /^(?:agust|augst|jully|aprl|aprill|mrach)$/
/** Words that are one slip from a date and are none. */
const NO_DATE = /^(?:merch|jane|judy|jude|jute|junk|marsh|marco|maria|weed|mouth|sundry|sturdy|christian|match|money|moth|weak|weeks|months|years|days|quarters|years|marketing|market|store|stores|sales|days|sunny|years|must|just|may|more|most|much|weekly|monthly|yearly|quarterly|weekday|weekdays|weekends|sundays|mondays|tuesdays|wednesdays|thursdays|fridays|saturdays)$/
/** How many letters apart two words are; two swapped letters count as one. */
function slips(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  let before = row
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j]!, before[j - 2]! + 1)
    }
    before = row
    row = next
  }
  return row[b.length]!
}
const letters = (word: string): string => [...word].sort().join('')
const isSlipOf = (word: string, date: string): boolean =>
  SHORT_MONTH.test(date)
    ? slips(word, date) === 1 && (letters(word) === letters(date) || SHORT_SLIP.test(word))
    : Math.abs(date.length - word.length) < 3 && date[0] === word[0] && slips(word, date) <= (date.length > 7 ? 2 : 1)

export function withoutSlips(typed: string): string {
  const t = typed
    .replace(/\b(last|this|next)(week|month|year|quarter|weekend)\b/g, '$1 $2').replace(/\bblackfriday\b/g, 'black friday').replace(/\bcybermonday\b/g, 'cyber monday')
  return t.replace(/[a-z']+/g, (word, at: number) => {
    if (word.length < 4 || DATE_WORDS.includes(word) || NO_DATE.test(word) && !(word === 'moth' && /\b(?:last|this|next|a|per) $/.test(t.slice(0, at)))) return word
    const placed = /\b(?:last|this|next|in|on|since|until|for|from|during|of|to|and|per|a|before|after) $/.test(t.slice(0, at))
    const close = DATE_WORDS.find((date) => isSlipOf(word, date))
    return close && (placed || close.length > 7) ? close : word
  })
}
