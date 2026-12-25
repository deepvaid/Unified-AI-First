// Merchandising as the app keeps it per store: what a store connected a moment ago shows, the figures
// of the two stores whose reports are written, what the shop's search and recommendations read, and
// the colour groups after a reload. The stores import each other with '@/', so the resolve hook is
// registered first.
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
const { effectScope, nextTick } = await import('vue')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { useMerchandisingStore } = await import('@/stores/useMerchandising')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { catalogFor } = await import('@/storefront/catalog')
const { recommendFor, searchStore } = await import('@/storefront/search')
const { formatSyncTime, merchandisingChannels, merchandisingHealth, merchandisingStatus, syncsOf } = await import('@/utils/merchandisingChannels')

const ACCOUNT = '2000290'
const ATLAS = 'retest-sales-notification'
const FASHION = 'shopify-fashion'
const BETA = 'beta-sales-channel'
const NORTHFOLD = 'northfold-demo'
const HOME = 'shopify-home-sync'

function startApp() {
  setActivePinia(createPinia())
  return { commerce: useCommerceStore(), channels: useSalesChannelsStore(), merch: useMerchandisingStore() }
}

test('a store connected a moment ago has sold nothing yet, and counts its published products', () => {
  const { commerce, channels, merch } = startApp()
  channels.connectMerchandising(ACCOUNT, BETA)
  merch.setActiveChannel(BETA)
  assert.equal(merch.reportFor(BETA), null)
  assert.equal(merch.noReport, true)
  const published = catalogFor(commerce.products, BETA).length
  assert.equal(merch.merchProductList.length, published)
  assert.equal(merch.syncInfo.catalogCount, published)
  assert.equal(merch.syncInfo.lastFullSync, merch.syncInfo.lastDeltaSync, 'its one sync is the one that connected it')
})

test('the written reports add up to 80 to 90% of what Merchandising brought', () => {
  const { merch } = startApp()
  for (const id of [ATLAS, FASHION]) {
    const report = merch.reportFor(id)!
    const rows = [...report.searchReport.queries, ...report.collectionsReport.rows, ...report.recommendationsReport.rows].reduce((sum, row) => sum + row.revenue, 0)
    assert.ok(rows >= report.snapshot.mcRevenue * 0.8 && rows <= report.snapshot.mcRevenue * 0.9, `${id}: ${rows} of ${report.snapshot.mcRevenue}`)
  }
})

test('a store’s last 30 days stay as they were when a theme or a new product changes what it sells', () => {
  memory.clear()
  const { commerce, merch } = startApp()
  const before = merch.reportFor(NORTHFOLD)!
  commerce.createProduct({ name: 'Gift box', price: '5.00', category: 'Gifts', inventory: 9, variants: 1, type: 'product', publishStatus: 'Published', channelIds: [NORTHFOLD] } as never)
  assert.deepEqual(merch.reportFor(NORTHFOLD), before)
  assert.ok(useDemoStores().apply(NORTHFOLD, 'torqline'))
  assert.deepEqual(merch.reportFor(NORTHFOLD), before)
  memory.clear()
})

test('a store on the shared catalogue is searched with its own pins', () => {
  const { commerce, merch } = startApp()
  const found = searchStore('helmet', catalogFor(commerce.products, ATLAS), merch.searchRulesFor(ATLAS))
  merch.setActiveChannel(ATLAS)
  const pinned = merch.searchPinList.find((pin) => pin.query === 'helmet')!.pinnedProductIds.map((id) => merch.merchProductList.find((p) => p.id === id)!.title)
  assert.deepEqual(found.products.slice(0, 2).map((p) => p.name), pinned)
})

test('an engine’s filters decide what the shop recommends', () => {
  const { commerce, merch } = startApp()
  const sold = catalogFor(commerce.products, NORTHFOLD)
  const allows = merch.engineAllows(NORTHFOLD, { conditions: [{ id: 'x', action: 'exclude', field: 'Tags', values: ['Women'] }] })
  const row = recommendFor(sold[0]!, sold, { type: 'popular_products' }, allows)
  assert.ok(row.length > 0 && row.every((p) => !p.collections.includes('Women')))
})

