// Subscriptions shoppers hold: whose, or which ones, a request means, and what it asks of them — to look one up, to list some,
// to skip, move, pause or resume one, or what its own page finishes (a cancellation, a payment, another plan). Only the words
// are read here; the subscriptions are looked up in src/composables/useDaVinciBusiness.ts. Each request can be written out in
// full (subscriptionSaid) and is read the same way again. Whoever is named is meant, never the one on the card, and a word that
// is left over is said back or makes it no request of these. Pure — see tests/davinci/business.test.ts.

import { isoDate } from '../../segments/describedDates.ts'
import { MONTHS, SHORT_MONTH, addDays, dayToCome } from './when.ts'
import { COUNTS, isShort, plain, request } from './words.ts'

export type SubscriptionNamed =
  | { by: 'number'; number: string }
  /** As it was said; the app looks for a customer of that name, and else for a product. */
  | { by: 'customer'; name: string }
  /** "It", "her next delivery", "this subscription": the one on the card or the page. */
  | { by: 'shown' }
export type SubscriptionState = 'Active' | 'Paused' | 'Cancelled' | 'On hold' | 'Payment failed'
export interface SubscriptionFilter {
  status?: SubscriptionState
  /** The days it is about, the first and the last included: when they are charged, or when they were paused, cancelled or declined. */
  due?: { from: string; to: string }
  /** "For Unwind", "for Jacob", "on Daybloom": a product, a customer or a store, which the app looks up. */
  of?: string
}
/** What its page finishes, with the form open. */
export type SubscriptionStart = 'cancel' | 'charge' | 'retry' | 'plan' | 'quantity' | 'product' | 'address'

/** The day it moves to, or by how many days or months. */
export interface When { to?: string; by?: number; months?: number }
export type SubscriptionAsk =
  | { job: 'find-subscription'; who: SubscriptionNamed | null }
  | { job: 'list-subscriptions'; filter: SubscriptionFilter; count?: true }
  /** `later`: the words of the day, of one that is put off: it is after the day it is on. `unclear`: words that are not understood; nothing is prepared on a guess. */
  | ({ job: 'change-subscription'; what: 'skip' | 'pause' | 'resume' | 'move'; who: SubscriptionNamed | null; later?: string; unclear?: string } & When)
  /** `unclear`: what was said beside it ("at the end of March", "to 2"): it is not filled in on the page, and said to be so. */
  | { job: 'open-subscription'; start: SubscriptionStart; who: SubscriptionNamed | null; unclear?: string }

export interface SubscriptionRead { ask: SubscriptionAsk; sure: boolean }
type Change = Extract<SubscriptionAsk, { job: 'change-subscription' }>
const JOBS = new Set<string>(['find-subscription', 'list-subscriptions', 'change-subscription', 'open-subscription'])
export const isSubscriptionAsk = (ask: { job: string }): ask is SubscriptionAsk => JOBS.has(ask.job)

// ── Whose ────────────────────────────────────────────────────────────────────

