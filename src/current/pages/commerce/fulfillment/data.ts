// Fulfillments' rows: 8 records, the live count, each one of Sales Orders' orders (read-only) with
// that order's lines (../orders/[orderId]/data.ts), so the Order link and the detail page show the same
// order. Three are still being worked (Picked, Packed) and five have shipped, as live. Fictional.
import { orderRows, PAYMENT_ITEMS, CHANNEL_ITEMS } from '../orders/data'
import { CITIES, orderDetail, type OrderDetail } from '../orders/[orderId]/data'

export type FulfillmentStatus = 'Picked' | 'Packed' | 'Shipped'

export interface FulfillmentRow {
  /** The internal id in the detail page's address. */
  id: number
  /** The number the list shows ("#8"). */
  number: number
  order: OrderDetail
  location: string
  status: FulfillmentStatus
  productQty: string
  /** When it was created, for sorting; shown in the live date format. */
  createdAt: number
}

/** The account's fulfillment locations, after "All Locations". */
export const LOCATIONS = CITIES.map((c) => c.city)
export const ALL_LOCATIONS = 'All Locations'

// Which of Sales Orders' rows have a fulfillment, newest first, and where each one stands.
const PICKS: [orderIndex: number, status: FulfillmentStatus][] = [
  [1, 'Shipped'], [3, 'Picked'], [4, 'Shipped'], [6, 'Shipped'], [7, 'Shipped'], [8, 'Shipped'], [11, 'Picked'], [27, 'Packed'],
]

export const fulfillmentRows: FulfillmentRow[] = PICKS.map(([orderIndex, status], k) => {
  const order = orderDetail(orderRows[orderIndex]!)
  const number = PICKS.length - k
  return {
    id: 7300 + number,
    number,
    order,
    location: order.address.city,
    status,
    productQty: String(order.itemCount).padStart(2, '0'),
    createdAt: order.row.added + 3 * 60_000,
  }
})

/** The fulfillment with this id, or the first one when there is none. */
export function findFulfillment(id: string | number): FulfillmentRow {
  return fulfillmentRows.find((row) => String(row.id) === String(id)) ?? fulfillmentRows[0]!
}

/** The step a fulfillment is on (1-based: Pick, Pack, Pick Carrier, Shipped) and the button for the next one. */
export const STEPS = ['Pick', 'Pack', 'Pick Carrier', 'Shipped']
export const STEP_OF: Record<FulfillmentStatus, number> = { Picked: 1, Packed: 2, Shipped: 4 }

// The Filters drawer's lists. Order Status is live's list; the others were not opened, so they take
// Sales Orders' lists (Payment Status, Sales Channel) and this queue's own statuses.
export const ORDER_STATUS_ITEMS = ['completed', 'pending', 'processing', 'requires action', 'canceled']
export { PAYMENT_ITEMS, CHANNEL_ITEMS }
export const FULFILLMENT_ITEMS = ['picked', 'packed', 'shipped']

export interface FulfillmentFilters {
  status?: string
  payment?: string
  fulfillment?: string
  channel?: string
  /** "2026-12-15" */
  created?: string
}

const pad = (n: number) => String(n).padStart(2, '0')
const dayOf = (at: number) => {
  const d = new Date(at)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function matches(row: FulfillmentRow, filters: FulfillmentFilters): boolean {
  const o = row.order.row
  return (!filters.status || o.status.toLowerCase() === filters.status)
    && (!filters.payment || o.payment.toLowerCase() === filters.payment)
    && (!filters.fulfillment || row.status.toLowerCase() === filters.fulfillment)
    && (!filters.channel || o.channel === filters.channel)
    && (!filters.created || dayOf(row.createdAt) === filters.created)
}

/** How many units of a product the location still holds, for Change Location. */
export function availableQty(productId: number, location: string): number {
  return 4 + ((productId * 7 + location.length * 13) % 90)
}
