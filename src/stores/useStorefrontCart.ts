import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { money, sum, parseDecimal } from '@/maropay/money'
import type { Money } from '@/maropay/money'
import { startOf } from '@/b2b/quantity'
import { MAX_QTY, addLine, boughtOnce, lineKey, priceForQty, pricedOf, pruneLines, repriceLines, roomFor, unitsToSell, wholeQty } from '@/storefront/cart'
import type { CartLine, PricedProduct } from '@/storefront/cart'
import type { LinePlan } from '@/subscriptions/plans'
import type { Product, ProductVariant } from './useCommerce'

// A shopper's cart on a storefront, one per store. It lives for the browser tab
// (sessionStorage), like a guest cart, and keeps each line's price as it was added.
// The line rules are in src/storefront/cart.ts.

export { MAX_QTY, lineKey, wholeQty }
export type { CartLine }

const KEY = 'mp.storefront.cart.v1'
/** The discount code the shopper applied, per store. Beside the cart, and emptied with it. */
const CODE_KEY = 'mp.storefront.code.v1'
/** The trade discount each store's lines are priced at, per store. Beside the cart; absent for a store priced as usual. */
const TRADE_KEY = 'mp.storefront.cart-trade.v1'

/** The carts of the companies a business buyer is not buying for now. */
const WAITING_KEY = 'mp.storefront.company-carts.v1'
interface WaitingCart { lines: CartLine[]; code?: string }

function readWaiting(): Record<string, WaitingCart> {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(WAITING_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, WaitingCart>) : {}
  } catch {
    return {}
  }
}

function readCodes(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(CODE_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {}
  } catch {
    return {}
  }
}

function readTrade(): Record<string, number | string> {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(TRADE_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number | string>) : {}
  } catch {
    return {}
  }
}

function read(): Record<string, CartLine[]> {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, CartLine[]>) : {}
  } catch {
    return {}
  }
}

/** What the shopper chose beside the product: a plan (and its price per delivery), a variant, their vehicle. */
export interface CartChoice {
  plan?: LinePlan
  /** The unit price to charge: on a plan, one delivery. Absent: the variant's price, else the product's. */
  price?: string
  variant?: Pick<ProductVariant, 'id' | 'title' | 'sku' | 'price'>
  /** "2019 Ford F-150". */
  vehicle?: string
}

/** What an add put in the cart. */
export interface Added {
  /** How many went in: fewer than asked for, or none, when the cart may not hold them all. */
  qty: number
  /** Why not all of them ("Only 5 in stock."); empty when they all went in. */
  why: string
}

export function lineTotal(line: Pick<CartLine, 'price' | 'qty'>, currency: string): Money {
  const unit = parseDecimal(line.price, currency) ?? money(0, currency)
  return money(unit.amount * line.qty, currency)
}

