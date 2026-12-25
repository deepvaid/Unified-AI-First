// What a store can do beyond selling: take bookings, sell on subscription, take business accounts.
// Each is part of what the store is made from (brief.ts, StoreCore), so adding one is a change like
// any other: a draft, with Undo and Publish. This file reads what the merchant asks for, knows what
// still has to be asked, and makes the change. The words are in featureReplies.ts. Pure.
//
// Days, places, prices and discounts are the merchant's: they are asked for, never made up.

import { readWeek, type WeekSaid } from '../bookings/read.ts'
import { MAX_SEATS, MAX_WEEK, USUAL_QUESTION, WHAT_MAX, inOrder, type Asked, type BookingSetup, type WeekTime } from '../bookings/setup.ts'
import { MAX_PRICE, moneyIn, numbersIn, singular, stems, withDigits, type CatalogItem, type Currency } from './catalog.ts'

export const FEATURES = ['booking', 'subscribe', 'trade'] as const
export type Feature = (typeof FEATURES)[number]

export interface Every { count: number; unit: 'week' | 'month' }
export interface SubscribeSetup {
  /** Percent off each delivery; 0 for none. */
  discount: number
  /** How often a shopper can have a delivery, the most often first. */
  every: Every[]
  /** The products it is for; null: everything but the sets, whatever is added later too. */
  itemIds: string[] | null
}
export interface TradeSetup {
  /** Percent off for a business the merchant approved; 0 for none. */
  discount: number
  /** The least a business order comes to; 0 for no minimum. */
  minOrder: number
  /** Only approved businesses see prices and order. */
  approvedOnly: boolean
}
export interface StoreFeatures { booking?: BookingSetup; subscribe?: SubscribeSetup; trade?: TradeSetup }

export const USUAL_EVERY: readonly Every[] = [{ count: 1, unit: 'month' }, { count: 2, unit: 'month' }, { count: 3, unit: 'month' }]
export const MAX_DISCOUNT = 90

/** What the merchant has said of a feature so far. */
export interface FeatureSaid {
  what?: string
  about?: string
  week?: WeekTime[]
  /** Days said without a time, times without a day: the other half is still to come. */
  days?: number[]
  times?: string[]
  /** Days ruled out. */
  except?: number[]
  seats?: number
  price?: number | null
  minutes?: number
  phone?: Asked
  question?: string
  open?: boolean
  discount?: number
  every?: Every[]
  itemIds?: string[]
  minOrder?: number
  approvedOnly?: boolean
  /** A price in another currency than the store's. */
  otherMoney?: boolean
}
/** A feature being set up. `feature` null: Da Vinci asked which one. */
export interface Adding { feature: Feature | null; said: FeatureSaid }

export type FeatureQuestion = 'which' | 'what' | 'week' | 'days' | 'times' | 'seats' | 'price' | 'discount'

/** What still has to be asked before it can be made. One at a time. */
export function missing({ feature, said }: Adding): FeatureQuestion | null {
  if (!feature) return 'which'
  if (feature !== 'booking') return said.discount === undefined ? 'discount' : null
  if (!said.what) return 'what'
  if (!said.week?.length) return said.days?.length ? 'times' : said.times?.length ? 'days' : 'week'
  if (said.seats === undefined) return 'seats'
  return said.price === undefined ? 'price' : null
}

// ── What is asked for ────────────────────────────────────────────────────────

