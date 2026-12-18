// Optimize On Open's sample rows: live holds none, so these are fictional, in the older record's layout.
import { ago } from '../../../kit/seed'

export interface ImageGroupRow {
  id: number
  name: string
  createdAt: Date
  updatedAt: Date
}

export const imageGroupRows: ImageGroupRow[] = [
  { id: 1, name: 'countdown_banner', createdAt: ago(55, 0), updatedAt: ago(10, 0) },
  { id: 2, name: 'weekend_sale_hero', createdAt: ago(33, 0), updatedAt: ago(6, 0) },
  { id: 3, name: 'new_arrivals_strip', createdAt: ago(18, 0), updatedAt: ago(2, 0) },
]
