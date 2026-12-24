// The jobs Da Vinci does in the account, and what a request for one says: which job, which order, how much
// off, until when. Pure: only the words are read here. Looking the order up, checking who may do it and
// doing it are src/composables/useDaVinciJobs.ts. Unit-tested under `node --test` (tests/davinci/jobs.test.ts).
//
// To add a job: its reader in READERS, its words in the advisor's list (src/server/gemini.ts, so that other
// wordings come back as one these rules read), and its card and action in useDaVinciJobs.ts.

import { isoDate } from '../../segments/describedDates.ts'

/** Which order, as it was named: its number, the latest one, or a customer's. */
export type OrderNamed = { by: 'number'; number: string } | { by: 'latest' } | { by: 'customer'; name: string }

export type JobAsk =
  | { job: 'find-order'; order: OrderNamed }
  | { job: 'refund-order' | 'cancel-order'; order: OrderNamed | null; amount: number | null }
  | { job: 'low-stock' }
  | { job: 'new-coupon'; off: { type: 'Percentage' | 'Fixed'; value: number } | null; code: string | null; starts: string; ends: string | null; unread: string | null }

export type JobId = JobAsk['job']

const plain = (text: string): string => text.trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

// ── Which order ──────────────────────────────────────────────────────────────

/** "#128785", "order 128785", "POS-1042", "order number VH 1042". Three digits at least: "order 2 more" is not one. */
const ORDER_NUMBER = /#\s?([a-z]{0,5}-?\d{3,})\b|\b(?:order|sale|receipt)s?(?: (?:number|no\.?|nr\.?|id))?[ :]*#?\s?([a-z]{0,5}[- ]?\d{3,})\b|\b([a-z]{2,5}-\d{3,})\b/i
const LATEST = /\b(?:my |the )?(?:last|latest|newest|most recent) (?:order|sale)\b/i
/** "Sarah's orders", "orders from Olivia Murphy", "what did Sarah order". A name is written with a capital, or is all there is. */
const OF_CUSTOMER = [
  /\b([\p{L}][\p{L}'-]*(?: [\p{L}][\p{L}'-]*){0,2})'s? (?:last |latest |recent )?orders?\b/iu,
  /\borders? (?:from|by|of|for|placed by) (?:customer )?([\p{L}][\p{L}.'-]*(?: [\p{L}][\p{L}.'-]*){0,2})\s*\??$/iu,
  /\bwhat (?:did|has) ([\p{L}][\p{L}'-]*(?: [\p{L}][\p{L}'-]*)?) (?:order(?:ed)?|buy|bought)\b/iu,
  /\borders? (?:from|by|of|for) ([\w.+-]+@[\w-]+\.[\w.]+)/i,
]
/** Words that stand where a name would, and are none. */
const NO_NAME = /^(?:the|my|our|your|this|that|today|yesterday|amazon|ebay|instagram|last|next|a|an|any|all|new|open|week|month|year|customers?|shoppers?|people|everyone|we|i|they|me|january|february|march|april|may|june|july|august|september|october|november|december)\b/i

export function orderNamed(text: string): OrderNamed | null {
  const t = plain(text)
  const number = ORDER_NUMBER.exec(t)
  if (number) return { by: 'number', number: (number[1] ?? number[2] ?? number[3])!.toUpperCase().replace(' ', '-') }
  if (LATEST.test(t)) return { by: 'latest' }
  const rest = t.replace(/^(?:please |can you |could you )*(?:show me|find|open|look up|pull up|where (?:is|are)|show|see|get|list|check|refund|cancel) /i, '')
  for (const pattern of OF_CUSTOMER) {
    const name = pattern.exec(rest)?.[1]?.trim()
    if (name && !NO_NAME.test(name)) return { by: 'customer', name }
  }
  return null
}

