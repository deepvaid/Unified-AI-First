import { ref } from 'vue'
import { defineStore } from 'pinia'
import { browserStorage } from '@/stores/demoKeep'
import { useSalesChannelsStore, type MarketplaceChoices, type SalesChannel } from '@/stores/useSalesChannels'
import { useCommerceStore, type Order } from '@/stores/useCommerce'
import { marketplaceFor, type Marketplace } from '@/marketplace/catalog'
import { channelStatusFor, connectionStateOf, type ConnectionState, type MarketplaceConnection } from '@/marketplace/connection'
import { RETRY_SETTLE_MS, countListings, listedIndexes, listingsFor, neededDetail, type Listing, type NeededDetail } from '@/marketplace/listings'
import {
  cancellationsFor, fulfilmentUpdatesFor, placedAt, returnsFor,
  type FulfilmentUpdate, type MarketplaceCancellation, type MarketplaceReturn,
} from '@/marketplace/afterSale'
import { activityFor, type ActivityEntry } from '@/marketplace/activity'
import { readMarketplaceRecord, writeMarketplaceRecord } from '@/marketplace/storage'
import { leftToRefund } from '@/commerce/orderRules'
import { localDateKey } from '@/maropay/model'

/** A marketplace channel with what it needs: its connection and the marketplace it sells on. */
export type MarketplaceChannel = SalesChannel & { marketplace: MarketplaceConnection }

export function isMarketplaceChannel(channel: SalesChannel | undefined | null): channel is MarketplaceChannel {
  return channel?.type === 'marketplace' && !!channel.marketplace && !!marketplaceFor(channel.marketplace.marketplaceId)
}

/**
 * What a marketplace channel's page shows: its listings, orders, tracking sent back, returns,
 * cancellations and activity, worked out from the sample data (src/marketplace/). Keeps what the
 * merchant does there (Retry, Sync now) in this browser, and keeps the channel's status on the
 * Sales Channels list in step with its listings.
 */
