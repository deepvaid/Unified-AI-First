// Products, stock and draft orders, together: what a request asks for, the answer to a question about it, and what a
// short message means after a card. One file each reads its own words (price.ts, inStore.ts, stock.ts, draftOrder.ts);
// each also writes its request out in full (…Said), in words it reads the same way again: that is what a button under a
// question sends and what an answer is remembered by. Pure — see tests/davinci/goods.test.ts.

import { customerAnswered, draftAsked, draftSaid, linesAnswered, type DraftAsk } from './draftOrder.ts'
import { lookAsked, shownAsked, shownSaid, type LookAsk, type StoreAsk } from './inStore.ts'
import { priceAnswered, priceAsked, priceSaid, type PriceAsk } from './price.ts'
import { pickedFrom, productSaid } from './products.ts'
import { reasonSaid, stockAsked, stockChanged, stockSaid, unitsAnswered, type StockAsk } from './stock.ts'
import { COUNTS, isShort, masked, plain, request } from './words.ts'

export type GoodsAsk = PriceAsk | StoreAsk | LookAsk | StockAsk | DraftAsk
/** `sure`: it can only be this. Else it is when the shop has a product called that, and something else when it has not. */
export interface GoodsRead { ask: GoodsAsk; sure: boolean }

const JOBS = new Set<string>(['set-price', 'set-shown', 'find-product', 'move-stock', 'change-stock', 'new-draft'])
export const isGoods = (ask: { job: string }): ask is GoodsAsk => JOBS.has(ask.job)

export function goodsAsked(text: string): GoodsRead | null {
  const draft = draftAsked(text)
  if (draft) return { ask: draft, sure: true }
  const read = priceAsked(text) ?? shownAsked(text) ?? stockAsked(text)
  // "Take 3 off the Glide 350" is read by both when neither is sure of it: units, unless there is a sign or a share.
  if (read && !read.sure) return stockAsked(text) ?? read
  if (read) return read
  const look = lookAsked(text)
  return look && { ask: look, sure: false }
}

/** The request in full, for this product: `name` as the shop has it, or null while it is not known. */
export function goodsSaid(ask: Exclude<GoodsAsk, DraftAsk>, name: string | null): string {
  switch (ask.job) {
    case 'set-price': return priceSaid(ask, name, ask.product?.by === 'name' && ask.product.every)
    case 'set-shown': return name === null ? (ask.shown ? 'Show a product in the store' : ask.draft ? 'Unpublish a product' : 'Hide a product from the store') : shownSaid(ask, name)
    case 'find-product': return `Stock of “${name}”${ask.at ? ` in “${ask.at}”` : ''}`
    default: return stockSaid(ask, name)
  }
}
export { draftSaid }

/** Every number in what was said, however it was written: "20", "twenty", "a dozen", "half". */
export function numbersSaid(text: string): Set<number> {
  const t = plain(text).toLowerCase().replace(/(?<=\d),(?=\d{3}(?!\d))/g, '')
  const said = [...t.matchAll(/\d+(?:[.,]\d+)?/g)].map(([number]) => Number(number.replace(',', '.')))
  for (const word of t.match(/\p{L}+/gu) ?? []) if (COUNTS[word]) said.push(COUNTS[word])
  if (/\bdozen\b/.test(t)) said.push(6, 12, 24, 36)
  if (/\bcouple\b/.test(t)) said.push(2)
  if (/\b(?:half|halve)\b/.test(t)) said.push(50)
  for (const [word, share] of [['tenth', 10], ['fifth', 20], ['quarter', 25], ['third', 33]] as const) if (new RegExp(`\\b${word}\\b`).test(t)) said.push(share)
  return new Set(said)
}
/**
 * A request the advisor wrote out in its own words, without an amount the merchant never said: "a bit cheaper" is no 10%.
 * What is left out is asked for. `said`: their message, and the conversation it stands in.
 */
