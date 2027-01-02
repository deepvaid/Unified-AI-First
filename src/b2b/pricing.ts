// Trade prices: what a customer group pays on a store. Pure rules: no Vue, no
// Pinia, no `@/` imports, so `npm run test:b2b` runs them in Node.
//
// There is no pricing engine of its own here. A price list (Products › Price
// lists) that names a customer group, or the customer, is the whole mechanism: of
// the lists that fit who is signed in, the one with the lowest price gives a
// percentage, and the storefront takes it off every price it shows them.

import { parseDecimal, toDecimal } from '../maropay/money.ts'
import { pricePerDelivery } from '../subscriptions/plans.ts'
import { isChosen } from './whoFor.ts'
import type { ChosenCustomer } from './whoFor.ts'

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
}

/** The price list a shopper buys by, what it takes off, and whether it is because it names them. */
export interface PriceListMatch<T extends TradePriceList = TradePriceList> {
  list: T
  pct: number
  forCustomer: boolean
}

/**
 * The price list that gives a shopper the lowest price on a store at `now` ("YYYY-MM-DDTHH:mm",
 * local time; a day alone is read as its first minute), of those that are Active, a decrease, for
 * this store, and inside their dates and times (both ends included). A list fits when it names the
 * shopper's customer group or, where the plan has that (`byCustomer`), the shopper. Of two with one
 * price, the one that names the shopper wins, then the one that comes first. Null when none fits; a
 * list that raises prices, or is for everyone, never does.
 */
export function priceListFor<T extends TradePriceList>(priceLists: readonly T[], channel: { id: string; name: string }, shopper: PriceShopper, now: string, byCustomer = true): PriceListMatch<T> | null {
  const at = now.length > 10 ? now.slice(0, 16) : `${now.slice(0, 10)}T00:00`
  let best: PriceListMatch<T> | null = null
  for (const list of priceLists) {
    const runs = list.status === 'Active' && list.adjustment === 'Decrease' && list.percentage > 0 && list.percentage <= 100 && priceListIsFor(list, channel)
      && (!list.startDate || `${list.startDate}T${list.startTime || '00:00'}` <= at) && (!list.endDate || `${list.endDate}T${list.endTime || '23:59'}` >= at)
    if (!runs) continue
    const forCustomer = byCustomer && isChosen(list.customers ?? [], shopper.email)
    const forGroup = !!shopper.group && list.audienceAttribute === 'Customer Group' && list.audienceOperator === 'Equal' && list.audienceValue === shopper.group
    if (!forCustomer && !forGroup) continue
    if (!best || list.percentage > best.pct || (list.percentage === best.pct && forCustomer && !best.forCustomer)) best = { list, pct: list.percentage, forCustomer }
  }
  return best
}

/** The percentage a customer group gets off on a store at `now`, whoever in it is buying. */
export const tradeDiscountFor = (priceLists: readonly TradePriceList[], channel: { id: string; name: string }, group: string | null | undefined, now: string): number =>
  priceListFor(priceLists, channel, { group }, now)?.pct ?? 0

/** The price list a line was sold by, as it was then: a later change to the list does not change the order. */
export interface LinePriceList {
  title: string
  /** What it took off. */
  pct: number
  /** The price without it. */
  usualPrice: string
  /** It named this customer. */
  forCustomer?: true
}
export const linePriceList = ({ list, pct, forCustomer }: PriceListMatch<TradePriceList & { title: string }>, usualPrice: string): LinePriceList => ({ title: list.title, pct, usualPrice, ...(forCustomer && { forCustomer: true as const }) })

/** The price fields these rules read and write. A commerce `Product` and its variants satisfy it. */
export interface TradePriced {
  price: string
  /** The usual price, kept on a trade-priced copy so a page can show both. */
  retailPrice?: string
}

/** What a store calls a price that is not the usual one: a group's, or this customer's own. */
export const TRADE_PRICE = 'Trade price'
export const YOUR_PRICE = 'Your price'
export const priceNameOf = (product: TradePricedProduct): string => product.priceName ?? TRADE_PRICE

export interface TradePricedProduct extends TradePriced {
  /** What to call the price; TRADE_PRICE when absent. */
  priceName?: string
  detail?: { variantsList: TradePriced[] }
}

/** `price` less `pct` percent, rounded to the currency's smallest unit as a plan's discount is. A price that is not a number stays as it is. */
function discounted(price: string, pct: number, currency: string): string {
  const unit = parseDecimal(price, currency)
  return unit ? toDecimal(pricePerDelivery(unit, { discountPct: pct, unitsPerDelivery: 1 })) : price
}

/** What a line comes to by a price list, a plan's own discount after it: how an order knows that is where its price came from. */
export function tradePriceOf(price: string, pct: number, currency: string, plan?: { discountPct?: number; unitsPerDelivery: number }): string {
  const own = discounted(price, pct, currency)
  const unit = plan && parseDecimal(own, currency)
  return unit ? toDecimal(pricePerDelivery(unit, { discountPct: plan.discountPct ?? 0, unitsPerDelivery: plan.unitsPerDelivery })) : own
}

const tradePriced = <T extends TradePriced>(item: T, pct: number, currency: string): T => ({ ...item, price: discounted(item.price, pct, currency), retailPrice: item.price })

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
