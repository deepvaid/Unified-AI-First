// A product's own prices in a price list: what one costs from 12, from 48, and the quantities it is sold in (a smallest
// order, packs, a largest order). Pure rules: no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).
//
// Each price list is worked out by itself first: a quantity it does not allow takes it out, then its highest step that
// the quantity reaches gives its price. The lowest price of the lists that are left is what the shopper pays. When
// every list is out, the quantity is refused and the shopper is told which ones work: never sold at the usual price.

import { parseDecimal, toDecimal } from '../maropay/money.ts'
import { pricePerDelivery } from '../subscriptions/plans.ts'

/** "From 12, $41.00 each". */
export interface PriceStep { from: number; price: string }

/** The quantities something is sold in: `min`, then `pack` more each time, up to `max`. */
export interface OrderRule {
  min: number
  pack: number
  /** Absent: no largest order. */
  max?: number
}

/** What a price list says about one product, or one variant of it. Without steps, the list's percentage goes on. */
export interface ItemPricing extends OrderRule {
  productId: number
  /** Absent: every variant that has no prices of its own. */
  variantId?: number
  steps: PriceStep[]
}

export const blankItem = (productId: number, variantId?: number): ItemPricing => ({ productId, ...(variantId !== undefined && { variantId }), steps: [], min: 1, pack: 1 })
export const itemKey = ({ productId, variantId }: Pick<ItemPricing, 'productId' | 'variantId'>): string => (variantId === undefined ? String(productId) : `${productId}/${variantId}`)
/** A variant's own prices come before its product's. */
export const itemFor = (items: readonly ItemPricing[] | undefined, productId: number, variantId?: number): ItemPricing | undefined =>
  (variantId !== undefined && items?.find((one) => one.productId === productId && one.variantId === variantId)) || items?.find((one) => one.productId === productId && one.variantId === undefined)

/* ── Quantities ── */

export const fits = ({ min, pack, max }: OrderRule, qty: number): boolean => Number.isInteger(qty) && qty >= min && (max === undefined || qty <= max) && (qty - min) % pack === 0
/** The next quantity up that can be ordered; null past the largest. */
export function nextFit({ min, pack, max }: OrderRule, qty: number): number | null {
  const next = qty < min ? min : min + (Math.floor((qty - min) / pack) + 1) * pack
  return max !== undefined && next > max ? null : next
}
/** The one below; null under the smallest. */
export function previousFit({ min, pack, max }: OrderRule, qty: number): number | null {
  if (qty <= min) return null
  const top = max === undefined ? qty : Math.min(qty, max + 1)
  return min + (Math.ceil((top - min) / pack) - 1) * pack
}
/** The first quantity from `qty` up. */
const firstFit = (rule: OrderRule, qty: number): number | null => (fits(rule, qty) ? qty : nextFit(rule, qty))

const isFree = ({ min, pack, max }: OrderRule): boolean => min === 1 && pack === 1 && max === undefined
/** "12, 24, 36 and so on, up to 240", so that nobody has to work out what the three numbers do together. */
export function ruleText(rule: OrderRule): string {
  if (isFree(rule)) return 'Any quantity'
  const some: number[] = []
  for (let at = firstFit(rule, rule.min); at !== null && some.length < 5; at = nextFit(rule, at)) some.push(at)
  if (some.length < 5) return some.length > 1 ? `${some.slice(0, -1).join(', ')} or ${some[some.length - 1]}` : `Only ${some[0]}`
  const last = rule.max === undefined ? null : previousFit(rule, rule.max + 1)
  return `${some.slice(0, 3).join(', ')} and so on${last === null ? '' : `, up to ${last}`}`
}
/** "Packs of 12", "At least 6"; '' for any quantity. */
export function ruleBrief({ min, pack, max }: OrderRule): string {
  const parts = [pack > 1 ? `packs of ${pack}` : '', min > pack ? `at least ${min}` : '', max === undefined ? '' : `at most ${max}`].filter(Boolean).join(', ')
  return parts.charAt(0).toUpperCase() + parts.slice(1)
}

/* ── What a shopper pays ── */

/** A price list that fits the shopper, as far as one product goes. */
export interface Offer {
  title: string
  /** What the list takes off where the product has no step. */
  pct: number
  /** It names this customer. */
  forCustomer?: true
  /** It is for everyone, guests too. */
  everyone?: true
  item?: ItemPricing
}
export interface ItemTerms {
  /** The store's own price for one. */
  usual: string
  currency: string
  offers: Offer[]
}
export interface PriceNow {
  price: string
  offer: Offer
  /** The step that gave it. */
  from?: number
}

