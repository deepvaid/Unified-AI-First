import { ago } from '../../../../kit/seed'

export interface ReasonRow {
  id: number
  label: string
  description: string
  value: string
  type: string
  addedAt: Date
  updatedAt: Date
}

const HOLD = 'Fulfillment Hold'
const CANCEL = 'Cancelation'

const SEED: [string, string, string, string][] = [
  ['Other', 'The fulfillment is on hold for a reason that is not in the list.', 'other', HOLD],
  ['Damaged or missing item', 'An item is damaged or missing from the fulfillment.', 'damaged_or_missing_item', HOLD],
  ['Customer request', 'The customer asked for the fulfillment to wait.', 'customer_request', HOLD],
  ['Awaiting payment', 'The fulfillment is waiting on payment before it can ship.', 'awaiting_payment', HOLD],
  ['Address issue', 'The delivery address needs to be corrected before the fulfillment can continue.', 'address_issue', HOLD],
  ['Stock discrepancy', 'Counted stock does not match the fulfillment.', 'stock_discrepancy', HOLD],
  ['Shipping not available to location', 'Order could not be delivered to the customer\'s selected location.', 'shipping_not_available_to_location', CANCEL],
  ['Customer changed mind', 'The customer no longer wants the order.', 'customer_changed_mind', CANCEL],
  ['Fraud suspected', 'The order looks fraudulent and was stopped.', 'fraud_suspected', CANCEL],
  ['Out of stock', 'The items ordered are no longer available.', 'out_of_stock', CANCEL],
  ['Duplicate order', 'The same order was placed more than once.', 'duplicate_order', CANCEL],
  ['Payment declined', 'The payment could not be taken.', 'payment_declined', CANCEL],
  ['Pricing error', 'The order was placed at a wrong price.', 'pricing_error', CANCEL],
  ['Carrier delay', 'The carrier cannot collect the parcel on time.', 'carrier_delay', HOLD],
  ['Gift message pending', 'Waiting on the gift message from the customer.', 'gift_message_pending', HOLD],
  ['Verification needed', 'Identity check is needed before shipping.', 'verification_needed', HOLD],
  ['Bulk order review', 'A large order needs a manual review.', 'bulk_order_review', HOLD],
  ['Customer unreachable', 'The customer could not be contacted.', 'customer_unreachable', CANCEL],
  ['Wrong item ordered', 'The customer picked the wrong item.', 'wrong_item_ordered', CANCEL],
  ['Delivery too slow', 'The delivery estimate no longer suits the customer.', 'delivery_too_slow', CANCEL],
]

export const reasonRows: ReasonRow[] = SEED.map(([label, description, value, type], i) => ({
  id: i + 1,
  label,
  description,
  value,
  type,
  addedAt: ago(i < 6 ? 41 : 131, i),
  updatedAt: ago(i < 6 ? 41 : 131, i),
}))

export const REASON_TYPES: string[] = ['Return', 'Refund', 'Cancelation', 'Fulfillment Hold']
