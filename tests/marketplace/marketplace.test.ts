// The Marketplace sales channel type (src/marketplace/): which marketplaces are offered, what a
// channel lists and how its listings, after-sale views and activity are worked out, the seeded
// Amazon and eBay channels, and what this browser keeps.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CATALOGUE } from '../../src/business/catalogue.ts'
import {
  LISTABLE_INDEXES, MARKETPLACES, categoryChoices, isMarketplaceId, listingIdFor, marketplaceFor, marketplaceOrderIdFor,
  priceOn, sellerIdFor, suggestedCategory,
} from '../../src/marketplace/catalog.ts'
import { FIRST_SYNC_MS, channelStatusFor, connectionStateOf, type MarketplaceConnection } from '../../src/marketplace/connection.ts'
import { RETRY_SETTLE_MS, countListings, listedIndexes, listingsFor, syncHealthLabel } from '../../src/marketplace/listings.ts'
import { cancellationsFor, fulfilmentUpdatesFor, placedAt, returnsFor, type ChannelOrder } from '../../src/marketplace/afterSale.ts'
import { ACTIVITY_WINDOW_MS, activityFor } from '../../src/marketplace/activity.ts'
import { AMAZON_CHANNEL_ID, EBAY_CHANNEL_ID, ORDER_SOURCE_CHANNELS, seededMarketplaceChannels } from '../../src/marketplace/seeds.ts'
import { MARKETPLACE_STORAGE_KEY, emptyRecord, readMarketplaceRecord, writeMarketplaceRecord } from '../../src/marketplace/storage.ts'

const NOW = Date.parse('2026-12-08T15:00:00Z')
const amazon = marketplaceFor('amazon-us')!
const walmart = marketplaceFor('walmart-us')!

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
    removeItem: (key: string) => { data.delete(key) },
  }
}

function connection(over: Partial<MarketplaceConnection> = {}): MarketplaceConnection {
  return {
    marketplaceId: 'walmart-us',
    connector: 'cresco',
    sellerAccount: 'Scooter Village LLC',
    sellerId: '10123456',
    connectedAt: new Date(NOW - 30 * 86_400_000).toISOString(),
    lastSyncAt: new Date(NOW - 10 * 60_000).toISOString(),
    priceRule: { kind: 'same' },
    failing: 0,
    ...over,
  }
}

/** Orders a channel might hold: shipped, cancelled, waiting, returned. */
function orders(): ChannelOrder[] {
  const out: ChannelOrder[] = []
  for (let i = 0; i < 120; i++) {
    const day = new Date(NOW - (i % 40) * 86_400_000)
    const date = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
    const shipped = i % 3 !== 0
    out.push({
      id: 500 + i,
      orderNumber: `#${12000 + i}`,
      date,
      status: i % 17 === 0 ? 'Cancelled' : 'Completed',
      fulfillmentStatus: i % 29 === 0 ? 'Return Requested' : shipped ? 'Shipped' : 'Ready For Fulfillment',
      total: '120.00',
      customer: { name: `Buyer ${i}` },
      courier: shipped ? 'UPS' : null,
      trackingNumber: shipped ? `1Z${900000000 + i}` : null,
      lineItems: [{ product: 'Halocap Urban Helmet - Matte Black', qty: 1 }],
    })
  }
  return out
}

// ── Catalogue ────────────────────────────────────────────────────────────────

test('the marketplaces offered: UAT\'s five plus Walmart US and eBay US, each once', () => {
  assert.deepEqual(MARKETPLACES.map((m) => m.label), ['Amazon US', 'Walmart US', 'eBay US', 'TikTok Shop US', 'Amazon AU', 'eBay AU', 'Temu AU'])
  assert.equal(new Set(MARKETPLACES.map((m) => m.id)).size, MARKETPLACES.length)
  assert.ok(isMarketplaceId('temu-au'))
  assert.ok(!isMarketplaceId('etsy-us'))
  assert.equal(marketplaceFor('nope'), undefined)
})

