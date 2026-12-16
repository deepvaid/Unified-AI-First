// Dynamic Content's sample rows: live holds none, so these are fictional, in the older record's layout.
import { ago } from '../../../kit/seed'

export interface DynamicContentRow {
  id: number
  name: string
  segments: number
  createdAt: Date
  updatedAt: Date
}

export const dynamicContentRows: DynamicContentRow[] = [
  { id: 1, name: 'welcome_banner', segments: 3, createdAt: ago(62, 0), updatedAt: ago(9, 0) },
  { id: 2, name: 'holiday_offer_block', segments: 2, createdAt: ago(48, 0), updatedAt: ago(20, 0) },
  { id: 3, name: 'loyalty_tier_footer', segments: 4, createdAt: ago(35, 0), updatedAt: ago(12, 0) },
  { id: 4, name: 'product_spotlight', segments: 1, createdAt: ago(21, 0), updatedAt: ago(3, 0) },
]
