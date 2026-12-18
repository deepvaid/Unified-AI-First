// Returns' rows: 125 sample returns, the live count; mostly completed, some canceled. Fictional (kit/seed.ts).
import { ago, person } from '../../../../kit/seed'

export interface ReturnRow {
  id: number
  orderNumber: number
  orderId: number
  contactId: number
  contact: string
  status: 'Completed' | 'Canceled'
  /** Dollars. */
  refund: number
  updated: number
}

export const RETURN_TOTAL = 125
export const STATUS_ITEMS = ['Requested', 'Label Generated', 'Requires Action', 'Completed', 'Canceled']
export const DATE_TYPES = ['Updated Date', 'Created Date']

export const returnRows: ReturnRow[] = Array.from({ length: RETURN_TOTAL }, (_, i) => {
  const orderNumber = 920 - ((i * 7) % 40)
  const p = person(i % 30)
  return {
    id: RETURN_TOTAL - i,
    orderNumber,
    orderId: 58_200 + orderNumber * 3,
    contactId: p.id,
    contact: p.email,
    status: i % 6 === 3 ? 'Canceled' : 'Completed',
    refund: i % 6 === 3 ? 0 : 18.4 + ((i * 37) % 320) + (i % 4) * 0.2,
    updated: ago(1 + i, (i * 13) % 600).getTime(),
  }
})
