// Email Campaigns' rows. The live account has none, so these are sample campaigns; statuses and row
// actions follow the older field notes (docs/uat-parity/marketing-flow-specs.md §2).
import { ago, liveDateTime } from '../../../kit/seed'

export type CampaignStatus = 'Draft' | 'Scheduled' | 'Sent'
export interface CampaignRow {
  id: number
  name: string
  contacts: number
  status: CampaignStatus
  kind: 'regular' | 'ab' | 'recurring'
  sentAt: string
  updatedAt: string
  /** Days since the last change, for "Recently Modified". */
  age: number
}

const NAMES: [string, CampaignStatus, CampaignRow['kind']][] = [
  ['Holiday Gift Guide', 'Draft', 'regular'],
  ['Last Shipping Day Reminder', 'Scheduled', 'regular'],
  ['Black Friday Early Access', 'Sent', 'ab'],
  ['Cyber Monday Final Hours', 'Sent', 'regular'],
  ['Weekly Ride Report', 'Sent', 'recurring'],
  ['New Arrivals: Winter Helmets', 'Sent', 'regular'],
  ['Loyalty Points Statement', 'Sent', 'recurring'],
  ['Win-back: 90 Days Inactive', 'Draft', 'regular'],
  ['Thanksgiving Store Hours', 'Sent', 'regular'],
  ['Scooter Care Tips', 'Sent', 'regular'],
  ['Subject Line Test: Free Delivery', 'Sent', 'ab'],
  ['Halloween Flash Sale', 'Sent', 'regular'],
  ['October Newsletter', 'Sent', 'recurring'],
  ['Back to Campus Commuters', 'Sent', 'regular'],
  ['Product Review Request', 'Draft', 'regular'],
]

export const campaignRows: CampaignRow[] = NAMES.map(([name, status, kind], i) => {
  const age = i === 0 ? 0 : i * 3 + 1
  return {
    id: 4100 + i,
    name,
    contacts: status === 'Draft' ? 0 : 18_400 + ((i * 7919) % 31_000),
    status,
    kind,
    sentAt: status === 'Sent' ? liveDateTime(ago(age, 120)) : '--',
    updatedAt: liveDateTime(ago(age, 45 + i * 9)),
    age,
  }
})

/** The live status select, in its order. */
export const STATUS_OPTIONS = ['All', 'Recently Modified', 'Draft', 'Scheduled', 'Sent', 'A/B Campaigns', 'Recurring'] as const
export type StatusOption = (typeof STATUS_OPTIONS)[number]

export function matches(row: CampaignRow, option: StatusOption): boolean {
  switch (option) {
    case 'All': return true
    case 'Recently Modified': return row.age <= 7
    case 'A/B Campaigns': return row.kind === 'ab'
    case 'Recurring': return row.kind === 'recurring'
    default: return row.status === option
  }
}

/** Addresses used in sent campaigns, for Change Content URL's "Old URL". */
export const CONTENT_URLS = [
  'https://shop.example.com/holiday-gifts',
  'https://shop.example.com/black-friday',
  'https://shop.example.com/helmets/winter',
]
