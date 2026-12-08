// A marketplace channel's connection: what the merchant set up in Cresco, and how it is doing now.
// States are worked out from timestamps and listings, never kept: a page that shows them only
// needs the time. Pure: node:test loads it (tests/marketplace/).

import type { Category } from '../business/catalogue.ts'
import type { MarketplaceId, PriceRule } from './catalog.ts'

/** What a marketplace sales channel carries (SalesChannel.marketplace). */
export interface MarketplaceConnection {
  marketplaceId: MarketplaceId
  connector: 'cresco'
  /** The seller account on the marketplace, as the merchant named it there. */
  sellerAccount: string
  sellerId: string
  connectedAt: string
  /** The last time Cresco finished a sync with this marketplace. */
  lastSyncAt: string
  /** Catalogue indexes the merchant chose to list (src/business/catalogue.ts); absent: the seeded selection. */
  productIndexes?: number[]
  priceRule: PriceRule
  /** Where the merchant mapped each category in Cresco; absent: Cresco's suggestions. */
  categoryMap?: Partial<Record<Category, string>>
  /** How many of its listings the marketplace rejects (a seeded channel's problems; 0 for one connected here). */
  failing: number
}

/** Cresco's first sync after a marketplace is connected: the channel reads "Syncing" this long. */
export const FIRST_SYNC_MS = 6000

export type ConnectionState = 'syncing' | 'connected' | 'sync_issue'

/** The labels MpStatusChip type="connection" knows. */
export const CONNECTION_STATE_LABELS: Record<ConnectionState, string> = {
  syncing: 'Syncing',
  connected: 'Connected',
  sync_issue: 'Sync issue',
}

/** Syncing just after connecting; then a sync issue while the marketplace rejects any listing. */
export function connectionStateOf(connection: Pick<MarketplaceConnection, 'connectedAt'>, failedListings: number, now: number): ConnectionState {
  if (now - Date.parse(connection.connectedAt) < FIRST_SYNC_MS) return 'syncing'
  return failedListings > 0 ? 'sync_issue' : 'connected'
}

/** The sales channel status and health the Sales Channels list reads for a connection state. */
export function channelStatusFor(state: ConnectionState): { status: 'connected' | 'sync_issue'; health: 'healthy' | 'attention' } {
  return state === 'sync_issue' ? { status: 'sync_issue', health: 'attention' } : { status: 'connected', health: 'healthy' }
}