const BOOKING = /\bbooking?s?\b(?=\s*(?:page|form|system|calendar|feature|option|button|s\b|for|of|online|on|in|with|at|please|too|off|[.,!?]|$))|\bbookings?\b|\bappointments?\b|\breserv(?:e|ations?)\b|\b(?:can|could|to|come (?:\w+ )?and|people|persons?|customers?|shoppers?|guests?|clients?|visitors?|them|they|someone|everyone|you|anyone)\s+(?:also |now |then )?book\b(?!\s+(?:cover|shelf))|\bbook\s+(?:in\s+)?(?:an?|their|your|for)\s+(?!\$|\d)\p{L}/iu
/** "People keep asking to come for a tasting": booked in every way but the word. */
const COMES = /\b(?:come|coming|visit(?:ing)?|drop in|pop in|join)\b.{0,30}\b(?:class(?:es)?|workshops?|lessons?|tastings?|tours?|sessions?|courses?|fittings?|consultations?|demos?|demonstrations?|visits?)\b/i
const SUBSCRIBE = /\bsubscri(?:be|bes|bing|ption|ptions|bers?)\b|\bsubscribe[- ]and[- ]save\b|\bauto-?(?:ship|renew|refill|delivery)\b|\b(?:repeat|recurring|regular|standing) (?:orders?|deliver(?:y|ies)|purchases?)\b|\b(?:deliver(?:y|ies|ed)|refills?|sen[dt]|get (?:it|them|one)) every (?:\w+ )?(?:weeks?|months?)\b/i
const TRADE = /\b(?:business|trade|wholesale|b2b|company) (?:accounts?|buyers?|customers?|clients?|pric(?:es?|ing)|orders?|sales?)\b|\bwholesale(?:rs?)?\b|\bb2b\b|\bre-?sellers?\b|\b(?:sell|selling|open|discounts?|prices?) (?:to|for) (?:other )?(?:businesses|companies|shops|stores|caf[eé]s|restaurants|hotels|offices|retailers|the trade)\b/i
/** A newsletter is a part of the page, and a "subscription box" a product. */
const NOT_SUBSCRIBE = /\b(?:newsletter|mailing list|e-?mails?|news|updates)\b|\bsubscription box(?:es)?\b/i
/** Words on the page, not a feature: "change the headline to Book a class". */
const ABOUT_WORDS = /\b(?:headline|title|heading|lines?|story|paragraph|says?|reads?|text|button (?:to say|says?|should))\b/i

/** The feature a message is about, by its name. */
export function featureNamed(text: string): Feature | null {
  if (ABOUT_WORDS.test(text)) return null
  if (TRADE.test(text)) return 'trade'
  if (SUBSCRIBE.test(text) && !NOT_SUBSCRIBE.test(text)) return 'subscribe'
  return BOOKING.test(text) || COMES.test(text) ? 'booking' : null
}

