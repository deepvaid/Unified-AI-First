// A storefront cart's lines. Pure rules: no Vue, no Pinia, no `@/` imports, so
// `npm run test:storefront` runs them in Node.

import { priceAt, qtyProblem } from '../b2b/quantity.ts'
import type { ItemTerms } from '../b2b/quantity.ts'
import type { LinePlan } from '../subscriptions/plans.ts'
import { variantUnits } from './variants.ts'

export interface CartLine {
  productId: number
  name: string
  /** The chosen variant's SKU, or the product's. */
  sku: string
  /** Unit price as a decimal string, as added. On a plan: the price of one delivery. */
  price: string
  qty: number
  /** The variant the shopper chose (size, colour, position). Absent: the product has no choice to make. */
  variantId?: number
  /** The variant's title as it was when added ("M / Black"). `describeVariant` (src/storefront/variants.ts) reads it as "Size M · Black". */
  variantTitle?: string
  /** The shopper's vehicle when they added it: "2019 Ford F-150". */
  vehicle?: string
  /** The subscription plan the shopper chose. Absent: bought once. */
  plan?: LinePlan
}

/** The most of one line a cart holds. */
export const MAX_QTY = 99

/** A quantity as the cart keeps it: a whole number from 1 to MAX_QTY. 2.5 is 2; a blank or anything that is not a number is `fallback`. */
export function wholeQty(raw: unknown, fallback = 1): number {
  const n = Number(raw)
  if (raw === null || raw === '' || !Number.isFinite(n)) return fallback
  return Math.min(MAX_QTY, Math.max(1, Math.floor(n)))
}

/**
 * What tells two lines apart: `productId[/variantId][:planId]`. Two sizes of a
 * shirt are separate lines. So are the same product bought once and on a plan, or
 * on two plans: they cost differently and renew differently. A line without a
 * variant keeps the key it always had.
 */
export function lineKey(line: Pick<CartLine, 'productId' | 'variantId' | 'plan'>): string {
  const item = line.variantId === undefined ? String(line.productId) : `${line.productId}/${line.variantId}`
  return line.plan ? `${item}:${line.plan.id}` : item
}

/**
 * The cart after adding a line: more of the same line, or a new one at the end.
 * More of a line added for another vehicle no longer names one: no single vehicle
 * is true of every unit.
 */
export function addLine(lines: CartLine[], added: CartLine): CartLine[] {
  const key = lineKey(added)
  const qty = wholeQty(added.qty)
  if (!lines.some((l) => lineKey(l) === key)) return [...lines, { ...added, qty }]
  return lines.map((l) => {
    if (lineKey(l) !== key) return l
    const merged: CartLine = { ...l, qty: Math.min(MAX_QTY, l.qty + qty) }
    if (merged.vehicle !== added.vehicle) delete merged.vehicle
    return merged
  })
}

/**
 * The cart split into the lines the store still sells and those it doesn't (a
 * theme applied since replaced its products, say), so the shopper can be told
 * what was taken out.
 */
export function pruneLines(lines: CartLine[], sellableIds: Iterable<number>): { kept: CartLine[]; removed: CartLine[] } {
  const sellable = new Set(sellableIds)
  return {
    kept: lines.filter((l) => sellable.has(l.productId)),
    removed: lines.filter((l) => !sellable.has(l.productId)),
  }
}

/** The price fields `repriceLines` reads, and how `boughtOnce` knows a product sold only on a plan. A commerce `Product` satisfies it. */
export interface PricedProduct {
  id: number
  price: string
  /** Prices by quantity, where a price list has them for this shopper. */
  terms?: ItemTerms
  detail?: { variantsList: { id: number; price: string; terms?: ItemTerms }[] }
  purchaseOption?: string
}