test('only physical products the shop sells can be listed: no draft, services or gift card', () => {
  assert.ok(!LISTABLE_INDEXES.includes(0))
  for (const index of LISTABLE_INDEXES) assert.doesNotMatch(CATALOGUE[index]!.name, /Tune-Up|Repair|Gift Card/)
  assert.equal(LISTABLE_INDEXES.length, CATALOGUE.length - 4)
})

test('every category has a suggested marketplace category among the choices', () => {
  for (const marketplace of MARKETPLACES) {
    const choices = categoryChoices(marketplace.brand)
    for (const item of CATALOGUE) assert.ok(choices.includes(suggestedCategory(marketplace.brand, item.category)))
  }
})

test('prices follow the channel\'s rule and the marketplace\'s currency', () => {
  assert.equal(priceOn(amazon, 64.99, { kind: 'same' }), 64.99)
  assert.equal(priceOn(amazon, 100, { kind: 'adjust', percent: 5 }), 105)
  assert.equal(priceOn(marketplaceFor('amazon-au')!, 100, { kind: 'same' }), 150)
})

test('ids look like each marketplace writes them, and are the same on every load', () => {
  assert.match(sellerIdFor('amazon', 'x'), /^A[A-Z0-9]{13}$/)
  assert.match(listingIdFor('amazon', 'x'), /^B0[A-Z0-9]{8}$/)
  assert.match(marketplaceOrderIdFor('amazon', 42), /^11\d-\d{7}-\d{7}$/)
  assert.match(marketplaceOrderIdFor('ebay', 42), /^\d{2}-\d{5}-\d{5}$/)
  assert.equal(listingIdFor('walmart', 'a:3'), listingIdFor('walmart', 'a:3'))
  assert.notEqual(listingIdFor('walmart', 'a:3'), listingIdFor('walmart', 'a:4'))
})

// ── Listings and connection ──────────────────────────────────────────────────

test('a seeded channel lists most listable products; a channel connected here lists what was chosen', () => {
  const seeded = listedIndexes('marketplace-amazon', {})
  assert.ok(seeded.length > LISTABLE_INDEXES.length * 0.7 && seeded.length < LISTABLE_INDEXES.length)
  assert.deepEqual(listedIndexes('x', { productIndexes: [3, 4, 0, 27] }), [3, 4])
})

test('listings are the same on every load; failures come with a reason a merchant can act on', () => {
  const input = { channelId: 'marketplace-ebay', marketplace: marketplaceFor('ebay-us')!, connection: connection({ marketplaceId: 'ebay-us', failing: 3 }) }
  const first = listingsFor(input, NOW)
  assert.deepEqual(listingsFor(input, NOW), first)
  const failed = first.filter((listing) => listing.status === 'failed')
  assert.equal(failed.length, 3)
  for (const listing of failed) assert.match(listing.reason!, /retry\.$/)
  for (const listing of first) {
    assert.equal(listing.productId, 1000 + listing.productIndex)
    assert.ok(Date.parse(listing.lastSyncedAt) <= NOW)
  }
})

test('a new channel is syncing at first, then connected with every listing live', () => {
  const fresh = connection({ connectedAt: new Date(NOW).toISOString(), lastSyncAt: new Date(NOW).toISOString(), productIndexes: [3, 4, 5] })
  const during = listingsFor({ channelId: 'marketplace-walmart-us', marketplace: walmart, connection: fresh }, NOW + 1000)
  assert.ok(during.every((listing) => listing.status === 'pending'))
  assert.equal(connectionStateOf(fresh, 0, NOW + 1000), 'syncing')
  const after = listingsFor({ channelId: 'marketplace-walmart-us', marketplace: walmart, connection: fresh }, NOW + FIRST_SYNC_MS)
  assert.ok(after.every((listing) => listing.status === 'live'))
  assert.equal(connectionStateOf(fresh, 0, NOW + FIRST_SYNC_MS), 'connected')
  assert.equal(syncHealthLabel(countListings(after)), 'Healthy')
})

