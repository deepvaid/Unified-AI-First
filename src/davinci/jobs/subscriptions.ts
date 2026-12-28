// Subscriptions shoppers hold: whose, or which ones, a request means, and what it asks of them — to look one up, to list some,
// to skip, move, pause or resume one, or what its own page finishes (a cancellation, a payment, another plan). Only the words
// are read here; the subscriptions are looked up in src/composables/useDaVinciSubscriptions.ts. Each request can be written out
// in full (subscriptionSaid) and is read the same way again. Pure — see tests/davinci/business.test.ts.

import { isoDate } from '../../segments/describedDates.ts'
import { MONTHS, SHORT_MONTH, addDays, dayToCome } from './when.ts'
import { COUNTS, isShort, request } from './words.ts'

export type SubscriptionNamed =
  | { by: 'number'; number: string }
  | { by: 'customer'; name: string }
  /** "It", "her next delivery", "this subscription": the one on the card or the page. */
  | { by: 'shown' }
export type SubscriptionState = 'Active' | 'Paused' | 'Cancelled' | 'On hold' | 'Payment failed'
export interface SubscriptionFilter {
  status?: SubscriptionState
  /** Charged on one of these days, the first and the last included. */
  due?: { from: string; to: string }
  product?: string
}
/** What its page finishes, with the form open. */
export type SubscriptionStart = 'cancel' | 'charge' | 'retry' | 'plan' | 'quantity' | 'product' | 'address'

export type SubscriptionAsk =
  | { job: 'find-subscription'; who: SubscriptionNamed | null }
  | { job: 'list-subscriptions'; filter: SubscriptionFilter; count?: true }
  /** `to`: the day it moves to, or `by` how many days. `unclear`: words beside it that are not understood; nothing is prepared on a guess. */
  | { job: 'change-subscription'; what: 'skip' | 'pause' | 'resume' | 'move'; who: SubscriptionNamed | null; to?: string; by?: number; unclear?: string }
  | { job: 'open-subscription'; start: SubscriptionStart; who: SubscriptionNamed | null }

export interface SubscriptionRead { ask: SubscriptionAsk; sure: boolean }
const JOBS = new Set<string>(['find-subscription', 'list-subscriptions', 'change-subscription', 'open-subscription'])
export const isSubscriptionAsk = (ask: { job: string }): ask is SubscriptionAsk => JOBS.has(ask.job)

// ── Whose ────────────────────────────────────────────────────────────────────

const WORD = "\\p{L}[\\p{L}.-]*(?:'\\p{L}[\\p{L}.-]*(?<!'s))?"
export const NAME = `${WORD}(?: ${WORD}){0,2}`
/** What is never a person. */
const NOBODY = /^(?:the|a|an|my|our|your|his|her|their|its|this|that|these|those|it|them|all|every|each|any|some|next|last|first|new|another|one|customers?|subscribers?|shoppers?|buyers?|everyone|somebody|someone|who|what|which|subscriptions?|deliver(?:y|ies)|renewals?|orders?|charges?|payments?|plans?|products?|today|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day|week|month|year|store|shop|trial|maropost|us|we|i|you|me|in|on|at|for|of|to|until|and|or|now|again|welcome|campaign|journey)$/i
const IS_NAME = new RegExp(`^(?:${NAME}|[^\\s@]+@[^\\s@]+\\.[^\\s@]+)$`, 'u')
export function nameIn(words: string): string | null {
  const said = words.trim().replace(/^customer (?=\S)/i, '')
  return IS_NAME.test(said) && !said.split(' ').some((word) => NOBODY.test(word)) ? said : null
}

