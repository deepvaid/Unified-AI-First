// Products, stock and draft orders, together: what a request asks for, the answer to a question about it, and what a
// short message means after a card. One file each reads its own words (price.ts, inStore.ts, stock.ts, draftOrder.ts);
// each also writes its request out in full (…Said), in words it reads the same way again: that is what a button under a
// question sends and what an answer is remembered by. Pure — see tests/davinci/goods.test.ts.

import { customerAnswered, draftAsked, draftSaid, linesAnswered, type DraftAsk } from './draftOrder.ts'
import { lookAsked, shownAsked, shownSaid, type LookAsk, type StoreAsk } from './inStore.ts'
import { priceAnswered, priceAsked, priceSaid, type PriceAsk } from './price.ts'
import { productSaid } from './products.ts'
import { reasonSaid, stockAsked, stockSaid, unitsAnswered, type StockAsk } from './stock.ts'
import { request } from './words.ts'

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
    case 'find-product': return `Stock of “${name}”`
    default: return stockSaid(ask, name)
  }
}
export { draftSaid }

/** Whether nothing is left to ask about the words themselves. */
const isWhole = (ask: GoodsAsk): boolean =>
  ask.job === 'set-price' ? !!ask.product && (ask.to !== null || !!ask.by)
    : ask.job === 'set-shown' ? !!ask.product
      : ask.job === 'move-stock' ? ask.units !== null && !!ask.to
        : ask.job === 'change-stock' ? ask.units !== null
          : ask.job === 'new-draft' && ask.lines.length > 0

