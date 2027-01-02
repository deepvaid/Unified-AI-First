// The Refunds report (Analytics › Refunds): every refund as a row, and what the rows add up to by
// reason, by who gave it and by product. The rows of an order always come to what the order says was
// given back, so the report cannot disagree with the orders.
// Pure rules: no Vue, no Pinia, no `@/` imports, so `npm run test:commerce` runs them in Node.

import { localDayOf } from '../utils/localDate.ts'
import { refundRoute } from '../views/Retail/pos/splitPayment.ts'
import type { Order } from '../stores/useCommerce'
import { amountRefunded } from './orderRules.ts'
import type { OrderRefund } from './refunds.ts'
import { orderTotal } from './registerSales.ts'

export interface RefundedItem {
  sku: string
  product: string
  units: number
  /** Its part of the money given back. */
  amount: number
}

export interface RefundRow {
  id: string
  orderId: number
  orderNumber: string
  customer: string
  /** The day the money went back (yyyy-mm-dd). */
  day: string
  /** The store it was given at, or the online sales channel. */
  place: string
  /** Who gave it. Null: not recorded. */
  by: string | null
  reason: string | null
  amount: number
  /** The part handed over in cash. */
  cash: number
  /** Empty when only money was given back. */
  items: RefundedItem[]
  /** Whether the items went back into stock. Null: not recorded, or no item came back. */
  restocked: boolean | null
}

/** A sale the refunds are measured against. */
export interface SaleRow {
  day: string
  place: string
  /** Who rang it up, for a sale at a register. */
  by: string | null
  amount: number
}

export type RefundOrder = Pick<Order, 'id' | 'orderNumber' | 'customer' | 'date' | 'paymentStatus' | 'total' | 'refunded' | 'refunds' | 'lineItems' | 'tenders' | 'subtotal' | 'shipping' | 'salesChannel' | 'pos'>

/** Names for the ids a register sale keeps. An id it does not know comes back as it is. */
export interface Names {
  staff: (id: string) => string
  location: (id: string) => string
}

const cents = (amount: string | number): number => Math.round(Number(amount) * 100) || 0
const dollars = (amount: number): number => amount / 100
const sum = <T>(rows: readonly T[], of: (row: T) => number): number => dollars(rows.reduce((total, row) => total + cents(of(row)), 0))

const placeOf = (order: Pick<RefundOrder, 'pos' | 'salesChannel'>, names: Names): string => (order.pos ? names.location(order.pos.locationId) : order.salesChannel)

/** `amount` shared over the units that came back, by what each cost. The parts come to the amount to the cent. */
function itemsOf(order: RefundOrder, units: readonly number[], amount: number): RefundedItem[] {
  const worth = order.lineItems.map((line, i) => (units[i] ?? 0) * parseFloat(line.price) * (1 - line.discountPct / 100))
  const all = worth.reduce((total, part) => total + part, 0)
  let seen = 0
  let shared = 0
  return order.lineItems.flatMap((line, i) => {
    if (!units[i]) return []
    seen += worth[i]!
    const part = (all ? Math.round((amount * seen) / all) : 0) - shared
    shared += part
    return [{ sku: line.sku, product: line.product, units: units[i]!, amount: dollars(part) }]
  })
}

