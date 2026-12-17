// Transactional Campaigns' rows: 31 sample campaigns named as live names them
// (docs/current-app/specs/transactional-email.md).
import { ago, liveDateTime } from '../../../kit/seed'

export interface TransactionalRow {
  id: number
  name: string
  sends: number | null
  updatedAt: string
}

const EVENTS = [
  'rma email', 'order quote', 'non registered customer activation', 'change password', 'reset password',
  'gift card redemption', 'gift card refund', 'order confirmation', 'order shipped', 'order cancelled',
  'order refunded', 'invoice', 'back in stock', 'abandoned cart', 'account welcome',
  'review request', 'return label', 'payment failed', 'subscription renewal', 'subscription cancelled',
  'draft order invoice', 'price drop', 'wishlist reminder', 'delivery delayed', 'pickup ready',
  'trade application received', 'trade application approved', 'trade application rejected', 'loyalty points earned',
  'store credit issued', 'gift card delivery',
]

export const transactionalRows: TransactionalRow[] = EVENTS.map((event, i) => ({
  id: i + 1,
  name: `Email Campaign for ${event} - ${i === 0 ? 'Demo Store Default (SC-1)' : 'Demo Store POS (SC-2)'}`,
  sends: i === 1 ? 38 : i === 7 ? 412 : null,
  updatedAt: liveDateTime(ago(i === 0 ? 5 : i === 1 ? 7 : 57, i * 11)),
}))