test('every page says the same of a store’s sync, and one that works is never old', () => {
  const { channels, merch } = startApp()
  for (const channel of merchandisingChannels(channels.channels, ACCOUNT)) {
    // A store that is not connected shows its Connect page.
    if (merchandisingStatus(channel) === 'setup_required') continue
    merch.setActiveChannel(channel.id)
    assert.equal(merch.syncInfo.feedStatus === 'healthy', merchandisingHealth(channel) === 'healthy', channel.name)
    assert.equal(merch.syncInfo.catalogCount, merch.merchProductList.length, channel.name)
    const { last } = syncsOf(channel)
    if (merchandisingStatus(channel) === 'connected') assert.ok(Date.now() - Date.parse(last!) < 3_600_000, `${channel.name} last synced ${last}`)
    assert.equal(merch.syncInfo.lastDeltaSync, last ? formatSyncTime(last) : 'Not synced yet')
  }
})

test('a sample store keeps its pins, rules and collections after a reload, and leaves the rest as it was', async () => {
  memory.clear()
  for (const id of [ATLAS, FASHION, BETA]) {
    const { merch } = startApp()
    merch.setActiveChannel(id)
    const campaigns = merch.campaignList.length
    const collectionId = merch.collectionList[0]!.id
    const products = merch.collectionProducts(collectionId).slice(0, 2).map((p) => p.id)
    const rule = merch.createPinningRule(collectionId)!
    merch.savePinningRule(rule.id, { collectionId, pinnedProductIds: products })
    await nextTick()
    const again = startApp().merch
    again.setActiveChannel(id)
    assert.deepEqual(again.getPinningRule(rule.id)?.pinnedProductIds, products, id)
    assert.equal(again.campaignList.length, campaigns)
  }
  // Campaigns are dated from today, so an untouched list is not kept.
  const kept = [...memory.entries()].filter(([key]) => key.includes(ATLAS) && key.includes('merchandising')).map(([, value]) => Object.keys(JSON.parse(value)))
  assert.deepEqual(kept, [['pinningRules']])
  memory.clear()
})

test('a store opened from a page goes on keeping changes after that page is left', async () => {
  memory.clear()
  const { merch } = startApp()
  const page = effectScope()
  page.run(() => merch.setActiveChannel(HOME))
  page.stop()
  merch.setActiveChannel(HOME)
  merch.saveSynonym(merch.synonymList[0]!.id, { type: 'two_way', queries: ['settee', 'sofa'], leadsTo: [] })
  await nextTick()
  const again = startApp().merch
  again.setActiveChannel(HOME)
  assert.ok(again.synonymList.some((row) => row.queries.includes('settee')))
  memory.clear()
})

test('a store that starts from the sample rows changes its own copies, not Atlas Outfitters’', async () => {
  memory.clear()
  const { merch } = startApp()
  merch.setActiveChannel(ATLAS)
  const atlas = JSON.stringify(merch.synonymList)
  merch.setActiveChannel(HOME)
  const first = merch.synonymList[0]!
  assert.equal(merch.synonymList.length, JSON.parse(atlas).length)
  merch.deleteSynonyms([first.id])
  for (const rule of merch.pinningRuleList) {
    assert.ok(merch.collectionList.some((c) => c.id === rule.collectionId), rule.id)
    const held = merch.collectionProducts(rule.collectionId).map((p) => p.id)
    assert.ok(rule.pinnedProductIds.every((id) => held.includes(id)), rule.id)
  }
  await nextTick()
  const again = startApp().merch
  again.setActiveChannel(ATLAS)
  assert.equal(JSON.stringify(again.synonymList), atlas)
  again.setActiveChannel(HOME)
  assert.ok(!again.synonymList.some((row) => row.id === first.id))
  memory.clear()
})

