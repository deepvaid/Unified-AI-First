// A day at the registers, as Retail's overview shows it: what sold hour by hour, in which store, by
// whom, and what. Pure: no Vue, no Pinia, no `@/` imports, so node:test can load it (tests/commerce/).

import { amountRefunded } from './orderRules.ts'
import type { Order } from '../stores/useCommerce'

export type RegisterSale = Pick<Order, 'date' | 'status' | 'total' | 'paymentStatus' | 'refunded' | 'lineItems' | 'pos'>

/** The hours the stores trade: nine in the morning to eight at night. */
const OPENS = 9
const LAST_HOUR = 19

const cents = (amount: number): number => Math.round(amount * 100) / 100

/** What a sale brought in: its total, less what was given back. */
export const saleAmount = (order: RegisterSale): number => cents(parseFloat(order.total) - amountRefunded(order))

/** The sales that went through on `date` in these stores. One voided, refunded in full or parked is not a sale. */
export const salesOn = <T extends RegisterSale>(orders: readonly T[], date: string, locationIds: readonly string[]): T[] =>
  orders.filter((order) => order.date === date && order.status === 'Completed' && !!order.pos && locationIds.includes(order.pos.locationId))

const hourOf = (order: RegisterSale): number => (order.pos?.rungAt ? new Date(order.pos.rungAt).getHours() : OPENS)

/** The hours to draw for these days: opening hours, stretched to a sale rung up outside them. */
export function tradingHours(...days: readonly (readonly RegisterSale[])[]): number[] {
  const hours = days.flat().map(hourOf)
  const from = Math.min(OPENS, ...hours)
  return Array.from({ length: Math.max(LAST_HOUR, ...hours) - from + 1 }, (_, i) => from + i)
}

/** What was taken in each of `hours`. */
export const takenByHour = (sales: readonly RegisterSale[], hours: readonly number[]): number[] =>
  hours.map((hour) => cents(sales.filter((sale) => hourOf(sale) === hour).reduce((sum, sale) => sum + saleAmount(sale), 0)))

/** "9 am", "12 pm". */
export const hourLabel = (hour: number): string => `${hour % 12 || 12} ${hour < 12 ? 'am' : 'pm'}`

export interface Takings {
  amount: number
  count: number
}

/** What each store, or each person at the register, took. */
export function takingsBy(sales: readonly RegisterSale[], key: 'locationId' | 'staffId'): Map<string, Takings> {
  const by = new Map<string, Takings>()
  for (const sale of sales) {
    const held = by.get(sale.pos![key]) ?? { amount: 0, count: 0 }
    by.set(sale.pos![key], { amount: cents(held.amount + saleAmount(sale)), count: held.count + 1 })
  }
  return by
}

export interface BestSeller {
  sku: string
  name: string
  units: number
  /** Shelf price less any markdown on the line. */
  amount: number
}

/** The products sold most, by units and then by money. Units brought back don't count. */
export function bestSellers(sales: readonly RegisterSale[], limit: number): BestSeller[] {
  const by = new Map<string, BestSeller>()
  for (const line of sales.flatMap((sale) => sale.lineItems)) {
    const units = line.qty - (line.returned ?? 0)
    if (units <= 0) continue
    const held = by.get(line.sku) ?? { sku: line.sku, name: line.product, units: 0, amount: 0 }
    held.units += units
    held.amount = cents(held.amount + units * parseFloat(line.price) * (1 - line.discountPct / 100))
    by.set(line.sku, held)
  }
  return [...by.values()].sort((a, b) => b.units - a.units || b.amount - a.amount).slice(0, limit)
}
