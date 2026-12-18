// Sales Channels' rows: the account's POS channel (live's one channel) and the web stores of
// kit/stores.ts, the target app's demo stores (the product owner's ask, 16 Dec 2026). Fictional.
import { ago } from '../../../kit/seed'
import { WEB_STORES } from '../../../kit/stores'

export interface ChannelRow {
  id: number
  store: number
  title: string
  type: string
  marketplace: string
  description: string
  added: number
  status: string
  /** A web store's sales channel in the target app, whose storefront its row opens. */
  channelId?: string
}

export const channelRows: ChannelRow[] = [
  {
    id: 2,
    store: 2,
    title: 'POS',
    // Live's own word for its POS channel.
    type: 'Web Store',
    marketplace: 'N/A',
    description: 'Retail Cloud Point of Sale sales channel for in-store sales',
    added: ago(130, 40).getTime(),
    status: 'Enabled',
  },
  ...WEB_STORES.map((store) => ({
    id: store.number,
    store: store.number,
    title: store.title,
    type: 'Web Store',
    marketplace: 'N/A',
    description: store.description,
    added: ago(store.addedDaysAgo, store.number * 97).getTime(),
    status: 'Enabled',
    channelId: store.channelId,
  })),
]
