// What happens to a marketplace's orders after the sale, as the channel page shows it: the
// tracking Maropost sends back, the returns and the cancellations the marketplace sends in.
// Worked out from the channel's orders, the same way on every load. Pure: node:test loads it.

import { marketplaceOrderIdFor, type Marketplace } from './catalog.ts'
import { hashOf } from './random.ts'

/** The parts of an order (src/stores/useCommerce.ts Order) these views read. */
export interface ChannelOrder {
  id: number
  orderNumber: string
  /** Local date key, yyyy-mm-dd. */
  date: string
  status: string
  fulfillmentStatus: string
  total: string
  customer: { name: string }
  courier: string | null
  trackingNumber: string | null
  lineItems: readonly { product: string; qty: number }[]
}

const DAY = 86_400_000

/** Noon on the order's day, a few minutes moved by the order so the times differ. */
function orderTime(order: ChannelOrder, salt: string): number {
  const [y, m, d] = order.date.split('-').map(Number) as [number, number, number]
  return new Date(y, m - 1, d, 9).getTime() + (hashOf(`${salt}:${order.id}`) % 600) * 60_000
}

/**
 * `at`, or when that is still to come, a time in the last few hours (the same for the same `salt`) so
 * recent events do not all land on one minute — but never before the order came in.
 */
function notAfter(at: number, now: number, salt: string, order: ChannelOrder): number {
  if (at < now - 60_000) return at
  const spread = now - (5 + (hashOf(salt) % 240)) * 60_000
  return Math.min(now - 30_000, Math.max(placedAt(order, now) + 60_000, spread))
}

/** When the marketplace sent the order in: during its day, and never after `now` (today's orders spread over the day so far). */
export function placedAt(order: ChannelOrder, now: number): number {
  const at = orderTime(order, 'placed')
  if (at < now) return at
  const [y, m, d] = order.date.split('-').map(Number) as [number, number, number]
  const dayStart = new Date(y, m - 1, d).getTime()
  const minutesSoFar = Math.max(1, Math.floor((now - dayStart) / 60_000))
  return dayStart + (hashOf(`placed:${order.id}`) % minutesSoFar) * 60_000
}

// ── Fulfilment updates sent back ─────────────────────────────────────────────

export type FulfilmentUpdateStatus = 'confirmed' | 'sent' | 'failed'

export const FULFILMENT_UPDATE_LABELS: Record<FulfilmentUpdateStatus, string> = {
  confirmed: 'Confirmed',
  sent: 'Sent',
  failed: 'Failed',
}

export interface FulfilmentUpdate {
  orderId: number
  orderNumber: string
  marketplaceOrderId: string
  carrier: string
  trackingNumber: string
  sentAt: string
  status: FulfilmentUpdateStatus
  /** Why the marketplace refused it. Set only when failed. */
  reason?: string
}

/** One update per shipped order, newest first. A marketplace confirms it within a day. */
export function fulfilmentUpdatesFor(orders: readonly ChannelOrder[], marketplace: Marketplace, now: number): FulfilmentUpdate[] {
  return orders
    .filter((order) => order.trackingNumber && order.courier)
    .map((order): FulfilmentUpdate => {
      const sentAt = notAfter(orderTime(order, 'shipped') + 6 * 3_600_000, now, `sent:${order.id}`, order)
      const failed = hashOf(`${marketplace.id}:tracking:${order.id}`) % 40 === 0
      const status: FulfilmentUpdateStatus = failed ? 'failed' : now - sentAt < DAY ? 'sent' : 'confirmed'
      return {
        orderId: order.id,
        orderNumber: order.orderNumber,
        marketplaceOrderId: marketplaceOrderIdFor(marketplace.brand, order.id),
        carrier: order.courier!,
        trackingNumber: order.trackingNumber!,
        sentAt: new Date(sentAt).toISOString(),
        status,
        ...(failed ? { reason: `${marketplace.brandLabel} did not accept the carrier name "${order.courier}". Cresco will resend it with the carrier's code.` } : {}),
      }
    })
    .sort((a, b) => Date.parse(b.sentAt) - Date.parse(a.sentAt))
}

// ── Returns ──────────────────────────────────────────────────────────────────

export type ReturnStatus = 'requested' | 'in_transit' | 'received' | 'refunded'

