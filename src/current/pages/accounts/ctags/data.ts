// Campaign Tags' sample rows: live's account has none, so these are fictional, filed in the account's
// campaign tag folders (kit/folders.ts).
import { ago, liveDateTime } from '../../../kit/seed'

export interface CampaignTagRow {
  id: number
  name: string
  createdAt: string
  updatedAt: string
}

const NAMES = ['Black Friday', 'Holiday 2026', 'Spring Sale', 'E-bike launch', 'Helmets', 'Service reminders', 'Newsletter']

export const campaignTagRows: CampaignTagRow[] = NAMES.map((name, i) => ({
  id: 610 + i,
  name,
  createdAt: liveDateTime(ago(60 + i * 9, 95 + i * 11)),
  updatedAt: liveDateTime(ago(4 + i * 6, 30 + i * 17)),
}))