export const useStorefrontCartStore = defineStore('storefrontCart', () => {
  const carts = ref<Record<string, CartLine[]>>(read())

  watch(carts, (value) => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(value))
    } catch {
      // Storage blocked: the cart still works for this page view.
    }
  }, { deep: true })

  function linesFor(channelId: string): CartLine[] {
    return carts.value[channelId] ?? []
  }

  /**
   * Adds a product, bought once at its own price, or on a plan at the plan's price
   * per delivery. A chosen variant gives the line its id, title, SKU and price; it
   * is only kept where the product has options, so a product without a choice
   * stays one line however it was added. Never more than is in stock or MAX_QTY
   * (roomFor): the caller says `why` when not all of them went in. Without a quantity,
   * the smallest order: one, unless a price list sells it in packs. Where a price list
   * has prices by quantity, the line costs what all of it comes to.
   */
  function add(channelId: string, product: Product & PricedProduct, asked?: number, choice?: CartChoice): Added {
    // Shopping again: the note about the emptied cart has done its job.
    dismissNotice(channelId)
    const variant = product.detail?.options.length ? choice?.variant : undefined
    const sold = variant ? pricedOf([product], { productId: product.id, variantId: variant.id }) : product
    const line: CartLine = {
      productId: product.id,
      name: product.name,
      sku: variant?.sku || product.sku,
      price: choice?.price ?? variant?.price ?? product.price,
      qty: wholeQty(asked ?? (sold?.terms ? startOf(sold.terms) : 1)),
      ...(variant ? { variantId: variant.id, variantTitle: variant.title } : {}),
      ...(choice?.vehicle ? { vehicle: choice.vehicle } : {}),
      ...(choice?.plan ? { plan: choice.plan } : {}),
    }
    const room = roomFor(linesFor(channelId), line, unitsToSell(product, line.variantId))
    const added = Math.min(line.qty, room.left)
    if (added) carts.value[channelId] = addLine(linesFor(channelId), { ...line, qty: added })
    if (!choice?.price) priceLine(channelId, lineKey(line), sold)
    return { qty: added, why: added < line.qty ? room.why : '' }
  }

  /** Where a price list has prices by quantity for a line bought once, it costs what its quantity comes to. */
  function priceLine(channelId: string, key: string, sold: Pick<PricedProduct, 'price' | 'terms'> | undefined): void {
    const line = linesFor(channelId).find((l) => lineKey(l) === key)
    if (line && !line.plan && sold?.terms) line.price = priceForQty(sold, line.qty)
  }

  /** Takes out the lines whose product the store no longer sells, and returns them so the shopper can be told. */
  function prune(channelId: string, sellableIds: Iterable<number>): CartLine[] {
    const { kept, removed } = pruneLines(linesFor(channelId), sellableIds)
    if (removed.length) carts.value[channelId] = kept
    return removed
  }

  /**
   * Sets a line's quantity, as far as `product`'s stock and MAX_QTY allow. `key` is the
   * line's `lineKey`. Returns why it holds fewer than asked for; empty when it holds them all.
   */
  function setQty(channelId: string, key: string, qty: number, product: (Product & PricedProduct) | undefined): string {
    const lines = linesFor(channelId)
    const line = lines.find((l) => lineKey(l) === key)
    if (!line) return ''
    const room = roomFor(lines.filter((l) => l !== line), line, unitsToSell(product, line.variantId), 'on another line')
    line.qty = Math.max(1, Math.min(wholeQty(qty), room.left))
    if (product) priceLine(channelId, key, pricedOf([product], line))
    return qty >= line.qty + 1 ? room.why : ''
  }

  function remove(channelId: string, key: string): void {
    carts.value[channelId] = linesFor(channelId).filter((l) => lineKey(l) !== key)
  }

  function clear(channelId: string): void {
    carts.value[channelId] = []
    delete codes.value[channelId]
  }

  // ── The store changed under the shopper ──────────────────────────
  // Applying a theme or restoring the store (here or in the admin's tab) replaces
  // every product, so the cart is emptied. What was in it is remembered for this
  // page view, so the storefront can say why the cart is empty.
  const changedNotices = ref<Record<string, string[]>>({})

  /** Empties the cart because the store's products were replaced; a cart that held something is remembered (noticeFor). */
  function storeChanged(channelId: string): void {
    const names = [...new Set(linesFor(channelId).map((line) => line.name))]
    if (names.length) changedNotices.value[channelId] = names
    clear(channelId)
  }

  /** The names of the products a store change took out of the cart, or null when it took nothing. */
  function noticeFor(channelId: string): string[] | null {
    return changedNotices.value[channelId] ?? null
  }

  function dismissNotice(channelId: string): void {
    delete changedNotices.value[channelId]
  }

  // ── Discount code ────────────────────────────────────────────────
  // Only the code is kept. Whether it still counts, and what it takes off, is
  // worked out fresh from the store's campaigns (src/storefront/campaigns.ts).
  const codes = ref<Record<string, string>>(readCodes())
  watch(codes, (value) => {
    try {
      sessionStorage.setItem(CODE_KEY, JSON.stringify(value))
    } catch {
      // Storage blocked: the code still applies for this page view.
    }
  }, { deep: true })

  function codeFor(channelId: string): string {
    return codes.value[channelId] ?? ''
  }

  function setCode(channelId: string, code: string): void {
    if (code.trim()) codes.value[channelId] = code.trim().toUpperCase()
    else delete codes.value[channelId]
  }

  // ── Trade prices ─────────────────────────────────────────────────
  // A line keeps its price as added. So when the shopper's trade discount on a
  // store is not the one its lines were priced at (they signed in or out, their
  // business account was approved or revoked, the price list changed), the lines
  // bought once are put at the prices the shopper is shown now. What the lines
  // are priced at is kept beside the cart, so a reload cannot leave trade prices
  // with a shopper who lost them. A shopper who never had a discount is never
  // re-priced: their lines stay as added.
  const tradePricedAt = ref<Record<string, number | string>>(readTrade())
  watch(tradePricedAt, (value) => {
    try {
      sessionStorage.setItem(TRADE_KEY, JSON.stringify(value))
    } catch {
      // Storage blocked: the cart is still re-priced for this page view.
    }
  }, { deep: true })

  /** `pct` is the shopper's discount on the store now (0: none), or the price lists they buy by where those have more to them; `products` the store's products as that shopper is shown them. */
  function followTradeDiscount(channelId: string, pct: number | string, products: readonly PricedProduct[]): void {
    if ((tradePricedAt.value[channelId] ?? 0) === pct) return
    if (linesFor(channelId).length) carts.value[channelId] = repriceLines(linesFor(channelId), products)
    if (pct) tradePricedAt.value[channelId] = pct
    else delete tradePricedAt.value[channelId]
  }

  /**
   * An approved trade buyer is offered no plan, so a subscription put in the cart
   * before they signed in is bought once instead, at the price they are shown
   * (`boughtOnce`). `products` as that shopper is shown them. A product sold only on
   * a plan (a starter kit) is taken out instead, and remembered for the cart page to say (planOnlyFor);
   * so is an item whose subscription and one-time line come to more than MAX_QTY together (cutFor).
   */
  function buyOnce(channelId: string, products: readonly PricedProduct[]): void {
    const lines = linesFor(channelId)
    if (!lines.some((line) => line.plan)) return
    const { lines: kept, dropped, cut: over } = boughtOnce(lines, products)
    carts.value[channelId] = kept
    if (over.length) cut.value[channelId] = over.map(({ line, asked }) => `${line.name}${line.variantTitle ? `, ${line.variantTitle}` : ''} (you had ${asked})`)
    if (dropped.length) planOnly.value[channelId] = [...new Set(dropped.map((line) => line.name))]
  }

  // What buyOnce took out because it is sold on a subscription only, and what it lowered,
  // for the cart page to say once. Remembered for this page view only.
  const planOnly = ref<Record<string, string[]>>({})
  const cut = ref<Record<string, string[]>>({})

  function planOnlyFor(channelId: string): string[] {
    return planOnly.value[channelId] ?? []
  }

  /** "Unwind (you had 120)", for each item buyOnce lowered to MAX_QTY. */
  function cutFor(channelId: string): string[] {
    return cut.value[channelId] ?? []
  }

  function dismissBoughtOnce(channelId: string): void {
    delete planOnly.value[channelId]
    delete cut.value[channelId]
  }

  // ── A cart for each company ──────────────────────────────────────
  // A buyer who buys for several companies has a cart for each. The one of the company they buy for now is the
  // store's cart; the others wait here, in this tab like it.
  const waiting = ref<Record<string, WaitingCart>>(readWaiting())
  const waitingKey = (channelId: string, companyId: string): string => `${channelId}:${companyId}`

  /** Puts the cart of the company being left aside, and brings back the one of the company being bought for. */
  function changeCompany(channelId: string, from: string, to: string): void {
    if (from === to) return
    const code = codeFor(channelId)
    waiting.value[waitingKey(channelId, from)] = { lines: linesFor(channelId), ...(code && { code }) }
    const back = waiting.value[waitingKey(channelId, to)]
    delete waiting.value[waitingKey(channelId, to)]
    carts.value[channelId] = back?.lines ?? []
    setCode(channelId, back?.code ?? '')
    dismissBoughtOnce(channelId)
    noteUnavailable(channelId, [])
    try {
      sessionStorage.setItem(WAITING_KEY, JSON.stringify(waiting.value))
    } catch {
      // Storage blocked: the other carts wait for this page view.
    }
  }
  /** How many items wait in a company's cart. */
  const waitingCount = (channelId: string, companyId: string): number =>
    (waiting.value[waitingKey(channelId, companyId)]?.lines ?? []).reduce((n, line) => n + line.qty, 0)

  // ── Order again ──────────────────────────────────────────────────
  // What an "Order again" could not put back in the cart, for the cart page to
  // say once. Remembered for this page view only.
  const unavailable = ref<Record<string, string[]>>({})
  const lowered = ref<Record<string, string[]>>({})

  /** The names of the lines that can no longer be bought, and why others hold fewer than that order did; none clears the note. */
  function noteUnavailable(channelId: string, names: string[], fewer: string[] = []): void {
    unavailable.value[channelId] = names
    lowered.value[channelId] = fewer
  }

  function unavailableFor(channelId: string): string[] {
    return unavailable.value[channelId] ?? []
  }

  function loweredFor(channelId: string): string[] {
    return lowered.value[channelId] ?? []
  }

  function count(channelId: string): number {
    return linesFor(channelId).reduce((n, l) => n + l.qty, 0)
  }

  function subtotal(channelId: string, currency: string): Money {
    return sum(linesFor(channelId).map((l) => lineTotal(l, currency)), currency)
  }

  return {
    carts, linesFor, add, setQty, remove, prune, clear, storeChanged, noticeFor, dismissNotice, count, subtotal, codeFor, setCode,
    followTradeDiscount, buyOnce, planOnlyFor, cutFor, dismissBoughtOnce, noteUnavailable, unavailableFor, loweredFor, changeCompany, waitingCount,
  }
})
