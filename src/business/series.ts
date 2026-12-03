// Totals worked out once from the order facts, for the pages and dashboards that state them: no page
// re-adds thousands of orders itself, and none types a total in.
//
// Pure, and imports by relative `.ts` path so node:test can load it (tests/business/).

import { BUSINESS, REVENUE_30D } from './profile.ts'
import type { OrderFact } from './orders.ts'

export interface DayTotal {
  /** 0 is today. */
  daysAgo: number
  orders: number
  revenue: number
}

/** Orders and revenue per day, today first, for every day of the history (a day with none reads 0). */
export function dailyTotals(facts: readonly OrderFact[]): DayTotal[] {
  const days: DayTotal[] = Array.from({ length: BUSINESS.historyDays }, (_, daysAgo) => ({ daysAgo, orders: 0, revenue: 0 }))
  for (const fact of facts) {
    const day = days[fact.daysAgo]
    if (!day) continue
    day.orders += 1
    day.revenue += fact.total
  }
  for (const day of days) day.revenue = Math.round(day.revenue * 100) / 100
  return days
}

/** Orders and revenue over the days `from` (inclusive) to `to` (exclusive) days ago. */
export function windowTotal(days: readonly DayTotal[], from: number, to: number): { orders: number; revenue: number } {
  const inside = days.filter((day) => day.daysAgo >= from && day.daysAgo < to)
  return { orders: inside.reduce((sum, day) => sum + day.orders, 0), revenue: Math.round(inside.reduce((sum, day) => sum + day.revenue, 0) * 100) / 100 }
}

/**
 * What each product took over the days `from` (inclusive) to `to` (exclusive) days ago, counted from
 * the order lines, best seller first: the catalogue index and its revenue.
 */
export function productRevenue(facts: readonly OrderFact[], from: number, to: number): Array<{ product: number; revenue: number }> {
  const taken = new Map<number, number>()
  for (const fact of facts) {
    if (fact.daysAgo < from || fact.daysAgo >= to) continue
    for (const line of fact.lines) taken.set(line.product, (taken.get(line.product) ?? 0) + line.price * line.qty)
  }
  return [...taken.entries()]
    .map(([product, revenue]) => ({ product, revenue: Math.round(revenue * 100) / 100 }))
    .sort((a, b) => b.revenue - a.revenue || a.product - b.product)
}

/**
 * How a scooter shop's year goes, January first (mean 1): quiet in the cold months, busiest from
 * spring to midsummer, with a second rise for the holidays.
 */
export const SEASON = [0.74, 0.78, 0.95, 1.1, 1.2, 1.22, 1.16, 1.08, 0.98, 0.9, 0.97, 0.92] as const

export interface MonthTotal {
  /** "2026-11" */
  month: string
  revenue: number
  orders: number
}

/**
 * The twelve months up to and including the one before `today`'s, oldest first, for a report that
 * looks further back than the 60 days of orders the app holds. A month is the business's usual
 * revenue, shaped by the season and a little smaller the further back it is (the shop is growing).
 */
export function monthlyTotals(today: Date, months = 12): MonthTotal[] {
  const perOrder = REVENUE_30D / (BUSINESS.webRevenue30d / BUSINESS.averageWebOrder + BUSINESS.storeRevenue30d / 95)
  return Array.from({ length: months }, (_, i) => {
    const back = months - i
    const date = new Date(today.getFullYear(), today.getMonth() - back, 1)
    // About 1% a month of growth: a year ago the shop took roughly 11% less.
    const revenue = Math.round(REVENUE_30D * SEASON[date.getMonth()]! * 0.99 ** back)
    return { month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`, revenue, orders: Math.round(revenue / perOrder) }
  })
}