export const RETURN_STATUS_LABELS: Record<ReturnStatus, string> = {
  requested: 'Requested',
  in_transit: 'In transit',
  received: 'Received',
  refunded: 'Refunded',
}

const RETURN_REASONS = ['Arrived damaged', 'No longer needed', 'Not as described', 'Wrong item sent', 'Better price elsewhere'] as const

export interface MarketplaceReturn {
  orderId: number
  orderNumber: string
  marketplaceOrderId: string
  customer: string
  item: string
  qty: number
  reason: string
  requestedAt: string
  status: ReturnStatus
}

/**
 * Returns the marketplace sent in: every order marked Return Requested, and about one in twenty
 * of the orders shipped over a week ago. Newest first; how far each got depends on its age.
 */
export function returnsFor(orders: readonly ChannelOrder[], marketplace: Marketplace, now: number): MarketplaceReturn[] {
  return orders
    .filter((order) => {
      if (order.fulfillmentStatus === 'Return Requested') return true
      return !!order.trackingNumber && now - orderTime(order, 'placed') > 7 * DAY && hashOf(`${marketplace.id}:return:${order.id}`) % 20 === 0
    })
    .map((order): MarketplaceReturn => {
      const requested = order.fulfillmentStatus === 'Return Requested'
        ? notAfter(orderTime(order, 'return') + DAY, now, `return:${order.id}`, order)
        : notAfter(orderTime(order, 'return') + (5 + (hashOf(`return-day:${order.id}`) % 9)) * DAY, now, `return:${order.id}`, order)
      const age = now - requested
      const status: ReturnStatus = order.fulfillmentStatus === 'Return Requested' || age < 2 * DAY ? 'requested'
        : age < 5 * DAY ? 'in_transit'
        : age < 8 * DAY ? 'received'
        : 'refunded'
      const line = order.lineItems[hashOf(`return-line:${order.id}`) % Math.max(1, order.lineItems.length)]
      return {
        orderId: order.id,
        orderNumber: order.orderNumber,
        marketplaceOrderId: marketplaceOrderIdFor(marketplace.brand, order.id),
        customer: order.customer.name,
        item: line?.product ?? 'Item',
        qty: 1,
        reason: RETURN_REASONS[hashOf(`return-reason:${order.id}`) % RETURN_REASONS.length]!,
        requestedAt: new Date(requested).toISOString(),
        status,
      }
    })
    .sort((a, b) => Date.parse(b.requestedAt) - Date.parse(a.requestedAt))
}

// ── Cancellations ────────────────────────────────────────────────────────────

export interface MarketplaceCancellation {
  orderId: number
  orderNumber: string
  marketplaceOrderId: string
  customer: string
  total: string
  /** Who cancelled: the buyer, or the marketplace itself. */
  by: 'buyer' | 'marketplace'
  reason: string
  cancelledAt: string
}

const BUYER_REASONS = ['Ordered by mistake', 'Found it cheaper elsewhere', 'Delivery would take too long', 'Changed their mind'] as const

/** The channel's cancelled orders, newest first. A few the marketplace cancelled itself. */
export function cancellationsFor(orders: readonly ChannelOrder[], marketplace: Marketplace, now: number): MarketplaceCancellation[] {
  return orders
    .filter((order) => order.status === 'Cancelled')
    .map((order): MarketplaceCancellation => {
      const byMarketplace = hashOf(`${marketplace.id}:cancel-by:${order.id}`) % 5 === 0
      return {
        orderId: order.id,
        orderNumber: order.orderNumber,
        marketplaceOrderId: marketplaceOrderIdFor(marketplace.brand, order.id),
        customer: order.customer.name,
        total: order.total,
        by: byMarketplace ? 'marketplace' : 'buyer',
        reason: byMarketplace
          ? `${marketplace.brandLabel} cancelled it: not shipped within the handling time`
          : BUYER_REASONS[hashOf(`cancel-reason:${order.id}`) % BUYER_REASONS.length]!,
        cancelledAt: new Date(notAfter(orderTime(order, 'cancelled') + 2 * 3_600_000, now, `cancelled:${order.id}`, order)).toISOString(),
      }
    })
    .sort((a, b) => Date.parse(b.cancelledAt) - Date.parse(a.cancelledAt))
}