/** "Put the Glide 350 at $429 and hide the Commuter Max": the first request, and the second. Null for one alone. */
export function twoRequests(text: string, isOther: (text: string) => boolean): { first: string; next: string } | null {
  if (/["“”]/.test(text)) return null
  for (const at of text.matchAll(/(?:\s*[,;]\s*(?:(?:and|then|also)\s+)*|\s+(?:and|then|plus)\s+)(?:(?:then|also|please)\s+)*/gi)) {
    const first = text.slice(0, at.index).trim()
    const next = text.slice(at.index + at[0].length).trim().replace(/[.!]+$/, '')
    const ask = first && next ? goodsAsked(first)?.ask : undefined
    if (!ask || !isWhole(ask)) continue
    const second = goodsAsked(next)?.ask
    if ((second && isWhole(second)) || isOther(next)) return { first, next: next[0]!.toUpperCase() + next.slice(1) }
  }
  return null
}

const ASKS = /\?\s*$|^(?:how|why|what|when|where|which|who|should|is|are|do|does|did)\b/i
/** An answer is a few words: more is a message of its own. */
const isShort = (text: string, most = 9): boolean => text.split(/\s+/).length <= most
const NO_ANSWER = /^(?:i don't know|not sure|don't know|no idea|whatever|any|wait|hold on|hmm+|help|thanks?|hello|hi|ok(?:ay)?|sure|maybe)$/i

/** A request of another kind, said where a name was asked for: "create a segment of VIPs". */
const ASKS_ELSE = /^(?:please )?(?:create|make|build|add|draft|write|mark|refund|cancel|ship|find|show|open|take me|go to|send|delete|remove|export|import|invite|pause|start|run|launch|compare|explain|give me|tell me|never ?mind|forget|nothing|none)\b/i

/**
 * The request `said`, with the answer to the one question it was waiting on. `of`: what was listed with the question,
 * as the caller keys it. Null when `answer` is no answer to it, and is read as a message of its own.
 */
export function goodsAnswered(said: string, slot: string, answer: string, of: readonly string[] = []): GoodsAsk | null {
  const ask = goodsAsked(said)?.ask
  const t = request(answer)
  if (!ask || !t || NO_ANSWER.test(t)) return null
  if (slot === 'lines' && ask.job === 'new-draft') {
    const more = ASKS.test(t) || !isShort(t, 40) || draftAsked(t) ? null : linesAnswered(t)
    return more && { ...ask, ...more }
  }
  // A request of its own wins: "actually, hide the Commuter Max". The same one again with more in it is the answer.
  const own = goodsAsked(t)
  if (own && own.ask.job !== 'find-product' && (own.sure || own.ask.job === ask.job)) return own.ask.job === ask.job && slot !== 'price' ? laidOver(ask, own.ask) : slot === 'price' && own.ask.job === ask.job ? answered(ask, slot, t, of) ?? laidOver(ask, own.ask) : null
  if (ASKS.test(t) || !isShort(t) || (!/^(?:price|units|unit)$/.test(slot) && ASKS_ELSE.test(t))) return null
  return answered(ask, slot, t, of)
}

function answered(ask: GoodsAsk, slot: string, t: string, of: readonly string[]): GoodsAsk | null {
  // "Which one is it?", of a line of a draft order.
  const line = /^line:(\d+)$/.exec(slot)?.[1]
  if (line) {
    const named = productSaid(t.replace(/^(?:it's|its|i mean|i meant|the one (?:called|named)) /i, ''))
    if (ask.job !== 'new-draft' || !named || named.by === 'many') return null
    const nth = named.by === 'shown' ? named.nth : undefined
    if (named.by === 'shown' && !nth) return null
    const key = nth ? (nth < 0 ? of[of.length - 1] : of[nth - 1]) : undefined
    return { ...ask, lines: ask.lines.map((entry, i) => (i === Number(line) ? { ...entry, name: named.by === 'name' ? named.name : entry.name, among: key ? [key] : [...of] } : entry)) }
  }
  const place = t.replace(/^(?:to|from|in|at|into|it's|the one in) /i, '')
  switch (slot) {
    case 'product': {
      if (!('product' in ask)) return null
      const every = /^(?:(?:all|both|every one|everything|each)(?: of (?:them|it))?(?: (?:sizes|colou?rs|versions))?|the lot)$/i.test(t)
      if (every) return ask.job === 'set-price' && ask.product?.by === 'name' ? { ...ask, product: { ...ask.product, every: true } } : null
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
      const { unclear: _asked, ...known } = ask
      return { ...known, reason }
    }
    case 'customer': {
      const customer = customerAnswered(t)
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
 * card answered, in full.
 */
export function goodsFollowOn(text: string, about: string): string | null {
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
  if (!own || own.ask.job === 'new-draft') return null
  const said = own.ask.product
  if (said && (said.by !== 'shown' || said.nth)) return null
  // "Change a price" starts afresh; "how many do we have?" is asked of this one.
  if (!said && /\b(?:a|another|an|any|some) (?:price|product|item)\b/i.test(t)) return null
  return goodsSaid(own.ask, name)
}

function stockChanged(t: string, before: StockAsk): StockAsk | null {
  const said = t.replace(/^(?:(?:no|make it|make that|change it to|just|only|rather|actually)[ ,]+)+/i, '').replace(/ instead$/i, '')
  const units = unitsAnswered(said)
  if (units !== null) return { ...before, units }
  const [, word, place] = /^(to|into|from|in|at) (.+)$/i.exec(said) ?? []
  if (place) {
    if (before.job === 'change-stock') return /^(?:in|at|from)$/i.test(word!) ? { ...before, at: place } : null
    return /^from$/i.test(word!) ? { ...before, from: place } : { ...before, to: place }
  }
  const reason = before.job === 'change-stock' && isShort(said, 5) ? reasonSaid(said) : undefined
  return reason ? { ...before, reason } : null
}

function draftChanged(t: string, before: DraftAsk): string | null {
  if (!isShort(t, 20)) return null
  const added = /^(?:(?:and|also|please) )*(?:add|include|put in|plus|and|also) (.+?)(?: (?:to (?:it|the (?:draft|order|draft order))|as well|too))?$/i.exec(t)?.[1]
  const whole = draftAsked(`make a draft order ${/^(?:for|to) /i.test(t) ? t : `with ${added ?? t}`}`)
  if (!whole) return null
  if (/^(?:for|to) /i.test(t)) return whole.customer && !whole.lines.length ? draftSaid({ ...before, customer: whole.customer }) : null
  // "Express shipping", "10% off": nothing is added to what is in it.
  const only = !whole.lines.length && (whole.shipping || whole.discount)
  if (only) return draftSaid({ ...before, ...(whole.shipping ? { shipping: whole.shipping } : {}), ...(whole.discount ? { discount: whole.discount } : {}) })
  return added && whole.lines.length ? draftSaid({ ...before, again: undefined, lines: [...before.lines, ...whole.lines] }) : null
}