const WORD = "\\p{L}[\\p{L}.-]*(?:'\\p{L}[\\p{L}.-]*(?<!'s))?"
export const NAME = `${WORD}(?: ${WORD}){0,2}`
const ADDRESS = "[^\\s@']+@[^\\s@']+\\.[^\\s@']+"
/** What is never a person. */
const NOBODY = /^(?:the|a|an|my|our|your|his|her|their|its|this|that|these|those|it|them|all|every|each|any|some|next|last|first|second|third|new|another|one|customers?|subscribers?|shoppers?|buyers?|everyone|somebody|someone|who|what|which|subscriptions?|deliver(?:y|ies)|renewals?|orders?|charges?|payments?|plans?|products?|today|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|weeks?|months?|years?|store|shop|trial|maropost|us|we|i|you|me|in|on|at|for|of|to|until|and|or|now|again|welcome|campaigns?|journeys?|tour|step|tours|steps|how|when|why|where|not|don't|back|forward|out|by|later|earlier|sooner|has|is|was)$/i
const IS_NAME = new RegExp(`^(?:${NAME}|${ADDRESS})$`, 'u')
const TITLE = /^(?:mr|mrs|ms|miss|mx|dr|prof)\.? (?=\S)/i
/** "Our customer Jacob", "Mr Turner". */
const CUSTOMER = '(?:(?:(?:the|our|my|this|that) )?(?:customer|subscriber|shopper|client|buyer) )?(?:(?:mr|mrs|ms|miss|mx|dr|prof)\\.? )?'
export function nameIn(words: string): string | null {
  const said = words.trim().replace(new RegExp(`^${CUSTOMER}`, 'i'), '').replace(TITLE, '')
  return IS_NAME.test(said) && !said.split(' ').some((word) => NOBODY.test(word)) ? said : null
}

const ORDINAL = '(?:(?:next|coming|upcoming|following) )?'
const THING = '(?:subscription(?: (?:deliver(?:y|ies)|payments?|renewals?|charges?))?|deliver(?:y|ies)|shipments?|orders?|box(?:es)?|charges?|renewals?|payments?|refills?|ones?)'
const AFTER_THING = '(?: (?:date|day)(?: (?:of|for) )?)?'
const NUMBER = /^(?:(?:the |this )?(?:subscription|next (?:delivery|charge|payment|renewal|order)|delivery|charge|payment|renewal|deliveries)(?: date)?(?: (?:of|for|on))?(?: subscription)? )?(?:number )?#?(s-\d{3,})(?:'s(?: next)?(?: (?:subscription|delivery|charge|payment|renewal|order))?)?(?: subscription)?\b/i
/** The apostrophe is often left out: "emmas next delivery". The app looks for both. */
const POSSESSIVE = new RegExp(`^(?:the )?${CUSTOMER}(${ADDRESS}|${NAME})(?:'s|(?<=s)'?) (?:${ORDINAL}|current )(${THING})${AFTER_THING}(?= |$)`, 'iu')
const PREPOSED = new RegExp(`^(?:(?:the|a|an|that|this) )?${ORDINAL}(${THING}|deliver(?:y|ies) date|charge date)(?: date)? (?:for|of|from|by|with|that) (${CUSTOMER})(${ADDRESS}|${NAME})`, 'iu')
/** "The subscription Jacob has". */
const HELD_BY = new RegExp(`^the (${THING}) (${NAME}) (?:has|holds|bought|is on)(?= |$)`, 'iu')
const THEIRS = new RegExp(`^(?:(?:his|her|their|this|that|the) ${ORDINAL}(${THING})${AFTER_THING}|(?:it|this(?: one)?|that(?: one)?))(?= |$)`, 'i')
const ANY_ONE = new RegExp(`^(?:a|an|one|some|another) (?:customer's )?${ORDINAL}(${THING})(?= |$)`, 'i')
/** After "the subscription": something else is named by it ("the subscription campaign"), or somebody who was not understood. */
const NAMES_ANOTHER = /^(?:for|of|from|by|that|which|who|with|belonging)\b|^(?:plan|page|settings?|template|box design)\b/i

interface Named { who: SubscriptionNamed | null; thing: string; rest: string }
/** Whom the words start with, and what is left of them. */
function whoseIn(words: string): Named | null {
  const t = words.trim()
  const cut = (found: string) => t.slice(found.length).trim()
  const number = NUMBER.exec(t)
  if (number) return { who: { by: 'number', number: number[1]!.toUpperCase() }, thing: 'subscription', rest: cut(number[0]) }
  // The longest name that is one: "for Emma Collins this month" names no "Emma Collins this".
  const pre = PREPOSED.exec(t)
  if (pre) {
    const start = pre[0].length - pre[3]!.length
    for (let said = pre[3]!.split(' '); said.length; said = said.slice(0, -1)) {
      const name = nameIn(said.join(' ').replace(/'s$/i, ''))
      if (name) return { who: { by: 'customer', name }, thing: pre[1]!.toLowerCase(), rest: t.slice(start + said.join(' ').length).trim() }
    }
  }
  const held = HELD_BY.exec(t)
  const holder = held && nameIn(held[2]!)
  if (held && holder) return { who: { by: 'customer', name: holder }, thing: held[1]!.toLowerCase(), rest: cut(held[0]) }
  const whose = POSSESSIVE.exec(t)
  const name = whose && nameIn(whose[1]!)
  if (whose && name) return { who: { by: 'customer', name }, thing: whose[2]!.toLowerCase(), rest: cut(whose[0]) }
  const any = ANY_ONE.exec(t)
  if (any) return { who: null, thing: any[1]!.toLowerCase(), rest: cut(any[0]) }
  const theirs = THEIRS.exec(t)
  if (!theirs || NAMES_ANOTHER.test(cut(theirs[0]))) return null
  return { who: { by: 'shown' }, thing: (theirs[1] ?? '').toLowerCase(), rest: cut(theirs[0]) }
}
const isSubscription = (thing: string): boolean => /subscription|renewal|refill/.test(thing)

// ── When ─────────────────────────────────────────────────────────────────────

const BY = new RegExp(`^(?:by )?(\\d+|${Object.keys(COUNTS).join('|')}|another|one more)(?: more)? (day|week|month)s?(?: (later|earlier|back|sooner|forward|more))?$`, 'i')
const ENDS_A_DATE = new RegExp(`(?:${SHORT_MONTH}|20\\d\\d)$`, 'i')
/** "January 20", "next Friday", "2027-01-20": one day to come, and nothing beside it. */
export function dayIn(words: string, now: Date): string | null {
  const t = words.trim().replace(/^from .+ to (?=\S)/i, '').replace(/^(?:to|on|until|till|for) /i, '')
  const day = t && isShort(t, 5) ? dayToCome(t, now) : null
  // "January 20 or later" is more than a day.
  return day && (ENDS_A_DATE.test(t) || dayToCome(t.replace(/\s*\S+$/, '') || '-', now) !== day) ? day : null
}
/** "By two weeks", "a week later", "to January 20". */
function whenIn(words: string, now: Date): When | null {
  const by = BY.exec(words.trim())
  if (by) {
    const n = (COUNTS[by[1]!.toLowerCase()] ?? (/^(?:another|one more)$/i.test(by[1]!) ? 1 : Number(by[1]))) * (/earlier|sooner|forward/i.test(by[3] ?? '') ? -1 : 1)
    // A month is the plan's own month, and not 30 days.
    return /month/i.test(by[2]!) ? { months: n } : { by: n * (/week/i.test(by[2]!) ? 7 : 1) }
  }
  const to = dayIn(words, now)
  return to ? { to } : null
}
/** "Bring it forward by a week." */
const sooner = (when: When | null): When | null => when && { ...when, ...(when.by === undefined ? {} : { by: -Math.abs(when.by) }), ...(when.months === undefined ? {} : { months: -Math.abs(when.months) }) }
/** A day so many days or months after another. A month ends with its last day: January 31 and a month is February 28. */
export function shifted(iso: string, { by = 0, months = 0 }: When): string {
  const [year = 1970, month = 1, day = 1] = iso.split('-').map(Number)
  const last = new Date(year, month - 1 + months + 1, 0).getDate()
  return isoDate(new Date(year, month - 1 + months, Math.min(day, months ? last : day) + by))
}

// ── What to do with it ───────────────────────────────────────────────────────

/** "Emma wants to skip her next delivery": the request in it. */
const WANTS = new RegExp(`^${CUSTOMER}(${NAME}) (?:wants|would like|asked|asks|needs|wishes)(?: (?:us|me))? to (skip|pause|resume|restart|cancel|end|stop|move|postpone|delay) (?:his|her|their|the|a) (.+)$`, 'iu')
const SKIPS = /^(?:skip|leave out|miss)\s+(.+)$/i
const PAUSES = /^(?:pause|suspend|halt|freeze)\s+(.+)$/i
const HOLDS = /^put\s+(.+?)\s+on (?:hold|pause)\b(.*)$/i
const RESUMES = /^(?:resume|restart|un-?pause|re-?activate|continue|re-?start)\s+(.+)$/i
const STARTS_AGAIN = /^(?:start|take|turn|switch)\s+(.+?)\s+(?:again|off hold|back on)$/i
const MOVES = /^(move|reschedule|re-?schedule|change|shift|push(?: back| out)?|delay|postpone|bring(?: forward)?|set|put off|defer)\s+(.+)$/i

function changeIn(t: string, now: Date): SubscriptionRead | null {
  const plainChange = (what: 'skip' | 'pause' | 'resume', target: string, beside = ''): SubscriptionRead | null => {
    // "Emma's next two deliveries": one is skipped at a time.
    const several = what === 'skip' ? /\bnext (two|three|four|five|six|\d+) (?=deliver|order|box|shipment|charge)/i.exec(target) : null
    const found = whoseIn(several ? target.replace(several[0], 'next ') : target)
    if (!found) {
      // "Pause Olivia": when there is a subscriber of that name.
      const name = beside.trim() ? null : nameIn(target)
      return name ? { ask: { job: 'change-subscription', what, who: { by: 'customer', name } }, sure: false } : null
    }
    const isShown = found.who?.by === 'shown'
    // "Skip it", "pause it" and "skip the one" can be said of anything.
    if (isShown && !found.thing) return null
    if (what !== 'skip' && !isSubscription(found.thing) && !/deliver/.test(found.thing)) return null
    if (what === 'skip' && isShown && /^ones?$/.test(found.thing)) return null
    const unclear = [several?.[1], found.rest, beside].map((words) => (words ?? '').trim()).filter(Boolean).join(' ')
    return { ask: { job: 'change-subscription', what, who: found.who, ...(unclear ? { unclear } : {}) }, sure: true }
  }
  const hold = HOLDS.exec(t)
  if (hold) return plainChange('pause', hold[1]!, hold[2])
  const again = STARTS_AGAIN.exec(t)
  if (again) return plainChange('resume', again[1]!)
  for (const [pattern, what] of [[SKIPS, 'skip'], [PAUSES, 'pause'], [RESUMES, 'resume']] as const) {
    const target = pattern.exec(t)?.[1]
    if (target) return plainChange(what, target)
  }
  const [, verb = '', moved] = MOVES.exec(t) ?? []
  if (!moved) return null
  const found = whoseIn(moved)
  if (!found || !/deliver|charge|renewal|shipment|box|subscription/.test(found.thing) || (found.who?.by === 'shown' && !found.thing)) return null
  const said = found.rest.replace(/^(?:date|day)\b ?/i, '').replace(/^(?:back|out|forward|later|earlier) (?=\S)/i, '').trim()
  const when = said ? whenIn(said.replace(/^forward (?=by\b)/i, ''), now) : null
  // "Change the subscription" is no day, and neither is "change the delivery address". With a day it is one.
  if (/^(?:change|set)\b/i.test(verb) && !when && !/\b(?:date|day)\b/i.test(moved)) return null
  const isForward = /^bring\b/i.test(verb) || /\bforward\b/i.test(found.rest)
  const isLater = /^(?:push|delay|postpone|put off|defer)/i.test(verb) && !!when?.to && !isForward
  return {
    ask: {
      job: 'change-subscription', what: 'move', who: found.who, ...(isForward ? sooner(when) : when), ...(isLater ? { later: said } : {}), ...(said && !when ? { unclear: said.replace(/^to /i, '') } : {}),
    }, sure: true,
  }
}

const OF = '(?:of|for|on|in|from)'
/** Said beside it, and nothing that would be filled in: "now", "for good". */
const BESIDE_IT = /^(?:now|today|again|at once|immediately|right away|for good|for ever|forever|completely|entirely|for (?:him|her|them)|please|instead)$/i
/** What only its page does. Each needs the word "subscription", a number, or somebody's plan or renewal. */
function openIn(t: string): SubscriptionRead | null {
  const open = (start: SubscriptionStart, target: string, needs: RegExp, beside = ''): SubscriptionRead | null => {
    const found = whoseIn(target)
    if (!found || (found.who?.by !== 'number' && !needs.test(found.thing)) || (found.who?.by === 'shown' && !found.thing)) return null
    const unclear = [found.rest, beside].map((words) => words.trim()).filter((words) => words && !BESIDE_IT.test(words)).join(' ')
    return { ask: { job: 'open-subscription', start, who: found.who, ...(unclear ? { unclear } : {}) }, sure: true }
  }
  const theirs = (start: SubscriptionStart, said: string | undefined, beside = '', sure = true): SubscriptionRead | null => {
    const name = said ? nameIn(said) : null
    return name ? { ask: { job: 'open-subscription', start, who: { by: 'customer', name }, ...(beside.trim() ? { unclear: beside.trim() } : {}) }, sure } : null
  }
  let m: RegExpExecArray | null
  if ((m = /^(?:cancel|end|stop|terminate)\s+(.+)$/i.exec(t))) return open('cancel', m[1]!, /subscription/)
  if ((m = /^(?:re-?try|try)\s+(.+?)(?: again)?$/i.exec(t))) return open('retry', m[1]!, /payment|charge|renewal|subscription/) ?? theirs('retry', new RegExp(`^(${NAME})'s(?: one)?$`, 'iu').exec(m[1]!)?.[1], '', false)
  if ((m = /^(?:charge|bill|renew)\s+(.+)$/i.exec(t))) return open('charge', m[1]!, /subscription|renewal/)
  // "Change Emma's plan to monthly", "put Olivia on the monthly plan".
  if ((m = new RegExp(`^(?:change|switch|upgrade|downgrade) ${CUSTOMER}(${NAME})(?:'s|(?<=s)'?) (?:subscription )?plan( to .+)?$`, 'iu').exec(t))) return theirs('plan', m[1], m[2])
  if ((m = new RegExp(`^(?:put|move|switch) ${CUSTOMER}(${NAME}) (?:on|to|onto) ((?:the|a|an) .+? (?:plan|supply))$`, 'iu').exec(t))) return theirs('plan', m[1], m[2])
  if ((m = new RegExp(`^(?:change|switch) the plan ${OF} (.+)$`, 'i').exec(t))) return open('plan', m[1]!, /subscription/)
  if ((m = new RegExp(`^(?:change|swap|replace|update|set|edit)\\s+(?:the |a )?(quantity|address|delivery address|shipping address|product|item)s? ${OF} (.+)$`, 'i').exec(t))) {
    return open(/address/i.test(m[1]!) ? 'address' : /quantity/i.test(m[1]!) ? 'quantity' : 'product', m[2]!, /subscription/)
  }
  return null
}

// ── Looking one up ───────────────────────────────────────────────────────────

const NEXT = '(?:deliver(?:y|ies)|charge|renewal|payment|box|refill)'
const LOOKS: RegExp[] = [
  /^(?:show|open|find|see|view|get|look up|pull up|check)(?: me| us)?\s+(.+)$/i, /^(?:what(?:'s| is)|tell me about|how is|how's)\s+(.+)$/i,
]
function lookIn(t: string): SubscriptionRead | null {
  const bare = /^#?(s-\d{3,})$/i.exec(t)?.[1]
  if (bare) return { ask: { job: 'find-subscription', who: { by: 'number', number: bare.toUpperCase() } }, sure: true }
  const who = `${CUSTOMER}(${NAME})`
  const own = "(?:'s|(?<=s)'?)"
  const next = [
    `^(?:when(?:'s| is)|what(?:'s| is)) ${who}${own} next (?:subscription )?${NEXT}(?: date)?$`, `^when (?:does|will) ${who} (?:renew|get charged|be charged)(?: next| again)?$`, `^when is ${who} (?:charged|billed|renewed)(?: next| again)?$`,
    `^(?:does|do|has) ${who} (?:have|got|hold|has) (?:a|any|an active) subscriptions?$`, `^(?:is|was) ${who}${own} subscription (?:paused|active|running|cancelled|canceled|on hold|still .+)$`, `^why (?:did|has|was|is) ${who}${own} (?:renewal|subscription|subscription payment)\\b.*$`,
  ].map((pattern) => new RegExp(pattern, 'iu').exec(t)?.[1]).find(Boolean)
  const name = next ? nameIn(next) : null
  if (name) return { ask: { job: 'find-subscription', who: { by: 'customer', name } }, sure: true }
  for (const pattern of LOOKS) {
    const target = pattern.exec(t)?.[1]
    const named = target ? whoseIn(target) : null
    if (named?.who && !named.rest && (named.who.by === 'number' || /^subscription/.test(named.thing)) && !(named.who.by === 'shown' && !named.thing)) return { ask: { job: 'find-subscription', who: named.who }, sure: true }
  }
  return null
}

// ── Some of them ─────────────────────────────────────────────────────────────

const STATES: Array<[RegExp, SubscriptionState]> = [
  [/\b(?:payments? (?:that )?failed|failed|declined|not gone through|did(?:n't| not) go through)\b/i, 'Payment failed'], [/\b(?:on hold|held)\b/i, 'On hold'], [/\bpaused\b/i, 'Paused'],
  [/\b(?:cancell?ed|ended|stopped)\b/i, 'Cancelled'], [/\b(?:active|running|live)\b/i, 'Active'],
]
const MANY = /\b(?:subscriptions?(?: (?:payments|deliveries|renewals|orders))?|renewals|subscribers (?=.*\b(?:on hold|paused)\b))\b/i
const LISTS = /^(?:(how many)|which|what|any|show(?: me)?|list|see|view|give me|get(?: me)?|find|are there(?: any)?|is there(?: a| any)?|do (?:we|i) have(?: any| a)?)\s+(.+)$/i
const TIME = /\b(?:(?:in|during|for|on|over|since) )?((?:this|the next|next|the last|last|the past|past) (?:week|month)|today|yesterday|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)\b/i
const FILLER = /\b(?:the|all|our|my|are|is|were|was|have|has|had|do|did|we|i|there|that|which|who|their|its?|be|will|get|got|been|right|now|currently|at|moment|me|us|a|any|of|with|due|renew(?:s|ed|ing)?|charged?|coming up|going out|go out|goes out|subscription|status)\b/gi
/** `past`: what has happened ("cancelled in November"), and not what is to come. */
function duringIn(words: string, now: Date, past: boolean): { from: string; to: string } | null {
  const t = words.toLowerCase().replace(/^the /, '').replace(/^past /, 'last ')
  const days = (from: Date, to: Date) => ({ from: isoDate(from), to: isoDate(to) })
  const monday = addDays(now, (8 - now.getDay()) % 7 || 7)
  const month = (add: number) => days(new Date(now.getFullYear(), now.getMonth() + add, 1), new Date(now.getFullYear(), now.getMonth() + add + 1, 0))
  if (t === 'today') return days(now, now)
  if (t === 'yesterday') return days(addDays(now, -1), addDays(now, -1))
  if (t === 'this week') return days(addDays(monday, -7), addDays(monday, -1))
  if (t === 'last week') return days(addDays(monday, -14), addDays(monday, -8))
  if (t === 'next week') return days(monday, addDays(monday, 6))
  if (/ month$/.test(t)) return month(t === 'next month' ? 1 : t === 'last month' ? -1 : 0)
  const at = new RegExp(`^${SHORT_MONTH}$`).test(t) ? MONTHS.indexOf(t.slice(0, 3)) : -1
  return at < 0 ? null : month(((at - now.getMonth() + 12) % 12) - (past && at !== now.getMonth() ? 12 : 0))
}
function listIn(t: string, now: Date): SubscriptionRead | null {
  const who = /^who (renews?|cancell?ed|paused|is (?:paused|on hold))\b\s*(.*)$/i.exec(t)
  // "Who cancelled an order" is about something else.
  if (who && !(/^renew/i.test(who[1]!) || /^is/i.test(who[1]!) || /subscription/i.test(who[2]!))) return null
  const deliveries = /^(?:which|what|how many) deliveries (?:go|are going|ship|are due|are)(?: out)?\b\s*(.*)$/i.exec(t)
  const [, many, said] = who || deliveries ? [t, undefined, t] : LISTS.exec(t) ?? []
  if (!said || (!who && !deliveries && !MANY.test(said))) return null
  let left = said
  const filter: SubscriptionFilter = {}
  const state = STATES.find(([pattern]) => pattern.test(left))
  if (state) { filter.status = state[1]; left = left.replace(state[0], ' ') }
  const during = TIME.exec(left)
  const due = during ? duringIn(during[1]!, now, !!state && state[1] !== 'Active') : null
  if (during && due) { filter.due = due; left = left.replace(during[0], ' ') }
  left = left.replace(/^who\b/i, ' ').replace(/\bdeliveries\b|\bsubscribers\b/i, ' ').replace(MANY, ' ')
  // "Subscriptions for Unwind", "for Jacob", "on Daybloom".
  const of = /\b(?:for|to|on|of|with|from|at) (?:(?:the|our|a|an|my) )?((?=[^ ]*[\p{L}\d])[\p{L}\d][\p{L}\d+&'. -]*)$/iu.exec(left.trim())?.[1]?.trim()
  if (of && !of.split(' ').some((word) => /^(?:the|our|a|an|my|which|that|who)$/i.test(word)) && !/^(?:time|date|now|average)$/i.test(of)) {
    filter.of = of.replace(new RegExp(`^${CUSTOMER}`, 'i'), '')
    left = left.trim().slice(0, -of.length).replace(/\b(?:for|to|on|of|with|from|at)(?: (?:the|our|a|an|my))?\s*$/i, ' ')
  }
  if (/[\p{L}\d]/u.test(left.replace(FILLER, ' ').replace(/\b(?:out|ship)\b/gi, ' '))) return null
  if (!Object.keys(filter).length && !many) return null
  return { ask: { job: 'list-subscriptions', filter, ...(many ? { count: true as const } : {}) }, sure: !deliveries }
}

/** Of a campaign, a journey, an order or something else that can have "subscription" or "delivery" in its name. */
const OF_ANOTHER_KIND = /\b(?:campaigns?|journeys?|automations?|newsletters?|e-?mails?|coupons?|tickets?|tours?|widgets?|charts?|segments?)\b|\border (?:number |no\.? )?#?(?:[a-z]{2,5}-)?\d{3,}\b/i
/** A request about subscriptions, or null. */
export function subscriptionAsked(text: string, now: Date): SubscriptionRead | null {
  // A product can come in quotes, which the app puts around the names it knows.
  let t = request(text).replace(/[“”"]/g, '')
  // The merchant's own: that is the plan they pay Maropost for.
  if (!t || OF_ANOTHER_KIND.test(t) || /^(?:how (?:do|can|does|to|should)|why (?:do|should)|create|make|build|write|draft|take me|go to|where)\b/i.test(t) || /\bmy (?:own )?(?:next )?(?:subscription|plan|delivery|trial|renewal)\b/i.test(t)) return null
  // "Today" at the end of a request is when to do it, unless it is the day that is asked about.
  if (/\btoday[\s.?!]*$/i.test(text) && !/\btoday$/i.test(t) && (/\bto$/i.test(t) || LISTS.test(t) || /^who\b/i.test(t))) t = `${t} today`
  const wants = WANTS.exec(t)
  if (wants && nameIn(wants[1]!)) t = `${wants[2]} ${wants[1]}'s ${wants[3]}`
  return openIn(t) ?? changeIn(t, now) ?? lookIn(t) ?? listIn(t, now)
}

// ── Written out ──────────────────────────────────────────────────────────────

const capital = (words: string) => words[0]!.toUpperCase() + words.slice(1)
const whenSaid = ({ to, by, months }: When): string => {
  const n = months ?? by
  return to ? ` to ${to}` : n === undefined ? '' : ` ${n < 0 ? 'forward ' : ''}by ${Math.abs(n)} ${months === undefined ? 'days' : 'months'}`
}
/** A request in full, with what was not understood in it: an answer to a question loses nothing. */
export function subscriptionSaid(ask: Exclude<SubscriptionAsk, { job: 'list-subscriptions' }>, number: string | null = ask.who?.by === 'number' ? ask.who.number : null): string {
  const name = ask.who?.by === 'customer' ? ask.who.name : ''
  const it = number ? `subscription ${number}` : name ? `the subscription of ${name}` : 'a subscription'
  if (ask.job === 'find-subscription') return `Show ${it}`
  const beside = ask.unclear ? ` ${ask.unclear}` : ''
  if (ask.job === 'open-subscription') {
    return { cancel: `Cancel ${it}`, charge: `Charge ${it}`, retry: `Retry the payment of ${it}`, plan: `Change the plan of ${it}`, quantity: `Change the quantity of ${it}`, product: `Swap the product of ${it}`, address: `Change the address of ${it}` }[ask.start] + beside
  }
  const next = number ? `the next delivery of ${it}` : name ? `the next delivery of ${name}` : 'a delivery'
  if (ask.what === 'move') return ask.later ? `Postpone ${next} to ${ask.later.replace(/^(?:to|until|till) /i, '')}` : `Move ${next}${whenSaid(ask)}${ask.to || ask.by !== undefined || ask.months !== undefined ? '' : beside}`
  return (ask.what === 'skip' ? `Skip ${next}` : `${capital(ask.what)} ${it}`) + beside
}

// ── What is said next ────────────────────────────────────────────────────────

const NTH: Record<string, number> = { first: 0, '1st': 0, second: 1, '2nd': 1, third: 2, '3rd': 2, fourth: 3, '4th': 3, last: -1 }
/** "The second one", "2": which of those that were listed. */
export function placeIn(answer: string, of: readonly string[]): string | undefined {
  const word = /^(?:the )?(first|second|third|fourth|last|1st|2nd|3rd|4th)(?: one)?$/i.exec(answer)?.[1]?.toLowerCase()
  const nth = word ? NTH[word]! : /^(?:number |no\.? ?|#)?[1-9]$/i.test(answer) ? Number(answer.replace(/\D/g, '')) - 1 : null
  return nth === null ? undefined : of[nth < 0 ? of.length - 1 : nth]
}
/** The answer to "Whose subscription?" or "To which day?". `of`: the numbers that were listed. */
export function subscriptionAnswered(ask: SubscriptionAsk, slot: string, answer: string, now: Date, of: readonly string[] = []): SubscriptionAsk | null {
  if (ask.job === 'list-subscriptions') return null
  const t = request(answer)
  if (slot === 'date') {
    if (ask.job !== 'change-subscription' || ask.what !== 'move' || !isShort(t, 7)) return null
    const when = whenIn(t.replace(/^(?:(?:make it|move it|on|to|let's say|say) )+/i, ''), now)
    if (!when) return null
    const { unclear: _unclear, to: _to, by: _by, months: _months, later: _later, ...rest } = ask
    return { ...rest, ...when }
  }
  if (slot !== 'subscription' || !isShort(t, 6)) return null
  const picked = placeIn(t, of)
  if (picked) return { ...ask, who: { by: 'number', number: picked } }
  const number = /^(?:subscription )?#?(s-\d{3,})$/i.exec(t)?.[1] ?? of.find((entry) => entry.replace(/\D/g, '') === t)
  if (number) return { ...ask, who: { by: 'number', number: number.toUpperCase() } }
  const said = t.replace(/^(?:(?:it's|its|it is|that's|that is|the one|i mean) )*(?:(?:for|of|from|by) )?/i, '').replace(/'s(?: (?:subscription|one))?$/i, '').replace(/ one$/i, '')
  // A product tells them apart as well: "Daily Greens", "Collagen+". The app looks for a customer first.
  const name = nameIn(said) ?? (/^[\p{L}\d][\p{L}\d+&' -]*$/u.test(said) && !said.split(' ').some((word) => NOBODY.test(word)) ? said : null)
  return name ? { ...ask, who: { by: 'customer', name } } : null
}

const ABOUT = /\bsubscription (S-\d+)(?: to (\d{4}-\d\d-\d\d))?$/
export const isSubscriptionAbout = (about: string): boolean => ABOUT.test(about) && !/^(?:Assign|Close) /.test(about)
const THE_ONE = '(?:it|this|that|(?:his|her|their|the) subscription)'
const DOES: Array<[RegExp, Exclude<SubscriptionAsk, { job: 'list-subscriptions' }>]> = [
  [/^(?:skip|leave out)(?: (?:it|this|that|(?:his|her|their|the)(?: (?:next|coming))? (?:one|delivery|charge|order)))?$/i, { job: 'change-subscription', what: 'skip', who: null }],
  [new RegExp(`^(?:pause|suspend) (?:${THE_ONE}|(?:his|her|their) deliveries|him|her|them)$|^put (?:it|this|that) on hold$`, 'i'), { job: 'change-subscription', what: 'pause', who: null }],
  [new RegExp(`^(?:resume|restart|un-?pause|re-?activate) ${THE_ONE}$`, 'i'), { job: 'change-subscription', what: 'resume', who: null }],
  [new RegExp(`^(?:cancel|end) ${THE_ONE}(?: for good)?$`, 'i'), { job: 'open-subscription', start: 'cancel', who: null }],
  [/^(?:re-?try|try) (?:it|that|(?:his|her|their|the) (?:payment|renewal|charge))(?: again)?$/i, { job: 'open-subscription', start: 'retry', who: null }],
  [/^charge (?:it|him|her|them)(?: now)?$/i, { job: 'open-subscription', start: 'charge', who: null }],
  [/^(?:change|update|edit) (?:his|her|their|the|its) (?:delivery |shipping )?address$/i, { job: 'open-subscription', start: 'address', who: null }],
  [/^(?:change|update|edit) (?:his|her|their|the|its) quantity(?: to \d+)?$/i, { job: 'open-subscription', start: 'quantity', who: null }],
  [/^(?:change|swap|replace) (?:his|her|their|the|its) product$/i, { job: 'open-subscription', start: 'product', who: null }],
  [/^(?:change|switch) (?:his|her|their|the|its) plan(?: to .+)?$/i, { job: 'open-subscription', start: 'plan', who: null }],
]
/** "Pause it instead", "make it January 20", "no, Jacob's": after an answer about the subscription that `about` names. Null when it is about something else. */
export function subscriptionFollowOn(text: string, about: string, now: Date): string | null {
  const [, number, moved] = ABOUT.exec(about) ?? []
  if (!number) return null
  const lead = /^(?:(?:no|also|then|and|actually|rather|ok|okay|sorry|wait)[ ,]+)+/i
  const whole = plain(text).replace(/[\s.?!]+$/, '')
  const t = request(text).replace(lead, '').replace(/ instead$/i, '')
  const does = DOES.find(([pattern]) => pattern.test(t))
  // "Change her plan to monthly": the page is where it is chosen, and what was said is said back.
  const beside = does && does[1].job === 'open-subscription' ? / (to .+)$/i.exec(t)?.[1] : undefined
  if (does) return subscriptionSaid(beside ? { ...does[1], unclear: beside } as typeof does[1] : does[1], number)
  // "No, Jacob's", "what about Olivia?", "the same for Olivia": the same of somebody else.
  const other = /^(?:(?:and )?(?:what|how) about|(?:the )?same(?: thing)? for|(?:and )?for|(?:no|not that one|sorry|i mean|i meant|rather)[ ,]+(?:for )?)\s*(.+?)(?:'s?)?(?: instead)?$/i.exec(whole)?.[1]
  const name = other ? nameIn(other) : null
  const before = subscriptionAsked(about, now)?.ask
  if (name && before && 'who' in before && !dayIn(other!, now)) return subscriptionSaid({ ...before, who: { by: 'customer', name } })
  const moves = /^(move|push|delay|postpone|reschedule|shift|bring|change|make)(?: back| out| forward)? (?:it|that|this|(?:his|her|their|the)(?: next)? (?:delivery|one|charge|date))\b\s*(.*)$/i.exec(t)
  const said = (moves ? moves[2]! : /^Move the next delivery/.test(about) ? t.replace(/^(?:rather|to|on)\s+/i, '') : null)?.replace(/^(?:back|out|forward) ?/i, '').trim()
  if (said === undefined) return null
  const when = /\bforward\b|^bring\b/i.test(t) ? sooner(whenIn(said, now)) : whenIn(said, now)
  // "Move the next delivery of Jacob", "change it to two bottles": not of this one, or no day. It is read on its own.
  if (!when && (said || !moves || /^(?:change|make)$/i.test(moves[1]!))) return null
  // "A week later" is after the day on the card.
  const to = when && !when.to && moved ? shifted(moved, when) : undefined
  return subscriptionSaid({ job: 'change-subscription', what: 'move', who: { by: 'number', number }, ...(to ? { to } : when) } as Change)
}
