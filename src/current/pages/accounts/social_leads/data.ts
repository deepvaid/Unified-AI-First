// Lead Ads' rows. The live account has none, so these are sample lead ads in the layout the older
// field notes record (docs/rebuild/social-leads/AUDIT.md §4.1).
import { ago, liveDateTime } from '../../../kit/seed'

export interface LeadAdRow {
  id: number
  name: string
  page: string
  lists: string
  createdAt: string
  updatedAt: string
  status: 'Active' | 'Inactive'
}

const ROWS: [string, string, string, 'Active' | 'Inactive'][] = [
  ['spring_giveaway', 'Scooter Village (62)', 'Newsletter subscribers', 'Active'],
  ['test_drive_signup', 'Scooter Village Rentals (18)', 'Test drive requests', 'Inactive'],
  ['helmet_discount', 'Scooter Village (62)', 'VIP riders', 'Inactive'],
]

export const leadAdRows: LeadAdRow[] = ROWS.map(([name, page, lists, status], i) => ({
  id: 700 + i,
  name,
  page,
  lists,
  createdAt: liveDateTime(ago(30 + i * 9, 205)),
  updatedAt: liveDateTime(ago(20 + i * 7, 60)),
  status,
}))