/** What one costs when `qty` are bought: by quantity where the price list says so. A quantity it does not sell keeps the price for the smallest order, and the cart says why it cannot be paid for. */
export const priceForQty = ({ price, terms }: { price: string; terms?: ItemTerms }, qty: number): string => (terms && priceAt(terms, qty)?.price) || price
/** What a line buys: its variant, else its product. */
export const pricedOf = (products: readonly PricedProduct[], line: Pick<CartLine, 'productId' | 'variantId'>): { price: string; terms?: ItemTerms } | undefined => {
  const product = products.find((p) => p.id === line.productId)
  return line.variantId === undefined ? product : product?.detail?.variantsList.find((v) => v.id === line.variantId)
}

/**
 * The cart at the prices its shopper is shown now: each line bought once takes
 * its variant's price, else its product's, from `products`. A line on a plan
 * keeps its price (one delivery, worked out from the usual price when it was
 * added), and so does a line whose product or variant is not in `products`.
 * A shopper offered no plan has none: `boughtOnce`.
 */
export function repriceLines(lines: CartLine[], products: readonly PricedProduct[]): CartLine[] {
  return lines.map((line) => {
    if (line.plan) return line
    const priced = pricedOf(products, line)
    const price = priced && priceForQty(priced, line.qty)
    return price && price !== line.price ? { ...line, price } : line
  })
}

/**
 * The cart for a shopper who is offered no plan (an approved trade buyer): each
 * line on a plan is bought once instead. It drops its plan and takes its variant's
 * price, else its product's, from `products`; it keeps its own price only when its
 * product is not there. Such a line merges with a line bought once of the same
 * product or variant, up to MAX_QTY. Lines bought once stay as they are. A line on
 * a plan whose product is sold only on a plan (a starter kit) cannot be bought
 * once: it is taken out and returned in `dropped`, so the shopper can be told. So is
 * a merged line that MAX_QTY cut short, in `cut`, with how many were asked for.
 */
export function boughtOnce(lines: CartLine[], products: readonly PricedProduct[]): { lines: CartLine[]; dropped: CartLine[]; cut: { line: CartLine; asked: number }[] } {
  const dropped: CartLine[] = []
  const asked = new Map<string, number>()
  const put = (cart: CartLine[], line: CartLine): CartLine[] => {
    asked.set(lineKey(line), (asked.get(lineKey(line)) ?? 0) + line.qty)
    return addLine(cart, line)
  }
  const kept = lines.reduce<CartLine[]>((cart, line) => {
    if (!line.plan) return put(cart, line)
    const product = products.find((p) => p.id === line.productId)
    if (product?.purchaseOption === 'subscription') {
      dropped.push(line)
      return cart
    }
    const { plan: _, ...once } = line
    const variant = line.variantId === undefined ? undefined : product?.detail?.variantsList.find((v) => v.id === line.variantId)
    return put(cart, { ...once, price: (variant ?? product)?.price ?? line.price })
  }, [])
  const cut = kept.map((line) => ({ line, asked: asked.get(lineKey(line))! })).filter(({ line, asked }) => asked > line.qty)
  return { lines: kept, dropped, cut }
}

// ── How many a cart may hold ─────────────────────────────────────────────────
// One rule wherever a shopper sets a quantity: no more than is in stock, unless the
// product allows backorders or its stock isn't tracked, and never more than MAX_QTY of
// a line. A line on a subscription plan counts too, for the units of its first delivery only
// (three of a 3-month supply), which ships with the order; a later delivery is checked
// against the stock of its own day (useSubscriptions). A quantity that is lowered always
// comes with why.

/** The fields the stock rule reads. A commerce `Product` satisfies it. */
export interface StockedProduct {
  id: number
  sku: string
  inventory: number
  detail?: { variantsList: { id: number; manageInventory: boolean; allowBackorder: boolean; stock: Record<string, number> }[] }
}