export function withoutUnsaid(text: string, said: string): string {
  const ask = goodsAsked(text)?.ask
  if (!ask || ask.job === 'find-product' || ask.job === 'set-shown') return text
  const numbers = numbersSaid(said)
  const isSaid = (amount: number) => numbers.has(Math.abs(amount))
  if (ask.job === 'new-draft') {
    if (ask.lines.every(({ qty, one }) => one || qty === 1 || isSaid(qty)) && (!ask.discount || isSaid(ask.discount.value))) return text
    const { discount, ...rest } = ask
    return draftSaid({ ...rest, ...(discount && isSaid(discount.value) ? { discount } : {}), lines: ask.lines.map((line) => (line.qty === 1 || isSaid(line.qty) ? line : { ...line, qty: 1, one: true })) })
  }
  const called = (known: typeof ask) => (known.product?.by === 'name' ? goodsSaid(known, known.product.name) : known.product ? goodsSaid(known, 'it').replace(/[“”]/g, '') : goodsSaid(known, null))
  if (ask.job === 'set-price') return isSaid(ask.to ?? ask.by?.value ?? NaN) || (ask.to === null && !ask.by) ? text : called({ ...ask, to: null, by: undefined })
  return typeof ask.units !== 'number' || isSaid(ask.units) || (ask.units === 1 && /\ban? \w/i.test(said)) ? text : called({ ...ask, units: null })
}

/** Whether nothing is left to ask about the words themselves. */
const isWhole = (ask: GoodsAsk): boolean =>
  ask.job === 'set-price' ? !!ask.product && (ask.to !== null || !!ask.by)
    : ask.job === 'set-shown' ? !!ask.product
      : ask.job === 'move-stock' ? ask.units !== null && !!ask.to
        : ask.job === 'change-stock' ? ask.units !== null
          : ask.job === 'new-draft' && ask.lines.length > 0

/** "… 5 to SoHo", "… and the Commuter Max by 5%": the second half says less, and means the same of what it leaves out. Without quotes: a third half is found in it again. */
function carriedOver(ask: GoodsAsk, next: string): string | null {
  const t = request(next).replace(/^(?:(?:and|also|then|another) )+/i, '')
  if (ask.job === 'set-price' && ask.way) {
    const more = priceAsked(`${ask.way === 'up' ? 'raise' : 'lower'} ${t}`)?.ask
    return more?.product?.by === 'name' && more.by && !more.unclear ? priceSaid(more, more.product.name).replace(/[“”]/g, '') : null
  }
  if ((ask.job !== 'move-stock' && ask.job !== 'change-stock') || ask.product?.by !== 'name' || !/^\d|^\w+ (?:more )?(?:to|into|from|in|at) /i.test(t)) return null
  const [, count, place] = /^(\S+)(?: more)?(?: (?:off|out|units?))* ((?:to|into|from|in|at) .+)$/i.exec(t) ?? []
  const units = count ? unitsAnswered(count) : null
  if (units === null) return null
  const said = ask.job === 'change-stock' ? place!.replace(/^(?:to|into) /i, 'in ') : place!
  const more = stockChanged(said, { ...ask, units })
  return more && stockSaid({ ...more, also: undefined, unclear: undefined }, ask.product.name).replace(/[“”]/g, '')
}

/** "Put the Glide 350 at $429 and hide the Commuter Max": the first request, and the second. Null for one alone. */
export function twoRequests(text: string, isOther: (text: string) => boolean): { first: string; next: string } | null {
  const { t, back } = masked(text)
  const both = (first: string, next: string) => ({ first: back(first), next: back(next[0]!.toUpperCase() + next.slice(1)) })
  for (const at of t.matchAll(/(?:\s*[,;]\s*(?:(?:and|then|also)\s+)*|\s+(?:and|then|plus)\s+)(?:(?:then|also|please)\s+)*/gi)) {
    const first = t.slice(0, at.index).trim()
    const next = t.slice(at.index + at[0].length).trim().replace(/[.!]+$/, '')
    const ask = first && next ? goodsAsked(first)?.ask : undefined
    if (!ask || !isWhole(ask) || ('unclear' in ask && ask.unclear)) continue
    const second = goodsAsked(next)?.ask
    if ((second && isWhole(second)) || isOther(back(next))) return both(first, next)
    const more = carriedOver(ask, next)
    if (more) return both(first, more)
  }
  return null
}

/** "Hide the Glide 350 and the Commuter Max": one request for two products, whatever "and the" starts elsewhere. */
export function isOneRequest(text: string): boolean {
  const ask = goodsAsked(text)?.ask
  return !!ask && isWhole(ask) && 'product' in ask && ask.product?.by === 'name' && / and (?:the|my|our) /i.test(` ${ask.product.name}`) && !('unclear' in ask && ask.unclear)
}

