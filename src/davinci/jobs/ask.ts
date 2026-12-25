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
  | { job: 'find-order'; order: OrderNamed; also?: string[] }
  | {
      job: 'refund-order' | 'cancel-order'
      order: OrderNamed | null
      amount: number | null
      /** A share of what was paid ("half of it"), its shipping, or all of it but the shipping. */
      part?: number | 'shipping' | 'not-shipping'
      /** Words beside the order that are not understood ("the scooter"): how much is asked, never taken to be all of it. */
      unclear?: string
      /** What else the request asks for, each a request of its own: "refund order 128872". */
      also?: string[]
    }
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
/** In small letters, as it is typed in a hurry: only where nothing but a name can stand, before "'s order". */
const ANY_NAME = "\\p{L}[\\p{L}.-]*(?: \\p{L}[\\p{L}.-]*){0,3}"
const OF_CUSTOMER = [
  new RegExp(`(${NAMES})'s? (?:(?:last|latest|newest|most recent|recent|open|first) )?(?:orders?|one)\\b`, 'u'),
  new RegExp(`\\b[Oo]rders? (?:from|by|of|for|placed by) (?:customer )?(${NAMES})\\s*\\??$`, 'u'),
  new RegExp(`\\b[Ww]hat (?:did|has) (${NAMES}) (?:order(?:ed)?|buy|bought)\\b`, 'u'),
  new RegExp(`(${ANY_NAME})'s (?:(?:last|latest|newest|most recent|recent|open|first) )?(?:orders?|one)\\b`, 'iu'),
]
const OF_ADDRESS = /\borders? (?:from|by|of|for) ([\w.+-]+@[\w-]+\.[\w.]+)/i
/** What a request says beside the order and whose it is. A sentence begins with a capital too: "Has Olivia's order shipped?" */
const SMALL = /^(?:has|have|had|did|do|does|is|are|was|were|will|can|could|would|please|pls|and|then|now|also|just|ok|okay|hey|track|show|find|where|where's|what|what's|when|check|get|open|see|look|up|pull|refund(?:ed)?|cancel(?:led)?|void|give|back|status|happening|with|the|a|an|my|our|all|any|this|that|it|its|me|you|u|i|i'd|we|want|need|like|to|for|from|by|of|on|in|orders?|receipts?|sales?|one|last|latest|newest|most|recent|first|customer|placed|made|today|yesterday|go|out|ship(?:ped)?|arrive[ds]?|deliver(?:ed)?|yet|whole|entire|full|fully|total|completely|everything|number|no|nr|id)$/i
/** Words that are nobody's name: days, months, holidays, the places the shop sells, and the small words of a condition. */
const NO_NAME = /^(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|january|february|march|april|may|june|july|august|september|october|november|december|christmas|xmas|easter|black|cyber|new|week|month|year|quarter|today|yesterday|tonight|amazon|ebay|instagram|google|facebook|tiktok|walmart|temu|online|store|stores|shop|web|website|pos|register|register's|company|business|team|supplier|over|under|above|below|than|more|less|with|without|except|but|not|every|each|unpaid|paid|pending|big|biggest|largest|small|smallest|wrong|broken|damaged|late|lost)\b/i

const wordsOf = (text: string): string[] => text.split(/[^\p{L}\p{N}'.$€£%@#-]+/u).map((word) => word.replace(/^[.'-]+|[.']+$/g, '')).filter(Boolean)

function customerNamed(t: string): string | null {
  for (const pattern of OF_CUSTOMER) {
    const words = pattern.exec(t)?.[1]?.split(' ') ?? []
    while (words.length && SMALL.test(words[0]!)) words.shift()
    const name = words.join(' ')
    if (name && !words.some((word) => NO_NAME.test(word) || SMALL.test(word))) return name
  }
  return OF_ADDRESS.exec(t)?.[1] ?? null
}

/** "128,873" and "128 873" after "order" are one number; "orders 128873 128872" are two. */
const wholeNumbers = (t: string): string => t.replace(/((?:\b(?:orders?|receipts?)(?: (?:number|no\.?|nr\.?|id))?|#)[ :#]*)(\d{1,3})[, ](\d{3})(?!\d)/gi, '$1$2$3')

export function orderNamed(text: string): OrderNamed | null {
  const t = wholeNumbers(plain(text))
  const match = ORDER_NUMBER.exec(t)
  const number = match?.[1] ?? match?.[2] ?? match?.[3]
  // "orders 2025" is a year, "#2025" is an order.
  if (number && (match![1] || !/^20\d\d$/.test(number))) return { by: 'number', number: number.toUpperCase() }
  const name = customerNamed(t)
  if (name) return { by: 'customer', name, ...(LATEST.test(t) ? { latest: true as const } : {}) }
  if (!LATEST_ORDER.test(t) || /\b(?:last|latest) (?:orders?|sales?) (?:by|per)\b/i.test(t)) return null
  // "The last order" is the shop's only when nobody is named. Any word that is left is taken for whose it is
  // ("refund Olivia Murphy last order", "the last order from willa"), or, when it cannot be, asked about.
  const left = wordsOf(t.replace(AMOUNT, ' ').replace(SHARE, ' ').replace(SHIPPING, ' ').replace(WHY, ' ')).filter((word) => !SMALL.test(word) && /\p{L}/u.test(word))
  if (!left.length) return { by: 'latest' }
  return left.length <= 3 && !left.some((word) => NO_NAME.test(word)) ? { by: 'customer', name: left.join(' '), latest: true } : null
}

const FIND = /\b(?:where(?:'s| is| are)|find|look up|show(?: me)?|open|check|track|status|what(?:'s| is) happening with|what (?:did|has)|what(?:'s| is| was) (?:the |my |our )?(?:last|latest|newest|most recent)|has|did|is|get|pull up|see)\b/i
const NUMBER_WORDS: Record<string, number> = { five: 5, ten: 10, fifteen: 15, twenty: 20, 'twenty-five': 25, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, 'a hundred': 100, 'one hundred': 100 }
const MONEY_WORD = '(?:dollars?|bucks|usd)'
const AMOUNT = new RegExp(`[$€£]\\s?(\\d[\\d,]*(?:\\.\\d{1,2})?)|\\b(\\d[\\d,]*(?:\\.\\d{1,2})?) ?${MONEY_WORD}\\b|\\b(${Object.keys(NUMBER_WORDS).join('|').replace('twenty-five', 'twenty[- ]five')}) ${MONEY_WORD}\\b`, 'i')
/** "The last order over $50" names an order, and no amount. */
const CONDITION = /\b(?:over|under|above|below|more than|less than|at least|worth)\s*[$€£]?\s?\d[\d,.]*/gi
const amountIn = (text: string): number | null => {
  const money = AMOUNT.exec(text.replace(CONDITION, ' '))
  if (!money) return null
  return money[3] ? NUMBER_WORDS[money[3].toLowerCase().replace('twenty five', 'twenty-five')]! : Number((money[1] ?? money[2])!.replace(/,/g, ''))
}
/** "12.75%", "12,5 %", "20 percent": never from the middle of a number, which made 75% of 12.75%. */
const PERCENT = /(?<![\d.,])(\d{1,3}(?:[.,]\d{1,2})?)\s?(?:%|percent\b|per cent\b)/i
const percentIn = (text: string): number | null => {
  const said = PERCENT.exec(text)?.[1]
  return said ? Number(said.replace(',', '.')) : null
}
const SHARE = new RegExp(`\\b(?:a |the )?(?:half|quarter|third)(?: of)?\\b|${PERCENT.source}(?: of)?`, 'i')
/** "Half of it", "50%": the share, or null for all of it. */
const shareIn = (text: string): number | null => {
  const share = /\bhalf\b/i.test(text) ? 0.5 : /\b(?:a|one) (?:quarter|fourth)\b/i.test(text) ? 0.25 : /\b(?:a|one) third\b/i.test(text) ? 1 / 3 : (percentIn(text) ?? 0) / 100
  return share > 0 && share < 1 ? share : null
}
const SHIPPING = /\b(?:(minus|except(?: for)?|excluding|without|but(?: not)?|not|less|apart from) )?(?:the )?(?:shipping|delivery|postage)(?: (?:costs?|fees?|charges?))?\b/i
/** Why it goes back is chosen on the order's page. */
const WHY = /\b(?:because|since|due to|as (?:it|she|he|they|the)\b).*$/i

// ── How long a coupon runs ───────────────────────────────────────────────────

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MONTH_NAME = '(january|february|march|april|may|june|july|august|september|october|november|december)'
const NUMBER: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10 }
const count = (word: string) => NUMBER[word] ?? Number(word)

/** The next day a date to come means: "Sunday", "31 December", "Dec 31", "12/31", "tomorrow". Null when it is none. */
export function dayToCome(text: string, now: Date): string | null {
  const t = plain(text).toLowerCase()
  if (/^today\b|^tonight\b/.test(t)) return isoDate(now)
  if (/^tomorrow\b/.test(t)) return isoDate(addDays(now, 1))
  if (/^(?:the )?end of (?:the |this )?month\b/.test(t)) return isoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0))
  const endOf = new RegExp(`^(?:the )?end of (?:the month of )?${MONTH_NAME}\\b`).exec(t)
  if (endOf) {
    const at = MONTHS.indexOf(endOf[1]!.slice(0, 3))
    return isoDate(new Date(now.getFullYear() + (at < now.getMonth() ? 1 : 0), at + 1, 0))
  }
  if (/^(?:the )?end of (?:the |this )?year\b/.test(t)) return isoDate(new Date(now.getFullYear(), 11, 31))
  if (/^new year'?s'? eve\b/.test(t)) return isoDate(new Date(now.getFullYear(), 11, 31))
  if (/^new year'?s'?(?: day)?\b/.test(t)) return coming(0, 1, now)
  if (/^christmas eve\b/.test(t)) return coming(11, 24, now)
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

const STARTS = /\b(?:from|starting(?: on| from)?|starts?(?: on)?|beginning(?: on)?)\s+(.{3,30})/gi
/** "to" and "by" say other things too ("to give VIPs 20% off"): asked last. */
const ENDS = [/\b(?:until|till|til|through|thru|ends?(?: on)?|ending(?: on)?|expir(?:es?|ing)(?: on)?|valid (?:until|through|till)|up to)\s+(.{3,30})/gi, /\b(?:to|by)\s+(.{3,30})/gi]

/** The first of the matches that is followed by a date, and the date. */
/** A weekday is the next one after `base`; a date is itself, so that an end before its start is seen. */
function dayAfter(patterns: RegExp[], t: string, now: Date, base = now): { iso: string; said: string } | null {
  for (const pattern of patterns) {
    for (const match of t.matchAll(pattern)) {
      const iso = dayToCome(match[1]!, /^(?:next |this )?\w+day\b/i.test(match[1]!) ? base : now)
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
  const from = /\b(?:from|starting|starts?|beginning)(?: on| from)? next (week|month)\b/i.exec(t)?.[1]?.toLowerCase()
  const single = /\btomorrow\b/i.test(t) && !/\b(?:until|till|til|through|by|to|ends?|ending|expir\w+) tomorrow\b/i.test(t) ? isoDate(addDays(now, 1)) : null
  const starts = from ? isoDate(from === 'week' ? monday : new Date(now.getFullYear(), now.getMonth() + 1, 1)) : dayAfter([STARTS], t, now)?.iso ?? single ?? today
  if (single && /\btomorrow only\b|\bonly tomorrow\b|\bfor tomorrow\b/i.test(t)) return { starts: single, ends: single, unread: null }
  // "From Monday to Friday" is the Friday after that Monday.
  const last = dayAfter(ENDS, t, now, starts === today ? now : midnight(starts))
  if (last) return { starts, ends: last.iso, unread: null }
  const long = /\b(?:for|valid) (?:the next )?(a|an|one|two|three|four|five|six|seven|ten|\d{1,3}) (hour|day|week|month|year)s?\b/i.exec(t)
  if (long) {
    const unit = long[2]!.toLowerCase() as 'hour' | 'day' | 'week' | 'month' | 'year'
    const days = unit === 'hour' ? Math.max(1, Math.ceil(count(long[1]!.toLowerCase()) / 24)) : count(long[1]!.toLowerCase()) * { day: 1, week: 7, month: 30, year: 365 }[unit]
    return { starts, ends: isoDate(addDays(midnight(starts), days - 1)), unread: null }
  }
  // "On Friday", "for New Year's Eve": that day alone.
  const on = dayAfter([/\b(?:on|for)\s+(.{3,30})/gi], t, now)
  if (on && starts === today) return { starts: on.iso, ends: on.iso, unread: null }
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
/** "Max 5 uses per customer", "one per customer", "single use": a limit for each shopper, which a coupon here has no place for. It is not the limit in all. */
const PER_CUSTOMER = /\b(?:(?:limit(?:ed)?(?: to)?|max(?:imum)?(?: of)?|up to|for|valid for)\s+)?(?:\d+|one|once|two|twice|a single|single)\s*(?:uses?|times?|coupons?)?\s*(?:per|for each|for every|a|an) (?:customer|person|shopper|buyer|user|household)\b|\b(?:for )?(?:one|single|1)[- ]?(?:time )?use\b(?! in all)/i
const LIMIT = /\b(?:limit(?:ed)?(?: (?:to|of))?|first|max(?:imum)?(?: of)?|up to)\s+(\d[\d,]*)\s*(?:uses?|times|customers?|redemptions?|people|shoppers?|orders?)?\b|\b(\d[\d,]*)\s+uses?\b/i

/** What a coupon takes off: "20%", "20 percent", "$10 off". */
export function offOf(text: string): { type: 'Percentage' | 'Fixed'; value: number } | null {
  const said = text.replace(MINIMUM, ' ')
  const percent = percentIn(said)
  if (percent !== null) return { type: 'Percentage', value: percent }
  const value = amountIn(said)
  return value === null ? null : { type: 'Fixed', value }
}

/** Words that ask for a coupon, or say when and how much: what is left beside them is a condition ("new customers", not "a new coupon"). */
const COUPON_WORDS = /^(?:please|can|could|would|you|i|we|us|me|want|need|like|to|i'd|let's|create|make|add|set|up|setup|new|generate|build|give|gives|get|launch|start|run|a|an|the|my|our|another|one|two|three|quick|coupons?|vouchers?|codes?|discounts?|promo|promotion|off|of|percent|for|on|with|and|that|which|is|it|its|takes?|taking|worth|valid|whole|entire|total|every|everything|everyone|all|any|order|orders|purchase|purchases|store|shop|online|customers?|shoppers?|called|named|using|only|just|from|until|till|by|in|during|at|checkout|each|per|sale)$/i
const DATE_WORDS = new RegExp(`\\b(?:(?:until|till|til|through|thru|from|to|by|starting|starts?|ends?|ending|expir\\w+|valid|for|during|in|on|over|all of)\\s+)*(?:the\\s+)?(?:next |this |last |end of (?:the )?|rest of (?:the )?|month of )*(?:today|tonight|tomorrow|weekend|week|month|year|christmas(?: day| eve)?|new year'?s'?(?: eve| day)?|(?:mon|tues|wednes|thurs|fri|satur|sun)day|${MONTH_NAME}(?: \\d{1,2}(?:st|nd|rd|th)?)?(?:,? 20\\d\\d)?|\\d{1,2}(?:st|nd|rd|th)? (?:of )?${MONTH_NAME}|(?:jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec) \\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?|20\\d\\d-\\d\\d-\\d\\d|(?:a|an|one|two|three|four|five|six|seven|ten|\\d{1,3}) (?:hour|day|week|month|year)s?)\\b(?: only)?`, 'gi')

/** The conditions a request names that a coupon here has no place for, as they were written. */
function conditions(t: string, code: string | null, dated: boolean): string[] {
  const minimum = MINIMUM.exec(t)?.[0].replace(/^(?:on|for|with|when|if)\s+|\s+(?:and|to) (?:get|receive|save)$/gi, '').replace(/[\s,.;:]+$/, '')
  const each = PER_CUSTOMER.exec(t)?.[0].trim()
  const rest = (code ? t.replace(new RegExp(`\\b${code}\\b`, 'i'), ' | ') : t).replace(PER_CUSTOMER, ' | ').replace(MINIMUM, ' | ').replace(LIMIT, ' | ').replace(FREE_SHIPPING, ' | ').replace(dated ? DATE_WORDS : /$^/, ' | ').replace(/[$€£]?\s?\d[\d,.]*\s?(?:%|percent\b|dollars\b|usd\b)?(?:\s*off\b)?/gi, ' | ')
  const left = rest.split(/[|,.;:!?]/).map((part) => {
    const words = part.split(' ').filter(Boolean)
    while (words.length && COUPON_WORDS.test(words[0]!) && !(/^(?:new|first)$/i.test(words[0]!) && /^(?:customers?|shoppers?|subscribers?|buyers?|orders?|time)/i.test(words[1] ?? ''))) words.shift()
    while (words.length && /^(?:and|or|for|on|with|the|a|an|to|of|at|in|off|get|gets|coupon|code|discount)$/i.test(words[words.length - 1]!)) words.pop()
    return words.join(' ')
  }).filter((part) => /[a-z]{3}/i.test(part))
  return [...(minimum ? [minimum] : []), ...(each ? [each.replace(/^for /i, '')] : []), ...left]
}

function couponAsked(t: string, now: Date): JobAsk | null {
  const at = COUPON.exec(t)?.index
  if (at === undefined || !MAKES.test(t) || OTHER_THING.test(t) || ABOUT_ONE.test(t) || HAS_ONE.test(t) || DOES_OTHER.test(t.slice(0, at))) return null
  const said = CODES.map((pattern) => pattern.exec(t)?.[1]).find((word) => word && !NO_CODE.test(word))
  const inAll = t.replace(PER_CUSTOMER, ' ')
  const limit = LIMIT.exec(inAll)
  const runs = runsFor(t, now)
  const dated = !!runs.ends || runs.starts !== isoDate(now)
  return {
    job: 'new-coupon',
    off: offOf(inAll.replace(LIMIT, ' ')),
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
  const undo = undoAsked(t)
  if (undo) return undo
  const order = orderNamed(t)
  // "Orders from Amazon last month" is a figure, "How many orders…" a count: an order is found by its number or its customer.
  // Something else said of one ("order 128873 arrived broken") is not a look-up: the advisor reads it.
  if (order && !/\bhow (?:many|much)\b/i.test(t) && (FIND.test(t) || isOnlyNumber(t) || /^(?:the |all )?orders? (?:from|by|of|for)\b/i.test(t))) {
    const at = order.by === 'number' ? ORDER_NUMBER.exec(wholeNumbers(t)) : null
    const also = at ? otherNumbers(wholeNumbers(t).slice(at.index + at[0].length)).map((number) => `Where is order ${number}?`) : []
    return { job: 'find-order', order, ...(also.length ? { also } : {}) }
  }
  return null
}

const UNDO_LEAD = "(?:(?:please|pls|hey|ok|okay|and|then|now|also|just|can (?:you|u)|could (?:you|u)|would (?:you|u)|i (?:want|need|would like) to|i'd like to|we (?:want|need) to|let's) )*"
const REFUNDS = new RegExp(`^${UNDO_LEAD}(?:(?:a |make a |do a |issue a |partial(?:ly)? |full(?:y)? )*(?:refund|refnd|refud|reimburse)\\b|give (?:back|a refund)\\b|give\\b.{1,40}\\bback\\b)`, 'i')
const CANCELS = new RegExp(`^${UNDO_LEAD}(?:cancell?|void|stop(?= (?:the |my )?order\\b))\\b`, 'i')
const isOnlyNumber = (t: string): boolean => /^(?:(?:order|receipt)(?: (?:number|no\.?|nr\.?|id))?[ :]*)?#?\s?(?:[a-z]{2,5}-)?\d{3,}[?.!]*$/i.test(t)

/** "… 128873 and 128872": the orders named after the first. */
const otherNumbers = (tail: string): string[] =>
  [...(/^(?:\s*(?:,|and|&|\+|plus)\s*(?:order\s*)?#?\s?(?:[a-z]{2,5}-)?\d{4,}(?![\d.]))+/i.exec(tail)?.[0] ?? '').matchAll(/(?:[a-z]{2,5}-)?\d{4,}/gi)].map((match) => match[0])

/** A refund or a cancellation, with every word of the request accounted for: what is left over is `unclear`. */
function undoAsked(text: string): JobAsk | null {
  let t = wholeNumbers(text)
  const cancels = CANCELS.test(t)
  if ((!cancels && !REFUNDS.test(t)) || /\b(?:policy|policies|rules?|reasons?|report|settings?|subscriptions?|rate)\b/i.test(t)) return null
  // "Refund 128873": a number as long as an order's is one.
  t = t.replace(/^(.*?\b(?:refund|cancell?|void) )(\d{5,})\b/i, '$1order $2')
  const order = orderNamed(t)
  // "Refund it" can only be an order. "Cancel it" can be a campaign, a coupon or a subscription.
  if (!order && !/\borders?\b/i.test(t) && (cancels || !/\b(?:it|this|that|one)\b/i.test(t))) return null

  // More than one order, or both things at once: the first is done, the rest is offered after it.
  const verb = cancels ? 'cancel' : 'refund'
  const first = ORDER_NUMBER.exec(t)
  const tail = first ? t.slice(first.index + first[0].length) : ''
  const more = otherNumbers(tail).map((number) => `${verb} order ${number}`)
  const both = cancels && /\bcancell?(?:,| and| &) refund\b/i.test(t) && order?.by === 'number' ? [`refund order ${order.number}`] : []
  const also = [...both, ...more]
  if (cancels) return { job: 'cancel-order', order, amount: null, ...(also.length ? { also } : {}) }

  const shipping = SHIPPING.exec(t)
  // "Refund 20 on order 128872": the number right after the verb is money, without its sign.
  const bare = /\b(?:refund|refnd|refud|reimburse|give(?: back)?) (\d{1,4}(?:\.\d{1,2})?)(?= (?:on|of|from|for|to|back)\b)/i.exec(t)
  const amount = amountIn(t) ?? (bare ? Number(bare[1]) : null)
  const part = shareIn(t) ?? (shipping && amount === null ? (shipping[1] ? 'not-shipping' as const : 'shipping' as const) : undefined)
  const named = order?.by === 'customer' ? wordsOf(order.name.toLowerCase()) : []
  const left = wordsOf(t.replace(WHY, ' ').replace(AMOUNT, ' ').replace(SHARE, ' ').replace(SHIPPING, ' ').replace(bare?.[1] ?? /$^/, ' ').replace(/#?\b(?:[a-z]{2,5}-)?\d{3,}\b/gi, ' '))
    .filter((word) => !SMALL.test(word) && !MANNERS.test(word) && !named.includes(word.toLowerCase().replace(/'s$/, '')))
  const unclear = amount === null && !part && (order || left.length > 1) ? left.join(' ') : ''
  return { job: 'refund-order', order, amount, ...(part ? { part } : {}), ...(unclear ? { unclear } : {}), ...(also.length ? { also } : {}) }
}
/** Said along with a refund, and no part of the order. */
const MANNERS = /^(?:refnd|refud|reimburse|partial(?:ly)?|make|do|issue|let's|money|payment|original|card|method|original|asap|thanks?|thank|customer's|plus|amount|cost|price|paid|pay|left|remaining|rest|he|she|they|them|him|her|who|which)$/i

// ── The answer to "Which order?" and "How much off?" ─────────────────────────

const NOT_A_NAME = /\b(?:yes|yeah|no|nope|ok(?:ay)?|help|hello|hi|hey|thanks?|please|later|maybe|sure|stop|skip|none|all|any|policy|refunds?|cancel|orders?|what|why|how|who|when|where|which|show|take|open|the|my|a|an|it|that|this)\b/i
const BARE_NUMBER = /^(?:(?:it's|its|for|from|the|order|number|no\.?) )*#?((?:[a-z]{2,5}-)?\d{3,})$/i
const BARE_NAME = /^(?:it's |from |for )?([\p{L}][\p{L}'.-]*(?: [\p{L}][\p{L}'.-]*){0,2})$/u

/** The job `said` asked for, with the answer to the one question it was waiting on. Null when `answer` is no answer to it. */
export function answerJob(said: string, slot: string, answer: string, now: Date): JobAsk | null {
  const ask = jobAsked(said, now)
  const t = plain(answer).replace(/[?!.]+$/, '')
  if (!ask || ABOUT_ONE.test(t)) return null
  if (ask.job === 'new-coupon') return answerCoupon(ask, slot, t, now)
  if (!('order' in ask) || ask.job === 'find-order') return null
  // An answer that is a request of its own wins: "cancel order 128873", said to "Which order should I refund?".
  const fresh = undoAsked(t)
  if (fresh && 'order' in fresh && fresh.order) return fresh.job === ask.job && 'amount' in fresh && fresh.amount === null && !fresh.part && !fresh.unclear ? { ...ask, ...fresh, amount: ask.amount, ...(ask.part ? { part: ask.part } : {}) } : fresh
  if (slot === 'amount') {
    const { unclear: _asked, ...known } = ask
    const amount = amountIn(t) ?? (/^(?:just |only )?\d+(?:\.\d{1,2})?$/.test(t) ? Number(t.replace(/^\D+/, '')) : null)
    const share = shareIn(t)
    const shipping = SHIPPING.exec(t)
    if (amount) return { ...known, amount }
    if (share) return { ...known, amount: null, part: share }
    if (shipping) return { ...known, amount: null, part: shipping[1] ? 'not-shipping' : 'shipping' }
    return /^(?:all(?: of it)?|everything|the (?:rest|full amount|whole (?:thing|amount|order))|in full|full(?:y)?)\b/i.test(t) ? { ...known, amount: null } : null
  }
  const number = BARE_NUMBER.exec(wholeNumbers(`order ${t.replace(AMOUNT, ' ').replace(/[\s,;]+(?:for|of|with)?\s*$/i, '')}`).replace(/^order (?=order\b|(?:it's|its|for|from|the|number)\b)/i, ''))?.[1]
  const name = NOT_A_NAME.test(t) ? undefined : BARE_NAME.exec(t)?.[1]
  const order: OrderNamed | null = number ? { by: 'number', number: number.toUpperCase() }
    : orderNamed(t) ?? (/^(?:(?:the|my) )?(?:last|latest|newest|most recent)(?: (?:one|order))?$/i.test(t) ? { by: 'latest' } : name ? { by: 'customer', name } : null)
  if (!order) return null
  // "128872, $20": the amount is said with the order.
  const amount = ask.job === 'refund-order' ? amountIn(t) ?? ask.amount : null
  return { ...ask, order, amount }
}

/** The answer read as a coupon of its own, laid over the first request: "15% until Sunday, code XMAS15" says three things. */
function answerCoupon(ask: Extract<JobAsk, { job: 'new-coupon' }>, slot: string, t: string, now: Date): JobAsk | null {
  if (/\b(?:revenue|sales|profit)\b/i.test(t)) return null
  const bare = /^\d{1,3}(?:[.,]\d{1,2})?$/.test(t) && slot === 'off' ? `${t}%` : slot === 'dates' && !/^(?:until|till|from|starting|for|on|by|through|to|this|next|today|tonight)\b/i.test(t) ? `until ${t}` : t
  const more = couponAsked(COUPON.test(bare) && MAKES.test(bare) ? bare : `create a coupon ${bare}`, now)
  if (more?.job !== 'new-coupon') return null
  const dated = !!more.ends || more.starts !== isoDate(now)
  if (slot === 'off' ? !more.off : !dated) return null
  return {
    ...ask,
    off: more.off ?? ask.off,
    code: more.code ?? ask.code,
    ...(dated || more.unread ? { starts: more.starts, ends: more.ends, unread: more.unread } : {}),
    limit: more.limit ?? ask.limit,
    freeShipping: more.off ? more.freeShipping : ask.freeShipping,
    unused: [...new Set([...ask.unused, ...more.unused])],
  }
}