/** The units of a product, or of the variant chosen, that can be sold now; Infinity when stock sets no limit. */
export function unitsToSell(product: StockedProduct | undefined, variantId?: number): number {
  if (!product) return Infinity
  const variants = product.detail?.variantsList ?? []
  const variant = variants.find((v) => v.id === variantId)
  if ((variant ? [variant] : variants).some((v) => !v.manageInventory || v.allowBackorder)) return Infinity
  return Math.max(0, variant ? variantUnits(variant) : product.inventory)
}

type CartItem = Pick<CartLine, 'productId' | 'variantId'>
const sameItem = (a: CartItem, b: CartItem): boolean => a.productId === b.productId && a.variantId === b.variantId
/** Units in one of a line: a whole delivery on a plan. */
const unitsEach = (line: { plan?: Pick<LinePlan, 'unitsPerDelivery'> }): number => line.plan?.unitsPerDelivery ?? 1

/** How many more of an item fit in the cart. */
export interface CartRoom {
  left: number
  /** Why no more than that: "Only 5 in stock, 2 of them already in your cart." */
  why: string
}

/** The room for more of `item`, of which `units` can be sold (unitsToSell): on a plan, how many deliveries. `where` says where the units the cart holds are. */
export function roomFor(lines: readonly CartLine[], item: Pick<CartLine, 'productId' | 'variantId' | 'plan'>, units: number, where = 'already in your cart'): CartRoom {
  const held = lines.reduce((n, l) => (sameItem(l, item) ? n + l.qty * unitsEach(l) : n), 0)
  const onLine = lines.find((l) => lineKey(l) === lineKey(item))?.qty ?? 0
  const left = Math.floor((units - held) / unitsEach(item))
  if (left < MAX_QTY - onLine) {
    const taken = held >= units ? (units > 1 ? 'all ' : '') : `${held} of them `
    return {
      left: Math.max(0, left),
      why: units ? `Only ${units} in stock${held ? `, ${taken}${where}` : ''}.` : 'Out of stock.',
    }
  }
  return { left: Math.max(0, MAX_QTY - onLine), why: `${MAX_QTY} is the most of one item${onLine ? `, and your cart has ${onLine}` : ''}.` }
}

/** What is wrong with a quantity typed beside an item; empty when it can be added, or nothing was typed (blank, or 0). */
export function quantityProblem(typed: unknown, room: CartRoom): string {
  const qty = Number(typed ?? '')
  if (!Number.isInteger(qty) || qty < 0) return 'Enter a whole number.'
  return qty > room.left ? room.why : ''
}

/**
 * For each line, why it cannot be paid for as it is: together with the cart's other
 * lines of the same item it asks for more than can be sold now, or its price list does
 * not sell that quantity (packs, a smallest order). Empty when it can.
 */
export function stockProblems(lines: readonly { productId?: number; variantId?: number; sku: string; qty: number; plan?: Pick<LinePlan, 'unitsPerDelivery'> }[], products: readonly (StockedProduct & Partial<PricedProduct>)[]): string[] {
  const items = lines.map((line) => ({ line, product: lineProduct(products, line) }))
  return items.map(({ line, product }) => {
    const units = unitsToSell(product, line.variantId)
    const asked = items.reduce((n, other) => (other.product === product && other.line.variantId === line.variantId ? n + other.line.qty * unitsEach(other.line) : n), 0)
    if (asked <= units) {
      const terms = line.variantId === undefined ? product?.terms : product?.detail?.variantsList.find((v): v is typeof v & { terms?: ItemTerms } => v.id === line.variantId)?.terms
      return terms && !line.plan ? qtyProblem(terms, line.qty) : ''
    }
    return units ? `Only ${units} in stock. You asked for ${asked}.` : 'Out of stock.'
  })
}

/** The product a line was bought from: by its id, or by its SKU for a line saved before lines carried one. */
export function lineProduct<P extends { id: number; sku: string }>(products: readonly P[], line: { productId?: number; sku: string }): P | undefined {
  return line.productId === undefined ? products.find((p) => p.sku === line.sku) : products.find((p) => p.id === line.productId)
}
