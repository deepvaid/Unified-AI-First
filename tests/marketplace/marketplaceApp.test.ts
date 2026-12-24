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
const { useProfitStore } = await import('@/stores/useProfit')
const { AMAZON_CHANNEL_ID, EBAY_CHANNEL_ID } = await import('@/marketplace/seeds')
const { RETRY_SETTLE_MS, listedIndexes } = await import('@/marketplace/listings')
const { leftToRefund } = await import('@/commerce/orderRules')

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

/** What a merchant does on the product's page: adds the weight and the country of origin. */
function addDetails(app: ReturnType<typeof startApp>, productIndexes: readonly number[]) {
  for (const index of productIndexes) {
    const product = app.commerce.products.find((p) => p.id === 1000 + index)!
    product.detail = { ...product.detail, weight: '0.4', countryOfOrigin: 'Vietnam' } as typeof product.detail
  }
}

test('retrying eBay\'s rejected listings once they are fixed clears its sync issue, and it stays clear after a reload', () => {
  memory.clear()
  const app = startApp()
  const ebay = app.channels.getChannel(ACCOUNT, EBAY_CHANNEL_ID)!
  assert.ok(isMarketplaceChannel(ebay))
  assert.equal(ebay.status, 'sync_issue')
  const failed = app.marketplaces.listings(ebay, Date.now()).filter((listing) => listing.status === 'failed')
  assert.equal(failed.length, 3)

  addDetails(app, failed.map((listing) => listing.productIndex))
  assert.ok(app.marketplaces.listings(ebay, Date.now()).filter((listing) => listing.status === 'failed').every((listing) => listing.fixed))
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

test('a retry with nothing fixed is rejected again: eBay keeps its sync issue, and the feed says so', () => {
  memory.clear()
  const app = startApp()
  const ebay = channelOf(app, EBAY_CHANNEL_ID)
  const failed = app.marketplaces.listings(ebay, Date.now()).filter((listing) => listing.status === 'failed').map((listing) => listing.productIndex)
  addDetails(app, failed.slice(0, 1))
  app.marketplaces.retry(ebay, failed)
  assert.equal(app.marketplaces.listings(ebay, Date.now()).filter((listing) => listing.status === 'pending').length, 3)
  // It does not turn Connected while the answers are on their way.
  assert.equal(app.channels.getChannel(ACCOUNT, EBAY_CHANNEL_ID)!.status, 'sync_issue')

  const later = Date.now() + RETRY_SETTLE_MS
  for (const from of [app, startApp()]) {
    const channel = channelOf(from, EBAY_CHANNEL_ID)
    assert.equal(channel.status, 'sync_issue')
    assert.deepEqual(from.marketplaces.listings(channel, later).filter((listing) => listing.status === 'failed').map((listing) => listing.productIndex), failed.slice(1))
    const feed = from.marketplaces.activity(channel, later).filter((entry) => entry.kind === 'failure')
    assert.equal(feed.filter((entry) => / again: .*still missing/.test(entry.text)).length, 2)
    assert.equal(new Set(from.marketplaces.activity(channel, later).map((entry) => entry.id)).size, from.marketplaces.activity(channel, later).length)
  }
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

const channelOf = (app: ReturnType<typeof startApp>, id: string) => {
  const channel = app.channels.getChannel(ACCOUNT, id)
  assert.ok(isMarketplaceChannel(channel))
  return channel
}

test('the activity still says why eBay rejected a listing after it is sent again', () => {
  memory.clear()
  const app = startApp()
  const ebay = channelOf(app, EBAY_CHANNEL_ID)
  const rejections = (from: typeof app) => from.marketplaces.activity(channelOf(from, EBAY_CHANNEL_ID), Date.now()).filter((entry) => entry.kind === 'failure' && entry.text.startsWith('eBay rejected'))
  const before = rejections(app)
  assert.equal(before.length, 3)
  const [first, ...rest] = app.marketplaces.listings(ebay, Date.now()).filter((listing) => listing.status === 'failed').map((listing) => listing.productIndex)
  app.marketplaces.retry(ebay, [first!])
  assert.deepEqual(rejections(app), before)
  app.marketplaces.retry(ebay, rest)
  assert.deepEqual(rejections(app), before)
  assert.deepEqual(rejections(startApp()), before, 'after a reload too')
})

test('everything sold on Amazon and eBay is listed there, at its listed price', () => {
  memory.clear()
  const app = startApp()
  for (const id of [AMAZON_CHANNEL_ID, EBAY_CHANNEL_ID]) {
    const channel = channelOf(app, id)
    const listed = new Map(app.marketplaces.listings(channel, Date.now()).map((listing) => [listing.sku, listing.price]))
    const wrong = app.marketplaces.orders(channel).flatMap((order) => order.lineItems.filter((line) => listed.get(line.sku) !== Number(line.price)))
    assert.deepEqual(wrong.map((line) => line.product), [], id)
  }
})

test('an Amazon order cancelled here says so, when it was; one shipped here sends its tracking then', () => {
  memory.clear()
  const app = startApp()
  const amazon = channelOf(app, AMAZON_CHANNEL_ID)
  const before = Date.now()
  const [cancel, ship] = app.marketplaces.orders(amazon).filter((order) => order.status === 'Processing' && app.commerce.fulfillStateOf(order).allowed && app.commerce.cancelStateOf(order).allowed)
  assert.ok(app.commerce.cancelOrder(cancel!.id))
  assert.ok(app.commerce.markOrderFulfilled(ship!.id))
  const now = Date.now() + 1000
  const cancelled = app.marketplaces.cancellations(amazon, now).find((item) => item.orderId === cancel!.id)!
  assert.equal(cancelled.by, 'merchant')
  assert.ok(Date.parse(cancelled.cancelledAt) >= before)
  const sent = app.marketplaces.fulfilments(amazon, now).find((item) => item.orderId === ship!.id)!
  assert.ok(Date.parse(sent.sentAt) >= before)
  assert.ok(app.marketplaces.activity(amazon, now).some((entry) => entry.text === `Order ${cancel!.orderNumber} cancelled in Maropost`))
})

test('a fulfillment worked step by step sends its tracking when it ships, not when it gets its label', () => {
  memory.clear()
  const app = startApp()
  const amazon = channelOf(app, AMAZON_CHANNEL_ID)
  const item = app.commerce.fulfillments.find((f) => f.orderId === 2)!
  const sent = () => app.marketplaces.fulfilments(amazon, Date.now() + 1000).find((update) => update.orderId === 2)
  if (item.status === 'Picked') app.commerce.packFulfillment(item.id)
  assert.ok(app.commerce.pickFulfillmentCarrier(item.id, { carrier: 'UPS', service: 'Standard', trackingNumber: '1Z1' }))
  assert.equal(sent(), undefined)
  const before = Date.now()
  assert.ok(app.commerce.shipFulfillment(item.id))
  assert.ok(Date.parse(sent()!.sentAt) >= before)
})

test('returns say Refunded for refunded orders only, over the whole year', () => {
  memory.clear()
  const app = startApp()
  for (const id of [AMAZON_CHANNEL_ID, EBAY_CHANNEL_ID]) {
    const channel = channelOf(app, id)
    const byId = new Map(app.marketplaces.orders(channel).map((order) => [order.id, order]))
    const returns = app.marketplaces.returns(channel, Date.now())
    assert.ok(returns.length > 50)
    for (const item of returns) assert.equal(item.status === 'refunded', byId.get(item.orderId)!.paymentStatus === 'Refunded')
  }
})

test('revenue is what was kept: no cancelled orders, and refunds taken off', () => {
  memory.clear()
  const app = startApp()
  const ebay = channelOf(app, EBAY_CHANNEL_ID)
  const now = Date.now()
  const before = app.marketplaces.recentSales(ebay, now)
  const recent = app.marketplaces.orders(ebay).slice(0, before.orders)
  const kept = recent.filter((order) => order.status !== 'Cancelled').reduce((sum, order) => sum + leftToRefund(order), 0)
  assert.ok(Math.abs(before.revenue - kept) < 0.01)
  const paid = recent.find((order) => order.paymentStatus === 'Paid' && !order.paymentId && Number(order.total) > 20)!
  assert.ok(app.commerce.refundOrder(paid.id, '10.00', '').ok)
  assert.ok(Math.abs(app.marketplaces.recentSales(ebay, now).revenue - (before.revenue - 10)) < 0.01)
})

test('cancelling a paid order takes it off Profit as it does off the channel', () => {
  memory.clear()
  const app = startApp()
  const amazon = channelOf(app, AMAZON_CHANNEL_ID)
  const profit = useProfitStore()
  const now = Date.now()
  const line = () => profit.groupsFor(0, 'channel').find((group) => group.label === 'Amazon')!.statement.detail.revenue
  const [sales, before] = [app.marketplaces.recentSales(amazon, now).revenue, line()]
  const paid = app.marketplaces.orders(amazon).find((order) => order.paymentStatus === 'Paid' && app.commerce.cancelStateOf(order).allowed)!
  assert.ok(app.commerce.cancelOrder(paid.id))
  assert.equal(paid.paymentStatus, 'Paid', 'its money still has to be given back')
  const total = Number(paid.total)
  assert.ok(Math.abs(sales - app.marketplaces.recentSales(amazon, now).revenue - total) < 0.01)
  assert.ok(Math.abs(before.net - line().net - total) < 0.01)
  assert.equal(line().ordersNotKept, before.ordersNotKept + 1)
  // Giving the money back later changes nothing more.
  assert.ok(app.commerce.refundOrder(paid.id, paid.total, '').ok)
  assert.ok(Math.abs(before.net - line().net - total) < 0.01)
})

test('Sync now is still the last sync after a reload', () => {
  memory.clear()
  const app = startApp()
  app.marketplaces.syncNow(channelOf(app, EBAY_CHANNEL_ID))
  const at = channelOf(app, EBAY_CHANNEL_ID).marketplace.lastSyncAt
  const again = channelOf(startApp(), EBAY_CHANNEL_ID)
  assert.equal(again.marketplace.lastSyncAt, at)
  assert.equal(again.lastActivityAt, at)
})

test('which marketplaces list a product comes from their listings', () => {
  memory.clear()
  const app = startApp()
  const names = (productId: number) => app.marketplaces.channelsListing(ACCOUNT, productId).map((channel) => channel.name)
  assert.deepEqual(names(1003), ['Amazon', 'eBay'])
  assert.deepEqual(names(1000), [])
  assert.deepEqual(names(2001), [])
  const walmart = app.channels.connectMarketplace(ACCOUNT, {
    name: 'Walmart US', marketplaceId: 'walmart-us', sellerAccount: 'x', sellerId: 'y', productIndexes: [4], priceRule: { kind: 'same' }, categoryMap: {},
  })
  assert.deepEqual(names(1003), ['Amazon', 'eBay'])
  assert.deepEqual(names(1004), ['Amazon', 'eBay', 'Walmart US'])

  // What it lists can be changed later, and the change is kept. The seeded ones own the shop's orders.
  assert.ok(isMarketplaceChannel(walmart))
  assert.equal(app.marketplaces.changeListings(walmart, { productIndexes: [3, 5], priceRule: { kind: 'adjust', percent: 5 }, categoryMap: {} }), true)
  assert.equal(app.marketplaces.changeListings(channelOf(app, EBAY_CHANNEL_ID), { productIndexes: [3], priceRule: { kind: 'same' }, categoryMap: {} }), false)
  const again = startApp()
  assert.deepEqual(listedIndexes(channelOf(again, walmart.id).marketplace), [3, 5])
  assert.deepEqual(channelOf(again, walmart.id).marketplace.priceRule, { kind: 'adjust', percent: 5 })
})

test('a sales channel\'s name is taken once, whatever its case or spaces', () => {
  memory.clear()
  const app = startApp()
  assert.ok(app.channels.nameTaken(ACCOUNT, ' amazon '))
  assert.ok(!app.channels.nameTaken(ACCOUNT, 'Walmart US'))
  assert.ok(!app.channels.nameTaken(ACCOUNT, ''))
})