test('a sample store stays connected, or not, as it was left', async () => {
  memory.clear()
  const { channels } = startApp()
  channels.connectMerchandising(ACCOUNT, BETA)
  channels.disconnectMerchandising(ACCOUNT, FASHION)
  await nextTick()
  const status = Object.fromEntries(startApp().channels.channels.filter((c) => c.type === 'web_store').map((c) => [c.id, merchandisingStatus(c)]))
  assert.deepEqual([status[BETA], status[FASHION], status[ATLAS], status[HOME]], ['connected', 'setup_required', 'connected', 'sync_issue'])
  memory.clear()
})

test('a duplicated collection holds what its original does', () => {
  const { merch } = startApp()
  for (const id of [ATLAS, HOME, NORTHFOLD]) {
    merch.setActiveChannel(id)
    const source = merch.collectionList[id === NORTHFOLD ? 0 : 4]!
    const twice = merch.duplicateCollection(merch.duplicateCollection(source.id)!.id)!
    assert.deepEqual(merch.collectionProducts(twice.id), merch.collectionProducts(source.id), source.name)
    assert.ok(merch.collectionProducts(twice.id).length < merch.merchProductList.length)
  }
  memory.clear()
})

test('missing products: every page counts them the same, a sync brings back what it can, and it stays so', async () => {
  memory.clear()
  const { merch } = startApp()
  merch.setActiveChannel(FASHION)
  const counts = (store: typeof merch) => [store.syncStateFor(FASHION), store.merchProductList.length, store.syncInfo.expected, store.missingProducts.length]
  assert.deepEqual(counts(merch), ['missing', 17, 24, 7])
  assert.ok(merch.missingProducts.every(({ product }) => !merch.merchProductList.includes(product)))
  // Left out on purpose, it stays out, whatever the sync brings back.
  merch.setLeftOut(FASHION, 'fp8', true)
  assert.deepEqual(merch.syncNow(FASHION), { back: 4, left: 2, leftOut: 1 })
  assert.ok(!merch.merchProductList.some((p) => p.id === 'fp8'))
  merch.setLeftOut(FASHION, 'fp8', false)
  assert.deepEqual(counts(merch), ['healthy', 22, 24, 2])
  merch.setLeftOut(FASHION, merch.missingProducts[0]!.product.id, true)
  assert.deepEqual(counts(merch), ['healthy', 22, 23, 2])
  assert.deepEqual(merch.missingProducts.map(({ leftOut }) => leftOut), [true, false])
  await nextTick()
  const again = startApp().merch
  again.setActiveChannel(FASHION)
  assert.deepEqual(counts(again), ['healthy', 22, 23, 2])
  // No other store has anything missing.
  for (const id of [ATLAS, NORTHFOLD]) assert.equal(again.syncStateFor(id), 'healthy')
  memory.clear()
})

test('a store whose syncs fail is connected again from here, also in the list of sales channels', async () => {
  memory.clear()
  const { merch } = startApp()
  merch.setActiveChannel(HOME)
  assert.equal(merch.syncStateFor(HOME), 'failed')
  merch.syncNow(HOME)
  await nextTick()
  const again = startApp()
  assert.equal(again.merch.syncStateFor(HOME), 'healthy')
  const home = again.channels.channels.find((c) => c.id === HOME)!
  assert.deepEqual([home.status, home.health, merchandisingStatus(home)], ['connected', 'healthy', 'connected'])
  memory.clear()
})

