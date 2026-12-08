// The marketplace channels the demo account starts with. Scooter Village already takes orders from
// Amazon and eBay (src/stores/useCommerce.ts WEB_CHANNEL_MIX: a little under half its web orders
// come through marketplaces), so those two are its connected marketplace channels and own those
// orders. Instagram Shop stays an order source that is not a channel. Pure: node:test loads it.

import type { SalesChannel } from '../stores/useSalesChannels.ts'
import { sellerIdFor } from './catalog.ts'

export const AMAZON_CHANNEL_ID = 'marketplace-amazon'
export const EBAY_CHANNEL_ID = 'marketplace-ebay'

/** The sales channel each existing order source belongs to, by the label orders carry. */
export const ORDER_SOURCE_CHANNELS: Readonly<Record<string, string>> = {
  Amazon: AMAZON_CHANNEL_ID,
  eBay: EBAY_CHANNEL_ID,
}

const DEMO_ACCOUNT = '2000290'
const DAY = 86_400_000
const iso = (at: number) => new Date(at).toISOString()

/** The seeded channels as of `now`: their last sync was a few minutes ago. */
export function seededMarketplaceChannels(now: number): SalesChannel[] {
  const amazonConnected = now - 142 * DAY
  const ebayConnected = now - 96 * DAY
  return [
    {
      id: AMAZON_CHANNEL_ID,
      accountId: DEMO_ACCOUNT,
      name: 'Amazon',
      type: 'marketplace',
      provider: 'cresco',
      status: 'connected',
      health: 'healthy',
      description: 'Scooters, helmets and gear on Amazon US.',
      connectedClouds: ['commerce'],
      createdAt: iso(amazonConnected),
      updatedAt: iso(now - 12 * 60_000),
      lastActivityAt: iso(now - 12 * 60_000),
      marketplace: {
        marketplaceId: 'amazon-us',
        connector: 'cresco',
        sellerAccount: 'Scooter Village LLC',
        sellerId: sellerIdFor('amazon', AMAZON_CHANNEL_ID),
        connectedAt: iso(amazonConnected),
        lastSyncAt: iso(now - 12 * 60_000),
        priceRule: { kind: 'same' },
        failing: 0,
      },
    },
    {
      id: EBAY_CHANNEL_ID,
      accountId: DEMO_ACCOUNT,
      name: 'eBay',
      type: 'marketplace',
      provider: 'cresco',
      status: 'sync_issue',
      health: 'attention',
      description: 'Parts, accessories and scooters on eBay US.',
      connectedClouds: ['commerce'],
      createdAt: iso(ebayConnected),
      updatedAt: iso(now - 27 * 60_000),
      lastActivityAt: iso(now - 27 * 60_000),
      marketplace: {
        marketplaceId: 'ebay-us',
        connector: 'cresco',
        sellerAccount: 'scootervillage',
        sellerId: sellerIdFor('ebay', EBAY_CHANNEL_ID),
        connectedAt: iso(ebayConnected),
        lastSyncAt: iso(now - 27 * 60_000),
        priceRule: { kind: 'adjust', percent: 5 },
        failing: 3,
      },
    },
  ]
}