const ORDINAL = '(?:(?:next|coming|upcoming|following) )?'
const THING = '(?:subscription(?: (?:deliver(?:y|ies)|payments?|renewals?|charges?))?|deliver(?:y|ies)|shipments?|orders?|box(?:es)?|charges?|renewals?|payments?|refills?|ones?)'
const DATE_OF = '(?:date|day)(?: (?:of|for) )?'
const AFTER_THING = `(?: ${DATE_OF})?`
const NUMBER = /^(?:(?:the |this )?(?:subscription|next (?:delivery|charge|payment|renewal|order)|delivery|charge|payment|renewal|deliveries)(?: date)?(?: (?:of|for|on))?(?: subscription)? )?(?:number )?#?(s-\d{3,})(?:'s(?: next)?(?: (?:subscription|delivery|charge|payment|renewal|order))?)?(?: subscription)?\b/i
const POSSESSIVE = new RegExp(`^(?:the )?(${NAME})(?:'s|(?<=s)') (?:${ORDINAL}|current )(${THING})${AFTER_THING}(?= |$)`, 'iu')
const PREPOSED = new RegExp(`^(?:(?:the|a|an|that|this) )?${ORDINAL}(${THING}|deliver(?:y|ies) date|charge date)(?: date)? (?:for|of|from|by|with|that) (${NAME}|[^\\s@]+@[^\\s@]+\\.[^\\s@]+)`, 'iu')
const THEIRS = new RegExp(`^(?:(?:his|her|their|this|that|the) ${ORDINAL}(${THING})${AFTER_THING}|(?:it|this(?: one)?|that(?: one)?))(?= |$)`, 'i')
const ANY_ONE = new RegExp(`^(?:a|an|one|some|another) (?:customer's )?${ORDINAL}(${THING})(?= |$)`, 'i')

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
    for (let said = pre[2]!.split(' '); said.length; said = said.slice(0, -1)) {
      const name = nameIn(said.join(' ').replace(/'s$/i, ''))
      if (name) return { who: { by: 'customer', name }, thing: pre[1]!.toLowerCase(), rest: t.slice(pre[0].length - pre[2]!.length + said.join(' ').length).trim() }
    }
  }
  const whose = POSSESSIVE.exec(t)
  const name = whose && nameIn(whose[1]!)
  if (whose && name) return { who: { by: 'customer', name }, thing: whose[2]!.toLowerCase(), rest: cut(whose[0]) }
  const any = ANY_ONE.exec(t)
  if (any) return { who: null, thing: any[1]!.toLowerCase(), rest: cut(any[0]) }
  const theirs = THEIRS.exec(t)
  return theirs ? { who: { by: 'shown' }, thing: (theirs[1] ?? '').toLowerCase(), rest: cut(theirs[0]) } : null
}
const isSubscription = (thing: string): boolean => /subscription|renewal|refill/.test(thing)

// ── When ─────────────────────────────────────────────────────────────────────

const UNIT: Record<string, number> = { day: 1, week: 7, month: 30 }
const BY = new RegExp(`^(?:by )?(\\d+|${Object.keys(COUNTS).join('|')}|another) (day|week|month)s?(?: (later|earlier|back|sooner|forward))?$`, 'i')
const ENDS_A_DATE = new RegExp(`(?:${SHORT_MONTH}|20\\d\\d)$`, 'i')
/** "January 20", "next Friday", "2027-01-20": one day to come, and nothing beside it. */
export function dayIn(words: string, now: Date): string | null {
  const t = words.trim().replace(/^(?:to|on|until|for) /i, '')
  const day = t && isShort(t, 5) ? dayToCome(t, now) : null
  // "January 20 or later" is more than a day.
  return day && (ENDS_A_DATE.test(t) || dayToCome(t.replace(/\s*\S+$/, '') || '-', now) !== day) ? day : null
}
/** "By two weeks", "a week later", "to January 20". */
function whenIn(words: string, now: Date): { to?: string; by?: number } | null {
  const by = BY.exec(words.trim())
  if (by) {
    const n = COUNTS[by[1]!.toLowerCase()] ?? (/another/i.test(by[1]!) ? 1 : Number(by[1]))
    return { by: n * UNIT[by[2]!.toLowerCase()]! * (/earlier|sooner|forward/i.test(by[3] ?? '') ? -1 : 1) }
  }
  const to = dayIn(words, now)
  return to ? { to } : null
}

// ── What to do with it ───────────────────────────────────────────────────────

/** "Emma wants to skip her next delivery": the request in it. */
const WANTS = new RegExp(`^(${NAME}) (?:wants|would like|asked|asks|needs|wishes)(?: (?:us|me))? to (skip|pause|resume|restart|cancel|end|stop|move|postpone|delay) (?:his|her|their|the|a) (.+)$`, 'iu')
const SKIPS = /^(?:skip|leave out|miss)\s+(.+)$/i
const PAUSES = /^(?:pause|suspend|halt|freeze)\s+(.+)$/i
const HOLDS = /^put\s+(.+?)\s+on (?:hold|pause)\b(.*)$/i
const RESUMES = /^(?:resume|restart|un-?pause|re-?activate|continue|re-?start)\s+(.+)$/i
const STARTS_AGAIN = /^(?:start|take|turn|switch)\s+(.+?)\s+(?:again|off hold|back on)$/i
const MOVES = /^(?:move|reschedule|re-?schedule|change|shift|push(?: back| out)?|delay|postpone|bring(?: forward)?|set|put off|defer)\s+(.+)$/i

