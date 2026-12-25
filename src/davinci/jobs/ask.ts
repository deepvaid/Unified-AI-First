// The jobs Da Vinci does in the account, and what a request for one says: which job, which order, how much
// off, until when. Pure: only the words are read here. Looking the order up, checking who may do it and
// doing it are src/composables/useDaVinciJobs.ts. Unit-tested under `node --test` (tests/davinci/jobs.test.ts).
//
// To add a job: its reader in READERS, its words in the advisor's list (src/server/gemini.ts, so that other
// wordings come back as one these rules read), and its card and action in useDaVinciJobs.ts.

import { isoDate } from '../../segments/describedDates.ts'

/** Which order, as it was named: its number, the latest one, or a customer's (`latest`: the newest of theirs). */
export type OrderNamed = { by: 'number'; number: string } | { by: 'latest' } | { by: 'customer'; name: string; latest?: true }

export type JobAsk =
  | { job: 'find-order'; order: OrderNamed }
  /** `part`: a share of what was paid ("half of it"), or its shipping. */
  | { job: 'refund-order' | 'cancel-order'; order: OrderNamed | null; amount: number | null; part?: number | 'shipping' }
  | { job: 'low-stock' }
  | {
      job: 'new-coupon'
      off: { type: 'Percentage' | 'Fixed'; value: number } | null
      code: string | null
      starts: string
      ends: string | null
      unread: string | null
      /** How often it can be used in all. */
      limit: number | null
      freeShipping: boolean
      /** What the request says that a coupon here cannot do: "VIP customers", "orders over $50". */
      unused: string[]
    }

export type JobId = JobAsk['job']

const plain = (text: string): string => text.trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

// ── Which order ──────────────────────────────────────────────────────────────

/** "#128785", "order 128785", "POS-1042". Letters only before a hyphen, and three digits at least: "order 2 more" is not one, nor "orders over 100". */
const ORDER_NUMBER = /#\s?((?:[a-z]{2,5}-)?\d{3,})\b|\b(?:order|receipt)s?(?: (?:number|no\.?|nr\.?|id))?[ :]*#?\s?((?:[a-z]{2,5}-)?\d{3,})\b(?!\s+(?:more|new|extra|units?|pieces?|of)\b)|\b(pos-\d{3,})\b/i
const LATEST = /\b(?:last|latest|newest|most recent)\b/i
const LATEST_ORDER = /\b(?:last|latest|newest|most recent) (?:order|sale|one)\b/i

/** A name begins with a capital: that is what tells "Sarah's orders" from "today's orders", and "orders from Tom" from "orders from last month". */
const NAMES = "\\p{Lu}[\\p{L}'.-]*(?: \\p{Lu}[\\p{L}'.-]*){0,3}"
const OF_CUSTOMER = [
  new RegExp(`(${NAMES})'s? (?:(?:last|latest|newest|most recent|recent|open|first) )?(?:orders?|one)\\b`, 'u'),
  new RegExp(`\\b[Oo]rders? (?:from|by|of|for|placed by) (?:customer )?(${NAMES})\\s*\\??$`, 'u'),
  new RegExp(`\\b[Ww]hat (?:did|has) (${NAMES}) (?:order(?:ed)?|buy|bought)\\b`, 'u'),
]
const OF_ADDRESS = /\borders? (?:from|by|of|for) ([\w.+-]+@[\w-]+\.[\w.]+)/i
/** A sentence begins with a capital too: "Has Olivia's order shipped?" */
const LEADS = /^(?:has|have|had|did|do|does|is|are|was|were|will|can|could|please|and|track|show|find|where|what|when|check|get|open|see|look|pull|refund|cancel|status|the|my|all|any)$/i
/** Capitals that are no customer: days, months, holidays, and the places the shop sells. */
const NO_NAME = /^(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|january|february|march|april|may|june|july|august|september|october|november|december|christmas|xmas|easter|black|cyber|new|amazon|ebay|instagram|google|facebook|tiktok|walmart|temu|online|store|shop|web|pos|i|we|you)\b/i

