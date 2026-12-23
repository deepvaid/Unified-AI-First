// What a web order takes from stock: which items, how many units of each, and from which
// location. Pure rules: no Vue, no Pinia, no `@/` imports, so `npm run test:commerce` runs them
// in Node. The stock ledger (src/stores/stockLedger.ts) moves the units and remembers them.

import { unitsToSell } from '../storefront/cart.ts'
import type { StockedProduct as SoldProduct } from '../storefront/cart.ts'
import { packedLine } from '../subscriptions/orders.ts'
import type { LinePlan } from '../subscriptions/plans.ts'
import type { Balances } from './stocktake.ts'

/** The fields these rules read. A commerce `Product` satisfies it. */
export interface StockedProduct extends SoldProduct {
  detail?: { variantsList: (NonNullable<SoldProduct['detail']>['variantsList'][number] & { sku: string })[] }
  /** A kit's parts. */
  components?: { productId: number; sku: string; qty: number }[]
}

/** Units of a product, or of one of its variants. */
export interface StockItem {
  productId: number
  variantId?: number
  units: number
}

/** Units an order took, and where they were. */
export interface TakenUnits extends StockItem {
  location: string
}

interface OrderLine {
  productId?: number
  variantId?: number
  sku: string
  qty: number
  price: string
  plan?: Pick<LinePlan, 'unitsPerDelivery'>
}

/** The variant whose stock counts: the one named, else the one with the SKU, else the only one. */
export function stockedVariant<P extends StockedProduct>(product: P, named: { variantId?: number; sku?: string }): NonNullable<P['detail']>['variantsList'][number] | undefined {
  const variants = product.detail?.variantsList ?? []
  return variants.find((v) => v.id === named.variantId) ?? variants.find((v) => v.sku === named.sku) ?? (variants.length === 1 ? variants[0] : undefined)
}

/**
 * A kit made from its parts when it is sold (New kit): selling one takes the parts. A kit with a
 * stock count of its own (the Unwind Starter Kit: 60 boxes made up) leaves as a box instead.
 */
export function madeFromParts(product: StockedProduct): boolean {
  return !!product.components?.length && !product.detail?.variantsList.length
}

/** How many of a kit can be made from what its parts have in stock. Infinity when nothing limits it. */
export function kitUnits(kit: StockedProduct, products: readonly StockedProduct[]): number {
  return Math.min(...(kit.components ?? []).map((part) => {
    const product = products.find((p) => p.id === part.productId)
    return product ? Math.floor(unitsToSell(product, stockedVariant(product, part)?.id) / Math.max(1, part.qty)) : 0
  }))
}

/**
 * The units an order's lines take, one entry per item: a line on a plan takes a whole delivery
 * (three units of a 3-month supply), a kit made from its parts takes those.
 */
export function orderItems(lines: readonly OrderLine[], products: readonly StockedProduct[]): StockItem[] {
  const items = new Map<string, StockItem>()
  const add = (productId: number | undefined, named: { variantId?: number; sku: string }, units: number): void => {
    const product = products.find((p) => p.id === productId)
    if (!product) return
    if (madeFromParts(product)) {
      for (const part of product.components!) if (part.productId !== product.id) add(part.productId, part, units * part.qty)
      return
    }
    const variantId = stockedVariant(product, named)?.id
    const key = `${product.id}/${variantId ?? ''}`
    items.set(key, { productId: product.id, ...(variantId === undefined ? {} : { variantId }), units: (items.get(key)?.units ?? 0) + units })
  }
  for (const line of lines) add(line.productId, line, packedLine(line).qty)
  return [...items.values()]
}

/**
 * Where `units` come from: `from` while it has any, then the locations with the most, so an order
 * leaves from as few as it can. Fewer than asked for when there are not as many (a backorder).
 */
export function pickUnits(balances: Balances, from: string, units: number): Balances {
  const picked: Balances = {}
  let left = units
  const others = Object.keys(balances).filter((at) => at !== from).sort((a, b) => balances[b]! - balances[a]!)
  for (const at of [from, ...others]) {
    const n = Math.min(balances[at] ?? 0, left)
    if (n <= 0) continue
    picked[at] = n
    left -= n
  }
  return picked
}

/**
 * Stock counts as a product form saves them. One the merchant left as it was when the form opened
 * is what it is by now (`live`), so an order placed meanwhile still counts; one they changed is theirs.
 */
export function savedCounts(typed: Balances, opened: Balances | undefined, live: Balances | undefined): Balances {
  return Object.fromEntries(Object.entries(typed).map(([at, units]) => [at, live && units === (opened?.[at] ?? 0) ? live[at] ?? 0 : units]))
}

/**
 * The units web orders took, by `<account>:<order id>`, for a cancellation to put back. `settled`: they
 * were, or the store's stock was counted afresh, so what is left to say is where they were picked.
 */
export type WebOrderStock = Record<string, { channelId: string | null; taken: TakenUnits[]; settled?: true }>

export function isWebOrderStock(value: unknown): value is WebOrderStock {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && Object.values(value).every((order) => Array.isArray(order?.taken) && order.taken.every((item: TakenUnits | null) =>
      typeof item?.productId === 'number' && typeof item.location === 'string' && Number.isSafeInteger(item.units) && item.units > 0))
}
