// Transactional Campaign Reports' rows: 31 sample campaigns (docs/current-app/specs/transactional-email-reports.md).
import { ago, liveDateTime } from '../../../../kit/seed'

export interface TransactionalReportRow {
  id: number
  name: string
  contacts: number
  sent: number
  delivered: number
  opens: number
  clicks: number
  bounces: number
  revenue: string
  sentAt: string
}

const EVENTS = [
  'rma email', 'order quote', 'non registered customer activation', 'change password', 'reset password',
  'gift card redemption', 'gift card refund', 'order tracking', 'order shipped', 'order cancelled',
  'order refunded', 'invoice', 'back in stock', 'abandoned cart', 'account welcome',
  'review request', 'return label', 'payment failed', 'subscription renewal', 'subscription cancelled',
  'draft order invoice', 'price drop', 'wishlist reminder', 'delivery delayed', 'pickup ready',
  'trade application received', 'trade application approved', 'trade application rejected', 'loyalty points earned',
  'store credit issued', 'gift card delivery',
]

// [sent, delivered, opens, clicks, bounces] for the few campaigns that sent anything.
const SENDS: Record<number, [number, number, number, number, number]> = {
  1: [38, 37, 3, 0, 1],
  5: [7, 7, 4, 0, 0],
  6: [3, 3, 2, 0, 0],
}

export const reportRows: TransactionalReportRow[] = EVENTS.map((event, i) => {
  const store = i === 0 ? 'Demo Store Default (SC-1)' : i === 7 ? 'Demo Store Outlet (SC-3)' : 'Demo Store POS (SC-2)'
  const [sent, delivered, opens, clicks, bounces] = SENDS[i] ?? [0, 0, 0, 0, 0]
  return {
    id: i + 1,
    name: `Email Campaign for ${event} - ${store}`,
    contacts: 0,
    sent,
    delivered,
    opens,
    clicks,
    bounces,
    revenue: '$0',
    sentAt: liveDateTime(i === 0 ? ago(5, 20) : i === 1 ? ago(7, 75) : ago(57, 40)),
  }
})
