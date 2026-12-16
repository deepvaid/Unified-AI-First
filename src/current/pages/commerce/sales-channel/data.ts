// Sales Channels' rows: the one channel the live account has (a Web Store). Fictional (kit/seed.ts).
import { ago } from '../../../kit/seed'

export interface ChannelRow {
  id: number
  store: number
  title: string
  type: string
  marketplace: string
  description: string
  added: number
  status: string
}

export const channelRows: ChannelRow[] = [
  {
    id: 2,
    store: 2,
    title: 'POS',
    type: 'Web Store',
    marketplace: 'N/A',
    description: 'Retail Cloud Point of Sale sales channel for in-store sales',
    added: ago(130, 40).getTime(),
    status: 'Enabled',
  },
]
