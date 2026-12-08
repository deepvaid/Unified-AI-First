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
  lastSyncedAt: string
}

/** A retried listing waits this long for the marketplace's answer. */
export const RETRY_SETTLE_MS = 5000

/** What marketplaces reject listings for, as Cresco reports it. */
const FAILURE_REASONS: readonly ((marketplace: Marketplace) => string)[] = [
  () => 'Missing GTIN (barcode). Add it to the product in Maropost, then retry.',
  () => 'Main image is under 1000 px. Upload a larger image in Maropost, then retry.',
  (marketplace) => `${marketplace.brandLabel} needs brand approval for this category. Approve it in ${marketplace.sellerPortal}, then retry.`,
  (marketplace) => `Title is longer than ${marketplace.brandLabel} allows (150 characters). Shorten it in Maropost, then retry.`,
]

export const skuOf = (index: number): string => `SKU-${String(10000 + index).padStart(5, '0')}`

/** The catalogue indexes a channel lists: those chosen in Cresco, else every listable product but a few. */
export function listedIndexes(channelId: string, connection: Pick<MarketplaceConnection, 'productIndexes'>): number[] {
  if (connection.productIndexes) return connection.productIndexes.filter((index) => LISTABLE_INDEXES.includes(index))
  return LISTABLE_INDEXES.filter((index) => hashOf(`${channelId}:listed:${index}`) % 8 !== 0)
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
  /** When the merchant retried a rejected listing, by catalogue index. */
  retriedAt?: Readonly<Record<number, string>>
}

/** Every listing of a channel, in catalogue order. */
export function listingsFor(input: ListingsInput, now: number): Listing[] {
  const { channelId, marketplace, connection } = input
  const indexes = listedIndexes(channelId, connection)
  const failing = failingIndexes(channelId, indexes, connection.failing)
  const firstSync = now - Date.parse(connection.connectedAt) < FIRST_SYNC_MS
  const lastSync = Date.parse(connection.lastSyncAt)

  return indexes.map((index) => {
    const item = CATALOGUE[index]!
    const retried = input.retriedAt?.[index]
    const sinceRetry = retried ? now - Date.parse(retried) : Infinity
    let status: ListingStatus = 'live'
    if (firstSync || sinceRetry < RETRY_SETTLE_MS) status = 'pending'
    else if (failing.has(index) && !retried) status = 'failed'
    const reason = status === 'failed'
      ? FAILURE_REASONS[hashOf(`${channelId}:reason:${index}`) % FAILURE_REASONS.length]!(marketplace)
      : undefined
    const syncedAt = retried && sinceRetry >= RETRY_SETTLE_MS
      ? Date.parse(retried) + RETRY_SETTLE_MS
      : lastSync - (hashOf(`${channelId}:synced:${index}`) % 50) * 60_000
    return {
      productIndex: index,
      productId: 1000 + index,
      name: item.name,
      sku: skuOf(index),
      category: item.category,
      listingId: listingIdFor(marketplace.brand, `${channelId}:${index}`),
      price: priceOn(marketplace, item.price, connection.priceRule),
      status,
      ...(reason ? { reason } : {}),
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
