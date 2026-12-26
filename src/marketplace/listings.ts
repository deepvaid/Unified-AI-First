// The products a marketplace channel lists, and how each listing is doing. Products are managed
// in Maropost as before; Cresco sends them on and reports back. Sample data: the same channel
// lists the same products with the same ids on every load. Pure: node:test loads it.

import { CATALOGUE, type Category } from '../business/catalogue.ts'
import { LISTABLE_INDEXES, listingIdFor, priceOn, type Marketplace } from './catalog.ts'
import { FIRST_SYNC_MS, type MarketplaceConnection } from './connection.ts'
import { hashOf } from './random.ts'

export type ListingStatus = 'live' | 'pending' | 'failed'

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  live: 'Live',
  pending: 'Pending',
  failed: 'Failed',
}

export interface Listing {
  /** Index into CATALOGUE; the Maropost product id is 1000 + index. */
  productIndex: number
  productId: number
  name: string
  sku: string
  category: Category
  /** The listing's id on the marketplace. */
  listingId: string
  price: number
  status: ListingStatus
  /** Why the marketplace rejected it, in words a merchant can act on. Set only when failed. */
  reason?: string
  /** Set on a rejected listing whose product has the missing detail by now: it only has to be sent again. */
  fixed?: string
  lastSyncedAt: string
}

/** A retried listing waits this long for the marketplace's answer. */
export const RETRY_SETTLE_MS = 5000

/** A detail of a product that a marketplace can ask for. */
export type NeededDetail = 'weight' | 'countryOfOrigin'

/** What marketplaces reject listings for, as Cresco reports it: a detail that is added on the product in Maropost. */
const DETAIL_NAMES: Record<NeededDetail, string> = { weight: 'package weight', countryOfOrigin: 'country of origin' }

/** What a marketplace that rejects this listing asks for: a weight for one in three. */
export const neededDetail = (channelId: string, index: number): NeededDetail =>
  hashOf(`${channelId}:reason:${index}`) % 3 === 0 ? 'weight' : 'countryOfOrigin'

export const skuOf = (index: number): string => `SKU-${String(10000 + index).padStart(5, '0')}`

/**
 * The catalogue indexes a channel lists: those chosen in Cresco, else every product a marketplace takes.
 * (The seeded Amazon and eBay list them all, because their orders hold any of them.)
 */
export function listedIndexes(connection: Pick<MarketplaceConnection, 'productIndexes'>): number[] {
  return connection.productIndexes?.filter((index) => LISTABLE_INDEXES.includes(index)) ?? [...LISTABLE_INDEXES]
}

/** The `count` listings a marketplace rejects: the same ones on every load. */
function failingIndexes(channelId: string, indexes: readonly number[], count: number): Set<number> {
  const ranked = [...indexes].sort((a, b) => hashOf(`${channelId}:fails:${a}`) - hashOf(`${channelId}:fails:${b}`))
  return new Set(ranked.slice(0, Math.max(0, count)))
}

export interface ListingsInput {
  channelId: string
  marketplace: Marketplace
  connection: MarketplaceConnection
  /** When the merchant sent a rejected listing again with the missing detail added, by catalogue index: it is accepted. */
  retriedAt?: Readonly<Record<number, string>>
  /** The same without the detail: it is rejected again. */
  refusedAt?: Readonly<Record<number, string>>
  /** Whether the product has the detail now. */
  hasDetail?: (productIndex: number, detail: NeededDetail) => boolean
  /** What the product costs in the shop now, which a sync sends on. Without it, what the catalogue started with. */
  priceOf?: (productIndex: number) => number | undefined
}

/** Every listing of a channel, in catalogue order. */
export function listingsFor(input: ListingsInput, now: number): Listing[] {
  const { channelId, marketplace, connection } = input
  const indexes = listedIndexes(connection)
  const failing = failingIndexes(channelId, indexes, connection.failing)
  const firstSync = now - Date.parse(connection.connectedAt) < FIRST_SYNC_MS
  const connectedAt = Date.parse(connection.connectedAt)
  const lastSync = Date.parse(connection.lastSyncAt)

  return indexes.map((index) => {
    const item = CATALOGUE[index]!
    const retried = input.retriedAt?.[index]
    const refused = retried ? undefined : input.refusedAt?.[index]
    const sentAgain = retried ?? refused
    const sinceRetry = sentAgain ? now - Date.parse(sentAgain) : Infinity
    let status: ListingStatus = 'live'
    if (firstSync || sinceRetry < RETRY_SETTLE_MS) status = 'pending'
    else if (failing.has(index) && !retried) status = 'failed'
    const needs = neededDetail(channelId, index)
    const reason = status === 'failed'
      ? `The ${DETAIL_NAMES[needs]} is ${refused ? 'still ' : ''}missing. Add it under Attributes on the product, then retry.`
      : undefined
    const fixed = status === 'failed' && input.hasDetail?.(index, needs)
      ? `The ${DETAIL_NAMES[needs]} is added. Retry to send the listing again.`
      : undefined
    const syncedAt = sentAgain && sinceRetry >= RETRY_SETTLE_MS
      ? Date.parse(sentAgain) + RETRY_SETTLE_MS
      : Math.max(connectedAt, lastSync - (hashOf(`${channelId}:synced:${index}`) % 50) * 60_000)
    return {
      productIndex: index,
      productId: 1000 + index,
      name: item.name,
      sku: skuOf(index),
      category: item.category,
      listingId: listingIdFor(marketplace.brand, `${channelId}:${index}`),
      price: priceOn(marketplace, input.priceOf?.(index) ?? item.price, connection.priceRule),
      status,
      ...(reason ? { reason } : {}),
      ...(fixed ? { fixed } : {}),
      lastSyncedAt: new Date(Math.min(syncedAt, now)).toISOString(),
    }
  })
}

export interface ListingCounts {
  total: number
  live: number
  pending: number
  failed: number
}

export function countListings(listings: readonly Listing[]): ListingCounts {
  return {
    total: listings.length,
    live: listings.filter((listing) => listing.status === 'live').length,
    pending: listings.filter((listing) => listing.status === 'pending').length,
    failed: listings.filter((listing) => listing.status === 'failed').length,
  }
}

/** How a channel's sync is doing, in a few words: "Healthy", "3 listings need attention". */
export function syncHealthLabel(counts: ListingCounts): string {
  if (counts.failed) return `${counts.failed} ${counts.failed === 1 ? 'listing needs' : 'listings need'} attention`
  if (counts.pending) return `${counts.pending} ${counts.pending === 1 ? 'listing' : 'listings'} syncing`
  return 'Healthy'
}