export const useMarketplacesStore = defineStore('marketplaces', () => {
  const salesChannels = useSalesChannelsStore()
  const commerce = useCommerceStore()

  const stored = readMarketplaceRecord(browserStorage())
  const retried = ref<Record<string, Record<number, string>>>(stored.retried)
  const refused = ref<Record<string, Record<number, string>>>(stored.refused)
  const events = ref<Record<string, ActivityEntry[]>>(stored.events)

  /** Keeps retries and events; the channels connected here are kept by useSalesChannels. */
  function save(): void {
    const record = readMarketplaceRecord(browserStorage())
    writeMarketplaceRecord(browserStorage(), { ...record, retried: retried.value, refused: refused.value, events: events.value })
  }

  const marketplaceOf = (channel: MarketplaceChannel): Marketplace => marketplaceFor(channel.marketplace.marketplaceId)!

  /** Whether a product has what a marketplace asks for: a weight above 0, a country of origin. */
  function hasDetail(productIndex: number, detail: NeededDetail): boolean {
    const value = commerce.products.find((product) => product.id === 1000 + productIndex)?.detail?.[detail] ?? ''
    return detail === 'weight' ? Number(value) > 0 : value.trim() !== ''
  }

  const priceOf = (productIndex: number): number | undefined => Number(commerce.products.find((product) => product.id === 1000 + productIndex)?.price) || undefined

  function listings(channel: MarketplaceChannel, now: number): Listing[] {
    return listingsFor({
      channelId: channel.id,
      marketplace: marketplaceOf(channel),
      connection: channel.marketplace,
      retriedAt: retried.value[channel.id],
      refusedAt: refused.value[channel.id],
      hasDetail,
      priceOf,
    }, now)
  }

  /** The marketplaces that list a product, by its id in the shop's catalogue: what the Products filter and the product's page say. */
  function channelsListing(accountId: string, productId: number): MarketplaceChannel[] {
    return salesChannels.marketplaceChannels(accountId).filter((channel): channel is MarketplaceChannel =>
      isMarketplaceChannel(channel) && listedIndexes(channel.marketplace).includes(productId - 1000))
  }

  /** By the answers a retry is waiting for: a sync issue does not go and come back while a listing that is still wrong is sent. */
  function connectionState(channel: MarketplaceChannel, now: number): ConnectionState {
    return connectionStateOf(channel.marketplace, countListings(listings(channel, now + RETRY_SETTLE_MS)).failed, now)
  }

  /** The channel's orders, newest first (the order store keeps them newest first). */
  function orders(channel: MarketplaceChannel): Order[] {
    return commerce.orders.filter((order) => order.channelId === channel.id)
  }

  /** The channel's orders of the last 30 days, and what was kept of them: a cancelled order brings nothing, and money given back is taken off. */
  function recentSales(channel: MarketplaceChannel, now: number): { orders: number; revenue: number } {
    const today = new Date(now)
    const since = localDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29).getTime())
    const recent = orders(channel).filter((order) => order.date >= since)
    return { orders: recent.length, revenue: recent.reduce((sum, order) => sum + (order.status === 'Cancelled' ? 0 : leftToRefund(order)), 0) }
  }

  function fulfilments(channel: MarketplaceChannel, now: number): FulfilmentUpdate[] {
    return fulfilmentUpdatesFor(orders(channel), marketplaceOf(channel), now)
  }

  function returns(channel: MarketplaceChannel, now: number): MarketplaceReturn[] {
    return returnsFor(orders(channel), marketplaceOf(channel), now)
  }

  function cancellations(channel: MarketplaceChannel, now: number): MarketplaceCancellation[] {
    return cancellationsFor(orders(channel), marketplaceOf(channel), now)
  }

  function activity(channel: MarketplaceChannel, now: number): ActivityEntry[] {
    const channelOrders = orders(channel)
    const marketplace = marketplaceOf(channel)
    return activityFor({
      channelId: channel.id,
      marketplace,
      connection: channel.marketplace,
      listings: listings(channel, now),
      orders: channelOrders.map((order) => ({ id: order.id, orderNumber: order.orderNumber, at: placedAt(order, now) })),
      fulfilments: fulfilmentUpdatesFor(channelOrders, marketplace, now),
      returns: returnsFor(channelOrders, marketplace, now),
      cancellations: cancellationsFor(channelOrders, marketplace, now),
      refusedAt: refused.value[channel.id],
      extra: events.value[channel.id],
    }, now)
  }

  function addEvent(channelId: string, entry: Omit<ActivityEntry, 'id'>): void {
    const list = events.value[channelId] ?? []
    events.value = { ...events.value, [channelId]: [{ ...entry, id: `${entry.kind}:${entry.at}:${list.length}` }, ...list].slice(0, 50) }
  }

  /** The Sales Channels list reads the channel's status: a sync issue while any listing is rejected. */
  function reconcile(channel: MarketplaceChannel, now = Date.now(), lastSyncAt?: string): void {
    salesChannels.setMarketplaceState(channel.id, { ...channelStatusFor(connectionState(channel, now)), ...(lastSyncAt ? { lastSyncAt } : {}) })
  }

  /**
   * Sends rejected listings to the marketplace again; each waits for its answer (RETRY_SETTLE_MS). It is
   * accepted when its product has the missing detail by now, else rejected again. An accepted one stays so.
   */
  function retry(channel: MarketplaceChannel, productIndexes: readonly number[]): void {
    if (!productIndexes.length) return
    const at = new Date().toISOString()
    // The feed works rejections out from the listings that are rejected now: those of these listings are kept as they were.
    const rejected = activity(channel, Date.parse(at)).filter((entry) => productIndexes.some((index) => entry.id === `failure:${index}` || entry.id.startsWith(`failure:${index}:`)))
      .filter((entry) => !events.value[channel.id]?.some((kept) => kept.id === entry.id))
    if (rejected.length) events.value = { ...events.value, [channel.id]: [...rejected, ...(events.value[channel.id] ?? [])] }
    const sent = (fixed: boolean) => Object.fromEntries(productIndexes.filter((index) => hasDetail(index, neededDetail(channel.id, index)) === fixed).map((index) => [index, at]))
    retried.value = { ...retried.value, [channel.id]: { ...retried.value[channel.id], ...sent(true) } }
    refused.value = { ...refused.value, [channel.id]: { ...refused.value[channel.id], ...sent(false) } }
    const count = productIndexes.length
    addEvent(channel.id, { at, kind: 'products', text: `Sent ${count} ${count === 1 ? 'listing' : 'listings'} to ${marketplaceOf(channel).label} again` })
    save()
    reconcile(channel)
  }

  /** Asks Cresco for a sync now: stock, prices and listings go out, new orders come in. */
  function syncNow(channel: MarketplaceChannel): void {
    const at = new Date().toISOString()
    addEvent(channel.id, { at, kind: 'sync', text: `Synced with ${marketplaceOf(channel).label} on request` })
    save()
    reconcile(channel, Date.now(), at)
  }

  /** Saves what the merchant changed in Cresco for a marketplace that is connected already. False when nothing changed. */
  function changeListings(channel: MarketplaceChannel, choices: MarketplaceChoices): boolean {
    if (!salesChannels.updateMarketplace(channel.id, choices)) return false
    const count = choices.productIndexes.length
    addEvent(channel.id, { at: new Date().toISOString(), kind: 'products', text: `Sent ${count} ${count === 1 ? 'product' : 'products'} to ${marketplaceOf(channel).label} with your changes` })
    save()
    return true
  }

  /** Clears what this browser kept for a channel that was disconnected. */
  function forget(channelId: string): void {
    const { [channelId]: _retried, ...otherRetries } = retried.value
    const { [channelId]: _refused, ...otherRefusals } = refused.value
    const { [channelId]: _events, ...otherEvents } = events.value
    retried.value = otherRetries
    refused.value = otherRefusals
    events.value = otherEvents
    save()
  }

  // The seeded eBay starts with a sync issue; listings retried in an earlier visit have settled since.
  for (const channel of salesChannels.channels) if (isMarketplaceChannel(channel)) reconcile(channel)

  return {
    marketplaceOf,
    listings,
    channelsListing,
    connectionState,
    orders,
    recentSales,
    fulfilments,
    returns,
    cancellations,
    activity,
    retry,
    syncNow,
    changeListings,
    forget,
  }
})