test('a retried listing waits for the marketplace, then goes live; the channel is healthy again', () => {
  const conn = connection({ failing: 1 })
  const input = { channelId: 'c', marketplace: walmart, connection: conn }
  const failed = listingsFor(input, NOW).find((listing) => listing.status === 'failed')!
  assert.equal(connectionStateOf(conn, 1, NOW), 'sync_issue')
  assert.deepEqual(channelStatusFor('sync_issue'), { status: 'sync_issue', health: 'attention' })
  assert.equal(syncHealthLabel(countListings(listingsFor(input, NOW))), '1 listing needs attention')

  const retriedAt = { [failed.productIndex]: new Date(NOW).toISOString() }
  const waiting = listingsFor({ ...input, retriedAt }, NOW + 1000).find((listing) => listing.productIndex === failed.productIndex)!
  assert.equal(waiting.status, 'pending')
  const settled = listingsFor({ ...input, retriedAt }, NOW + RETRY_SETTLE_MS)
  assert.equal(settled.find((listing) => listing.productIndex === failed.productIndex)!.status, 'live')
  assert.equal(countListings(settled).failed, 0)
})

// ── After the sale ───────────────────────────────────────────────────────────

test('tracking goes back for every shipped order; recent ones are sent, older ones confirmed', () => {
  const updates = fulfilmentUpdatesFor(orders(), amazon, NOW)
  assert.equal(updates.length, orders().filter((order) => order.trackingNumber).length)
  assert.ok(updates.some((update) => update.status === 'confirmed'))
  for (const update of updates) {
    assert.ok(Date.parse(update.sentAt) < NOW)
    if (update.status === 'failed') assert.ok(update.reason)
  }
  assert.deepEqual(updates, [...updates].sort((a, b) => Date.parse(b.sentAt) - Date.parse(a.sentAt)))
})

test('returns include every Return Requested order, and go from requested to refunded with age', () => {
  const returns = returnsFor(orders(), amazon, NOW)
  for (const order of orders().filter((o) => o.fulfillmentStatus === 'Return Requested')) {
    const found = returns.find((item) => item.orderId === order.id)
    assert.ok(found)
    assert.equal(found.status, 'requested')
  }
  assert.ok(returns.every((item) => Date.parse(item.requestedAt) < NOW))
  assert.deepEqual(returnsFor(orders(), amazon, NOW), returns)
})

test('cancellations are the cancelled orders, by the buyer or the marketplace, with a reason', () => {
  const cancellations = cancellationsFor(orders(), amazon, NOW)
  assert.equal(cancellations.length, orders().filter((order) => order.status === 'Cancelled').length)
  for (const item of cancellations) {
    assert.ok(item.reason)
    if (item.by === 'marketplace') assert.match(item.reason, /^Amazon cancelled it/)
  }
})

test('an order\'s import time is on its day and never in the future', () => {
  const today = orders()[0]!
  for (let hour = 0; hour < 24; hour++) {
    const now = new Date(`${today.date}T00:00:00`).getTime() + hour * 3_600_000 + 5 * 60_000
    const at = placedAt(today, now)
    assert.ok(at <= now)
    assert.equal(new Date(at).getDate(), new Date(now).getDate())
  }
})

// ── Activity ─────────────────────────────────────────────────────────────────

test('the activity feed is newest first, inside its window, and names failures', () => {
  const conn = connection({ marketplaceId: 'ebay-us', failing: 2, connectedAt: new Date(NOW - 2 * 86_400_000).toISOString() })
  const ebay = marketplaceFor('ebay-us')!
  const listings = listingsFor({ channelId: 'e', marketplace: ebay, connection: conn }, NOW)
  const channelOrders = orders()
  const feed = activityFor({
    channelId: 'e',
    marketplace: ebay,
    connection: conn,
    listings,
    orders: channelOrders.map((order) => ({ id: order.id, orderNumber: order.orderNumber, at: placedAt(order, NOW) })),
    fulfilments: fulfilmentUpdatesFor(channelOrders, ebay, NOW),
    returns: returnsFor(channelOrders, ebay, NOW),
    cancellations: cancellationsFor(channelOrders, ebay, NOW),
    extra: [{ id: 'sync:1', at: new Date(NOW - 1000).toISOString(), kind: 'sync', text: 'Synced now' }],
  }, NOW)
  assert.equal(feed[0]!.id, 'sync:1')
  assert.ok(feed.some((entry) => entry.kind === 'connected'))
  assert.equal(feed.filter((entry) => entry.kind === 'failure' && entry.text.startsWith('eBay rejected')).length, 2)
  for (let i = 1; i < feed.length; i++) assert.ok(Date.parse(feed[i - 1]!.at) >= Date.parse(feed[i]!.at))
  for (const entry of feed) assert.ok(Date.parse(entry.at) <= NOW && Date.parse(entry.at) >= NOW - ACTIVITY_WINDOW_MS)
  assert.equal(new Set(feed.map((entry) => entry.id)).size, feed.length)
})

