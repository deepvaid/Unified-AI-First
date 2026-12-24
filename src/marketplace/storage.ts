// What this browser keeps of the marketplace channels: those connected here (the seeded Amazon and
// eBay are not kept, they are always there), and per channel the listings the merchant retried and
// what they did on its page (Sync now). Pure: the storage is passed in, so node:test runs this.

import type { SalesChannel } from '../stores/useSalesChannels.ts'
import type { StorageLike } from '../storefront/demoStorage.ts'
import type { ActivityEntry, ActivityKind } from './activity.ts'
import { PERCENT_MAX, PERCENT_MIN, isMarketplaceId } from './catalog.ts'

export const MARKETPLACE_STORAGE_KEY = 'mp.marketplace.v1'

export interface MarketplaceRecord {
  /** Marketplace channels connected in this browser, oldest first. */
  channels: SalesChannel[]
  /** By channel id: when each rejected listing was sent again and accepted, by catalogue index. */
  retried: Record<string, Record<number, string>>
  /** The same for a listing sent again without the missing detail: rejected again. */
  refused: Record<string, Record<number, string>>
  /** By channel id: what the merchant did on its page. */
  events: Record<string, ActivityEntry[]>
}

export const emptyRecord = (): MarketplaceRecord => ({ channels: [], retried: {}, refused: {}, events: {} })

const isDateString = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value))

function isMarketplaceChannel(value: unknown): value is SalesChannel {
  const channel = value as Partial<SalesChannel> | null
  const connection = channel?.marketplace
  return !!channel && typeof channel.id === 'string' && typeof channel.accountId === 'string' && typeof channel.name === 'string'
    && channel.type === 'marketplace' && !!connection && isMarketplaceId(connection.marketplaceId)
    && typeof connection.sellerAccount === 'string' && typeof connection.sellerId === 'string'
    && isDateString(connection.connectedAt) && isDateString(connection.lastSyncAt)
    && (connection.priceRule?.kind === 'same' || (connection.priceRule?.kind === 'adjust' && Number.isFinite(connection.priceRule.percent)))
    && (connection.productIndexes === undefined || (Array.isArray(connection.productIndexes) && connection.productIndexes.every(Number.isInteger)))
    && Number.isInteger(connection.failing)
}

/** A price adjustment kept before there was a limit (-150%) comes back at the nearest one there is. */
function withinLimits(channel: SalesChannel): SalesChannel {
  const connection = channel.marketplace!
  const rule = connection.priceRule
  if (rule.kind === 'same' || (rule.percent >= PERCENT_MIN && rule.percent <= PERCENT_MAX)) return channel
  return { ...channel, marketplace: { ...connection, priceRule: { kind: 'adjust', percent: Math.min(PERCENT_MAX, Math.max(PERCENT_MIN, rule.percent)) } } }
}

const ACTIVITY_KINDS: readonly ActivityKind[] = ['connected', 'products', 'inventory', 'order', 'fulfilment', 'return', 'cancellation', 'failure', 'sync']

function isActivityEntry(value: unknown): value is ActivityEntry {
  const entry = value as Partial<ActivityEntry> | null
  return !!entry && typeof entry.id === 'string' && isDateString(entry.at) && typeof entry.text === 'string'
    && ACTIVITY_KINDS.includes(entry.kind as ActivityKind)
}

function readRetried(value: unknown): MarketplaceRecord['retried'] {
  if (!value || typeof value !== 'object') return {}
  const out: MarketplaceRecord['retried'] = {}
  for (const [channelId, byIndex] of Object.entries(value)) {
    if (!byIndex || typeof byIndex !== 'object') continue
    const kept = Object.entries(byIndex).filter(([index, at]) => Number.isInteger(Number(index)) && isDateString(at))
    if (kept.length) out[channelId] = Object.fromEntries(kept.map(([index, at]) => [Number(index), at as string]))
  }
  return out
}

function readEvents(value: unknown): MarketplaceRecord['events'] {
  if (!value || typeof value !== 'object') return {}
  const out: MarketplaceRecord['events'] = {}
  for (const [channelId, entries] of Object.entries(value)) {
    if (Array.isArray(entries)) out[channelId] = entries.filter(isActivityEntry)
  }
  return out
}

/** What this browser holds. Anything this build cannot read is left out; a channel id twice keeps the first. */
export function readMarketplaceRecord(storage: StorageLike | undefined): MarketplaceRecord {
  try {
    const parsed = JSON.parse(storage?.getItem(MARKETPLACE_STORAGE_KEY) ?? '{}') as Partial<MarketplaceRecord> | null
    const seen = new Set<string>()
    const channels = (Array.isArray(parsed?.channels) ? parsed.channels.filter(isMarketplaceChannel).map(withinLimits) : []).filter((channel) => {
      if (seen.has(channel.id)) return false
      seen.add(channel.id)
      return true
    })
    return { channels, retried: readRetried(parsed?.retried), refused: readRetried(parsed?.refused), events: readEvents(parsed?.events) }
  } catch {
    return emptyRecord()
  }
}

/** False when the browser refused it (private mode, full): the change then lasts until a reload. */
export function writeMarketplaceRecord(storage: StorageLike | undefined, record: MarketplaceRecord): boolean {
  try {
    if (!storage) return false
    storage.setItem(MARKETPLACE_STORAGE_KEY, JSON.stringify(record))
    return true
  } catch {
    return false
  }
}
