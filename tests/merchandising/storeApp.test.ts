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
const { nextTick } = await import('vue')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { useMerchandisingStore } = await import('@/stores/useMerchandising')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { catalogFor } = await import('@/storefront/catalog')
const { recommendFor, searchStore } = await import('@/storefront/search')

const ACCOUNT = '2000290'
const ATLAS = 'retest-sales-notification'
const FASHION = 'shopify-fashion'
const BETA = 'beta-sales-channel'
const NORTHFOLD = 'northfold-demo'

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
