// How a trade buyer orders: a list to type quantities into, a past order put
// back in the cart, and the store's minimum order. Pure rules: no Vue, no Pinia,
// no `@/` imports, so `npm run test:b2b` runs them in Node.
//
// These read the products a store's shoppers see, already at the buyer's prices
// (pricing.ts), so every price here is the one the buyer pays. A trade buyer buys
// once, never on a subscription plan, so a product sold only on a plan (a starter
// kit) is not theirs to order.

import { exponentOf, money } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'
import { lineProduct } from '../storefront/cart.ts'
import { isAvailable } from '../storefront/catalog.ts'
import { variantAvailable } from '../storefront/variants.ts'
import type { TradePriced } from './pricing.ts'
import type { ItemTerms } from './quantity.ts'

/** The fields these rules read from a variant. A commerce `ProductVariant` satisfies it. */
export interface OrderableVariant extends TradePriced {
  id: number
  title: string
  sku: string
  manageInventory: boolean
  allowBackorder: boolean
  stock: Record<string, number>
}

/** The fields these rules read from a product. A commerce `Product` satisfies it. */
export interface OrderableProduct extends TradePriced {
  id: number
  name: string
  sku: string
  publishStatus: string
  inventory: number
  /** 'subscription': sold only on a plan, which a trade buyer is never offered. */
  purchaseOption?: string
  detail?: { options: unknown[]; variantsList: OrderableVariant[] }
}

/** Whether a trade buyer can order it at all: it is published, and not sold only on a plan. */
const orderable = (product: OrderableProduct): boolean => product.publishStatus === 'Published' && product.purchaseOption !== 'subscription'

/** The variants a buyer chooses between; none for a product without a choice, which is bought as itself. */
const choicesOf = (product: OrderableProduct): OrderableVariant[] => (product.detail?.options.length ? product.detail.variantsList : [])

// ── Quick order ──────────────────────────────────────────────────────────────

export interface QuickOrderRow<P extends OrderableProduct = OrderableProduct> {
  /** `productId`, or `productId/variantId`: one per row. */
  key: string
  product: P
  /** The variant the row orders; absent for a product without a choice. */
  variant?: OrderableVariant
  name: string
  /** "Lemon & Ginger"; empty for a product without a choice. */
  variantTitle: string
  sku: string
  /** What the buyer pays for one, as a decimal string. */
  price: string
  /** The usual price, when `price` is a trade price. */
  retailPrice: string | null
  inStock: boolean
  /** Its prices by quantity and pack sizes, where a price list has them for this buyer. */
  terms?: ItemTerms
}

/** One row per thing a buyer can order, in the store's order: each variant of a product with a choice, else the product. */
export function quickOrderRows<P extends OrderableProduct>(products: readonly P[]): QuickOrderRow<P>[] {
  return products.filter(orderable).flatMap((product): QuickOrderRow<P>[] => {
    const variants = choicesOf(product)
    if (!variants.length) {
      return [{
        key: String(product.id), product, name: product.name, variantTitle: '', sku: product.sku,
        price: product.price, retailPrice: product.retailPrice ?? null, inStock: isAvailable(product), ...(product.terms && { terms: product.terms }),
      }]
    }
    return variants.map((variant) => ({
      key: `${product.id}/${variant.id}`, product, variant, name: product.name, variantTitle: variant.title, sku: variant.sku || product.sku,
      price: variant.price, retailPrice: variant.retailPrice ?? null, inStock: variantAvailable(variant), ...(variant.terms && { terms: variant.terms }),
    }))
  })
}

/** A SKU or part number as it is compared: "tq brk 4471" finds "TQ-BRK-4471". */
const plainCode = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, '')

/**
 * The rows a buyer is looking for: those whose SKU holds what was typed (case,
 * spaces and dashes aside), or whose name and option hold every word of it.
 * Every row while nothing is typed.
 */
export function findQuickOrderRows<R extends Pick<QuickOrderRow, 'name' | 'variantTitle' | 'sku'>>(rows: readonly R[], typed: string): R[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return [...rows]
  const code = plainCode(typed)
  return rows.filter((row) => {
    if (code && plainCode(row.sku).includes(code)) return true
    const text = `${row.name} ${row.variantTitle}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}

// ── Order again ──────────────────────────────────────────────────────────────

/** The fields these rules read from a past order's line. A commerce `OrderLineItem` satisfies it. */
export interface PastLine {
  /** The product's name as it was bought. */
  product: string
  sku: string
  qty: number
  productId?: number
  variantId?: number
  variantTitle?: string
}

export interface ReorderLine<P extends OrderableProduct = OrderableProduct> {
  product: P
  variant?: OrderableVariant
  qty: number
  /** Today's price for one, as a decimal string: never the price the order was placed at. */
  price: string
}

/**
 * A past order as it can be bought again now: each line whose product the store
 * still publishes and has in stock, at today's price, and the names of the lines
 * that cannot be ("Collagen+ (Refill)"). A line bought on a subscription plan is
 * put back as a one-time purchase.
 */
export function reorderLines<P extends OrderableProduct>(order: { lineItems: readonly PastLine[] }, products: readonly P[]): { lines: ReorderLine<P>[]; unavailable: string[] } {
  const lines: ReorderLine<P>[] = []
  const unavailable: string[] = []
  for (const line of order.lineItems) {
    const product = lineProduct(products, line)
    const variants = product ? choicesOf(product) : []
    // An older line names its variant by SKU only.
    const variant = line.variantId === undefined ? variants.find((v) => v.sku === line.sku) : variants.find((v) => v.id === line.variantId)
    const buyable = !!product && orderable(product)
      && (variants.length ? !!variant && variantAvailable(variant) : isAvailable(product))
    if (product && buyable) lines.push({ product, ...(variant ? { variant } : {}), qty: line.qty, price: variant?.price ?? product.price })
    else unavailable.push(line.variantTitle ? `${line.product} (${line.variantTitle})` : line.product)
  }
  return { lines, unavailable }
}

// ── Minimum order ────────────────────────────────────────────────────────────

/**
 * How much more a trade order needs before it reaches the store's minimum
 * (`minOrder`, in whole units of the currency); null when it is there, or the
 * store has none.
 */
export function minOrderShortfall(subtotal: Money, minOrder: number): Money | null {
  const least = Math.round(Math.max(0, minOrder) * 10 ** exponentOf(subtotal.currency))
  return subtotal.amount >= least ? null : money(least - subtotal.amount, subtotal.currency)
}

/** The store's minimum trade order as an amount in `currency`; null when it has none. */
export function minOrderAmount(minOrder: number, currency: string): Money | null {
  return minOrderShortfall(money(0, currency), minOrder)
}
