// What a sale at a register came to, as its receipt says it, and what this browser keeps of the
// registers: the sales rung up here, and what was done here to a sample sale (a refund, a void, a
// note). Sample sales are made again on every start (src/business/storeSales.ts) and are never kept.
// Pure rules: no Vue, no Pinia, no `@/` imports, so `npm run test:pos` runs them in Node.

import { taxLabel } from '../b2b/tax.ts'
import { amountRefunded } from './orderRules.ts'
import { isOrderRefund } from './refunds.ts'
import type { OrderRefund } from './refunds.ts'
import type { SaleTotals } from '../views/Retail/pos/saleModel.ts'
import { refundRoute } from '../views/Retail/pos/splitPayment.ts'
import type { Order, OrderTimelineEvent } from '../stores/useCommerce'

// ── What it came to ──────────────────────────────────────────────────────────

export interface RegisterTotals extends SaleTotals {
  /** What rounding the cash to 5c added or took off. */
  rounding: number
  /** What was added for paying by card, and at what rate. Its tax is in `taxes`. */
  surcharge?: number
  surchargePct?: number
  /** Paid on top of the sale: not part of its total, and not given back with it. */
  tip?: number
}

const cents = (amount: number): number => Math.round(amount * 100)

/** The tax in a sale, added on top or already in its prices. */
export const taxIn = (totals: SaleTotals): number => totals.taxes.reduce((sum, tax) => sum + cents(tax.amount), 0) / 100

/**
 * Whether a sale was rung up by this time of its day. Today's sales stop at the clock, so another
 * day's are compared up to the same time.
 */
export function byThisTime(order: Pick<Order, 'pos'>, now: Date): boolean {
  if (!order.pos?.rungAt) return true
  const minuteOf = (at: Date): number => at.getHours() * 60 + at.getMinutes()
  return minuteOf(new Date(order.pos.rungAt)) <= minuteOf(now)
}

type TotalledOrder = Pick<Order, 'subtotal' | 'shipping' | 'total' | 'pos' | 'tax'>

/** What an order was for. A register sale's own total: refunding or voiding it changes `total`, not what was rung up. */
export function orderTotal(order: TotalledOrder): number {
  const totals = order.pos?.totals
  return totals ? (cents(totals.total) + cents(totals.rounding) + cents(totals.surcharge ?? 0)) / 100 : parseFloat(order.total)
}

/** The rows that add up to an order's total: a register sale's as on its receipt, any other's subtotal, shipping and the store's tax. */
export function totalRows(order: TotalledOrder): { label: string; amount: number }[] {
  const totals = order.pos?.totals
  if (!totals) return [{ label: 'Subtotal', amount: parseFloat(order.subtotal) }, { label: 'Shipping', amount: parseFloat(order.shipping) }, ...(order.tax && !order.tax.included ? [{ label: taxLabel(order.tax), amount: parseFloat(order.tax.amount) }] : [])]
  return [
    { label: 'Subtotal', amount: totals.subtotal },
    ...totals.discounts.map(({ label, amount }) => ({ label, amount })),
    ...(totals.taxMode === 'exclusive' ? taxRows(totals) : []),
    ...(totals.surcharge ? [{ label: surchargeLabel(totals.surchargePct), amount: totals.surcharge }] : []),
    ...(totals.rounding ? [{ label: 'Cash rounding', amount: totals.rounding }] : []),
  ]
}

export const surchargeLabel = (percent?: number): string => `Card surcharge${percent ? ` ${percent}%` : ''}`

/** Tax by rate: "GST 5%". */
export function taxRows(totals: SaleTotals): { label: string; amount: number }[] {
  return totals.taxes.map((tax) => ({ label: `${tax.label} ${+(tax.rate * 100).toFixed(3)}%`, amount: tax.amount }))
}

/** How each way of paying gets its money back. */
const GOES_BACK: Record<string, string> = { card: 'to the card', tap_to_pay: 'to the card that was tapped', gift_card: 'to the gift card', cash: 'in cash' }

/** Where `amount` more of a refund goes: "$154.00 to the card and $100.00 in cash". */
export function moneyGoes(order: Pick<Order, 'tenders' | 'paymentStatus' | 'total' | 'refunded'>, amount: number, money: (amount: number) => string): string {
  const parts = refundRoute(order.tenders ?? [], amountRefunded(order), amount).map((part) => `${money(part.amount)} ${GOES_BACK[part.type] ?? ''}`)
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0] ?? ''
}

/** The same, for a sale paid in more than one way. Empty for any other order, where there is only one place it can go. */
export function refundGoes(order: Pick<Order, 'tenders' | 'paymentStatus' | 'total' | 'refunded'>, amount: number, money: (amount: number) => string): string {
  return (order.tenders?.length ?? 0) < 2 ? '' : moneyGoes(order, amount, money)
}

// ── What the browser keeps ───────────────────────────────────────────────────

/** A sale rung up here, and the units it took from stock (by stock item), which a void puts back. */
export interface KeptSale {
  order: Order
  taken: Record<string, number>
}

/** What was done here to a sample sale. `entries` are the lines it added to the timeline. */
export type SampleChange = Pick<Order, 'status' | 'paymentStatus' | 'fulfillmentStatus' | 'total' | 'tags'>
  & { refunded?: string; /** The refunds given here. */ refunds?: OrderRefund[]; entries: OrderTimelineEvent[]; /** Units brought back, line by line. */ returned?: number[] }

export interface RegisterBook {
  /** Newest first. */
  sales: KeptSale[]
  /** By order id. */
  changes: Record<string, SampleChange>
}