function changeIn(t: string, now: Date): SubscriptionRead | null {
  const hold = HOLDS.exec(t)
  const named = (words: string) => whoseIn(words)
  const plainChange = (what: 'skip' | 'pause' | 'resume', target: string, beside = ''): SubscriptionRead | null => {
    // "Emma's next two deliveries": one is skipped at a time.
    const several = what === 'skip' ? /\bnext (two|three|four|five|six|\d+) (?=deliver|order|box|shipment|charge)/i.exec(target) : null
    const found = named(several ? target.replace(several[0], 'next ') : target)
    if (!found) return null
    const isShown = found.who?.by === 'shown'
    // "Skip it", "pause it" and "skip the one" can be said of anything.
    if (isShown && !found.thing) return null
    if (what !== 'skip' && !isSubscription(found.thing) && !/deliver/.test(found.thing)) return null
    if (what === 'skip' && isShown && /^ones?$/.test(found.thing)) return null
    const unclear = [several?.[1], found.rest, beside].map((words) => (words ?? '').trim()).filter(Boolean).join(' ').toLowerCase()
    return { ask: { job: 'change-subscription', what, who: found.who, ...(unclear ? { unclear } : {}) }, sure: true }
  }
  if (hold) return plainChange('pause', hold[1]!, hold[2])
  const again = STARTS_AGAIN.exec(t)
  if (again) return plainChange('resume', again[1]!)
  for (const [pattern, what] of [[SKIPS, 'skip'], [PAUSES, 'pause'], [RESUMES, 'resume']] as const) {
    const target = pattern.exec(t)?.[1]
    if (target) return plainChange(what, target)
  }
  const moved = MOVES.exec(t)?.[1]
  if (!moved) return null
  const found = named(moved)
  if (!found || !/deliver|charge|renewal|shipment|box|subscription/.test(found.thing) || (found.who?.by === 'shown' && !found.thing)) return null
  // "Change the subscription" is no day, and neither is "change the delivery address".
  const words = found.rest.replace(/^(?:date|day)\b ?/i, '').trim()
  if (/^(?:change|set)\b/i.test(t) && !/\b(?:date|day)\b/i.test(moved)) return null
  const said = words.replace(/^(?:back|out|forward|later|earlier) (?=\S)/i, '').trim()
  const isForward = /^bring\b/i.test(t) || /\bforward\b/i.test(found.rest)
  const when = said ? whenIn(said.replace(/^forward (?=by\b)/i, ''), now) : null
  const by = when?.by !== undefined && isForward ? -Math.abs(when.by) : when?.by
  return { ask: { job: 'change-subscription', what: 'move', who: found.who, ...(when?.to ? { to: when.to } : by !== undefined ? { by } : {}), ...(said && !when ? { unclear: said.replace(/^to /i, '').toLowerCase() } : {}) }, sure: true }
}

