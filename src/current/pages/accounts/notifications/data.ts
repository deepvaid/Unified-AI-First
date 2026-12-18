// Sample notifications for the full page: the same kinds the bell panel shows (exports, imports,
// reports, cleansing), 449 of them as live counts, newest first, three hours apart.
import { ago, liveDateTime } from '../../../kit/seed'

export interface NotificationRow {
  id: number
  message: string
  status: string
  updatedAt: string
  duration: string
}

const KINDS = [
  { name: 'Inventory Export' },
  { name: 'Sales Orders Export' },
  { name: 'Contacts Import' },
  { name: 'Custom Report' },
  { name: 'Products Export' },
  { name: 'Cleansing Rule' },
  { name: 'Products Import' },
]

export const notificationRows: NotificationRow[] = Array.from({ length: 449 }, (_, i) => {
  const kind = KINDS[i % KINDS.length]!
  return {
    id: i + 1,
    message: `${kind.name} ${1042 - i} Completed`,
    status: 'Finished',
    updatedAt: liveDateTime(ago(0, 125 + i * 180)),
    duration: '1 second',
  }
})