const ANY: OrderRule = { min: 1, pack: 1 }
const ruleOf = (offer: Offer): OrderRule => offer.item ?? ANY
const amountOf = (price: string, currency: string): number => parseDecimal(price, currency)?.amount ?? 0
/** Less `pct` percent, rounded to the currency's smallest unit as a plan's discount is. */
export function lessPercent(price: string, pct: number, currency: string): string {
  const unit = parseDecimal(price, currency)
  return unit ? toDecimal(pricePerDelivery(unit, { discountPct: pct, unitsPerDelivery: 1 })) : price
}
export const stepAt = (steps: readonly PriceStep[], qty: number): PriceStep | undefined =>
  steps.reduce<PriceStep | undefined>((best, step) => (step.from <= qty && (!best || step.from > best.from) ? step : best), undefined)

/** What one costs when `qty` are bought; null when no list sells that many. At one price, the list that names the customer, then the first. */
export function priceAt({ usual, currency, offers }: ItemTerms, qty: number): PriceNow | null {
  let best: PriceNow | null = null
  for (const offer of offers) {
    if (!fits(ruleOf(offer), qty)) continue
    const step = stepAt(offer.item?.steps ?? [], qty)
    const now: PriceNow = { price: step?.price ?? lessPercent(usual, offer.pct, currency), offer, ...(step && { from: step.from }) }
    const less = best ? amountOf(now.price, currency) - amountOf(best.price, currency) : -1
    if (less < 0 || (less === 0 && offer.forCustomer && !best?.offer.forCustomer)) best = now
  }
  return best
}

const least = (found: (number | null)[]): number | null => found.reduce<number | null>((a, b) => (b === null ? a : a === null ? b : Math.min(a, b)), null)
const most = (found: (number | null)[]): number | null => found.reduce<number | null>((a, b) => (b === null ? a : a === null ? b : Math.max(a, b)), null)
/** The quantities of every list together: one any of them sells will do. */
export const startOf = ({ offers }: ItemTerms): number => least(offers.map((offer) => ruleOf(offer).min)) ?? 1
export const nextQty = ({ offers }: ItemTerms, qty: number): number | null => least(offers.map((offer) => nextFit(ruleOf(offer), qty)))
export const previousQty = ({ offers }: ItemTerms, qty: number): number | null => most(offers.map((offer) => previousFit(ruleOf(offer), qty)))

/** What to say when `qty` cannot be bought, with the quantities that can; '' when it can. */
export function qtyProblem(terms: ItemTerms, qty: number): string {
  if (!Number.isInteger(qty) || qty < 1) return 'Enter a whole number.'
  if (priceAt(terms, qty)) return ''
  const [below, above] = [previousQty(terms, qty), nextQty(terms, qty)]
  if (below === null) return `The smallest order is ${above}.`
  if (above === null) return `The largest order is ${below}.`
  const packs = new Set(terms.offers.map((offer) => ruleOf(offer).pack))
  return `${packs.size === 1 ? `Sold in packs of ${[...packs][0]}` : 'Not sold in that number'}: order ${below} or ${above}.`
}

/** The prices as a shopper reads them: from the smallest order up, one row for each time the price changes, at a quantity that can be ordered. */
export function breaksOf(terms: ItemTerms): PriceStep[] {
  const at = terms.offers.flatMap((offer) => [ruleOf(offer).min, ...(offer.item?.steps ?? []).map(({ from }) => from)].map((from) => firstFit(ruleOf(offer), from)))
  const rows: PriceStep[] = []
  for (const from of [...new Set(at.filter((one): one is number => one !== null))].sort((a, b) => a - b)) {
    const now = priceAt(terms, from)
    if (now && now.price !== rows[rows.length - 1]?.price) rows.push({ from, price: now.price })
  }
  return rows
}
/** The next quantity that makes one cheaper: "Order 48 to pay $36.50 each". */
export function cheaperFrom(terms: ItemTerms, qty: number): PriceStep | null {
  const now = priceAt(terms, qty)
  return (now && breaksOf(terms).find(({ from, price }) => from > qty && amountOf(price, terms.currency) < amountOf(now.price, terms.currency))) || null
}
/** What a shopper is told about the quantities themselves: "Packs of 12"; '' when any will do. */
export function soldIn(terms: ItemTerms): string {
  const rules = terms.offers.map(ruleOf)
  if (rules.some(isFree)) return ''
  return rules.length === 1 ? ruleBrief(rules[0]!) : startOf(terms) > 1 ? `At least ${startOf(terms)}` : ''
}
/** Whether a shopper has to be told anything about quantities. */
export const hasQuantityTerms = (terms: ItemTerms | undefined): terms is ItemTerms => !!terms?.offers.some(({ item }) => item && (item.steps.length > 0 || !isFree(item)))

