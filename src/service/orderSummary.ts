/**
 * What a support agent reads about an order from a ticket — shared by the ticket's
 * Orders panel and its tests. What they may do to it is in src/commerce/orderRules.ts.
 *
 * Pure: type-only imports, so `node --test` runs it (`npm run test:service`).
 */
import type { Order, OrderLineItem } from '../stores/useCommerce.ts'

export type OrderFacts = Pick<
  Order,
  'orderNumber' | 'date' | 'status' | 'fulfillmentStatus' | 'paymentStatus' | 'shipping' | 'total' | 'courier' | 'trackingNumber' | 'lineItems'
>

export const money = (value: string | number) =>
  Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' })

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
  const total = Number(order.total)
  const shipping = Number(order.shipping)
  // What the total holds beyond the lines and shipping: tax at a register, or a discount on the whole order.
  // A voided or refunded sale's total is zero or negative and says nothing about either.
  const rest = total > 0 && order.lineItems.length ? Math.round((total - shipping - order.lineItems.reduce((sum, item) => sum + lineTotal(item), 0)) * 100) / 100 : 0
  const lines = [
    `Order ${order.orderNumber} — placed ${formatOrderDate(order.date)}`,
    // What each line cost the customer, after its discount, so the lines add up to the total.
    ...order.lineItems.map(item =>
      `• ${item.product} × ${item.qty} — ${money(lineTotal(item))}${item.discountPct ? ` (${+item.discountPct.toFixed(1)}% off)` : ''}`),
    ...(shipping > 0 ? [`Shipping ${money(shipping)}`] : []),
    ...(rest < 0 ? [`Discount −${money(-rest)}`] : []),
    ...(rest > 0 ? [`Tax ${money(rest)}`] : []),
    // A refunded register sale carries its total as a minus.
    `Total ${money(Math.abs(Number(order.total)))} · ${order.status} · Payment ${order.paymentStatus.toLowerCase()}`,
  ]
  if (order.trackingNumber) lines.push(`Tracking: ${[order.courier, order.trackingNumber].filter(Boolean).join(' ')}`)
  return lines.join('\n')
}