const ASKS = /\?\s*$|^(?:how|why|what|when|where|which|who|should|is|are|do|does|did)\b/i
const NO_ANSWER = /^(?:i don't know|not sure|don't know|no idea|whatever|any|wait|hold on|hmm+|help|thanks?|hello|hi|ok(?:ay)?|sure|maybe)$/i

/** A request of another kind, said where a name was asked for: "create a segment of VIPs". */
const ASKS_ELSE = /^(?:please )?(?:create|make|build|add|draft|write|mark|refund|cancel|ship|find|show|open|take|go to|send|delete|remove|export|import|invite|pause|start|run|launch|compare|explain|give me|tell me|never ?mind|forget|nothing|none|hide|unhide|publish|unpublish|put|move|transfer|raise|lower|change|increase|reduce|restock)\b/i
const YES = /^(?:yes|yeah|yep|yup|ja|si|sure|correct|right|exactly|that's (?:it|right|the one)|that (?:is|one)(?: it)?|it is|i do|i did|ok(?:ay)?)(?: (?:please|that one|it is))?$/i
const NO = /^(?:no|nope|nah|neither|none(?: of (?:them|these|those))?|not (?:that|those|these)(?: ones?)?)$/i
const BOTH = /^(?:(?:all|both|every one|everything|each)(?: of (?:them|it))?(?: (?:sizes|colou?rs|versions))?|the lot)$/i

/**
 * The request `said`, with the answer to the one question it was waiting on. `of`: what was listed with the question,
 * as the caller keys it. Null when `answer` is no answer to it, and is read as a message of its own.
 */
export function goodsAnswered(said: string, slot: string, answer: string, of: readonly string[] = []): GoodsAsk | null {
  const ask = goodsAsked(said)?.ask
  const t = request(answer)
  if (!ask || !t) return null
  const which = slot === 'product' || /^line:/.test(slot)
  // `request` leaves a "yes" or "no" out: here they are all of it.
  const alone = saidAlone(answer)
  if (which && (BOTH.test(t) || (of.length && (YES.test(alone) || NO.test(alone))))) return ofThose(ask, slot, BOTH.test(t) ? t : alone, of)
  if (NO_ANSWER.test(t) || YES.test(alone) || NO.test(alone)) return null
  if (slot === 'lines' && ask.job === 'new-draft') {
    // "Hide the Glide 350" is nothing to put in it.
    if (/^(?:please )?(?:hide|unhide|publish|unpublish|move|transfer|raise|lower|refund|cancel|mark|create|show|open|delete|pause|change|never ?mind|forget)\b/i.test(t)) return null
    const more = ASKS.test(t) || !isShort(t, 40) || draftAsked(t) ? null : linesAnswered(t)
    return more && { ...ask, ...more }
  }
  // A request of its own wins: "actually, hide the Commuter Max". Of one that is left unanswered, nothing goes into it.
  const own = goodsAsked(t)?.ask
  // For somebody else, it is another draft.
  if (own?.job === 'new-draft') return ask.job === 'new-draft' && !own.customer ? laidOver(ask, own) : null
  // "The Glide 350", "how many brass bells?": a name, or a question of its own, as below.
  if (own && ask.job !== 'new-draft' && !(own.job === 'find-product' && own.product?.by === 'name')) {
    // "Rather put the sand one at $55": one of those listed, when it is among them.
    if (own.product?.by === 'name') return of.length && which ? { ...own, product: { ...own.product, among: [...of], own: true } } : null
    if (own.product?.by === 'many') return null
    // "Hide it", "move 10 to Texas", said of what the question is about.
    if (!which && ask.product) {
      const same = own.job === ask.job ? (slot === 'price' ? answered(ask, slot, t, of) : null) ?? laidOver(ask, { ...own, product: null }) : { ...own, product: ask.product }
      return own.job === 'find-product' && own.product === null ? answered(ask, slot, t, of) ?? same : same
    }
    // "Hide the second one", of those listed.
    return own.product?.by === 'shown' && own.product.nth && of.length ? { ...own, product: { ...own.product, among: [...of] } } : null
  }
  // "Put the Glide 350 at $429", said to "Who is it for?": nobody is called that.
  if (slot === 'customer' && ASKS_ELSE.test(t)) return null
  // "In Bondi, they were stolen": the answer, and more.
  const more = isShort(t, 14) ? withMoreSaid(ask, slot, t) : null
  if (more) return more
  if (ASKS.test(t) || !isShort(t) || (!/^(?:price|units|unit|kind|reason)$/.test(slot) && ASKS_ELSE.test(t))) return null
  return answered(ask, slot, t, of)
}

const saidAlone = (text: string): string => plain(text).replace(/[\s.!?,]+$/, '').replace(/,/g, '')

/** "No", said to a product that was offered: another one is meant, and nothing is dropped. */
export const saysAnother = (text: string): boolean => NO.test(saidAlone(text))

/** "Yes", "no" and "both", said to "Did you mean …?" and "Which one is it?". */
function ofThose(ask: GoodsAsk, slot: string, t: string, of: readonly string[]): GoodsAsk | null {
  const line = Number(/^line:(\d+)$/.exec(slot)?.[1] ?? -1)
  if (ask.job === 'new-draft') {
    if (!ask.lines[line]) return null
    if (NO.test(t)) return { ...ask, lines: ask.lines.map((entry, i) => (i === line ? { ...entry, name: '' } : entry)) }
    // One was meant: that one. Of several, "yes" is asked again, and "both" is a line each.
    const keys = BOTH.test(t) || of.length === 1 ? of.map((key) => [key]) : [[...of]]
    return { ...ask, lines: ask.lines.flatMap((entry, i) => (i === line ? keys.map((among) => ({ ...entry, among })) : [entry])) }
  }
  if (!('product' in ask)) return null
  if (NO.test(t)) return { ...ask, product: { by: 'other' } }
  if (YES.test(t)) return { ...ask, product: { by: 'shown', among: [...of], ...(of.length === 1 ? { nth: 1 } : {}) } }
  return ask.job === 'set-price' && ask.product?.by === 'name' ? { ...ask, product: { ...ask.product, every: true, ...(of.length ? { among: [...of] } : {}) } } : { ...ask, product: { by: 'many', said: t, ...(of.length ? { among: [...of] } : {}) } }
}

/** An answer that says one thing more: read as the end of the request it answers. */
function withMoreSaid(ask: GoodsAsk, slot: string, t: string): GoodsAsk | null {
  if (ask.job === 'new-draft') {
    // "With express shipping", said to "Which one is it?"; "Olivia Murphy, 2 brass bells", said to "Who is it for?".
    const whole = draftAsked(`make a draft order ${slot === 'customer' ? `for ${t.replace(/^(?:for|to|it's for) /i, '')}` : /^with /i.test(t) ? t : `with ${t}`}`)
    if (!whole) return null
    if (slot === 'customer') return whole.customer && (whole.lines.length || whole.again || whole.shipping || whole.discount) ? laidOver(ask, whole) : null
    const only = !whole.lines.length && !whole.customer && (whole.shipping || whole.discount)
    const line = Number(/^line:(\d+)$/.exec(slot)?.[1] ?? -1)
    return only && ask.lines[line] ? { ...ask, ...(whole.shipping ? { shipping: whole.shipping } : {}), ...(whole.discount ? { discount: whole.discount } : {}) } : null
  }
  if ((ask.job !== 'move-stock' && ask.job !== 'change-stock') || !/^(?:from|to|at)$/.test(slot) || !/[,;]| (?:from|to|because|as|since|they) /i.test(t)) return null
  const word = /^(?:to|into|from|in|at) /i.test(t) ? '' : slot === 'at' ? 'in ' : `${slot} `
  const known = { ...ask, also: undefined, unclear: undefined }
  const more = stockAsked(`${stockSaid({ ...known, [slot]: undefined, reason: undefined, ...(slot === 'at' ? {} : { from: undefined, to: undefined }) }, 'it')} ${word}${t}`)?.ask
  return more && more[slot as 'from' | 'to' | 'at'] ? { ...ask, ...Object.fromEntries(Object.entries(more).filter(([key, value]) => /^(?:from|to|at|reason|unclear|later)$/.test(key) && value !== undefined)) } : null
}

function answered(ask: GoodsAsk, slot: string, t: string, of: readonly string[]): GoodsAsk | null {
  // "Which one is it?", of a line of a draft order.
  const line = /^line:(\d+)$/.exec(slot)?.[1]
  if (line) {
    const named = productSaid(t.replace(/^(?:it's|its|i mean|i meant|the one (?:called|named)) /i, ''))
    if (ask.job !== 'new-draft' || !named || (named.by !== 'name' && named.by !== 'shown')) return null
    const nth = named.by === 'shown' ? named.nth : undefined
    if (named.by === 'shown' && !nth) return null
    const listed = of.slice(0, 4)
    const key = nth ? (nth < 0 ? listed[listed.length - 1] : listed[nth - 1]) : undefined
    // "2 brass bells", said where only the bell was asked for: the number as well.
    const [given] = named.by === 'name' ? linesAnswered(t)?.lines ?? [] : []
    if (given && !given.one && /^\S+ [x×]? ?\S/.test(t) && given.name !== t) return { ...ask, lines: ask.lines.map((entry, i) => (i === Number(line) ? { qty: given.qty, name: given.name, among: [...of] } : entry)) }
    return { ...ask, lines: ask.lines.map((entry, i) => (i === Number(line) ? { ...entry, name: named.by === 'name' ? named.name : entry.name, among: key ? [key] : [...of] } : entry)) }
  }
  const place = t.replace(/^(?:to|from|in|at|into|it's|the one in) /i, '')
  switch (slot) {
    case 'product': {
      if (!('product' in ask)) return null
      const product = productSaid(t.replace(/^(?:it's|its|i mean|i meant|for|the one (?:called|named)) /i, ''))
      if (!product || product.by === 'many') return null
      return { ...ask, product: { ...product, ...(of.length ? { among: [...of] } : {}) } }
    }
    case 'price': {
      const price = priceAnswered(t)
      return price && ask.job === 'set-price' ? { job: 'set-price', product: ask.product, ...price } : null
    }
    case 'unit': {
      if (ask.job !== 'set-price' || !ask.by) return null
      const unit = /%|\bper ?cent/i.test(t) ? 'percent' as const : /\$|\bdollars?|\bbucks/i.test(t) ? 'money' as const : null
      return unit && { ...ask, by: { ...ask.by, unit } }
    }
    // "Take 20 off the Glide 350": of its price, or of its stock?
    case 'kind': {
      if (ask.job !== 'change-stock' || typeof ask.units !== 'number') return null
      if (/%|\bper ?cent/i.test(t)) return { job: 'set-price', product: ask.product, to: null, by: { value: -ask.units, unit: 'percent' }, way: 'down' }
      if (/\$|\b(?:price|dollars?|bucks|money|cost|cheaper|discount|the first)\b/i.test(t)) return { job: 'set-price', product: ask.product, to: null, by: { value: -ask.units, unit: 'money' }, way: 'down' }
      const { either: _asked, ...known } = ask
      return /\b(?:stock|units?|pieces?|inventory|items?|the second)\b/i.test(t) ? known : null
    }
    case 'units': {
      const units = unitsAnswered(t)
      return units !== null && 'units' in ask ? { ...ask, units } : null
    }
    case 'from':
    case 'to':
    case 'at': return 'units' in ask && place ? { ...ask, [slot]: place } : null
    case 'reason': {
      const reason = reasonSaid(t)
      if (!reason || ask.job !== 'change-stock') return null
      const { unclear: _asked, later: _later, ...known } = ask
      return { ...known, reason }
    }
    case 'customer': {
      // A name, and not a sentence.
      const customer = isShort(t, 6) && !/^(?:offer|sell|give|get|buy|order|check|call|email|text)\b/i.test(t) ? customerAnswered(t) : null
      return customer && ask.job === 'new-draft' ? { ...ask, customer } : null
    }
    default: return null
  }
}

/** The same request said again with more in it: what it leaves out stays as it was. */
function laidOver<T extends GoodsAsk>(ask: T, more: GoodsAsk): T {
  const said = Object.fromEntries(Object.entries(more).filter(([, value]) => value !== null && value !== undefined && !(Array.isArray(value) && !value.length)))
  return { ...ask, ...said } as T
}

const NAMES_ONE = /[“"]([^”"]+)[”"]/
/**
 * A short message after a card, as a request that stands on its own: "hide it" of the product just shown, "make it
 * $45" of the price on the card, "to Florida instead". Null when it is about something else. `about` is the request the
 * card answered, in full; `isProduct`, whether the shop has a product that is called so.
 */
export function goodsFollowOn(text: string, about: string, isProduct: (name: string) => boolean = () => false): string | null {
  const before = NAMES_ONE.test(about) || /^Make a draft order/.test(about) ? goodsAsked(about)?.ask : undefined
  if (!before) return null
  const t = request(text)
  if (before.job === 'new-draft') return draftChanged(t, before)
  const name = NAMES_ONE.exec(about)?.[1]
  if (!name) return null

  // A price, a number of units, a place or a reason alone: of the card.
  const short = isShort(t, 7) && !/\?\s*$/.test(text)
  if (short && before.job === 'set-price') {
    const price = priceAnswered(t)
    if (price) return priceSaid(price, name)
  }
  if (short && (before.job === 'move-stock' || before.job === 'change-stock')) {
    const changed = stockChanged(t, before)
    if (changed) return stockSaid(changed, name)
  }
  const own = goodsAsked(t)
  // "No, the Commuter Max": the same, of another product.
  const other = own ? undefined : /^(?:(?:no|nope|sorry|wait|actually|rather|not that one|the other one|i mean|i meant)[ ,]+)+(?:the |my |our )?(.+?)(?: instead)?$/i.exec(plain(text).replace(/[\s.!?,]+$/, ''))?.[1]
  if (other && before.job !== 'find-product' && isProduct(other)) return goodsSaid(before, other)
  if (!own || own.ask.job === 'new-draft') return null
  const said = own.ask.product
  if (said && (said.by !== 'shown' || said.nth)) return null
  // "Add 20 to the brass bell", after the scooter's card: that is what they are added to, and no place.
  if (!said && own.ask.job === 'change-stock' && own.ask.at && isProduct(own.ask.at)) return null
  // "Change a price" starts afresh; "how many do we have?" is asked of this one.
  if (!said && /\b(?:a|another|an|any|some) (?:price|product|item)\b/i.test(t)) return null
  return goodsSaid(own.ask, name)
}

function draftChanged(t: string, before: DraftAsk): string | null {
  if (!isShort(t, 20)) return null
  // "Take the oil filters out", "without the bell".
  const out = /^(?:remove|delete|drop|leave out|take (?:out|off|away)|without|no|not) (?:the )?(.+?)(?: (?:from (?:it|the (?:draft|order|draft order))|again))?$/i.exec(t)?.[1] ?? /^(?:take|leave) (?:the )?(.+?) (?:out|off|away)(?: of it)?$/i.exec(t)?.[1]
  const gone = out ? pickedFrom(out, before.lines) : []
  if (gone.length === 1) return draftSaid({ ...before, again: undefined, lines: before.lines.filter((line) => line !== gone[0]) })
  // "Make it 6", "6 cabin air filters instead": another number of what is in it.
  const [, count, of] = /^(?:(?:no|rather|actually|just|only|make (?:it|that|them)|change (?:it|that) to|it should be)[ ,]+)+(\S+|a dozen|half a dozen|a couple)(?: (?:of )?(?:the )?(.+?))?(?: instead)?$/i.exec(t) ?? /^(\d+) (.+) instead$/i.exec(t) ?? []
  const qty = count ? unitsAnswered(count) : null
  const meant = of ? pickedFrom(of, before.lines) : before.lines
  if (typeof qty === 'number' && qty > 0 && meant.length === 1) return draftSaid({ ...before, again: undefined, lines: before.lines.map((line) => (line === meant[0] ? { ...line, qty, one: undefined } : line)) })

  const added = /^(?:(?:and|also|please) )*(?:add|include|put in|plus|and|also) (.+?)(?: (?:to (?:it|the (?:draft|order|draft order))|as well|too))?$/i.exec(t)?.[1]
  const whole = draftAsked(`make a draft order ${/^(?:for|to) /i.test(t) ? t : `with ${added ?? t}`}`)
  if (!whole) return null
  if (/^(?:for|to) /i.test(t)) return whole.customer && !whole.lines.length ? draftSaid({ ...before, customer: whole.customer }) : null
  // "Express shipping", "10% off": nothing is added to what is in it.
  const only = !whole.lines.length && (whole.shipping || whole.discount)
  if (only) return draftSaid({ ...before, ...(whole.shipping ? { shipping: whole.shipping } : {}), ...(whole.discount ? { discount: whole.discount } : {}) })
  return added && whole.lines.length ? draftSaid({ ...before, again: undefined, lines: [...before.lines, ...whole.lines] }) : null
}