/** An order's refunds, oldest first. */
export function refundsOf(order: RefundOrder, names: Names): RefundRow[] {
  const total = cents(amountRefunded(order))
  if (total <= 0) return []
  const kept: OrderRefund[] = [...(order.refunds ?? [])]
  // Given back before refunds were kept one by one: all that is known is how much.
  const unrecorded = total - kept.reduce((given, refund) => given + cents(refund.amount), 0)
  if (unrecorded > 0) {
    // It went back before any refund given since; a sample sale's own refund has the time of its sale. An online order
    // has its local day alone: a refund is later on a later day, or with a time on the same one.
    const since = kept.findIndex(({ at }) => (order.pos?.rungAt ? at > order.pos.rungAt : localDayOf(at) + at.slice(10) > order.date))
    kept.splice(since < 0 ? kept.length : since, 0, { at: order.date, amount: dollars(unrecorded).toFixed(2) })
  }
  let before = 0
  return kept.flatMap((refund, i) => {
    const amount = Math.min(cents(refund.amount), total - before)
    if (amount <= 0) return []
    // Money for the whole order in one go is for everything on it, said or not.
    const units = refund.units ?? (order.paymentStatus === 'Refunded' && amount === total ? order.lineItems.map((line) => line.qty) : [])
    const items = itemsOf(order, units, amount)
    const cash = sum(refundRoute(order.tenders ?? [], dollars(before), dollars(amount)).filter((part) => part.type === 'cash'), (part) => part.amount)
    before += amount
    return [{
      id: `${order.id}-${i}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customer: order.customer.name,
      day: localDayOf(refund.at),
      place: refund.locationId ? names.location(refund.locationId) : placeOf(order, names),
      by: refund.by ? names.staff(refund.by) : null,
      reason: refund.reason || null,
      amount: dollars(amount),
      cash,
      items,
      restocked: items.length ? refund.restocked ?? null : null,
    }]
  })
}

/** What an order brought in, refunded later or not. Null: no money was taken for it. */
export function saleOf(order: RefundOrder, names: Names): SaleRow | null {
  if (!['Paid', 'Partially Refunded', 'Refunded'].includes(order.paymentStatus)) return null
  return { day: order.date, place: placeOf(order, names), by: order.pos ? names.staff(order.pos.staffId) : null, amount: Math.abs(orderTotal(order)) }
}

// ── What the rows add up to ──────────────────────────────────────────────────

export interface RefundTotals {
  amount: number
  count: number
  cash: number
  /** Given back without an item: a goodwill refund, or a part of the price. */
  withoutItem: number
  /** Items that did not go back into stock, and what was given back for them. */
  notRestocked: { units: number; amount: number }
  /** Items nobody has said it of: on their way back, or refunded without a word on them. */
  stockUnknown: number
  /** Refunds as a part of the sales in the same period, 0 to 1. Null: nothing sold. */
  share: number | null
}

const unitsOf = (rows: readonly RefundRow[]): number => rows.reduce((units, row) => units + row.items.reduce((n, item) => n + item.units, 0), 0)

export function refundTotals(rows: readonly RefundRow[], sales: readonly SaleRow[]): RefundTotals {
  const sold = sum(sales, (sale) => sale.amount)
  const lost = rows.filter((row) => row.restocked === false)
  const amount = sum(rows, (row) => row.amount)
  return {
    amount,
    count: rows.length,
    cash: sum(rows, (row) => row.cash),
    withoutItem: sum(rows.filter((row) => !row.items.length), (row) => row.amount),
    notRestocked: { units: unitsOf(lost), amount: sum(lost, (row) => row.amount) },
    stockUnknown: unitsOf(rows.filter((row) => row.restocked === null)),
    share: sold > 0 ? amount / sold : null,
  }
}

function grouped<T>(rows: readonly T[], keyOf: (row: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>()
  for (const row of rows) {
    const key = keyOf(row)
    const group = groups.get(key)
    if (group) group.push(row)
    else groups.set(key, [row])
  }
  return [...groups]
}

const largestFirst = <T extends { amount: number }>(rows: T[]): T[] => rows.sort((a, b) => b.amount - a.amount)

export interface ReasonRow {
  /** Null: no reason was given. */
  reason: string | null
  count: number
  amount: number
  /** Of all that was given back, 0 to 1. */
  share: number
}

export function byReason(rows: readonly RefundRow[]): ReasonRow[] {
  const total = sum(rows, (row) => row.amount)
  return largestFirst(grouped(rows, (row) => row.reason ?? '').map(([reason, given]) => {
    const amount = sum(given, (row) => row.amount)
    return { reason: reason || null, count: given.length, amount, share: total ? amount / total : 0 }
  }))
}

export interface GiverRow {
  /** Null: not recorded. */
  by: string | null
  /** Where the refunds were given. */
  places: string[]
  count: number
  amount: number
  cash: number
  /** Their refunds as a part of what they sold in the period, 0 to 1. Null: they do not ring up sales. */
  share: number | null
}

export function byGiver(rows: readonly RefundRow[], sales: readonly SaleRow[]): GiverRow[] {
  const sold = new Map(grouped(sales.filter((sale) => sale.by), (sale) => sale.by!).map(([by, own]) => [by, sum(own, (sale) => sale.amount)]))
  return largestFirst(grouped(rows, (row) => row.by ?? '').map(([by, given]) => {
    const amount = sum(given, (row) => row.amount)
    const own = sold.get(by)
    return { by: by || null, places: [...new Set(given.map((row) => row.place))], count: given.length, amount, cash: sum(given, (row) => row.cash), share: own ? amount / own : null }
  }))
}

export interface ItemRow {
  sku: string
  product: string
  units: number
  amount: number
  /** Units that did not go back into stock. */
  notRestocked: number
  /** Units nobody has said it of. */
  stockUnknown: number
  /** The reason most of its units came back for. */
  mainReason: string | null
}

export function byItem(rows: readonly RefundRow[]): ItemRow[] {
  const lines = rows.flatMap((row) => row.items.map((item) => ({ ...item, reason: row.reason, restocked: row.restocked })))
  const count = (some: typeof lines): number => some.reduce((units, line) => units + line.units, 0)
  return largestFirst(grouped(lines, (line) => line.sku).map(([sku, own]) => ({
    sku,
    product: own[0]!.product,
    units: count(own),
    amount: sum(own, (line) => line.amount),
    notRestocked: count(own.filter((line) => line.restocked === false)),
    stockUnknown: count(own.filter((line) => line.restocked === null)),
    mainReason: grouped(own, (line) => line.reason ?? '').sort((a, b) => count(b[1]) - count(a[1]))[0]![0] || null,
  })))
}
