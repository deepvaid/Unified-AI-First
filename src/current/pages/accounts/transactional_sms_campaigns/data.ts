// Transactional SMS Campaigns' rows: four sample campaigns (docs/current-app/specs/transactional-sms.md).
import { ago, liveDateTime } from '../../../kit/seed'

export interface TransactionalSmsRow {
  id: number
  name: string
  sends: number
  updatedAt: string
}

export const transactionalSmsRows: TransactionalSmsRow[] = [
  { id: 1, name: 'Order Shipped Alert', sends: 1284, updatedAt: liveDateTime(ago(9, 35)) },
  { id: 2, name: 'Delivery Day Reminder', sends: 642, updatedAt: liveDateTime(ago(21, 10)) },
  { id: 3, name: 'Password Reset Code', sends: 97, updatedAt: liveDateTime(ago(47, 50)) },
  { id: 4, name: 'Back In Stock Notice', sends: 0, updatedAt: liveDateTime(ago(80, 5)) },
]
