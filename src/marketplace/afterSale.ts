// What happens to a marketplace's orders after the sale, as the channel page shows it: the
// tracking Maropost sends back, the returns and the cancellations the marketplace sends in.
// Worked out from the channel's orders, the same way on every load. Pure: node:test loads it.

import { amountRefunded } from '../commerce/orderRules.ts'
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
  paymentStatus: string
  total: string
  /** What has been given back so far. Read with `amountRefunded`. */
  refunded?: string
  /** When the merchant cancelled it in Maropost. Absent: the marketplace or its buyer did, on the order's day. */
  cancelledAt?: string
  /** When the merchant shipped it in Maropost. Absent: it shipped on the order's day, as its timeline says. */
  shippedAt?: string
  customer: { name: string }
  courier: string | null
  trackingNumber: string | null
  lineItems: readonly { product: string; qty: number }[]
}

const DAY = 86_400_000

/** Local time on the order's day. */
function onItsDay(order: ChannelOrder, hours: number, minutes = 0): number {
  const [y, m, d] = order.date.split('-').map(Number) as [number, number, number]
  return new Date(y, m - 1, d, hours, minutes).getTime()
}

/** When the marketplace sent the order in: during its day, and never after `now` (today's orders spread over the day so far). */
export function placedAt(order: ChannelOrder, now: number): number {
  const at = onItsDay(order, 9) + (hashOf(`placed:${order.id}`) % 600) * 60_000
  if (at < now) return at
  const dayStart = onItsDay(order, 0)
  const minutesSoFar = Math.max(1, Math.floor((now - dayStart) / 60_000))
  return dayStart + (hashOf(`placed:${order.id}`) % minutesSoFar) * 60_000
}

/** Later on the day the order came in, the same moment for the same `salt`: the order's timeline has the day only. */
function laterThatDay(order: ChannelOrder, now: number, salt: string): number {
  const placed = placedAt(order, now)
  const until = Math.max(placed, Math.min(onItsDay(order, 23, 45), now - 30_000))
  return placed + Math.round((until - placed) * (10 + (hashOf(`${salt}:${order.id}`) % 80)) / 100)
}

const shippedTime = (order: ChannelOrder, now: number): number => (order.shippedAt ? Date.parse(order.shippedAt) : laterThatDay(order, now, 'shipped'))

// ── Fulfilment updates sent back ─────────────────────────────────────────────

export type FulfilmentUpdateStatus = 'confirmed' | 'sent' | 'resending'

export const FULFILMENT_UPDATE_LABELS: Record<FulfilmentUpdateStatus, string> = {
  confirmed: 'Confirmed',
  sent: 'Sent',
  resending: 'Resending',
}

export interface FulfilmentUpdate {
  orderId: number
  orderNumber: string
  marketplaceOrderId: string
  carrier: string
  trackingNumber: string
  sentAt: string
  status: FulfilmentUpdateStatus
  /** Why the marketplace refused it. Set only while it is sent again. */
  reason?: string
}

/** Its parcel has left. A label made for one still in the warehouse puts a tracking number on the order too. */
const hasShipped = (order: ChannelOrder): boolean => !!order.trackingNumber && !!order.courier && !/^(not ready|ready for fulfillment)$/i.test(order.fulfillmentStatus)

/**
 * One update per shipped order, newest first. A marketplace confirms it within a day; the few it refuses
 * at first are sent again by Cresco, so there is nothing for the merchant to fix.
 */
