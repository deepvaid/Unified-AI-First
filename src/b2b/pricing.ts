// Trade prices: what a customer group pays on a store. Pure rules: no Vue, no
// Pinia, no `@/` imports, so `npm run test:b2b` runs them in Node.
//
// There is no pricing engine of its own here. A price list (Products › Price
// lists) that names a customer group, or the customer, is the whole mechanism: of
// the lists that fit who is signed in, the one with the lowest price gives a
// percentage, and the storefront takes it off every price it shows them.

import { parseDecimal, toDecimal } from '../maropay/money.ts'
import { pricePerDelivery } from '../subscriptions/plans.ts'
import { hasQuantityTerms, itemFor, lessPercent, percentUnder, priceAt, startOf } from './quantity.ts'
import type { ItemPricing, ItemTerms, Offer, PriceNow } from './quantity.ts'
import { isChosen, isForCompany, isForEveryone } from './whoFor.ts'
import type { ChosenCompany, ChosenCustomer } from './whoFor.ts'

/** The fields these rules read from a price list. A `PricingConfiguration` (src/stores/useProductExtras.ts) satisfies it. */
export interface TradePriceList {
  /** The sales channel's name, as the price list form picks it. */
  salesChannel: string
  /** The store the list is kept with, when it is one that keeps its own (a demo store). */
  channelId?: string
  audienceAttribute: string
  audienceOperator: string
  audienceValue: string
  /** Customers chosen by name, beside the audience above: whoever fits either one gets the price. */
  customers?: ChosenCustomer[]
  /** Companies chosen by name: whoever buys for one of them gets the price, while they buy for it. */
  companies?: ChosenCompany[]
  /** Products with prices by quantity or pack sizes of their own (quantity.ts); the percentage is for the rest. */
  items?: ItemPricing[]
  /** "YYYY-MM-DD", or empty for no start. */
  startDate: string
  /** "HH:mm" on the start date; empty: from its first minute. */
  startTime?: string
  /** "YYYY-MM-DD", or empty for no end. */
  endDate: string
  /** "HH:mm" on the end date; empty: to its last minute. */
  endTime?: string
  adjustment: string
  percentage: number
  status: string
}

/** Whether a price list is this store's: by the store's id where the list names one, else by its name. */
export function priceListIsFor(list: Pick<TradePriceList, 'salesChannel' | 'channelId'>, channel: { id: string; name: string }): boolean {
  return list.channelId ? list.channelId === channel.id : list.salesChannel === channel.name
}