const OF = '(?:of|for|on|in|from)'
/** What only its page does. Each needs the word "subscription", a number, or somebody's plan or renewal. */
function openIn(t: string): SubscriptionRead | null {
  const open = (start: SubscriptionStart, target: string, needs: RegExp): SubscriptionRead | null => {
    const found = whoseIn(target)
    if (!found || (found.who?.by !== 'number' && !needs.test(found.thing)) || (found.who?.by === 'shown' && !found.thing)) return null
    return { ask: { job: 'open-subscription', start, who: found.who }, sure: true }
  }
  let m: RegExpExecArray | null
  if ((m = /^(?:cancel|end|stop|terminate)\s+(.+)$/i.exec(t))) return open('cancel', m[1]!, /subscription/)
  if ((m = /^(?:re-?try|try)\s+(.+?)(?: again)?$/i.exec(t))) return open('retry', m[1]!, /payment|charge|renewal|subscription/)
  if ((m = /^(?:charge|bill|renew)\s+(.+)$/i.exec(t))) return open('charge', m[1]!, /subscription|renewal/)
  const plan = new RegExp(`^(?:change|switch|upgrade|downgrade)\\s+(?:(${NAME})'s (?:subscription )?plan|the plan ${OF} (.+))(?: to .+)?$`, 'iu').exec(t)
  if (plan) {
    const name = plan[1] && nameIn(plan[1])
    if (name) return { ask: { job: 'open-subscription', start: 'plan', who: { by: 'customer', name } }, sure: true }
    return plan[2] ? open('plan', plan[2], /subscription/) : null
  }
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
  const found = (name: string | null | undefined): SubscriptionRead | null => (name ? { ask: { job: 'find-subscription', who: { by: 'customer', name } }, sure: true } : null)
  const bare = /^#?(s-\d{3,})$/i.exec(t)?.[1]
  if (bare) return { ask: { job: 'find-subscription', who: { by: 'number', number: bare.toUpperCase() } }, sure: true }
  const next = new RegExp(`^(?:when(?:'s| is)|what(?:'s| is)) (${NAME})'s next (?:subscription )?${NEXT}(?: date)?$`, 'iu').exec(t) ?? new RegExp(`^when (?:does|will) (${NAME}) (?:renew|get charged|be charged)(?: next| again)?$`, 'iu').exec(t)
    ?? new RegExp(`^when is (${NAME}) (?:charged|billed|renewed)(?: next| again)?$`, 'iu').exec(t) ?? new RegExp(`^(?:does|do|has) (${NAME}) (?:have|got|hold|has) (?:a|any) subscriptions?$`, 'iu').exec(t)
    ?? new RegExp(`^(?:is|was) (${NAME})'s subscription (?:paused|active|running|cancelled|canceled|on hold|still .+)$`, 'iu').exec(t) ?? new RegExp(`^why (?:did|has|was|is) (${NAME})'s (?:renewal|subscription|subscription payment)\\b.*$`, 'iu').exec(t)
  if (next) return found(nameIn(next[1]!))
  for (const pattern of LOOKS) {
    const target = pattern.exec(t)?.[1]
    const named = target ? whoseIn(target) : null
    if (named?.who && !named.rest && (named.who.by === 'number' || /subscription/.test(named.thing)) && !(named.who.by === 'shown' && !named.thing)) return { ask: { job: 'find-subscription', who: named.who }, sure: true }
  }
  return null
}

// ── Some of them ─────────────────────────────────────────────────────────────