const OFF = /\b(?:remove|delete|stop|end|(?:switch|turn|take) (?:\w+ ){0,3}(?:off|out|down|away)|switch off|turn off|close|drop|get rid of|no more|don(?:'|’)?t want|(?:we|i) don(?:'|’)?t (?:do|need|take)|without)\b/i
/** "Take the bookings off", once nothing else in the message is about them. */
export const wantsOff = (text: string): boolean => OFF.test(text)
/** "Add a feature", without saying which. */
export const wantsFeature = (text: string): boolean => /\b(?:add|build|make|want|need|have|get|another|new)\b.{0,20}\bfeatures?\b|\bwhat (?:else )?can (?:you|it|my store|the store) (?:do|add|build)\b/i.test(text)
/** The bookings people made, not the page they make them on. */
export const asksWhoBooked = (text: string): boolean => /\b(?:who|how many|any(?:one|body)?|where|see|show|list|cancel|move|change)\b.{0,40}\b(?:booked|(?:the|all|my|our|new|any|a|her|his|their|’s|'s)\s+bookings?)\b/i.test(text) && !/\bbookings?\s+(?:page|form|part|section|times?|price)\b/i.test(text)

// ── What is said about it ────────────────────────────────────────────────────

const COUNT = String.raw`(?:\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)`
const SMALL = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const count = (word: string): number => (/^\d/.test(word) ? Number(word) : SMALL.indexOf(word.toLowerCase()) + 1)

const PEOPLE = String.raw`(?:people|persons?|guests?|students?|participants?|visitors?|adults?|kids|children|seats?|spots?|places?|spaces?|at (?:a|one|the same) time|at once|each time|per (?:class|session|slot|time|table|visit))`
const ALONE = /\b(?:(?:one|1)(?: person)? (?:at a time|at once|by one|to one|on one)|one-(?:on|to)-one|just (?:one|1)(?: person)?|only one(?: person)?)\b/i
const SEATS = new RegExp(String.raw`\b(?:up to|max(?:imum)?(?: of)?|at most|no more than|not more than|room for|space for|for)?\s*(${COUNT})\s+(?:\w+\s+)?${PEOPLE}\b|\b(?:up to|max(?:imum)?(?: of)?|at most|no more than|room for|space for)\s+(${COUNT})\b`, 'i')
const LENGTH = new RegExp(String.raw`\b(${COUNT}|an?|half an?)(?:\s*[-–]?\s*)(?:(and a half)\s+)?(hours?|hrs?|h|minutes?|mins?)\b(?:\s+(and a half))?`, 'i')
const FREE = /\b(?:free|no charge|for nothing|costs? nothing|don(?:'|’)?t charge|nothing)\b/i
const PERCENT = /(\d{1,2}(?:\.\d)?)\s?(?:%|per ?cent\b)/i

const NOT_WHAT = /^(?:page|form|system|calendar|bookings?|times?|time ?slots?|slots?|dates?|spots?|places?|seats?|something|things?|it|one|online|here|us|feature|option|day|moment)$/i
const STOP = String.raw`(?=\s+(?:with|on|at|from|for|in|every|here|online|and|or|so|via|through|to|by|too|as|when|where|please|instead|now|directly|of|page|form|system|bookings?|that)\b|\s*[-–—?.,!:;(]|\s*$)`
const NOUN = String.raw`(\p{L}[\p{L}'’-]*(?:\s+\p{L}[\p{L}'’-]*){0,3}?)`
const WHAT: readonly RegExp[] = [
  new RegExp(String.raw`\b(?:book|reserve)\s+(?:in(?:to)?\s+|in\s+for\s+|for\s+)?(?:an?|the|our|my|their|your|some)\s+${NOUN}${STOP}`, 'iu'),
  new RegExp(String.raw`\b(?:bookings?|reservations?|appointments?)\s+for\s+(?:(?:an?|the|our|my)\s+)?${NOUN}${STOP}`, 'iu'),
  new RegExp(String.raw`\bbook\s+${NOUN}${STOP}`, 'iu'),
  new RegExp(String.raw`\b(?:come|coming|join|drop in|pop in)\s+(?:\w+\s+)?(?:for\s+|to\s+)?an?\s+${NOUN}${STOP}`, 'iu'),
  /\b(?!(?:take|taking|add|allow|accept|want|need|the|my|our|for|some|have|let|with|and|any|more|online|a|an|of|to|get|offer|no|new|remove|stop|make|making|manage|handle)\b)([\p{L}'’-]+)\s+(?:bookings|reservations)\b/iu,
  /\b(appointment)s?\b/i,
]
/** "class", out of "can people book a class?". */
export function whatIn(message: string): string | undefined {
  // "Book a free 30 minute consultation": what it costs and how long it takes are said elsewhere.
  const text = message.replace(LENGTH, ' ').replace(/\bfree\b/gi, ' ').replace(/\s+/g, ' ')
  for (const pattern of WHAT) {
    const found = pattern.exec(text)?.[1]
    if (found) {
      const what = whatFrom(found)
      if (what) return what
    }
  }
  return undefined
}
/** One of them, without its article: "A pottery class" and "pottery classes" are a "pottery class". */
export function whatFrom(words: string): string | undefined {
  const plain = words.replace(/[.!?"“”]+/g, '').trim().replace(/^(?:an?|the|our|my|some|it(?:'|’)?s|maybe|for)\s+/i, '').replace(/\s+(?:with us|at (?:the|our) \w+|please)$/i, '').split(/\s+/)
  if (!plain[0] || plain.length > 4) return undefined
  const what = [...plain.slice(0, -1), singular(plain[plain.length - 1]!)].join(' ')
  return what.length > WHAT_MAX || NOT_WHAT.test(what) || !/\p{L}{2}/u.test(what) ? undefined : /^[A-Z]{2,}\b/.test(what) ? what : what.charAt(0).toLowerCase() + what.slice(1)
}

const PHONE = /\b(?:(?:tele|mobile |cell )?phone|mobile)(?: numbers?)?\b|\bnumbers? to call\b/i
function phoneIn(text: string, now?: Asked): Asked | undefined {
  if (!PHONE.test(text)) return undefined
  if (/\b(?:not required|optional|don(?:'|’)?t have to|doesn(?:'|’)?t have to|not mandatory|if they (?:want|like))\b/i.test(text)) return 'optional'
  if (/\b(?:don(?:'|’)?t ask|stop asking|remove|no phone|without|hide|drop|take (?:out|off|away))\b/i.test(text)) return 'off'
  if (/\b(?:required?|must|mandatory|need|has to|have to|always|compulsory)\b/i.test(text)) return 'required'
  return now === 'optional' ? 'required' : 'optional'
}

/** "Ask about allergies" is a question called "Allergies"; one in quotes, or with its own question mark, is asked as it stands. */
function questionIn(text: string): string | undefined {
  if (!/\bask\b/i.test(text) || PHONE.test(text)) return /\b(?:remove|drop|no|without|take (?:out|off|away))\b.{0,24}\b(?:question|note|message|comments?)\b/i.test(text) ? '' : undefined
  const quoted = /["“]([^"”]{3,80})["”]/.exec(text)?.[1]
  if (quoted) return quoted.trim()
  const about = /\bask (?:\w+ )?(?:about|for)\s+(?:their |any |an? )?([\p{L}][\p{L}\s'’-]{2,50}?)\s*[.!?]*$/iu.exec(text)?.[1]
  return about && about.charAt(0).toUpperCase() + about.slice(1)
}

export interface SaidContext {
  asking: FeatureQuestion | null
  currency: Currency
  catalog: readonly CatalogItem[]
  /** The bookings as they are, when they are changed. */
  now?: BookingSetup
}

const sameMoney = (said: Currency, store: Currency): boolean => said === store || (said === 'USD' && (store === 'AUD' || store === 'CAD'))
const without = (text: string, pattern: RegExp): string => text.replace(new RegExp(pattern.source, `${pattern.flags.replace('g', '')}g`), ' ; ')

/** Everything a message says about bookings. Each number is read once: a price is no time, and a count no price. */
export function readBooking(text: string, { asking, currency, now }: SaidContext): FeatureSaid {
  const said: FeatureSaid = {}
  const what = asking === 'what' ? whatIn(text) ?? whatFrom(text) : whatIn(text) ?? /\bcall (?:it|them) (?:an? )?([\p{L} '’-]{3,40}?)(?: instead)?[.!]?$/iu.exec(text)?.[1]
  if (what && (asking === 'what' || !now || /\b(?:call|rename|instead|change)\b/i.test(text))) said.what = whatFrom(what) ?? what
  const phone = phoneIn(text, now?.phone)
  if (phone) said.phone = phone
  const question = questionIn(text)
  if (question !== undefined) said.question = question

  if (now && /\bpause\b|\b(?:close|stop|no)\b.{0,24}\bbook(?:ings?)?\b.{0,16}\b(?:for now|for a while|until|this week|today)\b/i.test(text)) said.open = false
  else if (now && !now.open && /\b(?:re-?open|open|resume|start|again|back on|unpause)\b/i.test(text)) said.open = true

  let left = text
  const money = moneyIn(withDigits(left))
  if (money) {
    if (sameMoney(money.currency, currency)) said.price = money.price
    else said.otherMoney = true
    left = withDigits(left).slice(0, money.at) + ' ; ' + withDigits(left).slice(money.at + money.length)
  } else if (FREE.test(left) && (asking === 'price' || /\b(?:free|no charge)\b/i.test(left)) && !/\bfree (?:time|slot|day|place|spot|seat)/i.test(left)) said.price = null
  const length = LENGTH.exec(left)
  if (length) {
    const [, amount = '', halfBefore, unit = '', halfAfter] = length
    const units = /^half/i.test(amount) ? 0.5 : /^an?$/i.test(amount) ? 1 : count(amount)
    said.minutes = Math.round((units + (halfBefore || halfAfter ? 0.5 : 0)) * (/^h/i.test(unit) ? 60 : 1))
    left = without(left, LENGTH)
  }
  const seats = SEATS.exec(left)
  if (ALONE.test(left)) said.seats = 1
  else if (seats) said.seats = count((seats[1] ?? seats[2])!)
  left = without(without(left, ALONE), SEATS)
  const bare = numbersIn(left.replace(new RegExp(String.raw`\b(?:${SMALL.join('|')})\b`, 'gi'), (word) => String(count(word))))
  if (asking === 'seats' && said.seats === undefined && bare.length === 1) {
    said.seats = bare[0]!
    left = ''
  }
  if (asking === 'price' && said.price === undefined && !said.otherMoney && bare.length === 1) {
    if (bare[0]) said.price = bare[0]
    else said.price = null
    left = ''
  }
  if (said.seats !== undefined && (!Number.isInteger(said.seats) || said.seats < 1 || said.seats > MAX_SEATS)) delete said.seats
  if (typeof said.price === 'number' && (said.price <= 0 || said.price >= MAX_PRICE)) delete said.price
  if (said.minutes !== undefined && (said.minutes < 5 || said.minutes > 24 * 60)) delete said.minutes

  const week: WeekSaid = readWeek(left, { loose: asking === 'week' || asking === 'days' || asking === 'times', step: Math.max(30, said.minutes ?? now?.minutes ?? 60) })
  if (week.week.length) said.week = week.week.slice(0, MAX_WEEK)
  if (week.days.length) said.days = week.days
  if (week.times.length) said.times = week.times
  if (week.except.length) said.except = week.except
  return said
}

/** What was said before and now, together: "Saturdays", then "10 and 2". */
export function together(before: FeatureSaid, now: FeatureSaid): FeatureSaid {
  const all = { ...before, ...now }
  const days = now.days ?? (now.week ? undefined : before.days)
  const times = now.times ?? (now.week ? undefined : before.times)
  delete all.days
  delete all.times
  delete all.otherMoney
  if (!all.week && days?.length && times?.length) all.week = inOrder(days.flatMap((day) => times.map((time) => ({ day, time }))))
  else if (!all.week) Object.assign(all, { ...(days && { days }), ...(times && { times }) })
  return all
}

const EVERY = new RegExp(String.raw`\bevery\s+((?:(?:other|${COUNT})(?:\s*(?:,|and|or|&)\s*)?)*)\s*(weeks?|months?)\b|\b(weekly|monthly|fortnightly)\b`, 'gi')
export function everyIn(text: string): Every[] {
  const all: Every[] = []
  for (const [, counts, unit, word] of text.matchAll(EVERY)) {
    if (word) all.push(/^f/i.test(word) ? { count: 2, unit: 'week' } : { count: 1, unit: /^w/i.test(word) ? 'week' : 'month' })
    else for (const each of counts!.trim() ? counts!.match(new RegExp(`other|${COUNT}`, 'gi'))! : ['1']) all.push({ count: /other/i.test(each) ? 2 : count(each), unit: /^w/i.test(unit!) ? 'week' : 'month' })
  }
  const weeks = ({ count: n, unit }: Every) => (unit === 'week' ? n : n * 4.35)
  return all.filter((each, index) => each.count >= 1 && each.count <= 12 && all.findIndex((other) => other.count === each.count && other.unit === each.unit) === index).sort((a, b) => weeks(a) - weeks(b)).slice(0, 6)
}

const NO_DISCOUNT = /\b(?:no|without(?: a)?|zero|0) (?:discount|reduction|percent)|\bsame price|\bfull price|\bnothing off\b|^\W*(?:none|no|nothing)\W*$/i
function discountIn(text: string, asking: FeatureQuestion | null): number | undefined {
  const percent = PERCENT.exec(withDigits(text))
  if (percent) return Number(percent[1])
  if (NO_DISCOUNT.test(text)) return 0
  const bare = asking === 'discount' ? numbersIn(text) : []
  return bare.length === 1 ? bare[0] : undefined
}

export function readSubscribe(text: string, { asking, catalog }: SaidContext): FeatureSaid {
  const said: FeatureSaid = {}
  const discount = discountIn(text, asking)
  if (discount !== undefined && discount <= MAX_DISCOUNT) said.discount = discount
  const every = everyIn(text)
  if (every.length) said.every = every
  const words = stems(text)
  const wares = catalog.filter((item) => !item.parts)
  const named = wares.filter((item) => stems(item.name).every((word) => words.includes(word)))
  if (named.length && named.length < wares.length) said.itemIds = named.map((item) => item.id)
  return said
}

export function readTrade(text: string, { asking, currency }: SaidContext): FeatureSaid {
  const said: FeatureSaid = {}
  const discount = discountIn(text, asking)
  if (discount !== undefined && discount <= MAX_DISCOUNT) said.discount = discount
  if (/\b(?:minimum|at least|smallest|min\.?)\b/i.test(text)) {
    const money = moneyIn(withDigits(text))
    if (money && sameMoney(money.currency, currency)) said.minOrder = Math.round(money.price)
    else if (money) said.otherMoney = true
    else if (/\bno minimum\b/i.test(text)) said.minOrder = 0
  }
  if (/\bhide (?:the |our |my )?prices\b|\bonly (?:approved |business(?:es)? |trade |wholesale ).{0,30}\b(?:see|order|buy|prices)\b|\bprices? (?:only )?(?:for|to) (?:approved |business(?:es)?|trade )/i.test(text)) said.approvedOnly = true
  else if (/\b(?:show (?:the |our |my )?prices to everyone|everyone (?:can |should )?see)/i.test(text)) said.approvedOnly = false
  return said
}

export const readSaid = (feature: Feature, text: string, context: SaidContext): FeatureSaid =>
  (feature === 'booking' ? readBooking : feature === 'subscribe' ? readSubscribe : readTrade)(text, context)

// ── Making it ────────────────────────────────────────────────────────────────

/** The feature, once nothing is missing. */
export function featureFrom({ feature, said }: Adding): StoreFeatures {
  if (feature === 'subscribe') return { subscribe: { discount: said.discount!, every: said.every ?? USUAL_EVERY.map((each) => ({ ...each })), itemIds: said.itemIds ?? null } }
  if (feature === 'trade') return { trade: { discount: said.discount!, minOrder: said.minOrder ?? 0, approvedOnly: said.approvedOnly ?? false } }
  return {
    booking: {
      what: said.what!, about: said.about ?? '', week: inOrder(said.week!), seats: said.seats!, price: said.price ?? null, minutes: said.minutes ?? null,
      phone: said.phone ?? 'optional', question: said.question ?? USUAL_QUESTION, open: true,
    },
  }
}

const ADDS = /\b(?:add|also|too|as well|plus|another|extra|more|open)\b/i
const DROPS = /\b(?:remove|drop|stop|cancel|no more|not|no|take (?:out|off|away)|without|except|close[ds]?)\b/i
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

/** The week with a change in it: days and times added, taken out, or in place of the ones there were. */
function weekAfter(week: readonly WeekTime[], said: FeatureSaid, text: string): WeekTime[] {
  const out = said.except ?? []
  const [days, times] = [[...new Set(week.map((slot) => slot.day))], [...new Set(week.map((slot) => slot.time))]]
  if (!said.week && !said.days && !said.times) return week.filter((slot) => !out.includes(slot.day))
  const named: WeekTime[] = said.week ?? (said.days ? said.days.flatMap((day) => times.map((time) => ({ day, time }))) : days.flatMap((day) => said.times!.map((time) => ({ day, time }))))
  if (DROPS.test(text) && !ADDS.test(text)) return week.filter((slot) => !out.includes(slot.day) && !(said.days ? said.days.includes(slot.day) : named.some((each) => same(each, slot))))
  return inOrder(ADDS.test(text) ? [...week, ...named] : named).filter((slot) => !out.includes(slot.day))
}

/** The bookings with what was said about them done. Null when it says nothing new. `'empty'`: no time would be left. */
export function changeBooking(setup: BookingSetup, said: FeatureSaid, text: string): BookingSetup | 'empty' | null {
  const next: BookingSetup = { ...setup }
  for (const key of ['what', 'about', 'seats', 'price', 'minutes', 'phone', 'question', 'open'] as const) if (said[key] !== undefined) Object.assign(next, { [key]: said[key] })
  if (said.week || said.days || said.times || said.except) next.week = weekAfter(setup.week, said, text).slice(0, MAX_WEEK)
  return !next.week.length ? 'empty' : same(next, setup) ? null : next
}

export function changeSubscribe(setup: SubscribeSetup, said: FeatureSaid, text: string): SubscribeSetup | null {
  const every = !said.every ? setup.every : ADDS.test(text) ? everyIn([...setup.every, ...said.every].map(({ count: n, unit }) => `every ${n} ${unit}s`).join(', ')) : said.every
  const next = { discount: said.discount ?? setup.discount, every, itemIds: said.itemIds ?? (/\b(?:all|every|everything)\b.{0,12}\b(?:products?|things?|sell)?\b/i.test(text) && !said.every ? null : setup.itemIds) }
  return same(next, setup) ? null : next
}

export function changeTrade(setup: TradeSetup, said: FeatureSaid): TradeSetup | null {
  const next = { discount: said.discount ?? setup.discount, minOrder: said.minOrder ?? setup.minOrder, approvedOnly: said.approvedOnly ?? setup.approvedOnly }
  return same(next, setup) ? null : next
}

/** Whether a message is about the bookings a store takes, without naming them: "add Sundays at 11", "make the phone number required", "the class is $50 now". */
export function aboutBooking(text: string, setup: BookingSetup): boolean {
  if (ABOUT_WORDS.test(text)) return false
  // "Call it a workshop": with an article it is a thing people book, without one the shop's name.
  if (BOOKING.test(text) || PHONE.test(text) || /\bcall (?:it|them) an? \p{Ll}/u.test(text)) return true
  const last = setup.what.split(' ').pop()!
  if (stems(text).includes(stems(last)[0] ?? last)) return true
  const week = readWeek(text)
  return !!(week.week.length || week.days.length || week.except.length) || (SEATS.test(text) && /\b(?:people|guests|students|seats?|spots?|places?|at (?:a|the same) time)\b/i.test(text))
}
