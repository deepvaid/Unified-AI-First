// The marketplace a merchant is connecting while they are on Cresco's pages: what they chose on
// Create sales channel (name, description, marketplace) and on Cresco's pages (what to list, at what
// price), kept for the tab so a reload of a Cresco screen picks up where it was. Pure: the storage can
// be passed in, so node:test runs this.

import type { StorageLike } from '../storefront/demoStorage.ts'
import { CATEGORIES, type Category } from '../business/catalogue.ts'
import { isMarketplaceId, type MarketplaceId } from './catalog.ts'

export const PENDING_CONNECTION_KEY = 'mp.marketplace.pending.v1'

/** What the merchant did on Cresco's pages, as they left the fields. */
export interface ConnectionSetup {
  businessName: string
  /** The marketplace's seller account is connected. */
  authorized: boolean
  listMode: 'all' | 'choose'
  /** Catalogue indexes ticked under "Choose products". */
  chosen: number[]
  priceMode: 'same' | 'adjust'
  /** As typed: an emptied field stays empty. */
  pricePercent: number | string
  categoryMap: Partial<Record<Category, string>>
}

export interface PendingConnection {
  accountId: string
  marketplaceId: MarketplaceId
  name: string
  description: string
  /** Absent until something is chosen on Cresco's pages. */
  setup?: ConnectionSetup
}

function readSetup(value: unknown): ConnectionSetup | undefined {
  const setup = value as Partial<ConnectionSetup> | null | undefined
  if (!setup || typeof setup.businessName !== 'string' || typeof setup.authorized !== 'boolean'
    || (setup.listMode !== 'all' && setup.listMode !== 'choose') || !Array.isArray(setup.chosen) || !setup.chosen.every(Number.isInteger)
    || (setup.priceMode !== 'same' && setup.priceMode !== 'adjust') || !['number', 'string'].includes(typeof setup.pricePercent)
    || !setup.categoryMap || typeof setup.categoryMap !== 'object') return undefined
  const map = setup.categoryMap
  return {
    businessName: setup.businessName,
    authorized: setup.authorized,
    listMode: setup.listMode,
    chosen: setup.chosen,
    priceMode: setup.priceMode,
    pricePercent: setup.pricePercent!,
    categoryMap: Object.fromEntries(CATEGORIES.filter((category) => typeof map[category] === 'string').map((category) => [category, map[category]])),
  }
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
    const setup = readSetup(parsed.setup)
    return {
      accountId: parsed.accountId,
      marketplaceId: parsed.marketplaceId,
      name: parsed.name,
      description: typeof parsed.description === 'string' ? parsed.description : '',
      ...(setup ? { setup } : {}),
    }
  } catch {
    return null
  }
}

/** Continue to Cresco: a merchant who went back and picked the same marketplace again finds their choices as they left them. */
export function beginConnection(pending: PendingConnection, storage: StorageLike | undefined = tabStorage()): void {
  const kept = readPendingConnection(storage)
  const same = kept?.setup && kept.accountId === pending.accountId && kept.marketplaceId === pending.marketplaceId
  savePendingConnection(same ? { ...pending, setup: kept.setup } : pending, storage)
}

export function clearPendingConnection(storage: StorageLike | undefined = tabStorage()): void {
  try {
    storage?.removeItem(PENDING_CONNECTION_KEY)
  } catch {
    // Nothing kept, nothing to clear.
  }
}