const STATES: Array<[RegExp, SubscriptionState]> = [
  [/\b(?:payments? (?:that )?failed|failed|declined|not gone through|did(?:n't| not) go through)\b/i, 'Payment failed'], [/\b(?:on hold|held)\b/i, 'On hold'], [/\bpaused\b/i, 'Paused'],
  [/\b(?:cancell?ed|ended|stopped)\b/i, 'Cancelled'], [/\b(?:active|running|live)\b/i, 'Active'],
]
const MANY = /\b(?:subscriptions?(?: (?:payments|deliveries|renewals|orders))?|renewals|subscribers (?=.*\b(?:on hold|paused)\b))\b/i
const LISTS = /^(?:(how many)|which|what|any|show(?: me)?|list|see|view|give me|get(?: me)?|find|are there(?: any)?|do (?:we|i) have(?: any)?)\s+(.+)$/i
const TIME = /\b(?:(?:in|during|for|on|over) )?((?:this|the next|next) (?:week|month)|today|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)\b/i
const FILLER = /\b(?:the|all|our|my|are|is|were|was|have|has|do|did|we|i|there|that|which|who|their|its?|be|will|get|been|right|now|currently|at|moment|me|us|a|any|of|with|due|renew(?:s|ing)?|charged?|coming up|going out|go out|goes out|subscription|status)\b/gi
function duringIn(words: string, now: Date): { from: string; to: string } | null {
  const t = words.toLowerCase().replace(/^the /, '')
  const days = (from: Date, to: Date) => ({ from: isoDate(from < now ? now : from), to: isoDate(to) })
  const monday = addDays(now, (8 - now.getDay()) % 7 || 7)
  const month = (add: number) => days(new Date(now.getFullYear(), now.getMonth() + add, 1), new Date(now.getFullYear(), now.getMonth() + add + 1, 0))
  if (t === 'today') return days(now, now)
  if (t === 'this week') return days(now, addDays(monday, -1))
  if (t === 'next week') return days(monday, addDays(monday, 6))
  if (/ month$/.test(t)) return month(t === 'next month' ? 1 : 0)
  const at = new RegExp(`^${SHORT_MONTH}$`).test(t) ? MONTHS.indexOf(t.slice(0, 3)) : -1
  return at < 0 ? null : month((at - now.getMonth() + 12) % 12)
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
  const due = during ? duringIn(during[1]!, now) : null
  if (during && due) { filter.due = due; left = left.replace(during[0], ' ') }
  left = left.replace(/^who\b/i, ' ').replace(/\bdeliveries\b|\bsubscribers\b/i, ' ').replace(MANY, ' ')
  // "Subscriptions for Unwind": what is sent.
  const product = /\b(?:for|to|on|of|with) ([\p{L}\d][\p{L}\d+&' -]*)$/iu.exec(left.trim())?.[1]
  if (product && !NOBODY.test(product) && !filter.due) { filter.product = product.trim(); left = left.replace(product, ' ').replace(/\b(?:for|to|on|of|with)\s*$/i, ' ') }
  if (/[\p{L}\d]/u.test(left.replace(FILLER, ' ').replace(/\b(?:out|ship)\b/gi, ' '))) return null
  if (!Object.keys(filter).length && !many) return null
  return { ask: { job: 'list-subscriptions', filter, ...(many ? { count: true as const } : {}) }, sure: !deliveries }
}

/** A request about subscriptions, or null. */
export function subscriptionAsked(text: string, now: Date): SubscriptionRead | null {
  let t = request(text)
  // The merchant's own: that is the plan they pay Maropost for.
  if (!t || /^(?:how (?:do|can|does|to|should)|why (?:do|should)|create|make|build|write|draft|take me|go to|where)\b/i.test(t) || /\bmy (?:own )?(?:next )?(?:subscription|plan|delivery|trial|renewal)\b/i.test(t)) return null
  const wants = WANTS.exec(t)
  if (wants && nameIn(wants[1]!)) t = `${wants[2]} ${wants[1]}'s ${wants[3]}`
  return openIn(t) ?? changeIn(t, now) ?? lookIn(t) ?? listIn(t, now)
}

// ── Written out ──────────────────────────────────────────────────────────────

const capital = (words: string) => words[0]!.toUpperCase() + words.slice(1)
/** A request in full. `who`: a number, or a name. */
export function subscriptionSaid(ask: Exclude<SubscriptionAsk, { job: 'list-subscriptions' }>, number: string | null = ask.who?.by === 'number' ? ask.who.number : null): string {
  const name = ask.who?.by === 'customer' ? ask.who.name : ''
  const it = number ? `subscription ${number}` : name ? `the subscription of ${name}` : 'a subscription'
  if (ask.job === 'find-subscription') return `Show ${it}`
  if (ask.job === 'open-subscription') {
    return { cancel: `Cancel ${it}`, charge: `Charge ${it}`, retry: `Retry the payment of ${it}`, plan: `Change the plan of ${it}`, quantity: `Change the quantity of ${it}`, product: `Swap the product of ${it}`, address: `Change the address of ${it}` }[ask.start]
  }
  const next = number ? `the next delivery of ${it}` : name ? `the next delivery of ${name}` : 'a delivery'
  if (ask.what === 'move') return `Move ${next}${ask.to ? ` to ${ask.to}` : ask.by !== undefined ? ` ${ask.by < 0 ? 'forward ' : ''}by ${Math.abs(ask.by)} days` : ''}`
  return ask.what === 'skip' ? `Skip ${next}` : `${capital(ask.what)} ${it}`
}

// ── What is said next ────────────────────────────────────────────────────────

const NTH: Record<string, number> = { first: 0, second: 1, third: 2, fourth: 3, last: -1 }
/** The answer to "Whose subscription?" or "To which day?". `of`: the numbers that were listed. */
export function subscriptionAnswered(ask: SubscriptionAsk, slot: string, answer: string, now: Date, of: readonly string[] = []): SubscriptionAsk | null {
  if (ask.job === 'list-subscriptions') return null
  const t = request(answer)
  if (slot === 'date') {
    if (ask.job !== 'change-subscription' || ask.what !== 'move' || !isShort(t, 7)) return null
    const when = whenIn(t.replace(/^(?:(?:make it|move it|on|to|let's say|say|by) )+/i, (lead) => (/\bby $/i.test(lead) ? 'by ' : '')), now)
    if (!when) return null
    const { unclear: _unclear, to: _to, by: _by, ...rest } = ask
    return { ...rest, ...when }
  }
  if (slot !== 'subscription' || !isShort(t, 6)) return null
  const place = /^(?:the )?(first|second|third|fourth|last)(?: one)?$/i.exec(t)?.[1]?.toLowerCase()
  const nth = place ? NTH[place]! : null
  const picked = nth === null ? undefined : of[nth < 0 ? of.length - 1 : nth]
  if (picked) return { ...ask, who: { by: 'number', number: picked } }
  const number = /^(?:subscription )?#?(s-\d{3,})$/i.exec(t)?.[1] ?? of.find((entry) => entry.replace(/\D/g, '') === t)
  if (number) return { ...ask, who: { by: 'number', number: number.toUpperCase() } }
  const name = nameIn(t.replace(/^(?:for|of|from|it's|the one (?:from|of)) /i, '').replace(/'s(?: (?:subscription|one))?$/i, ''))
  return name ? { ...ask, who: { by: 'customer', name } } : null
}

const ABOUT = /\bsubscription (S-\d+)$|\bsubscription (S-\d+) (?:to \d{4}-\d\d-\d\d|(?:forward )?by \d+ days)$/
export const isSubscriptionAbout = (about: string): boolean => ABOUT.test(about)
const DOES: Array<[RegExp, (number: string, rest: string) => string]> = [
  [/^(?:skip|leave out)(?: (?:it|this|that|(?:his|her|their|the)(?: (?:next|coming))? (?:one|delivery|charge|order)))?(?: instead)?$/i, (number) => `Skip the next delivery of subscription ${number}`],
  [/^(?:pause|suspend) (?:it|this|that|(?:his|her|their|the) subscription|(?:his|her|their) deliveries|him|her|them)(?: instead)?$|^put (?:it|this|that) on hold(?: instead)?$/i, (number) => `Pause subscription ${number}`],
  [/^(?:resume|restart|un-?pause|re-?activate) (?:it|this|that|(?:his|her|their|the) subscription)$/i, (number) => `Resume subscription ${number}`],
  [/^(?:cancel|end) (?:it|this|that|(?:his|her|their|the) subscription)(?: instead)?$/i, (number) => `Cancel subscription ${number}`],
  [/^(?:retry|try) (?:it|that|(?:his|her|their|the) (?:payment|renewal|charge))(?: again)?$/i, (number) => `Retry the payment of subscription ${number}`],
  [/^charge (?:it|him|her|them)(?: now)?$/i, (number) => `Charge subscription ${number}`],
  [/^(?:change|switch) (?:his|her|their|the|its) plan$/i, (number) => `Change the plan of subscription ${number}`],
]
/** "Pause it instead", "make it January 20": of the subscription that `about` names. Null when it is about something else. */
export function subscriptionFollowOn(text: string, about: string, now: Date): string | null {
  const [, plainNumber, movedNumber] = ABOUT.exec(about) ?? []
  const number = plainNumber ?? movedNumber
  if (!number) return null
  const t = request(text).replace(/^(?:(?:no|also|then|and|actually|rather|ok|okay)[ ,]+)+/i, '')
  const does = DOES.find(([pattern]) => pattern.test(t))
  if (does) return does[1](number, t)
  const moves = /^(?:move|push|delay|postpone|reschedule|shift|bring|change)(?: back| out| forward)? (?:it|that|this|(?:his|her|their|the)(?: next)? (?:delivery|one|charge|date))\b\s*(.*)$/i.exec(t)
  const said = moves ? moves[1]! : /^Move the next delivery/.test(about) ? t.replace(/^(?:make it|rather|to|on)\s+/i, '') : null
  if (said === null) return null
  const when = whenIn(said.replace(/^(?:back|out|forward) /i, ''), now)
  if (!when && !moves) return null
  const by = when?.by !== undefined && /\bforward\b|^bring\b/i.test(t) ? -Math.abs(when.by) : when?.by
  return subscriptionSaid({ job: 'change-subscription', what: 'move', who: { by: 'number', number }, ...(when?.to ? { to: when.to } : by !== undefined ? { by } : {}) })
}
