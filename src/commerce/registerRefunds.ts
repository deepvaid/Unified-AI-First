// A refund at a register: what the items brought back come to, what can be handed over, and the points
// that go with it. How much may still go back at all is in orderRules.ts.
// Pure rules: no Vue, no Pinia, no `@/` imports, so `npm run test:pos` runs them in Node.

import { amountRefunded, leftToRefund } from './orderRules.ts'
import { orderTotal } from './registerSales.ts'
import { cashRound } from '../views/Retail/pos/saleModel.ts'
import { refundRoute } from '../views/Retail/pos/splitPayment.ts'
import type { Order, OrderLineItem } from '../stores/useCommerce'

type SoldOrder = Pick<Order, 'lineItems' | 'tenders' | 'paymentStatus' | 'total' | 'refunded' | 'subtotal' | 'shipping' | 'pos'>

const cents = (amount: number): number => Math.round(amount * 100)

/** Units of a line that have not come back yet. */
export const unitsLeft = (line: Pick<OrderLineItem, 'qty' | 'returned'>): number => Math.max(0, line.qty - (line.returned ?? 0))

/**
 * What `units` of each line cost the shopper: every discount, the tax and a card surcharge in. All the
 * items together come to the sale's total to the cent, however many visits they come back in.
 */
export function itemsRefund(order: SoldOrder, units: readonly number[]): number {
  const chosen = order.lineItems.map((line, i) => Math.min(Math.max(0, units[i] ?? 0), unitsLeft(line)))
  if (!chosen.some(Boolean)) return 0
  const left = leftToRefund(order)
  if (order.lineItems.every((line, i) => chosen[i] === unitsLeft(line))) return left
  const worth = order.lineItems.map((line) => line.qty * parseFloat(line.price) * (1 - line.discountPct / 100))
  const all = worth.reduce((sum, amount) => sum + amount, 0)
  const total = cents(orderTotal(order))
  let seen = 0
  let shared = 0
  let back = 0
  order.lineItems.forEach((line, i) => {
    seen += worth[i]!
    const share = (all ? Math.round((total * seen) / all) : 0) - shared
    shared += share
    const from = line.qty - unitsLeft(line)
    back += Math.round((share * (from + chosen[i]!)) / line.qty) - Math.round((share * from) / line.qty)
  })
  return Math.min(back, cents(left)) / 100
}

/**
 * What is really given back when `amount` is asked: its cash part goes in steps of 5c where the store
 * rounds cash, unless it is all that is left.
 */
export function payableRefund(order: SoldOrder, amount: number, rounds: boolean): number {
  const left = leftToRefund(order)
  if (!rounds || cents(amount) >= cents(left)) return Math.min(amount, left)
  const cash = refundRoute(order.tenders ?? [], amountRefunded(order), amount)
    .filter((part) => part.type === 'cash')
    .reduce((sum, part) => sum + cents(part.amount), 0) / 100
  return Math.min(left, (cents(amount) - cents(cash) + cents(cashRound(cash))) / 100)
}

/** Loyalty points a refund takes back, one per dollar as the sale gave them: refunds in parts come to the points of the whole. */
export function pointsBack(total: number, refundedBefore: number, amount: number): number {
  const kept = (refunded: number): number => Math.round((cents(total) - cents(refunded)) / 100)
  return kept(refundedBefore) - kept(refundedBefore + amount)
}
