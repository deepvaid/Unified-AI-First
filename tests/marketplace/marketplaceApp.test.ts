// Marketplace channels as the app keeps them: the seeded Amazon and eBay own the shop's Amazon and
// eBay orders, a marketplace connected here survives a reload and can be disconnected, and a retried
// listing clears eBay's sync issue for good. The rules themselves are in marketplace.test.ts.
// The stores import each other with '@/', so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const window = new EventTarget()
setMaxListeners(0, window)
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, String(value)) },
    removeItem: (key: string) => { memory.delete(key) },
    key: (index: number) => [...memory.keys()][index] ?? null,
    get length() { return memory.size },
    clear: () => memory.clear(),
  },
  window,
})

const { createPinia, setActivePinia } = await import('pinia')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { useMarketplacesStore, isMarketplaceChannel } = await import('@/stores/useMarketplaces')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { AMAZON_CHANNEL_ID, EBAY_CHANNEL_ID } = await import('@/marketplace/seeds')
const { RETRY_SETTLE_MS } = await import('@/marketplace/listings')

const ACCOUNT = '2000290'

/** The app starting in the browser as it is now (nothing is cleared between starts). */
function startApp() {
  setActivePinia(createPinia())
  return { channels: useSalesChannelsStore(), marketplaces: useMarketplacesStore(), commerce: useCommerceStore() }
}

test('Amazon and eBay are marketplace channels that own the shop\'s Amazon and eBay orders', () => {
  memory.clear()
  const app = startApp()
  assert.deepEqual(app.channels.marketplaceChannels(ACCOUNT).map((channel) => channel.id), [AMAZON_CHANNEL_ID, EBAY_CHANNEL_ID])
  const bySource = (label: string) => app.commerce.orders.filter((order) => order.salesChannel === label)
  assert.ok(bySource('Amazon').length > 100)
  assert.ok(bySource('Amazon').every((order) => order.channelType === 'marketplace' && order.channelId === AMAZON_CHANNEL_ID))
  assert.ok(bySource('eBay').every((order) => order.channelId === EBAY_CHANNEL_ID))
  assert.ok(bySource('Instagram Shop').every((order) => order.channelId === null))
  const amazon = app.channels.getChannel(ACCOUNT, AMAZON_CHANNEL_ID)!
  assert.ok(isMarketplaceChannel(amazon))
  assert.equal(app.marketplaces.orders(amazon).length, bySource('Amazon').length)
})

test('retrying eBay\'s rejected listings clears its sync issue, and it stays clear after a reload', () => {
  memory.clear()
  const app = startApp()
  const ebay = app.channels.getChannel(ACCOUNT, EBAY_CHANNEL_ID)!
  assert.ok(isMarketplaceChannel(ebay))
  assert.equal(ebay.status, 'sync_issue')
  const failed = app.marketplaces.listings(ebay, Date.now()).filter((listing) => listing.status === 'failed')
  assert.equal(failed.length, 3)

  app.marketplaces.retry(ebay, failed.map((listing) => listing.productIndex))
  assert.equal(app.channels.getChannel(ACCOUNT, EBAY_CHANNEL_ID)!.status, 'connected')
  assert.equal(app.channels.getChannel(ACCOUNT, EBAY_CHANNEL_ID)!.health, 'healthy')
  assert.ok(app.marketplaces.activity(ebay, Date.now()).some((entry) => entry.text === 'Sent 3 listings to eBay US again'))

  const again = startApp()
  const reloaded = again.channels.getChannel(ACCOUNT, EBAY_CHANNEL_ID)!
  assert.ok(isMarketplaceChannel(reloaded))
  assert.equal(reloaded.status, 'connected')
  const settled = again.marketplaces.listings(reloaded, Date.now() + RETRY_SETTLE_MS)
  assert.equal(settled.filter((listing) => listing.status === 'failed').length, 0)
})

test('a marketplace connected here is kept, comes back after a reload, and can be disconnected', () => {
  memory.clear()
  const app = startApp()
  const walmart = app.channels.connectMarketplace(ACCOUNT, {
    name: 'Walmart US',
    description: 'Scooters on Walmart',
    marketplaceId: 'walmart-us',
    sellerAccount: 'Scooter Village LLC',
    sellerId: '10123456',
    productIndexes: [3, 4, 5],
    priceRule: { kind: 'adjust', percent: 5 },
    categoryMap: {},
  })
  assert.equal(walmart.type, 'marketplace')
  assert.equal(app.channels.isConnectedHere(walmart.id), true)
  assert.equal(app.channels.isConnectedHere(AMAZON_CHANNEL_ID), false)
  assert.ok(isMarketplaceChannel(walmart))
  assert.equal(app.marketplaces.connectionState(walmart, Date.now()), 'syncing')
  assert.equal(app.marketplaces.orders(walmart).length, 0)

  const again = startApp()
  const kept = again.channels.getChannel(ACCOUNT, walmart.id)
  assert.ok(isMarketplaceChannel(kept))
  assert.deepEqual(kept.marketplace.productIndexes, [3, 4, 5])
  assert.deepEqual(again.marketplaces.listings(kept, Date.now() + 60_000).map((listing) => listing.status), ['live', 'live', 'live'])

  // The seeded ones own the shop's orders: they cannot be disconnected here.
  assert.equal(again.channels.disconnectMarketplace(AMAZON_CHANNEL_ID), false)
  assert.equal(again.channels.disconnectMarketplace(walmart.id), true)
  assert.equal(startApp().channels.getChannel(ACCOUNT, walmart.id), undefined)
})
