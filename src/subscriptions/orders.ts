// Subscriptions as Commerce's orders see them: what kind of order one is, and the
// orders the store's subscriptions will place in the coming days, by product, which
// a merchant plans stock from (an export of the next 30 days). Pure rules, like the
// modules beside it: no Vue, no Pinia, no `@/` imports, so `npm run test:subscriptions` runs them.

import type { CsvColumn } from '../utils/exportCsv.ts'
import { upcomingCharges } from './contracts.ts'
import type { SubscriptionContract } from './contracts.ts'
import type { LinePlan } from './plans.ts'

export type OrderKind = 'One-time' | 'Subscription first order' | 'Subscription recurring'
export const ORDER_KINDS: readonly OrderKind[] = ['One-time', 'Subscription first order', 'Subscription recurring']

/** What an order is, from its tags: a checkout line on a plan tags it Subscription, and a renewal adds Renewal. */
export function orderKind(tags: readonly string[]): OrderKind {
  if (!tags.includes('Subscription')) return 'One-time'
  return tags.includes('Renewal') ? 'Subscription recurring' : 'Subscription first order'
}

/**
 * An order line as the warehouse packs it. A line on a plan is bought by the
 * delivery, so one of a 3-month supply is three units, each a third of its price.
 */
export function packedLine(line: { qty: number; price: string; plan?: Pick<LinePlan, 'unitsPerDelivery'> }): { qty: number; unitPrice: number } {
  const units = line.plan?.unitsPerDelivery ?? 1
  return { qty: line.qty * units, unitPrice: Number(line.price) / units }
}

/** One product's renewals in the coming days: how many orders will ship it, and how many units in all. */
export interface UpcomingOrderRow {
  productId: number | null
  product: string
  sku: string
  /** Renewal orders that ship it. */
  orders: number
  /** Units across them: the subscription's quantity times the units in each delivery. */
  units: number
  /** The first of those charge dates, "YYYY-MM-DD". */
  firstOn: string
}

/** How far ahead the upcoming-orders export looks. */
export const UPCOMING_DAYS = 30

/** "YYYY-MM-DD" plus `days`, counted in UTC from the day's own numbers, so no time zone moves it. */
function addDays(date: string, days: number): string {
  const [year = 1970, month = 1, day = 1] = date.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

/**
 * The days from `today` to `end` a subscription's renewal is charged: every charge
 * date while it is active, a date that passed with no one charging it as today (the
 * dates after it follow from today); a renewal held for stock or payment once, on
 * the day it is tried again (today when that has passed). Paused, cancelled, and
 * held with no tries left: none.
 */
function chargeDays(contract: SubscriptionContract, today: string, end: string, days: number): string[] {
  if (contract.status === 'Payment failed') {
    const retry = contract.failure?.nextRetryOn
    const on = retry && retry < today ? today : retry
    return on && on <= end ? [on] : []
  }
  if (contract.status !== 'Active' || !contract.nextChargeOn || contract.nextChargeOn > end) return []
  const from = contract.nextChargeOn < today ? { ...contract, nextChargeOn: today } : contract
  // Enough dates to pass the end however short the interval: a weekly plan has at most five in 30 days.
  return upcomingCharges(from, Math.ceil(days / 7) + 2).filter((date) => date >= today && date <= end)
}

/**
 * The renewal orders the store's subscriptions place from `today` to `days` days
 * after it (chargeDays), by the product each ships (a renewal step's product, else
 * the subscription's own), with every charge date counted: a weekly plan's four or
 * five, a skipped delivery none. Ordered by product name.
 */
export function upcomingOrders(contracts: SubscriptionContract[], today: string, days = UPCOMING_DAYS): UpcomingOrderRow[] {
  const end = addDays(today, days)
  const rows = new Map<string, UpcomingOrderRow>()
  for (const contract of contracts) {
    const dates = chargeDays(contract, today, end, days)
    if (!dates.length) continue
    const step = contract.plan.renewsAs
    const ships = step
      ? { productId: step.productId, product: step.variantTitle ? `${step.name} (${step.variantTitle})` : step.name, sku: step.sku, units: step.qty }
      : { productId: contract.productId, product: contract.variantTitle ? `${contract.product} (${contract.variantTitle})` : contract.product, sku: contract.sku, units: contract.plan.unitsPerDelivery }
    const key = `${ships.productId ?? ''}|${ships.sku}`
    const row = rows.get(key) ?? { productId: ships.productId, product: ships.product, sku: ships.sku, orders: 0, units: 0, firstOn: dates[0]! }
    row.orders += dates.length
    row.units += dates.length * contract.qty * ships.units
    if (dates[0]! < row.firstOn) row.firstOn = dates[0]!
    rows.set(key, row)
  }
  return [...rows.values()].sort((a, b) => a.product.localeCompare(b.product) || a.sku.localeCompare(b.sku))
}

/** The export's columns, for downloadCsv (src/utils/exportCsv.ts). */
export const UPCOMING_ORDER_COLUMNS: CsvColumn<UpcomingOrderRow>[] = [
  { title: 'Product', value: 'product' },
  { title: 'SKU', value: 'sku' },
  { title: 'Orders', value: 'orders' },
  { title: 'Units', value: 'units' },
  { title: 'First order', value: 'firstOn' },
]