const FIND = /\b(?:where(?:'s| is| are)|find|look up|show(?: me)?|open|check|track|status of|what(?:'s| is) the status|what(?:'s| is) happening with|what (?:did|has)|has|did|get|pull up)\b/i
const AMOUNT = /[$€£]\s?(\d[\d,]*(?:\.\d{1,2})?)|\b(\d[\d,]*(?:\.\d{1,2})?) ?(?:dollars|usd)\b/i

// ── How long a coupon runs ───────────────────────────────────────────────────

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const NUMBER: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10 }
const count = (word: string) => NUMBER[word] ?? Number(word)

/** The next day a date to come means: "Sunday", "31 December", "Dec 31", "12/31", "tomorrow". Null when it is none. */
export function dayToCome(text: string, now: Date): string | null {
  const t = plain(text).toLowerCase()
  if (/^today\b|^tonight\b/.test(t)) return isoDate(now)
  if (/^tomorrow\b/.test(t)) return isoDate(addDays(now, 1))
  if (/^(?:the )?end of (?:the |this )?month\b/.test(t)) return isoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0))
  if (/^(?:the )?end of (?:the |this )?year\b/.test(t)) return isoDate(new Date(now.getFullYear(), 11, 31))
  if (/^new year'?s eve\b/.test(t)) return isoDate(new Date(now.getFullYear(), 11, 31))
  if (/^christmas(?: day)?\b/.test(t)) return coming(11, 25, now)
  const weekday = /^(?:next |this )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/.exec(t)
  if (weekday) return isoDate(addDays(now, (WEEKDAYS.indexOf(weekday[1]!) - now.getDay() + 7) % 7 || 7))
  const iso = /^(20\d\d)-(\d\d)-(\d\d)\b/.exec(t)
  if (iso) return real(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
  const slashed = /^(\d{1,2})\/(\d{1,2})(?:\/(?:20)?(\d\d))?\b/.exec(t)
  if (slashed) return slashed[3] ? real(2000 + Number(slashed[3]), Number(slashed[1]) - 1, Number(slashed[2])) : coming(Number(slashed[1]) - 1, Number(slashed[2]), now)
  const named = /^(?:(\d{1,2})(?:st|nd|rd|th)?(?: of)? ([a-z]{3})[a-z]*|([a-z]{3})[a-z]* (\d{1,2})(?:st|nd|rd|th)?)(?:,? (20\d\d))?\b/.exec(t)
  if (!named) return null
  const month = MONTHS.indexOf((named[2] ?? named[3])!)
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

/** From when until when: from today with no end, unless the request says otherwise. `unread`: a time it names that is not understood. */
export function runsFor(text: string, now: Date): { starts: string; ends: string | null; unread: string | null } {
  const t = plain(text)
  const today = isoDate(now)
  if (/\b(?:this|for the|over the) weekend\b/i.test(t)) {
    const saturday = now.getDay() === 0 ? addDays(now, -1) : addDays(now, 6 - now.getDay())
    return { starts: now.getDay() === 0 ? today : isoDate(saturday), ends: isoDate(addDays(saturday, 1)), unread: null }
  }
  const from = /\b(?:from|starting(?: on| from)?|starts?(?: on)?|beginning) (.{3,30})/i.exec(t)?.[1]
  const starts = (from && dayToCome(from, now)) || today
  const until = /\b(?:until|till|til|through|to|ends?(?: on)?|ending(?: on)?|expir(?:es|ing)(?: on)?|valid (?:until|through)|by) ((?!be\b).{3,30})/i.exec(t)?.[1]
  const last = until && dayToCome(until, now)
  if (last) return { starts, ends: last, unread: null }
  const long = /\b(?:for|valid) (?:the next )?(a|an|one|two|three|four|five|six|seven|ten|\d{1,3}) (day|week|month)s?\b/i.exec(t)
  if (long) {
    const days = count(long[1]!.toLowerCase()) * { day: 1, week: 7, month: 30 }[long[2]!.toLowerCase() as 'day' | 'week' | 'month']
    return { starts, ends: isoDate(addDays(new Date(`${starts}T00:00:00`), days - 1)), unread: null }
  }
  if (/\b(?:for )?today only\b|\bonly today\b/i.test(t)) return { starts: today, ends: today, unread: null }
  const named = /\b(?:until|till|ends?|ending|expires?|expiring|valid (?:until|through)) (.{3,30})/i.exec(t)?.[1]
  return { starts, ends: null, unread: named ?? null }
}

// ── The jobs ─────────────────────────────────────────────────────────────────

const COUPON = /\b(?:coupons?|discount codes?|promo(?:tion)? codes?|vouchers?)\b/i
const MAKES = /\b(?:create|make|add|set ?up|new|generate|give me|i (?:want|need)|launch|start|run)\b/i
/** What a coupon can be IN: a campaign about one is a campaign. */
const OTHER_THING = /\b(?:campaigns?|e-?mails?|newsletters?|sms|texts?|segments?|audiences?|journeys?|automations?|charts?|widgets?|reports?|tables?)\b/i
const CODE = /\b(?:called|named|code|with the code|using)\s+["“]?([A-Z][A-Z0-9_-]{2,19}|[A-Za-z]+\d{1,4})["”]?(?=$|[\s,.!])/

/** What a coupon takes off: "20%", "20 percent", "$10 off". */
export function offOf(text: string): { type: 'Percentage' | 'Fixed'; value: number } | null {
  const percent = /\b(\d{1,3}(?:\.\d)?)\s?(?:%|percent\b|per cent\b)/i.exec(text)
  if (percent) return { type: 'Percentage', value: Number(percent[1]) }
  const money = AMOUNT.exec(text)
  return money ? { type: 'Fixed', value: Number((money[1] ?? money[2])!.replace(/,/g, '')) } : null
}

/** "Which products are running low?", "What's low on stock?": the list itself, not how to order more or a segment about it. */
const LOW_STOCK = /\b(?:running (?:low|out)|low (?:on|in) stock|low[- ]stock|almost (?:out|sold out)|need(?:s)? (?:restocking|to be restocked))\b/i
const ASKS_LIST = /^(?:(?:so|and|ok(?:ay)?|hey|hi)\b[, ]*)*(?:what|which|show|list|is|are|any|tell me|give me|how many)\b/i

/** The job a request asks for, or null. */
export function jobAsked(text: string, now: Date): JobAsk | null {
  const t = plain(text)
  if (COUPON.test(t) && MAKES.test(t) && !OTHER_THING.test(t) && !/^(?:how|why|when|should|what)\b/i.test(t)) {
    const code = CODE.exec(t)?.[1]
    return { job: 'new-coupon', off: offOf(t), code: code && !/^(?:for|with|that|the|code)$/i.test(code) ? code.toUpperCase() : null, ...runsFor(t, now) }
  }
  if (LOW_STOCK.test(t) && ASKS_LIST.test(t) && !OTHER_THING.test(t) && !/^(?:how (?:do|can|should)|what (?:should|can|do) (?:i|we))\b|\bof (?:those|these|them)\b/i.test(t)) return { job: 'low-stock' }
  const order = orderNamed(t)
  const undoes = /^(?:please |can you |could you |i (?:want|need) to |i'd like to )*(refund|give (?:back|a refund)|cancel)\b/i.exec(t)
  if (undoes && (order || /\b(?:orders?|sale|it|this|that|this one)\b/i.test(t))) {
    const money = AMOUNT.exec(t)
    return { job: /cancel/i.test(undoes[1]!) ? 'cancel-order' : 'refund-order', order, amount: money ? Number((money[1] ?? money[2])!.replace(/,/g, '')) : null }
  }
  // "Orders from Amazon last month" is a figure, "How many orders…" a count: an order is found by its number or its customer.
  if (order && !/\bhow (?:many|much)\b/i.test(t) && (FIND.test(t) || order.by === 'number' || /^(?:the |all )?orders? (?:from|by|of|for)\b/i.test(t))) return { job: 'find-order', order }
  return null
}
