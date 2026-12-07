// Trade prices: what a customer group pays on a store. Pure rules: no Vue, no
// Pinia, no `@/` imports, so `npm run test:b2b` runs them in Node.
//
// There is no pricing engine of its own here. A price list (Products › Price
// lists) that targets a customer group is the whole mechanism: an approved trade
// buyer has a group, the first price list that fits gives a percentage, and the
// storefront takes it off every price it shows that buyer.

import { parseDecimal, toDecimal } from '../maropay/money.ts'
import { pricePerDelivery } from '../subscriptions/plans.ts'

/** The fields these rules read from a price list. A `PricingConfiguration` (src/stores/useProductExtras.ts) satisfies it. */
export interface TradePriceList {
  /** The sales channel's name, as the price list form picks it. */
  salesChannel: string
  /** The store the list is kept with, when it is one that keeps its own (a demo store). */
  channelId?: string
  audienceAttribute: string
  audienceOperator: string
  audienceValue: string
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

/**
 * The percentage a customer group gets off on a store at `now` ("YYYY-MM-DDTHH:mm",
 * local time; a day alone is read as its first minute): that of the first price list
 * that is Active, a decrease, for this store, for exactly this customer group, and
 * inside its dates and times (both ends included). 0 when none fits; a list that
 * raises prices, or targets everyone but the group, never does.
 */
export function tradeDiscountFor(priceLists: readonly TradePriceList[], channel: { id: string; name: string }, group: string | null | undefined, now: string): number {
  if (!group) return 0
  const at = now.length > 10 ? now.slice(0, 16) : `${now.slice(0, 10)}T00:00`
  const list = priceLists.find((p) => p.status === 'Active' && p.adjustment === 'Decrease' && priceListIsFor(p, channel)
    && p.audienceAttribute === 'Customer Group' && p.audienceOperator === 'Equal' && p.audienceValue === group
    && (!p.startDate || `${p.startDate}T${p.startTime || '00:00'}` <= at) && (!p.endDate || `${p.endDate}T${p.endTime || '23:59'}` >= at))
  const pct = list?.percentage ?? 0
  return pct > 0 && pct <= 100 ? pct : 0
}

/** The price fields these rules read and write. A commerce `Product` and its variants satisfy it. */
export interface TradePriced {
  price: string
  /** The usual price, kept on a trade-priced copy so a page can show both. */
  retailPrice?: string
}

export interface TradePricedProduct extends TradePriced {
  detail?: { variantsList: TradePriced[] }
}

/** `price` less `pct` percent, rounded to the currency's smallest unit as a plan's discount is. A price that is not a number stays as it is. */
function discounted(price: string, pct: number, currency: string): string {
  const unit = parseDecimal(price, currency)
  return unit ? toDecimal(pricePerDelivery(unit, { discountPct: pct, unitsPerDelivery: 1 })) : price
}

const tradePriced = <T extends TradePriced>(item: T, pct: number, currency: string): T => ({ ...item, price: discounted(item.price, pct, currency), retailPrice: item.price })

/**
 * A copy of the product at a trade buyer's prices: its own price and every
 * variant's less `pct` percent, each keeping its usual price as `retailPrice`.
 * At 0 percent it is the product itself, unchanged.
 */
export function withTradePrices<T extends TradePricedProduct>(product: T, pct: number, currency = 'USD'): T {
  if (!(pct > 0)) return product
  const copy = tradePriced(product, pct, currency)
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