test('collections: only Fashion Boutique’s need a look, each is put right in one press, and it can be undone', async () => {
  memory.clear()
  const { merch } = startApp()
  for (const id of [ATLAS, NORTHFOLD, HOME]) {
    merch.setActiveChannel(id)
    assert.deepEqual(merch.collectionList.flatMap((c) => merch.issuesOf(c)), [], id)
  }
  merch.setActiveChannel(FASHION)
  const open = (store: typeof merch) => store.collectionList.flatMap((c) => store.issuesOf(c).map(({ kind }) => `${c.id} ${kind}`))
  assert.deepEqual(open(merch), ['fc1 not_in_search', 'fc2 not_in_search', 'fc3 not_in_search', 'fc4 moved', 'fc4 not_in_search', 'fc5 differs', 'fc6 unsupported', 'fc7 empty'])
  // The products missing from search are back with a sync, and only those.
  merch.syncNow(FASHION)
  assert.deepEqual(open(merch), ['fc4 moved', 'fc5 differs', 'fc6 unsupported', 'fc7 empty'])
  const row = (id: string) => merch.collectionList.find((c) => c.id === id)!
  const undo = merch.settleIssue('fc5', merch.issuesOf(row('fc5'))[0]!)
  assert.deepEqual(merch.collectionProducts('fc5').map((p) => p.id).sort(), ['fp18', 'fp2', 'fp3', 'fp9'])
  undo()
  assert.ok(open(merch).includes('fc5 differs'))
  // What was saved after the press stays when the press is undone.
  const undoMove = merch.settleIssue('fc4', merch.issuesOf(row('fc4'))[0]!)
  merch.toggleCollectionStatus('fc4')
  undoMove()
  assert.deepEqual([row('fc4').status, merch.collectionUrl(row('fc4'))], ['inactive', 'collections/sale'])
  merch.toggleCollectionStatus('fc4')
  // Its own rules in place of Shopify's: it no longer has to match.
  merch.saveCollectionConfig('fc5', { useShopifyFilters: false, pageUrl: 'collections/office-edit', filters: [], sortBy: 'Newest' })
  assert.deepEqual(merch.issuesOf(row('fc5')), [])
  merch.saveCollectionConfig('fc5', { useShopifyFilters: true, pageUrl: 'collections/office-edit', filters: [], sortBy: 'Newest' })
  // One made here holds what its conditions say, which is not worked out: no number, and no false alarm.
  const made = merch.createCollection({ name: 'collections/skirts', filterType: 'manual' })
  assert.equal(merch.countIn(made), null)
  assert.deepEqual(merch.issuesOf(made), [])
  merch.deleteCollection(made.id)
  for (const id of ['fc4', 'fc5', 'fc6', 'fc7']) merch.settleIssue(id, merch.issuesOf(row(id))[0]!)
  assert.deepEqual(open(merch), [])
  assert.deepEqual([merch.collectionUrl(row('fc4')), row('fc6').filterType, row('fc7').status], ['collections/winter-sale', 'manual', 'inactive'])
  await nextTick()
  const again = startApp().merch
  again.setActiveChannel(FASHION)
  assert.deepEqual(open(again), [])
  memory.clear()
})

test('pins: only Fashion Boutique’s need a look, and a save keeps what was there, also after a reload', async () => {
  memory.clear()
  const { merch } = startApp()
  for (const id of [ATLAS, HOME, NORTHFOLD, 'hallonvik-demo', 'aurora-demo', 'lumos-demo', 'torqline-demo', 'daybloom-demo']) {
    merch.setActiveChannel(id)
    assert.deepEqual([...merch.pinningRuleList.map(merch.pinsToCheck), ...merch.searchPinList.map(merch.searchPinsToCheck)].filter(Boolean), [], id)
  }
  merch.setActiveChannel(FASHION)
  const rule = merch.getPinningRule('fpin1')!
  const holds = merch.idsHeldBy(rule.collectionId)
  assert.deepEqual(rule.pinnedProductIds.map((id) => merch.pinIssue(id, holds)), [null, 'deleted', 'sold_out', null, 'left'])
  assert.equal(merch.pinsToCheck(rule), 3)
  assert.equal(merch.searchPinsToCheck(merch.searchPinList.find((pin) => pin.query === 'dress')!), 1)
  merch.savePinningRule('fpin1', { collectionId: rule.collectionId, pinnedProductIds: ['fp3', 'fp1'] })
  await nextTick()
  const again = startApp().merch
  again.setActiveChannel(FASHION)
  const kept = again.getPinningRule('fpin1')!
  assert.deepEqual(kept.history!.map((v) => v.pinnedProductIds), [['fp3', 'fp1'], ['fp1', 'fp0', 'fp7', 'fp3', 'fp5']])
  assert.equal(kept.names!.fp0, 'Velvet Party Dress in Plum')
  assert.ok(kept.history![0]!.by)
  memory.clear()
})

