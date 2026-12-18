// Sales Orders' rows: 921 sample orders, the live count, with the live mix the tabs show
// (852 completed, 4 processing, 1 waiting on payment, none on hold). Fictional (kit/seed.ts).
import { ago, money, person } from '../../../kit/seed'

export interface OrderRow {
  id: number
  number: number
  contactId: number
  contact: string
  fulfillment: 'Shipped' | 'Fulfilled' | 'Returned' | 'Ready For Fulfillment' | 'Not Ready'
  payment: 'Paid' | 'Requires Action' | 'Not Paid'
  status: 'Completed' | 'Processing' | 'Pending'
  exchanged: 'Yes' | 'No'
  channel: string
  tags: string
  net: string
  /** When it was added, for sorting; shown in the live date format. */
  added: number
}

export const ORDER_TOTAL = 921

export const orderRows: OrderRow[] = Array.from({ length: ORDER_TOTAL }, (_, i) => {
  const number = ORDER_TOTAL + 1 - i
  const p = person(i % 140)
  const processing = i === 3 || i === 11 || i === 27 || i === 40
  const pending = !processing && i % 14 === 9
  const status: OrderRow['status'] = processing ? 'Processing' : pending ? 'Pending' : 'Completed'
  return {
    id: 58_200 + number * 3,
    number,
    contactId: p.id,
    contact: p.email,
    fulfillment: processing ? 'Ready For Fulfillment' : pending ? 'Not Ready' : i % 31 === 2 ? 'Returned' : i % 5 === 0 ? 'Fulfilled' : 'Shipped',
    payment: i === 11 ? 'Requires Action' : pending ? 'Not Paid' : 'Paid',
    status,
    exchanged: i % 31 === 2 ? 'Yes' : 'No',
    channel: i % 4 === 1 ? 'Online Store' : 'POS',
    tags: i % 17 === 5 ? 'Wholesale' : 'N/A',
    net: money(25 + ((i * 3637 + 1234) % 41_000) / 100),
    added: ago(i * 0.065, i * 7).getTime(),
  }
})

/** The tabs, each a saved view with its filter, as live. */
export const VIEWS = [
  { key: 'all', label: 'All' },
  { key: 'processing', label: 'Processing', filter: { field: 'status', value: 'processing' } },
  { key: 'requires-action', label: 'Requires Action', filter: { field: 'payment', value: 'requires_action' } },
  { key: 'completed', label: 'Completed', filter: { field: 'status', value: 'completed' } },
  { key: 'on-hold', label: 'On Hold', filter: { field: 'fulfillment', value: 'on_hold' } },
] as const

export type FilterField = 'status' | 'payment' | 'fulfillment'
/** A chip's label, in the live list's words: "Status: processing". */
export const FIELD_LABEL: Record<FilterField, string> = { status: 'Status', payment: 'Payment status', fulfillment: 'Fulfillment status' }

/** The row's value as the live filter writes it (lowercase, snake_case). */
export function rawValue(row: OrderRow, field: FilterField): string {
  const text = field === 'status' ? row.status : field === 'payment' ? row.payment : row.fulfillment
  return text.toLowerCase().replace(/ /g, '_')
}

// The Filters drawer's lists, as live.
export const STATUS_ITEMS = ['completed', 'pending', 'processing', 'requires action', 'canceled']
export const PAYMENT_ITEMS = ['paid', 'not paid', 'partially paid', 'partially refunded', 'refunded', 'disputed', 'requires action']
export const FULFILLMENT_ITEMS = [
  'fulfilled', 'shipped', 'partially shipped', 'partially fulfilled', 'partially returned', 'ready for fulfillment',
  'returned', 'return requested', 'canceled', 'not ready', 'unapproved', 'on hold',
]
export const REGION_ITEMS = ['United States']
export const CHANNEL_ITEMS = ['POS', 'Online Store']