/** `ms` in local time to the minute, "YYYY-MM-DDTHH:mm": the moment tradeDiscountFor reads a price list's dates and times against. */
export function localMinuteKey(ms: number): string {
  const d = new Date(ms)
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Who is shopping, as a store knows them. A guest is nobody: no price list that names people is theirs. */
export interface PriceShopper {
  /** The customer group of an approved trade buyer. */
  group?: string | null
  /** The email they signed in with. */
  email?: string | null
  /** The company they buy for now, and the business it is a location of (whoFor.ts companyKeys). */
  companies?: readonly string[]
}

/** A price list a shopper may buy by, what it takes off, and why it fits: it names them, or it is for everyone. */
export interface PriceListMatch<T extends TradePriceList = TradePriceList> {
  list: T
  pct: number
  forCustomer: boolean
  everyone: boolean
}

/**
 * The price lists that fit a shopper on a store at `now` ("YYYY-MM-DDTHH:mm", local time; a day alone
 * is read as its first minute): Active, a decrease or prices of their own (`items`), for this store, and
 * inside their dates and times (both ends included). A list fits when it is for everyone, names the
 * shopper's customer group or the company they buy for or, where the plan has that (`byCustomer`), names the shopper.
 */
export function priceListsFor<T extends TradePriceList>(priceLists: readonly T[], channel: { id: string; name: string }, shopper: PriceShopper, now: string, byCustomer = true): PriceListMatch<T>[] {
  const at = now.length > 10 ? now.slice(0, 16) : `${now.slice(0, 10)}T00:00`
  return priceLists.flatMap((list) => {
    const runs = list.status === 'Active' && list.adjustment === 'Decrease' && (list.percentage > 0 || !!list.items?.length) && list.percentage <= 100 && priceListIsFor(list, channel)
      && (!list.startDate || `${list.startDate}T${list.startTime || '00:00'}` <= at) && (!list.endDate || `${list.endDate}T${list.endTime || '23:59'}` >= at)
    if (!runs) return []
    const everyone = isForEveryone(list)
    const forCustomer = (byCustomer && isChosen(list.customers ?? [], shopper.email)) || isForCompany(list.companies, shopper.companies)
    const forGroup = !!shopper.group && list.audienceAttribute === 'Customer Group' && list.audienceOperator === 'Equal' && list.audienceValue === shopper.group
    return everyone || forCustomer || forGroup ? [{ list, pct: list.percentage, forCustomer, everyone }] : []
  })
}

/**
 * Of the lists that fit because of who the shopper is, the one that takes off most: what their business
 * or contract gives them on everything. Of two that take off the same, the one that names the shopper,
 * then the first. Null when none does; a list for everyone is nobody's own.
 */
export function priceListFor<T extends TradePriceList>(priceLists: readonly T[], channel: { id: string; name: string }, shopper: PriceShopper, now: string, byCustomer = true): PriceListMatch<T> | null {
  let best: PriceListMatch<T> | null = null
  for (const match of priceListsFor(priceLists, channel, shopper, now, byCustomer)) {
    if (match.everyone || !match.pct) continue
    if (!best || match.pct > best.pct || (match.pct === best.pct && match.forCustomer && !best.forCustomer)) best = match
  }
  return best
}

/** The percentage a customer group gets off on a store at `now`, whoever in it is buying. */
export const tradeDiscountFor = (priceLists: readonly TradePriceList[], channel: { id: string; name: string }, group: string | null | undefined, now: string): number =>
  priceListFor(priceLists, channel, { group }, now)?.pct ?? 0

/** The price list a line was sold by, as it was then: a later change to the list does not change the order. */
export interface LinePriceList {
  title: string
  /** What came off the usual price, in percent. */
  pct: number
  /** The store's own price for one. */
  usualPrice: string
  /** The price was for this many or more. */
  from?: number
  /** It named this customer. */
  forCustomer?: true
}
export const linePriceList = ({ offer, price, from }: PriceNow, usualPrice: string): LinePriceList => ({
  title: offer.title, pct: from === undefined ? offer.pct : percentUnder(price, usualPrice), usualPrice, ...(from !== undefined && from > 1 && { from }), ...(offer.forCustomer && { forCustomer: true as const }),
})

/** What one thing costs a shopper by the lists that fit them; null when none says anything about it. */
export function termsOf(matches: readonly PriceListMatch<TradePriceList & { title: string }>[], usual: string, currency: string, productId: number, variantId?: number): ItemTerms | null {
  const offers = matches.flatMap(({ list, pct, forCustomer, everyone }): Offer[] => {
    const item = itemFor(list.items, productId, variantId)
    return pct || item ? [{ title: list.title, pct, ...(forCustomer && { forCustomer: true as const }), ...(everyone && { everyone: true as const }), ...(item && { item }) }] : []
  })
  return offers.length ? { usual, currency, offers } : null
}

/** The price fields these rules read and write. A commerce `Product` and its variants satisfy it. */
export interface TradePriced {
  price: string
  /** The usual price, kept on a trade-priced copy so a page can show both. */
  retailPrice?: string
  /** Prices by quantity and pack sizes, where a price list has them for this (quantity.ts). `price` is then the smallest order's. */
  terms?: ItemTerms
}

/** What a store calls a price that is not the usual one: a group's, or this customer's own. */
export const TRADE_PRICE = 'Trade price'
export const YOUR_PRICE = 'Your price'
/** A price for everyone needs no name: the usual one is struck through beside it. */
const NO_NAME = ''
export const priceNameOf = (product: TradePricedProduct): string => product.priceName ?? TRADE_PRICE

export interface TradePricedProduct extends TradePriced {
  /** What to call the price; TRADE_PRICE when absent. */
  priceName?: string
  detail?: { variantsList: (TradePriced & { id?: number })[] }
}

/** What one delivery of a plan comes to at `price` for one, its own discount after it. */
export function planPriceOf(price: string, currency: string, plan: { discountPct?: number; unitsPerDelivery: number }): string {
  const unit = parseDecimal(price, currency)
  return unit ? toDecimal(pricePerDelivery(unit, { discountPct: plan.discountPct ?? 0, unitsPerDelivery: plan.unitsPerDelivery })) : price
}

/** A copy of a product at the prices of the lists that fit its shopper: each variant by its own, for the smallest order it is sold in. */
export function withListPrices<T extends TradePricedProduct & { id: number }>(product: T, matches: readonly PriceListMatch<TradePriceList & { title: string }>[], currency: string): T {
  let name: string | undefined
  const priced = <I extends TradePriced>(item: I, variantId?: number): I => {
    const terms = termsOf(matches, item.price, currency, product.id, variantId)
    const now = terms && priceAt(terms, startOf(terms))
    if (!terms || !now) return item
    name ??= now.offer.forCustomer ? YOUR_PRICE : now.offer.everyone ? NO_NAME : TRADE_PRICE
    return { ...item, price: now.price, ...(Number(now.price) < Number(item.price) && { retailPrice: item.price }), ...(hasQuantityTerms(terms) && { terms }) }
  }
  const copy = priced(product)
  const detail = product.detail && { ...product.detail, variantsList: product.detail.variantsList.map((variant) => priced(variant, variant.id)) }
  return name === undefined ? product : { ...copy, ...(detail && { detail }), ...(name !== TRADE_PRICE && { priceName: name }) }
}

const tradePriced = <T extends TradePriced>(item: T, pct: number, currency: string): T => ({ ...item, price: lessPercent(item.price, pct, currency), retailPrice: item.price })

/**
 * A copy of the product at a trade buyer's prices: its own price and every
 * variant's less `pct` percent, each keeping its usual price as `retailPrice`.
 * At 0 percent it is the product itself, unchanged.
 */
export function withTradePrices<T extends TradePricedProduct>(product: T, pct: number, currency = 'USD', priceName?: string): T {
  if (!(pct > 0)) return product
  const copy = { ...tradePriced(product, pct, currency), ...(priceName && { priceName }) }
  if (!product.detail) return copy
  return { ...copy, detail: { ...product.detail, variantsList: product.detail.variantsList.map((variant) => tradePriced(variant, pct, currency)) } }
}

/** The usual price of something shown at a trade price; null when it is not trade-priced. */
export function retailPriceOf(item: TradePriced): string | null {
  return item.retailPrice ?? null
}

/**
 * The usual price behind the price a card or page shows for a product (`price`, a
 * decimal string: the product's own, a chosen variant's, or the lowest of its
 * variants): that of whichever of them sells at `price`. Null when the product is
 * not trade-priced, so the page shows its price as it always did.
 */
export function retailPriceFor(product: TradePricedProduct, price: string): string | null {
  const shown = Number.parseFloat(price)
  const sold = [...(product.detail?.variantsList ?? []), product].find((item) => item.retailPrice !== undefined && Number.parseFloat(item.price) === shown)
  return sold ? retailPriceOf(sold) : null
}