function customerNamed(t: string): string | null {
  for (const pattern of OF_CUSTOMER) {
    const words = pattern.exec(t)?.[1]?.split(' ') ?? []
    while (words.length && LEADS.test(words[0]!)) words.shift()
    const name = words.join(' ')
    if (name && !NO_NAME.test(name)) return name
  }
  return OF_ADDRESS.exec(t)?.[1] ?? null
}

export function orderNamed(text: string): OrderNamed | null {
  const t = plain(text)
  const match = ORDER_NUMBER.exec(t)
  const number = match?.[1] ?? match?.[2] ?? match?.[3]
  // "orders 2025" is a year, "#2025" is an order.
  if (number && (match![1] || !/^20\d\d$/.test(number))) return { by: 'number', number: number.toUpperCase() }
  const name = customerNamed(t)
  if (name) return { by: 'customer', name, ...(LATEST.test(t) ? { latest: true as const } : {}) }
  return LATEST_ORDER.test(t) && !/\b(?:last|latest) (?:orders?|sales?) (?:by|per)\b/i.test(t) ? { by: 'latest' } : null
}

const FIND = /\b(?:where(?:'s| is| are)|find|look up|show(?: me)?|open|check|track|status of|what(?:'s| is) the status|what(?:'s| is) happening with|what (?:did|has)|has|did|is|get|pull up)\b/i
const AMOUNT = /[$€£]\s?(\d[\d,]*(?:\.\d{1,2})?)|\b(\d[\d,]*(?:\.\d{1,2})?) ?(?:dollars|usd)\b/i
const amountIn = (text: string): number | null => {
  const money = AMOUNT.exec(text)
  return money ? Number((money[1] ?? money[2])!.replace(/,/g, '')) : null
}
/** "Half of it", "50%": the share, or null for all of it. */
const shareIn = (text: string): number | null => {
  const share = /\bhalf\b/i.test(text) ? 0.5 : Number(/\b(\d{1,3}) ?(?:%|percent)/i.exec(text)?.[1] ?? 0) / 100
  return share > 0 && share < 1 ? share : null
}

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

const MONTH_NAME = '(january|february|march|april|may|june|july|august|september|october|november|december)'
const STARTS = /\b(?:from|starting(?: on| from)?|starts?(?: on)?|beginning(?: on)?)\s+(.{3,30})/gi
/** "to" and "by" say other things too ("to give VIPs 20% off"): asked last. */
const ENDS = [/\b(?:until|till|til|through|thru|ends?(?: on)?|ending(?: on)?|expir(?:es?|ing)(?: on)?|valid (?:until|through|till)|up to)\s+(.{3,30})/gi, /\b(?:to|by)\s+(.{3,30})/gi]

/** The first of the matches that is followed by a date, and the date. */
function dayAfter(patterns: RegExp[], t: string, base: Date): { iso: string; said: string } | null {
  for (const pattern of patterns) {
    for (const match of t.matchAll(pattern)) {
      const iso = dayToCome(match[1]!, base)
      if (iso) return { iso, said: match[0] }
    }
  }
  return null
}

const midnight = (iso: string) => new Date(`${iso}T00:00:00`)

/** From when until when: from today with no end, unless the request says otherwise. `unread`: a time it names that is not understood. */
export function runsFor(text: string, now: Date): { starts: string; ends: string | null; unread: string | null } {
  const t = plain(text)
  const today = isoDate(now)
  const whole = (starts: Date, ends: Date) => ({ starts: starts < now ? today : isoDate(starts), ends: isoDate(ends), unread: null })
  if (/\b(?:today|tonight) only\b|\bonly (?:today|tonight)\b|\bfor (?:today|tonight)\b/i.test(t)) return { starts: today, ends: today, unread: null }
  if (/\b(?:this|for the|over the|next) weekend\b/i.test(t)) {
    const saturday = now.getDay() === 0 ? addDays(now, -1) : addDays(now, 6 - now.getDay())
    return whole(saturday, addDays(saturday, 1))
  }
  const monday = addDays(now, (8 - now.getDay()) % 7 || 7)
  if (/\b(?:for|during|in|all) (?:the )?next week\b/i.test(t)) return whole(monday, addDays(monday, 6))
  if (/\b(?:for|during|all) (?:the )?(?:this|rest of the) week\b/i.test(t)) return whole(now, addDays(monday, -1))
  if (/\b(?:for|during|in|all) (?:the )?next month\b/i.test(t)) return whole(new Date(now.getFullYear(), now.getMonth() + 1, 1), new Date(now.getFullYear(), now.getMonth() + 2, 0))
  if (/\b(?:for|during|all) (?:the )?(?:this|rest of the) month\b/i.test(t)) return whole(now, new Date(now.getFullYear(), now.getMonth() + 1, 0))
  const month = new RegExp(`\\b(?:for|during|in|all of|throughout) (?:the month of )?${MONTH_NAME}\\b(?! \\d)`, 'i').exec(t)
  if (month) {
    const at = MONTHS.indexOf(month[1]!.slice(0, 3).toLowerCase())
    const year = now.getFullYear() + (at < now.getMonth() ? 1 : 0)
    return whole(new Date(year, at, 1), new Date(year, at + 1, 0))
  }
  const starts = dayAfter([STARTS], t, now)?.iso ?? today
  // "From Monday to Friday" is the Friday after that Monday.
  const last = dayAfter(ENDS, t, starts === today ? now : midnight(starts))
  if (last) return { starts, ends: last.iso, unread: null }
  const long = /\b(?:for|valid) (?:the next )?(a|an|one|two|three|four|five|six|seven|ten|\d{1,3}) (hour|day|week|month)s?\b/i.exec(t)
  if (long) {
    const unit = long[2]!.toLowerCase() as 'hour' | 'day' | 'week' | 'month'
    const days = unit === 'hour' ? Math.max(1, Math.ceil(count(long[1]!.toLowerCase()) / 24)) : count(long[1]!.toLowerCase()) * { day: 1, week: 7, month: 30 }[unit]
    return { starts, ends: isoDate(addDays(midnight(starts), days - 1)), unread: null }
  }
  const named = /\b(?:until|till|ends?|ending|expires?|expiring|valid (?:until|through)) (.{3,30})/i.exec(t)?.[1] ?? /\bfor (?:the )?((?:next|coming|upcoming|whole) .{3,20})/i.exec(t)?.[1]
  return { starts, ends: null, unread: named ?? null }
}

// ── A coupon ─────────────────────────────────────────────────────────────────

const COUPON = /\b(?:coupons?|discount codes?|promo(?:tion)? codes?|vouchers?)\b/i
const MAKES = /\b(?:create|make|add|set ?up|new|generate|build|give (?:me|us|them)|i (?:want|need)|i'd like|launch|start|run)\b/i
/** What is asked about, or done to, a coupon that is there. */
const ABOUT_ONE = /^(?:how|why|when|should|what|where|who|which|whose|is|are|was|were|does|did|do|has|have|can i|could i)\b/i
const DOES_OTHER = /\b(?:delete|remove|edit|change|stop|disable|pause|deactivate|see|view|find|check|list|track|end)\b/i
/** "The WELCOME10 coupon" is one the shop has. */
const HAS_ONE = /\b(?:the|my|our|this|that) ["“]?[A-Z][A-Z0-9_-]{2,}["”]? (?:coupon|voucher|discount code|promo code)\b/
/** What a coupon can be IN: a campaign about one is a campaign. */
const OTHER_THING = /\b(?:campaigns?|e-?mails?|newsletters?|sms|texts?|segments?|audiences?|journeys?|automations?|charts?|widgets?|reports?|tables?)\b/i
const NO_CODE = /^(?:for|with|that|the|code|until|till|which|worth|off|and|from|valid|on|of|to|a|an|in|this|next|all|any|only)$/i
const CODES = [
  /\b(?:with (?:the )?code|code|called|named|using)\s+["“']?([A-Za-z][A-Za-z0-9_-]{2,19})["”']?(?=$|[\s,.!])/,
  /\b(?:[Cc]oupons?|[Vv]ouchers?|[Cc]odes?)\s+["“']?([A-Z][A-Z0-9_-]{2,19})["”']?(?=$|[\s,.!])/,
]
/** "For orders over $50", "spend $100 and get": what must be bought, not what is taken off. */
const MINIMUM = /\b(?:(?:on|for|with|when|if)\s+)?(?:(?:a )?(?:minimum|min\.?) (?:order|spend|purchase)s?(?: of)?|(?:all )?(?:orders?|purchases?|baskets?|carts?)(?: (?:over|above|of|from|worth|more than|at least))+|(?:(?:they|you|people|customers) )?spend(?:s|ing)?(?: (?:over|above|at least|more than))?)\s*[$€£]?\s?\d[\d,]*(?:\.\d+)?(?:\s*(?:dollars|or more|and up|\+))?(?:\s+(?:and|to) (?:get|receive|save))?/i
const FREE_SHIPPING = /\bfree (?:shipping|delivery)\b/i
const LIMIT = /\b(?:limit(?:ed)?(?: (?:to|of))?|first|max(?:imum)?(?: of)?|up to)\s+(\d[\d,]*)\s*(?:uses?|times|customers?|redemptions?|people|shoppers?|orders?)?\b|\b(\d[\d,]*)\s+uses?\b/i

/** What a coupon takes off: "20%", "20 percent", "$10 off". */
export function offOf(text: string): { type: 'Percentage' | 'Fixed'; value: number } | null {
  const said = text.replace(MINIMUM, ' ')
  const percent = /\b(\d{1,3}(?:\.\d)?)\s?(?:%|percent\b|per cent\b)/i.exec(said)
  if (percent) return { type: 'Percentage', value: Number(percent[1]) }
  const value = amountIn(said)
  return value === null ? null : { type: 'Fixed', value }
}

/** Words that ask for a coupon, or say when and how much: what is left beside them is a condition ("new customers", not "a new coupon"). */
const COUPON_WORDS = /^(?:please|can|could|would|you|i|we|us|me|want|need|like|to|i'd|let's|create|make|add|set|up|setup|new|generate|build|give|gives|get|launch|start|run|a|an|the|my|our|another|one|two|three|quick|coupons?|vouchers?|codes?|discounts?|promo|promotion|off|of|percent|for|on|with|and|that|which|is|it|its|takes?|taking|worth|valid|whole|entire|total|every|everything|everyone|all|any|order|orders|purchase|purchases|store|shop|online|customers?|shoppers?|called|named|using|only|just|from|until|till|by|in|during|at|checkout|each|per|sale)$/i
const DATE_WORDS = new RegExp(`\\b(?:(?:until|till|til|through|thru|from|to|by|starting|starts?|ends?|ending|expir\\w+|valid|for|during|in|on|over|all of)\\s+)*(?:the\\s+)?(?:next |this |last |end of (?:the )?|rest of (?:the )?|month of )*(?:today|tonight|tomorrow|weekend|week|month|year|christmas(?: day| eve)?|new year'?s(?: eve| day)?|(?:mon|tues|wednes|thurs|fri|satur|sun)day|${MONTH_NAME}(?: \\d{1,2}(?:st|nd|rd|th)?)?(?:,? 20\\d\\d)?|\\d{1,2}(?:st|nd|rd|th)? (?:of )?${MONTH_NAME}|(?:jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec) \\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?|20\\d\\d-\\d\\d-\\d\\d|(?:a|an|one|two|three|four|five|six|seven|ten|\\d{1,3}) (?:hour|day|week|month)s?)\\b(?: only)?`, 'gi')

/** The conditions a request names that a coupon here has no place for, as they were written. */
function conditions(t: string, code: string | null, dated: boolean): string[] {
  const minimum = MINIMUM.exec(t)?.[0].replace(/^(?:on|for|with|when|if)\s+|\s+(?:and|to) (?:get|receive|save)$/gi, '').replace(/[\s,.;:]+$/, '')
  const rest = (code ? t.replace(new RegExp(`\\b${code}\\b`, 'i'), ' | ') : t).replace(MINIMUM, ' | ').replace(LIMIT, ' | ').replace(FREE_SHIPPING, ' | ').replace(dated ? DATE_WORDS : /$^/, ' | ').replace(/[$€£]?\s?\d[\d,.]*\s?(?:%|percent\b|dollars\b|usd\b)?(?:\s*off\b)?/gi, ' | ')
  const left = rest.split(/[|,.;:!?]/).map((part) => {
    const words = part.split(' ').filter(Boolean)
    while (words.length && COUPON_WORDS.test(words[0]!) && !(/^(?:new|first)$/i.test(words[0]!) && /^(?:customers?|shoppers?|subscribers?|buyers?|orders?|time)/i.test(words[1] ?? ''))) words.shift()
    while (words.length && /^(?:and|or|for|on|with|the|a|an|to|of|at|in|off|get|gets|coupon|code|discount)$/i.test(words[words.length - 1]!)) words.pop()
    return words.join(' ')
  }).filter((part) => /[a-z]{3}/i.test(part))
  return [...(minimum ? [minimum] : []), ...left]
}

function couponAsked(t: string, now: Date): JobAsk | null {
  const at = COUPON.exec(t)?.index
  if (at === undefined || !MAKES.test(t) || OTHER_THING.test(t) || ABOUT_ONE.test(t) || HAS_ONE.test(t) || DOES_OTHER.test(t.slice(0, at))) return null
  const said = CODES.map((pattern) => pattern.exec(t)?.[1]).find((word) => word && !NO_CODE.test(word))
  const limit = LIMIT.exec(t)
  const runs = runsFor(t, now)
  const dated = !!runs.ends || runs.starts !== isoDate(now)
  return {
    job: 'new-coupon',
    off: offOf(t.replace(LIMIT, ' ')),
    code: said?.toUpperCase() ?? null,
    ...runs,
    limit: limit ? Number((limit[1] ?? limit[2])!.replace(/,/g, '')) : null,
    freeShipping: FREE_SHIPPING.test(t),
    unused: conditions(runs.unread ? t.replace(runs.unread, ' ') : t, said ?? null, dated),
  }
}

// ── The jobs ─────────────────────────────────────────────────────────────────

/** "Which products are running low?", "What's low on stock?": the list itself, not how to order more or a segment about it. */
const LOW_STOCK = /\b(?:running (?:low|out)|low (?:on|in) stock|low[- ]stock|almost (?:out|sold out)|need(?:s)? (?:restocking|to be restocked))\b/i
const ASKS_LIST = /^(?:(?:so|and|ok(?:ay)?|hey|hi)\b[, ]*)*(?:what|which|show|list|is|are|any|tell me|give me|how many)\b/i
/** Other things that run out. */
const NOT_STOCK = /\b(?:plan|trial|credits?|tokens?|time|money|budget|patience|customers?|subscribers?|contacts?|people|coupons?|contracts?)\b/i

/** The job a request asks for, or null. */
export function jobAsked(text: string, now: Date): JobAsk | null {
  const t = plain(text)
  const coupon = couponAsked(t, now)
  if (coupon) return coupon
  if (LOW_STOCK.test(t) && ASKS_LIST.test(t) && !OTHER_THING.test(t) && !NOT_STOCK.test(t) && !/^(?:how (?:do|can|should)|what (?:should|can|do) (?:i|we))\b|\bof (?:those|these|them)\b/i.test(t)) return { job: 'low-stock' }
  const order = orderNamed(t)
  const undoes = /^(?:please |can you |could you |i (?:want|need) to |i'd like to )*(refund|give (?:back|a refund)|cancel)\b/i.exec(t)
  const cancels = /cancel/i.test(undoes?.[1] ?? '')
  // "Refund it" can only be an order. "Cancel it" can be a campaign, a coupon or a subscription.
  if (undoes && (order || /\borders?\b/i.test(t) || (!cancels && /\b(?:it|this|that)\b/i.test(t))) && !/\b(?:policy|policies|rules?|reasons?)\b/i.test(t)) {
    const part = cancels ? undefined : shareIn(t) ?? (/\bshipping\b/i.test(t) ? 'shipping' as const : undefined)
    return { job: cancels ? 'cancel-order' : 'refund-order', order, amount: cancels ? null : amountIn(t), ...(part ? { part } : {}) }
  }
  // "Orders from Amazon last month" is a figure, "How many orders…" a count: an order is found by its number or its customer.
  if (order && !/\bhow (?:many|much)\b/i.test(t) && (FIND.test(t) || order.by === 'number' || /^(?:the |all )?orders? (?:from|by|of|for)\b/i.test(t))) return { job: 'find-order', order }
  return null
}

// ── The answer to "Which order?" and "How much off?" ─────────────────────────

const NOT_A_NAME = /\b(?:yes|yeah|no|nope|ok(?:ay)?|help|hello|hi|hey|thanks?|please|later|maybe|sure|stop|skip|none|all|any|policy|refunds?|cancel|orders?|what|why|how|who|when|where|which|show|take|open|the|my|a|an|it|that|this)\b/i
const BARE_NUMBER = /^(?:(?:it's|its|for|from|the|order|number|no\.?) )*#?((?:[a-z]{2,5}-)?\d{3,})$/i
const BARE_NAME = /^(?:it's |from |for )?([\p{L}][\p{L}'.-]*(?: [\p{L}][\p{L}'.-]*){0,2})$/u

/** The job `said` asked for, with the answer to the one question it was waiting on. Null when `answer` is no answer to it. */
export function answerJob(said: string, slot: string, answer: string, now: Date): JobAsk | null {
  const ask = jobAsked(said, now)
  const t = plain(answer).replace(/[?!.]+$/, '')
  if (!ask || ABOUT_ONE.test(t)) return null
  if (slot === 'off') {
    if (ask.job !== 'new-coupon' || t.split(' ').length > 8) return null
    const off = offOf(t) ?? (/^\d{1,3}$/.test(t) ? { type: 'Percentage' as const, value: Number(t) } : null)
    return off && { ...ask, off, freeShipping: false }
  }
  if (!('order' in ask) || ask.job === 'find-order') return null
  if (slot === 'amount') {
    const amount = amountIn(t) ?? (/^(?:just |only )?\d+(?:\.\d{1,2})?$/.test(t) ? Number(t.replace(/^\D+/, '')) : null)
    const share = shareIn(t)
    return amount ? { ...ask, amount } : share || /^(?:all|everything|the (?:rest|full amount|whole (?:thing|amount)))/i.test(t) ? { ...ask, amount: null, ...(share ? { part: share } : {}) } : null
  }
  const number = BARE_NUMBER.exec(t)?.[1]
  const name = NOT_A_NAME.test(t) ? undefined : BARE_NAME.exec(t)?.[1]
  const order: OrderNamed | null = number ? { by: 'number', number: number.toUpperCase() }
    : orderNamed(t) ?? (/^(?:(?:the|my) )?(?:last|latest|newest|most recent)(?: (?:one|order))?$/i.test(t) ? { by: 'latest' } : name ? { by: 'customer', name } : null)
  return order && { ...ask, order }
}
