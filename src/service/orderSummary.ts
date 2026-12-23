/**
 * What a support agent reads about an order from a ticket — shared by the ticket's
 * Orders panel and its tests. What they may do to it is in src/commerce/orderRules.ts.
 *
 * Pure: no Vue, no Pinia, no `@/` imports, so `node --test` runs it (`npm run test:service`).
 */
import { orderStatusOf } from '../commerce/orderRules.ts'
import { orderTotal, totalRows } from '../commerce/registerSales.ts'
import type { Order, OrderLineItem } from '../stores/useCommerce.ts'
import { formatMoneyParts } from '../utils/formatMoneyParts.ts'

export type OrderFacts = Pick<
  Order,
  'orderNumber' | 'date' | 'status' | 'fulfillmentStatus' | 'paymentStatus' | 'subtotal' | 'shipping' | 'total' | 'currency' | 'courier' | 'trackingNumber' | 'lineItems' | 'pos'
>

/** An amount in the order's own currency: "$12.50", "A$12.50". */
export const money = (value: string | number, currency = 'USD') => formatMoneyParts(Number(value), currency).formatted

/** Order dates are local day keys (YYYY-MM-DD); read them as local midnight, not UTC. */
export function formatOrderDate(dayKey: string): string {
  const date = new Date(`${dayKey}T00:00:00`)
  if (Number.isNaN(date.getTime())) return dayKey
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** Price × quantity after the line's discount. */
export function lineTotal(item: Pick<OrderLineItem, 'qty' | 'price' | 'discountPct'>): number {
  return item.qty * parseFloat(item.price) * (1 - item.discountPct / 100)
}

export function itemsLabel(order: Pick<Order, 'lineItems'>): string {
  const units = order.lineItems.reduce((sum, item) => sum + item.qty, 0)
  return `${units} item${units === 1 ? '' : 's'}`
}

/** What they bought, in one line: the first product, then how many other lines. */
export function productsLabel(order: Pick<Order, 'lineItems'>): string {
  const [first, ...rest] = order.lineItems
  if (!first) return 'No items'
  return rest.length ? `${first.product} + ${rest.length} more` : first.product
}

/**
 * The block "Insert in reply" puts into the composer (plain text — the
 * composer isn't rich text yet). Written for the customer, not for the agent.
 */
export function orderSummaryText(order: OrderFacts): string {
  const inOrder = (amount: number) => money(amount, order.currency)
  const lines = [
    `Order ${order.orderNumber} — placed ${formatOrderDate(order.date)}`,
    // What each line cost the customer, after its discount, so the lines add up to the total.
    ...order.lineItems.map(item =>
      `• ${item.product} × ${item.qty} — ${inOrder(lineTotal(item))}${item.discountPct ? ` (${+item.discountPct.toFixed(1)}% off)` : ''}`),
    ...besideLines(order).map(({ label, amount }) => `${label} ${amount < 0 ? '−' : ''}${inOrder(Math.abs(amount))}`),
    `Total ${inOrder(orderTotal(order))} · ${orderStatusOf(order)} · Payment ${order.paymentStatus.toLowerCase()}`,
  ]
  if (order.trackingNumber) lines.push(`Tracking: ${[order.courier, order.trackingNumber].filter(Boolean).join(' ')}`)
  return lines.join('\n')
}

/** What the total holds beyond the lines: shipping and a discount on the whole order; tax, a card surcharge or cash rounding at a register. */
function besideLines(order: OrderFacts): { label: string; amount: number }[] {
  // The first rows of a register sale are its goods and their discounts, which its lines have already.
  if (order.pos) return totalRows(order).slice(1 + order.pos.totals.discounts.length)
  const total = Number(order.total)
  const shipping = Number(order.shipping)
  // A total of zero says nothing about a discount.
  const off = total > 0 && order.lineItems.length ? Math.round((total - shipping - order.lineItems.reduce((sum, item) => sum + lineTotal(item), 0)) * 100) / 100 : 0
  return [{ label: 'Shipping', amount: shipping }, { label: 'Discount', amount: Math.min(0, off) }].filter((row) => row.amount !== 0)
}