test('a pin is told apart by what became of its product: blacklisted, not published, deleted, sold out', () => {
  memory.clear()
  const { commerce, merch } = startApp()
  merch.setActiveChannel('aurora-demo')
  const hiking = merch.searchPinList.find((pin) => pin.query === 'hiking')!
  const [first, second] = hiking.pinnedProductIds as [string, string]
  commerce.products.find((p) => String(p.id) === first)!.publishStatus = 'Draft'
  assert.equal(merch.pinIssue(first), 'not_in_search')
  assert.ok(merch.merchProduct(first)!.title)
  commerce.deleteProduct(Number(second))
  assert.equal(merch.pinIssue(second), 'deleted')
  // On the shared catalogue: the stock and the products are the shop's, not the sample rows'.
  merch.setActiveChannel(ATLAS)
  const helmet = merch.searchPinList.find((pin) => pin.query === 'helmet')!.pinnedProductIds[0]!
  const product = commerce.products.find((p) => p.name === merch.merchProduct(helmet)!.title)!
  assert.equal(merch.pinIssue(helmet), null)
  product.inventory = 0
  assert.equal(merch.pinIssue(helmet), merch.searchRulesFor(ATLAS).pins.find((pin) => pin.query === 'helmet')!.pinnedProductIds.includes(String(product.id)) ? null : 'sold_out')
  assert.equal(merch.pinIssue(helmet), 'sold_out')
  commerce.deleteProduct(product.id)
  assert.equal(merch.pinIssue(helmet), 'deleted')
  const listed = merch.merchProductList[0]!.id
  merch.addBlacklistedProduct(listed)
  assert.equal(merch.pinIssue(listed), 'blacklisted')
  assert.notEqual(merch.pinIssue(listed, new Set([listed])), 'blacklisted')
  memory.clear()
})

test('a pin keeps its product when the product is renamed, and the shop still gets it', () => {
  memory.clear()
  const { commerce, merch } = startApp()
  merch.setActiveChannel(ATLAS)
  const pin = merch.searchPinList.find((row) => row.query === 'helmet')!.pinnedProductIds[0]!
  const product = commerce.products.find((p) => p.name === merch.merchProduct(pin)!.title)!
  product.name = 'Halocap Urban Helmet (Black)'
  assert.deepEqual([merch.pinIssue(pin), merch.merchProduct(pin)!.title], [null, 'Halocap Urban Helmet (Black)'])
  assert.ok(merch.searchRulesFor(ATLAS).pins.find((row) => row.query === 'helmet')!.pinnedProductIds.includes(String(product.id)))
  // Deleted later, it keeps the name the rule knew it by.
  const rule = merch.searchPinList.find((row) => row.query === 'helmet')!
  merch.saveSearchPin(rule.id, { query: rule.query, pinnedProductIds: [...rule.pinnedProductIds] })
  commerce.deleteProduct(product.id)
  assert.equal(merch.pinName(pin, merch.getSearchPin(rule.id)), 'Halocap Urban Helmet (Black)')
  // A best seller stays one under another name.
  const best = merch.collectionProducts('c14').length
  commerce.products.find((p) => p.id === 1004)!.name = 'Another name'
  assert.equal(merch.collectionProducts('c14').length, best)
  memory.clear()
})