/* ── The form ── */

/** The fields as typed: a cleared number is ''. */
export interface ItemForm {
  steps: { from: number | string; price: string }[]
  min: number | string
  pack: number | string
  max: number | string
}
export const formOf = ({ steps, min, pack, max }: ItemPricing): ItemForm => ({ steps: steps.map((step) => ({ ...step })), min, pack, max: max ?? '' })

const isBlank = (value: number | string | null): boolean => value === null || String(value).trim() === ''
const whole = (value: number | string): number | null => (!isBlank(value) && Number.isInteger(Number(value)) && Number(value) >= 1 ? Number(value) : null)
const isPrice = (value: string): boolean => /^\d{1,7}(\.\d{1,2})?$/.test(value.trim())
/** A row nobody has started counts for nothing. */
const started = ({ from, price }: ItemForm['steps'][number]): boolean => !isBlank(from) || !isBlank(price)

export interface ItemProblems { steps: { from: string; price: string }[]; min: string; pack: string; max: string }
export function itemProblems({ steps, min, pack, max }: ItemForm): ItemProblems {
  const number = 'Enter a whole number, 1 or more'
  const least = whole(min)
  return {
    steps: steps.map((step, index) => (!started(step) ? { from: '', price: '' } : {
      from: whole(step.from) === null ? number : steps.some((other, at) => at < index && whole(other.from) === whole(step.from)) ? 'This quantity has a price already' : '',
      price: isPrice(String(step.price ?? '')) ? '' : 'Enter a price, like 41.00',
    })),
    min: least === null ? number : '',
    pack: whole(pack) === null ? number : '',
    max: isBlank(max) ? '' : whole(max) === null ? number : least !== null && whole(max)! < least ? `Not less than the smallest order, ${least}` : '',
  }
}
export const isSound = ({ steps, min, pack, max }: ItemProblems): boolean => !min && !pack && !max && steps.every(({ from, price }) => !from && !price)

/** What is kept of a sound form: steps from the lowest quantity up, prices with two decimals. */
export const itemOf = ({ productId, variantId }: Pick<ItemPricing, 'productId' | 'variantId'>, { steps, min, pack, max }: ItemForm): ItemPricing => ({
  ...blankItem(productId, variantId),
  steps: steps.filter(started).map(({ from, price }) => ({ from: Number(from), price: Number(price).toFixed(2) })).sort((a, b) => a.from - b.from),
  min: Number(min), pack: Number(pack), ...(!isBlank(max) && { max: Number(max) }),
})
/** It says nothing the list does not say already. */
export const isIdle = (item: ItemPricing): boolean => !item.steps.length && isFree(item)

/** The smallest order that is whole packs, when the one typed is not: 10 in packs of 6 is 12. Null when it is. */
export function wholePacks({ min, pack }: OrderRule): number | null {
  return min % pack === 0 || min === 1 ? null : Math.ceil(min / pack) * pack
}
/** What a step will not do as somebody may think; '' when there is nothing to say. Never a reason not to save. */
export function stepNote(step: PriceStep, rule: OrderRule, before: string | undefined): string {
  const first = firstFit(rule, step.from)
  if (first === null) return `Never reached: the largest order is ${rule.max}`
  if (step.from > rule.min && first !== step.from) return `First reached at ${first}`
  return before !== undefined && Number(step.price) > Number(before) ? 'Dearer than for fewer' : ''
}
/** How far `price` is under the usual one, in whole percent; under 0 when it is dearer. */
export const percentUnder = (price: string, usual: string): number => (Number(usual) > 0 ? Math.round((1 - Number(price) / Number(usual)) * 100) : 0)

export const areItems = (value: unknown): value is ItemPricing[] => {
  const count = (one: unknown) => Number.isInteger(one) && (one as number) >= 1
  return Array.isArray(value) && value.every((one: Partial<ItemPricing> | null) => !!one && count(one.productId) && (one.variantId === undefined || Number.isInteger(one.variantId))
    && count(one.min) && count(one.pack) && (one.max === undefined || (count(one.max) && one.max >= one.min!))
    && Array.isArray(one.steps) && one.steps.every((step) => !!step && count(step.from) && typeof step.price === 'string' && isPrice(step.price)))
}
