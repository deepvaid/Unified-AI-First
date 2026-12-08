// The marketplace a merchant is connecting while they are on Cresco's pages: what they chose on
// Create sales channel (name, description, marketplace), kept for the tab so a reload of a Cresco
// screen picks up where it was. Pure: the storage can be passed in, so node:test runs this.

import type { StorageLike } from '../storefront/demoStorage.ts'
import { isMarketplaceId, type MarketplaceId } from './catalog.ts'

export const PENDING_CONNECTION_KEY = 'mp.marketplace.pending.v1'

export interface PendingConnection {
  accountId: string
  marketplaceId: MarketplaceId
  name: string
  description: string
}

function tabStorage(): StorageLike | undefined {
  try {
    return typeof sessionStorage === 'undefined' ? undefined : sessionStorage
  } catch {
    return undefined
  }
}

export function savePendingConnection(pending: PendingConnection, storage: StorageLike | undefined = tabStorage()): void {
  try {
    storage?.setItem(PENDING_CONNECTION_KEY, JSON.stringify(pending))
  } catch {
    // A tab that refuses storage still connects; a reload of a Cresco screen then starts it over.
  }
}

/** The connection in progress, or null when there is none this build can read. */
export function readPendingConnection(storage: StorageLike | undefined = tabStorage()): PendingConnection | null {
  try {
    const parsed = JSON.parse(storage?.getItem(PENDING_CONNECTION_KEY) ?? 'null') as Partial<PendingConnection> | null
    if (!parsed || typeof parsed.accountId !== 'string' || !isMarketplaceId(parsed.marketplaceId) || typeof parsed.name !== 'string') return null
    return { accountId: parsed.accountId, marketplaceId: parsed.marketplaceId, name: parsed.name, description: typeof parsed.description === 'string' ? parsed.description : '' }
  } catch {
    return null
  }
}

export function clearPendingConnection(storage: StorageLike | undefined = tabStorage()): void {
  try {
    storage?.removeItem(PENDING_CONNECTION_KEY)
  } catch {
    // Nothing kept, nothing to clear.
  }
}