export function fulfilmentUpdatesFor(orders: readonly ChannelOrder[], marketplace: Marketplace, now: number): FulfilmentUpdate[] {
  return orders
    .filter(hasShipped)
    .map((order): FulfilmentUpdate => {
      const sentAt = shippedTime(order, now)
      const refused = hashOf(`${marketplace.id}:tracking:${order.id}`) % 40 === 0
      const status: FulfilmentUpdateStatus = now - sentAt >= DAY ? 'confirmed' : refused ? 'resending' : 'sent'
      return {
        orderId: order.id,
        orderNumber: order.orderNumber,
        marketplaceOrderId: marketplaceOrderIdFor(marketplace.brand, order.id),
        carrier: order.courier!,
        trackingNumber: order.trackingNumber!,
        sentAt: new Date(sentAt).toISOString(),
        status,
        ...(status === 'resending' ? { reason: `${marketplace.brandLabel} did not accept the carrier name "${order.courier}". Cresco is sending it again with the carrier's code.` } : {}),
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

/** Why the buyer of an order sent it back. */
export const returnReasonOf = (orderId: number): string => RETURN_REASONS[hashOf(`return-reason:${orderId}`) % RETURN_REASONS.length]!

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
 * When the buyer asked to return an order, or null when they did not. The orders that say so came back:
 * those marked Return Requested, and those refunded after they shipped. About one in twenty of the others
 * is on its way back now: it is refunded within eight days, so an older one would be on a refunded order.
 */
function returnRequestedAt(order: ChannelOrder, marketplace: Marketplace, now: number): number | null {
  const marked = order.fulfillmentStatus === 'Return Requested'
  // A cancelled order was never sent, so nothing comes back.
  if (order.status === 'Cancelled' || (!marked && !hasShipped(order))) return null
  const shipped = shippedTime(order, now)
  // A refund is dated three days after its order (src/business/orders.ts), so it was asked for before that.
  if (marked || order.status === 'Refunded') return Math.min(now - 30_000, shipped + DAY + (hashOf(`return-day:${order.id}`) % 23) * 3_600_000)
  if (hashOf(`${marketplace.id}:return:${order.id}`) % 20 !== 0) return null
  const at = shipped + (5 + (hashOf(`return-day:${order.id}`) % 9)) * DAY
  return at < now && now - at < 8 * DAY ? at : null
}

/** Returns the marketplace sent in, newest first. One is Refunded when its order's money went back; until then its age says how far it got. */
export function returnsFor(orders: readonly ChannelOrder[], marketplace: Marketplace, now: number): MarketplaceReturn[] {
  return orders
    .flatMap((order): MarketplaceReturn[] => {
      const requested = returnRequestedAt(order, marketplace, now)
      if (requested === null) return []
      const age = now - requested
      const status: ReturnStatus = amountRefunded(order) > 0 ? 'refunded'
        : order.fulfillmentStatus === 'Return Requested' || age < 2 * DAY ? 'requested'
        : age < 5 * DAY ? 'in_transit'
        : 'received'
      const line = order.lineItems[hashOf(`return-line:${order.id}`) % Math.max(1, order.lineItems.length)]
      return [{
        orderId: order.id,
        orderNumber: order.orderNumber,
        marketplaceOrderId: marketplaceOrderIdFor(marketplace.brand, order.id),
        customer: order.customer.name,
        item: line?.product ?? 'Item',
        qty: 1,
        reason: returnReasonOf(order.id),
        requestedAt: new Date(requested).toISOString(),
        status,
      }]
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
  /** Who cancelled: the merchant in Maropost, the buyer, or the marketplace itself. */
  by: 'merchant' | 'buyer' | 'marketplace'
  reason: string
  cancelledAt: string
}

const BUYER_REASONS = ['Ordered by mistake', 'Found it cheaper elsewhere', 'Delivery would take too long', 'Changed their mind'] as const

/** The channel's cancelled orders, newest first. A few the marketplace cancelled itself. */
export function cancellationsFor(orders: readonly ChannelOrder[], marketplace: Marketplace, now: number): MarketplaceCancellation[] {
  return orders
    .filter((order) => order.status === 'Cancelled')
    .map((order): MarketplaceCancellation => {
      const by = order.cancelledAt ? 'merchant' : hashOf(`${marketplace.id}:cancel-by:${order.id}`) % 5 === 0 ? 'marketplace' : 'buyer'
      return {
        orderId: order.id,
        orderNumber: order.orderNumber,
        marketplaceOrderId: marketplaceOrderIdFor(marketplace.brand, order.id),
        customer: order.customer.name,
        total: order.total,
        by,
        reason: by === 'merchant' ? 'Cancelled in Maropost'
          : by === 'marketplace' ? `${marketplace.brandLabel} cancelled it: not shipped within the handling time`
          : BUYER_REASONS[hashOf(`cancel-reason:${order.id}`) % BUYER_REASONS.length]!,
        cancelledAt: order.cancelledAt ?? new Date(laterThatDay(order, now, 'cancelled')).toISOString(),
      }
    })
    .sort((a, b) => Date.parse(b.cancelledAt) - Date.parse(a.cancelledAt))
}
