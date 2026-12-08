import { ref } from 'vue'
import { defineStore } from 'pinia'
import { browserStorage } from '@/stores/demoKeep'
import { useSalesChannelsStore, type SalesChannel } from '@/stores/useSalesChannels'
import { useCommerceStore, type Order } from '@/stores/useCommerce'
import { marketplaceFor, type Marketplace } from '@/marketplace/catalog'
import { channelStatusFor, connectionStateOf, type ConnectionState, type MarketplaceConnection } from '@/marketplace/connection'
import { countListings, listingsFor, type Listing } from '@/marketplace/listings'
import {
  cancellationsFor, fulfilmentUpdatesFor, placedAt, returnsFor,
  type FulfilmentUpdate, type MarketplaceCancellation, type MarketplaceReturn,
} from '@/marketplace/afterSale'
import { activityFor, type ActivityEntry } from '@/marketplace/activity'
import { readMarketplaceRecord, writeMarketplaceRecord } from '@/marketplace/storage'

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
  const events = ref<Record<string, ActivityEntry[]>>(stored.events)

  /** Keeps retries and events; the channels connected here are kept by useSalesChannels. */
  function save(): void {
    const record = readMarketplaceRecord(browserStorage())
    writeMarketplaceRecord(browserStorage(), { ...record, retried: retried.value, events: events.value })
  }

  const marketplaceOf = (channel: MarketplaceChannel): Marketplace => marketplaceFor(channel.marketplace.marketplaceId)!

  function listings(channel: MarketplaceChannel, now: number): Listing[] {
    return listingsFor({ channelId: channel.id, marketplace: marketplaceOf(channel), connection: channel.marketplace, retriedAt: retried.value[channel.id] }, now)
  }

  function connectionState(channel: MarketplaceChannel, now: number): ConnectionState {
    return connectionStateOf(channel.marketplace, countListings(listings(channel, now)).failed, now)
  }

  /** The channel's orders, newest first (the order store keeps them newest first). */
  function orders(channel: MarketplaceChannel): Order[] {
    return commerce.orders.filter((order) => order.channelId === channel.id)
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

  /** Sends rejected listings to the marketplace again; each waits for its answer (RETRY_SETTLE_MS). */
  function retry(channel: MarketplaceChannel, productIndexes: readonly number[]): void {
    if (!productIndexes.length) return
    const at = new Date().toISOString()
    retried.value = { ...retried.value, [channel.id]: { ...retried.value[channel.id], ...Object.fromEntries(productIndexes.map((index) => [index, at])) } }
    const count = productIndexes.length
    addEvent(channel.id, { at, kind: 'sync', text: `Sent ${count} ${count === 1 ? 'listing' : 'listings'} to ${marketplaceOf(channel).label} again` })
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

  /** Clears what this browser kept for a channel that was disconnected. */
  function forget(channelId: string): void {
    const { [channelId]: _retried, ...otherRetries } = retried.value
    const { [channelId]: _events, ...otherEvents } = events.value
    retried.value = otherRetries
    events.value = otherEvents
    save()
  }

  // The seeded eBay starts with a sync issue; listings retried in an earlier visit have settled since.
  for (const channel of salesChannels.channels) if (isMarketplaceChannel(channel)) reconcile(channel)

  return {
    marketplaceOf,
    listings,
    connectionState,
    orders,
    fulfilments,
    returns,
    cancellations,
    activity,
    retry,
    syncNow,
    forget,
  }
})