/** The registers' books, by account id. */
export type RegisterBooks = Record<string, RegisterBook>

/** The change that puts a sample sale back the way it is now. */
export function changeOf(order: Order): SampleChange {
  // A sample sale's own refund has the time of its sale, and is made again with it.
  const refunds = (order.refunds ?? []).filter((refund) => refund.at !== order.pos?.rungAt)
  return {
    status: order.status,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    total: order.total,
    tags: [...order.tags],
    ...(order.refunded ? { refunded: order.refunded } : {}),
    ...(refunds.length ? { refunds: refunds.map((refund) => ({ ...refund })) } : {}),
    ...(order.lineItems.some((line) => line.returned) ? { returned: order.lineItems.map((line) => line.returned ?? 0) } : {}),
    entries: order.timeline.filter((entry) => entry.at).map((entry) => ({ ...entry })),
  }
}

/** Puts a kept change on a sample sale made again from its seed. */
export function applyChange(order: Order, change: SampleChange): void {
  const { entries, returned, refunds, ...rest } = change
  Object.assign(order, rest, { tags: [...change.tags] })
  if (refunds) order.refunds = [...(order.refunds ?? []), ...refunds.map((refund) => ({ ...refund }))]
  if (returned) order.lineItems.forEach((line, i) => { line.returned = returned[i] ?? 0 })
  if (change.status === 'Cancelled') order.lineItems.forEach((line) => { line.status = 'Cancelled' })
  order.timeline = [...order.timeline, ...entries.map((entry) => ({ ...entry }))]
}

/**
 * The next receipt number. Every number already used counts: the sales of every account, and those a
 * stock movement names (a browser from before sales were kept holds the movements of sales it lost).
 */
export function nextReceipt(newestSample: number, books: RegisterBooks, references: readonly (string | undefined)[]): number {
  const used = [...references, ...Object.values(books).flatMap((book) => book.sales.map((sale) => sale.order.orderNumber))]
  return used.reduce((max, number) => Math.max(max, /^POS-\d+$/.test(number ?? '') ? Number(number!.slice(4)) : 0), newestSample) + 1
}

// ── Reading it back ──────────────────────────────────────────────────────────

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const has = (value: Record<string, unknown>, type: 'string' | 'number', keys: string[]): boolean => keys.every((key) => typeof value[key] === type)
const isList = (value: unknown, of: (item: Record<string, unknown>) => boolean): boolean => Array.isArray(value) && value.every((item) => isObject(item) && of(item))

const isEntry = (entry: Record<string, unknown>): boolean => has(entry, 'number', ['id']) && has(entry, 'string', ['kind', 'text', 'date'])
const areRefunds = (value: unknown): boolean => value === undefined || (Array.isArray(value) && value.every(isOrderRefund))
const isTags = (value: unknown): boolean => Array.isArray(value) && value.every((tag) => typeof tag === 'string')

const maybeNumber = (value: Record<string, unknown>, keys: string[]): boolean => keys.every((key) => value[key] === undefined || typeof value[key] === 'number')

export function isRegisterTotals(value: unknown): value is RegisterTotals {
  return isObject(value) && has(value, 'number', ['subtotal', 'discountTotal', 'total', 'rounding']) && maybeNumber(value, ['surcharge', 'surchargePct', 'tip'])
    && (value.taxMode === 'inclusive' || value.taxMode === 'exclusive')
    && isList(value.discounts, (row) => has(row, 'string', ['key', 'label']) && has(row, 'number', ['amount']))
    && isList(value.taxes, (row) => has(row, 'string', ['label']) && has(row, 'number', ['rate', 'amount']))
}

function isKeptSale(value: Record<string, unknown>): boolean {
  const { order, taken } = value
  return isObject(taken) && Object.values(taken).every((units) => typeof units === 'number')
    && isObject(order) && has(order, 'number', ['id', 'itemCount'])
    && has(order, 'string', ['orderNumber', 'subtotal', 'shipping', 'total', 'status', 'paymentStatus', 'fulfillmentStatus', 'paymentMethod', 'date', 'currency'])
    && isObject(order.customer) && has(order.customer, 'string', ['name', 'email', 'avatar'])
    && isObject(order.pos) && has(order.pos, 'string', ['rungAt', 'locationId', 'registerId', 'staffId']) && isRegisterTotals(order.pos.totals)
    && isList(order.lineItems, (line) => has(line, 'string', ['product', 'sku', 'price', 'status']) && has(line, 'number', ['qty', 'discountPct']) && maybeNumber(line, ['returned']))
    && isList(order.tenders, (tender) => has(tender, 'string', ['type']) && has(tender, 'number', ['amount']) && maybeNumber(tender, ['tip']))
    && isList(order.timeline, isEntry) && isTags(order.tags) && areRefunds(order.refunds)
}

function isChange(value: unknown): boolean {
  return isObject(value) && has(value, 'string', ['status', 'paymentStatus', 'fulfillmentStatus', 'total'])
    && (value.refunded === undefined || typeof value.refunded === 'string') && isTags(value.tags) && isList(value.entries, isEntry) && areRefunds(value.refunds)
    && (value.returned === undefined || (Array.isArray(value.returned) && value.returned.every((units) => typeof units === 'number')))
}

/** Checks the whole of what was saved, sale by sale. */
export function isRegisterBooks(value: unknown): value is RegisterBooks {
  return isObject(value) && Object.values(value).every((book) => isObject(book)
    && isList(book.sales, isKeptSale) && isObject(book.changes) && Object.values(book.changes).every(isChange))
}