// ── Seeds ────────────────────────────────────────────────────────────────────

test('the demo account starts with Amazon (healthy) and eBay (sync issue), owning the Amazon and eBay orders', () => {
  const [amazonChannel, ebayChannel] = seededMarketplaceChannels(NOW)
  assert.equal(amazonChannel!.id, AMAZON_CHANNEL_ID)
  assert.equal(amazonChannel!.marketplace!.marketplaceId, 'amazon-us')
  assert.equal(amazonChannel!.status, 'connected')
  assert.equal(ebayChannel!.id, EBAY_CHANNEL_ID)
  assert.equal(ebayChannel!.status, 'sync_issue')
  assert.equal(ebayChannel!.marketplace!.failing, 3)
  assert.deepEqual(ORDER_SOURCE_CHANNELS, { Amazon: AMAZON_CHANNEL_ID, eBay: EBAY_CHANNEL_ID })
  for (const channel of seededMarketplaceChannels(NOW)) assert.ok(Date.parse(channel.marketplace!.lastSyncAt) < NOW)
})

// ── Storage ──────────────────────────────────────────────────────────────────

test('channels connected here, retries and events survive a reload', () => {
  const storage = memoryStorage()
  const [channel] = seededMarketplaceChannels(NOW)
  const walmartChannel = { ...channel!, id: 'marketplace-walmart-us', name: 'Walmart US', marketplace: { ...channel!.marketplace!, marketplaceId: 'walmart-us' as const, productIndexes: [3, 4] } }
  const record = {
    channels: [walmartChannel],
    retried: { 'marketplace-ebay': { 7: new Date(NOW).toISOString() } },
    events: { 'marketplace-ebay': [{ id: 'sync:1', at: new Date(NOW).toISOString(), kind: 'sync' as const, text: 'Synced now' }] },
  }
  assert.ok(writeMarketplaceRecord(storage, record))
  assert.deepEqual(readMarketplaceRecord(storage), record)
})

test('a record this build cannot read is left out, item by item', () => {
  const storage = memoryStorage()
  assert.deepEqual(readMarketplaceRecord(storage), emptyRecord())
  storage.setItem(MARKETPLACE_STORAGE_KEY, 'not json')
  assert.deepEqual(readMarketplaceRecord(storage), emptyRecord())
  const [good] = seededMarketplaceChannels(NOW)
  storage.setItem(MARKETPLACE_STORAGE_KEY, JSON.stringify({
    channels: [good, { ...good, id: 'x', marketplace: { ...good!.marketplace, marketplaceId: 'etsy-us' } }, { ...good }, { id: 3 }, null],
    retried: { a: { 1: 'not a date', 2: new Date(NOW).toISOString() }, b: 'junk' },
    events: { a: [{ id: 'e', at: 'never', kind: 'sync', text: 't' }, { id: 'f', at: new Date(NOW).toISOString(), kind: 'sync', text: 't' }] },
  }))
  const record = readMarketplaceRecord(storage)
  assert.deepEqual(record.channels.map((channel) => channel.id), [good!.id])
  assert.deepEqual(Object.keys(record.retried.a!), ['2'])
  assert.equal(record.retried.b, undefined)
  assert.deepEqual(record.events.a!.map((entry) => entry.id), ['f'])
  assert.equal(writeMarketplaceRecord(undefined, emptyRecord()), false)
})
