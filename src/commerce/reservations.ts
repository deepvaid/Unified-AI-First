// What is held back from sale, and what that leaves to hold. Pure rules: no Vue, no Pinia, no `@/`
// imports, so `npm run test:commerce` runs them in Node.
//
// An order holds what it bought until it ships. A store order took its units off the stock count as it
// was placed; a sample order never did, so its units are still in the count. A hold made by hand never
// takes anything off the count.

import { orderItems } from './webOrderStock.ts'
import type { StockItem, StockedProduct, TakenUnits } from './webOrderStock.ts'

export interface HeldUnits extends StockItem {
  location: string
  /** The units are off the stock count already. */
  offCount: boolean
}

/** What a store order took, and whether its units are back in the count (cancelled, or the store was restored). */
export interface OrderTaken {
  taken: readonly TakenUnits[]
  settled?: boolean
}

/**
 * The units an order holds, one entry for each item and place. A store order holds what it took, where it
 * took it (units past what there was are owed, not held); a sample order holds its lines at `location`.
 */
export function heldUnits(lines: Parameters<typeof orderItems>[0], products: readonly StockedProduct[], location: string, record?: OrderTaken): HeldUnits[] {
  if (!record) return orderItems(lines, products).map((item) => ({ ...item, location, offCount: false }))
  return record.taken.map((item) => ({ ...item, offCount: !record.settled }))
}

/** What can still be held at a place: its count, less what is held there and still in the count. */
export function availableToHold(counted: number, holds: readonly { qty: number; offCount?: boolean }[]): number {
  return Math.max(0, counted - holds.reduce((sum, hold) => sum + (hold.offCount ? 0 : hold.qty), 0))
}