test('a new search pin has a history from its first save, and another query is no change of the pins', () => {
  const { merch } = startApp()
  merch.setActiveChannel(FASHION)
  const pin = merch.createSearchPin({ query: 'coat', pinnedProductIds: ['fp4'] })!
  merch.saveSearchPin(pin.id, { query: 'winter coat', pinnedProductIds: ['fp4'] })
  const kept = merch.getSearchPin(pin.id)!
  assert.deepEqual([kept.query, kept.history!.length, kept.names], ['winter coat', 1, { fp4: 'Oversized Trench Coat in Camel' }])
  memory.clear()
})

test('the shop does not lead with a pin that is sold out', () => {
  const { commerce, merch } = startApp()
  const [first, second] = searchStore('jacket', catalogFor(commerce.products, 'aurora-demo'), merch.searchRulesFor('aurora-demo')).products
  merch.setActiveChannel('aurora-demo')
  merch.createSearchPin({ query: 'jacket', pinnedProductIds: [String(second!.id)] })
  const found = () => searchStore('jacket', catalogFor(commerce.products, 'aurora-demo'), merch.searchRulesFor('aurora-demo'))
  assert.equal(found().products[0]!.id, second!.id)
  const product = commerce.products.find((p) => p.id === second!.id)!
  product.inventory = 0
  for (const variant of product.detail?.variantsList ?? []) Object.assign(variant, { manageInventory: true, allowBackorder: false })
  assert.equal(found().products[0]!.id, first!.id)
  assert.deepEqual(found().pinnedIds, [])
  memory.clear()
})

test('a sample collection holds its own products, and what is pinned in it is one of them', () => {
  const { merch } = startApp()
  for (const id of [ATLAS, FASHION]) {
    merch.setActiveChannel(id)
    const holds = (collectionId: string) => merch.collectionProducts(collectionId).map((p) => p.id)
    // One is empty on purpose: it shows the warning.
    for (const collection of merch.collectionList.filter((c) => c.id !== 'fc7')) assert.ok(holds(collection.id).length > 0, collection.name)
    // Fashion Boutique's rule has pins that no longer work, on purpose: they show the warning.
    for (const rule of merch.pinningRuleList.filter((r) => r.id !== 'fpin1')) for (const pin of rule.pinnedProductIds) assert.ok(holds(rule.collectionId).includes(pin), `${rule.id}: ${pin}`)
    for (const campaign of merch.campaignList) for (const rule of campaign.rules) for (const pin of rule.pinnedProductIds ?? []) {
      assert.ok(rule.collectionIds.every((collection) => holds(collection).includes(pin)), `${rule.id}: ${pin}`)
    }
  }
  merch.setActiveChannel(ATLAS)
  assert.ok(merch.collectionProducts('c5').every((p) => p.category === 'Helmets'))
})

test('a store that deletes its last colour group keeps none, also after a reload', async () => {
  memory.clear()
  const { merch } = startApp()
  merch.setActiveChannel(NORTHFOLD)
  assert.ok(merch.colorGroupList.length > 1)
  for (const group of [...merch.colorGroupList]) merch.deleteColorGroup(group.id)
  assert.deepEqual(merch.colorGroupList, [])
  await nextTick()
  const again = startApp().merch
  again.setActiveChannel(NORTHFOLD)
  assert.deepEqual(again.colorGroupList, [])
})

test('a deleted collection is named as one, and what used it is said first', () => {
  const { merch } = startApp()
  merch.setActiveChannel(ATLAS)
  const uses = merch.collectionUses('c14').join(' ')
  assert.match(uses, /pinned products/)
  assert.match(uses, /Helmet spotlight/)
  assert.match(uses, /Holiday gifting/)
  merch.deleteCollection('c14')
  assert.equal(merch.collectionName('c14'), 'Deleted collection')
  assert.deepEqual(merch.collectionChoices(['c14']).at(-1), { title: 'Deleted collection', value: 'c14' })
})
