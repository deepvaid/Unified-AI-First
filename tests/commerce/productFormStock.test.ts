// What saving a product's own form does to its stock (`saveProductForm`, src/stores/stockLedger.ts): what was
// typed there is in Movements, and open counts, requests and kits follow the product.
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
const { nextTick } = await import('vue')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { canPost } = await import('../../src/commerce/stocktake.ts')

const AT = 'loc-bondi'
const CAP = 'pos-CAP-001-NVY'

function load(fresh = true) {
  if (fresh) memory.clear()
  setActivePinia(createPinia())
  return useCommerceStore()
}
type Store = ReturnType<typeof load>
const stock = (store: Store, id: string, at = AT) => store.inventoryById.get(id)!.stockByLocation[at]!
const take = (store: Store, id: string) => store.stocktakes.find((t) => t.id === id)!
const ready = (store: Store, id: string) => canPost(take(store, id), store.inventoryById, store.stockHistory)
/** Ben asks to take `units` off. */
function ask(store: Store, units: number, item = CAP, reason = 'Damaged', comment = '') {
  const id = store.requestAdjustment(item, stock(store, item) - units, AT, 'Ben', reason, comment)
  assert.ok(id)
  return id
}

/** A catalogue product, stocked in more than one place, that no web store sells. */
function catalogueProduct(store: Store) {
  const product = store.products.find((p) => !p.channelIds?.length && !p.detail && !p.components?.length && p.inventory > 50)!
  return { product, id: `product-${product.id}-${product.sku}` }
}
function form(store: Store, product: Store['products'][number], stockByName: Record<string, number>, extra: object = {}) {
  const detail = {
    subtitle: '', description: '', url: '', hasVariants: false, options: [], taxCategory: '', material: '', brand: '', tag: '', collection: '', categories: [],
    width: '', length: '', height: '', weight: '', midCode: '', hsCode: '', countryOfOrigin: '', discountable: true, salesChannels: [],
    variantsList: [{ id: product.id * 1000 + 1, title: 'Default variant', sku: product.sku, manageInventory: true, allowBackorder: false, costPrice: '', price: product.price, stock: stockByName }],
    ...extra,
  }
  const input = { name: product.name, sku: product.sku, category: product.category, vendor: product.vendor, price: product.price, inventory: detail.variantsList.flatMap((v) => Object.values(v.stock)).reduce((a, b) => a + b, 0), variants: 1, type: product.type, publishStatus: product.publishStatus, detail }
  return input as Parameters<Store['updateProductDraft']>[1] & { detail: NonNullable<Parameters<Store['updateProductDraft']>[1]['detail']> }
}
const saveForm = (store: Store, product: Store['products'][number], input: ReturnType<typeof form>) => store.saveProductForm(product.id, input, 'Ana')
/** Sold in two sizes, none of them kept before. */
const sizes = (product: Store['products'][number], small: number, medium: number) => ({
  hasVariants: true,
  options: [{ name: 'Size', values: ['S', 'M'] }],
  variantsList: [['S', small], ['M', medium]].map(([title, units], i) => ({
    id: product.id * 1000 + 11 + i, title: String(title), sku: `${product.sku}-${title}`, manageInventory: true, allowBackorder: false, costPrice: '', price: product.price, stock: { 'Main Warehouse': Number(units) },
  })),
})
const moved = (store: Store) => store.stockHistory.reduce((sum, m) => sum + m.after - m.before, 0)

test('saving a product without touching its stock writes nothing down, and its stock keeps its record', () => {
  const store = load()
  const { product, id } = catalogueProduct(store)
  const units = product.inventory
  const split = { ...store.inventoryById.get(id)!.stockByLocation }
  const at = store.inventoryById.get(id)!.locationId
  const request = store.requestAdjustment(id, split[at]! - 2, at, 'Ben', 'Damaged')
  assert.ok(request)
  saveForm(store, product, form(store, product, store.productStock(product)))
  assert.deepEqual([store.stockHistory.length, product.inventory], [0, units])
  assert.deepEqual(store.inventoryById.get(id)!.stockByLocation, split)
  assert.equal(store.postStocktake(request, 'Ana'), true, 'a request survives the save')
  assert.equal(stock(store, id, at), split[at]! - 2)
  assert.equal(product.inventory, units - 2)
})

test('stock typed on the form is in Movements, one line per location that changed, and is there after a reload', async () => {
  const store = load()
  const { product, id } = catalogueProduct(store)
  const units = product.inventory
  const typed = store.productStock(product)
  const [name] = Object.entries(typed).find(([, n]) => n > 5)!
  typed[name] -= 4
  saveForm(store, product, form(store, product, typed))
  assert.equal(store.stockHistory.length, 1)
  const move = store.stockHistory[0]!
  assert.deepEqual([move.after - move.before, move.reason, move.actor, move.counted, move.item], [-4, 'Product edited', 'Ana', true, id])
  assert.equal(product.inventory, units - 4)
  await nextTick()
  const again = load(false)
  assert.equal(again.products.find((p) => p.id === product.id)!.inventory, units - 4)
  assert.equal(stock(again, id, move.location), move.after)
})

test('variants dropped and added with units in them are both in Movements, so the lines add up', async () => {
  const store = load()
  const { product } = catalogueProduct(store)
  const units = product.inventory
  saveForm(store, product, form(store, product, {}, sizes(product, units - 5, 5)))
  assert.deepEqual([product.inventory, moved(store)], [units, 0])
  assert.ok(store.stockHistory.some((m) => m.after === 0) && store.stockHistory.some((m) => m.before === 0 && m.after === 5))
  // A reload starts from the same total, though the form itself is not kept.
  await nextTick()
  assert.equal(load(false).products.find((p) => p.id === product.id)!.inventory, units)
  const shop = load()
  const sold = shop.products.find((p) => p.channelIds?.length && p.detail?.hasVariants && p.detail.variantsList.length > 2 && p.detail.variantsList[0]!.manageInventory && Object.values(p.detail.variantsList[0]!.stock).some((n) => n > 0))!
  const [gone, ...left] = sold.detail!.variantsList
  shop.saveProductForm(sold.id, { ...form(shop, sold, {}), detail: { ...sold.detail!, variantsList: left }, channelIds: sold.channelIds }, 'Ana')
  assert.equal(-moved(shop), Object.values(gone!.stock).reduce((a, b) => a + b, 0))
  assert.ok(shop.stockHistory.every((m) => m.item!.endsWith(':' + gone!.id) && m.reason === 'Product edited'))
})

test('a figure that is not a count of units never loses the rest of what is kept', async () => {
  for (const tracked of [true, false]) {
    const store = load()
    const { product } = catalogueProduct(store)
    const id = ask(store, 2)
    const input = form(store, product, { ...store.productStock(product), 'Bondi Junction': -5 })
    input.detail.variantsList[0]!.manageInventory = tracked
    saveForm(store, product, input)
    await nextTick()
    assert.equal(take(load(false), id)?.status, 'Awaiting approval', `tracked: ${tracked}`)
  }
})

test('stock is kept while it is not tracked, and what is typed on turning tracking back on is in Movements', () => {
  const store = load()
  const { product, id } = catalogueProduct(store)
  const stockNow = store.productStock(product)
  const off = form(store, product, stockNow)
  off.detail.variantsList[0]!.manageInventory = false
  saveForm(store, product, off)
  assert.deepEqual([store.inventoryById.has(id), store.stockHistory.length], [false, 0])
  const [name, units] = Object.entries(stockNow).find(([, n]) => n > 5)!
  saveForm(store, product, form(store, product, { ...stockNow, [name]: units - 3 }))
  assert.deepEqual(store.stockHistory.map((m) => m.after - m.before), [-3])
})

test('a kit made from a product follows what its form does to the stock', () => {
  const store = load()
  const { product } = catalogueProduct(store)
  const kit = store.createProduct({ ...form(store, product, {}), name: 'Gift kit', sku: 'KIT-1', type: 'kit', inventory: product.inventory, detail: undefined,
    components: [{ productId: product.id, name: product.name, sku: product.sku, qty: 1, price: product.price, inStock: product.inventory }] } as unknown as Parameters<Store['createProduct']>[0])
  assert.equal(store.requestAdjustment(`product-${kit.id}-KIT-1`, 1, store.inventoryById.get(`product-${kit.id}-KIT-1`)!.locationId, 'Ben', 'Damaged'), '')
  saveForm(store, product, form(store, product, {}, sizes(product, 0, 0)))
  assert.equal(store.products.find((p) => p.id === kit.id)!.inventory, 0)
})

test('taking a product out of a store, or a new SKU, leaves a count and a request about it as they were', () => {
  for (const change of ['stores', 'sku']) {
    const store = load()
    const product = store.products.find((p) => p.channelIds?.length && p.detail && !p.detail.hasVariants && p.detail.variantsList.length === 1 && p.detail.variantsList[0]!.manageInventory && p.inventory > 20)!
    const row = store.inventory.find((item) => item.id === `product-${product.id}-${product.sku}`)!
    const at = Object.keys(row.stockByLocation).find((l) => row.stockByLocation[l]! > 5)!
    const units = row.stockByLocation[at]!
    const id = store.requestAdjustment(row.id, units - 5, at, 'Ben', 'Lost or stolen')
    assert.ok(id)
    const detail = structuredClone(JSON.parse(JSON.stringify(product.detail)))
    if (change === 'sku') detail.variantsList[0].sku = 'NEW-SKU'
    store.saveProductForm(product.id, { ...form(store, product, {}), sku: change === 'sku' ? 'NEW-SKU' : product.sku, detail, channelIds: change === 'stores' ? [] : product.channelIds, inventory: product.inventory }, 'Ana')
    assert.equal(store.stockHistory.length, 0)
    assert.equal(ready(store, id), true, change)
    assert.equal(store.postStocktake(id, 'Ana'), true)
    assert.equal(stock(store, take(store, id).lines[0]!.id, at), units - 5)
  }
})

test('a count kept from before a product had one stock record is still about it', async () => {
  const store = load()
  const product = store.products.find((p) => p.channelIds?.length && p.detail && !p.detail.hasVariants && p.detail.variantsList.length === 1 && p.detail.variantsList[0]!.manageInventory && p.inventory > 20)!
  const id = `product-${product.id}-${product.sku}`
  const row = store.inventoryById.get(id)!
  store.startStocktake([row], row.locationId, 'Selected SKUs', false, 'Ben')
  await nextTick()
  const key = [...memory.keys()].find((k) => k.includes('commerce.inventory'))!
  memory.set(key, memory.get(key)!.replaceAll(`"id":"${id}"`, `"id":"${id}:${product.detail!.variantsList[0]!.id}"`))
  assert.ok(memory.get(key)!.includes(id + ':'))
  assert.equal(load(false).stocktakes[0]!.lines[0]!.id, id)
})

/** Something happens in a second tab, and the first one hears of it. */
async function inAnotherTab(change: (shop: Store) => void) {
  await nextTick()
  setActivePinia(createPinia())
  change(useCommerceStore())
  await nextTick()
  const key = [...memory.keys()].find((k) => k.includes('commerce.inventory'))!
  window.dispatchEvent(Object.assign(new Event('storage'), { key, newValue: memory.get(key), storageArea: localStorage }))
  await nextTick()
}

test('another tab sells an item whose form was saved here: the sale stays sold', async () => {
  const admin = load()
  const { product, id } = catalogueProduct(admin)
  saveForm(admin, product, form(admin, product, admin.productStock(product)))
  const at = admin.inventoryById.get(id)!.locationId
  const units = stock(admin, id, at)
  await inAnotherTab((shop) => shop.adjustStock(id, units - 10, at, 'Web', 'Web order'))
  assert.equal(stock(admin, id, at), units - 10)
  saveForm(admin, product, form(admin, product, admin.productStock(product)))
  await nextTick()
  assert.equal(stock(load(false), id, at), units - 10)
})

test('the same when it was given sizes here, which another tab cannot know of', async () => {
  const admin = load()
  const { product, id } = catalogueProduct(admin)
  const units = product.inventory
  saveForm(admin, product, form(admin, product, {}, sizes(product, units - 60, 60)))
  await inAnotherTab((shop) => shop.adjustStock(id, stock(shop, id, 'Main Warehouse') - 10, 'Main Warehouse', 'Web', 'Web order'))
  saveForm(admin, product, form(admin, product, {}, sizes(product, units - 60, 60)))
  await nextTick()
  assert.equal(load(false).products.find((p) => p.id === product.id)!.inventory, units - 10)
})

test('two sizes with no SKU of their own: after a reload the rest of the count can still be approved', async () => {
  const store = load()
  const { product } = catalogueProduct(store)
  const detail = sizes(product, 20, 20)
  for (const v of detail.variantsList) v.sku = ''
  saveForm(store, product, form(store, product, {}, detail))
  const other = store.inventory.find((row) => row.id.startsWith('product-') && !row.fromParts && !row.id.startsWith(`product-${product.id}-`) && !row.id.includes(':') && row.stockByLocation[row.locationId]! > 5)!
  const rows = [...store.inventory.filter((row) => row.id.startsWith(`product-${product.id}-`)), other]
  assert.equal(rows.length, 3)
  const id = store.startStocktake(rows, other.locationId, 'Selected SKUs', false, 'Ben')
  const count = take(store, id)
  for (const line of count.lines) line.counted = line.id === other.id ? line.expected - 2 : line.expected
  Object.assign(count, { note: 'Shrinkage', status: 'In review' })
  assert.equal(store.submitStocktake(id, 'Ben'), true)
  const units = other.stockByLocation[other.locationId]!
  await nextTick()
  const again = load(false)
  assert.equal(again.postStocktake(id, 'Ana'), true)
  assert.equal(stock(again, other.id, other.locationId), units - 2)
})

test('a catalogue product has its first SKU back after a reload: its stock and a request are still its own', async () => {
  const store = load()
  const { product, id } = catalogueProduct(store)
  const sku = product.sku
  const input = form(store, product, {})
  input.detail.variantsList = []
  store.saveProductForm(product.id, { ...input, inventory: product.inventory, sku: 'NEW-1' }, 'Ana')
  const renamed = `product-${product.id}-NEW-1`
  const at = store.inventoryById.get(renamed)!.locationId
  store.adjustStock(renamed, 40, at, 'Ana', 'Recount')
  const request = store.requestAdjustment(renamed, 35, at, 'Ben', 'Damaged')
  assert.ok(request)
  await nextTick()
  const again = load(false)
  assert.deepEqual([again.products.find((p) => p.id === product.id)!.sku, stock(again, id, at)], [sku, 40])
  assert.equal(again.postStocktake(request, 'Ana'), true)
  assert.equal(stock(again, id, at), 35)
})

test('variants switched on with none added yet: the lines add up, and a reload shows the same', async () => {
  const store = load()
  const { product } = catalogueProduct(store)
  const units = product.inventory
  saveForm(store, product, form(store, product, { ...store.productStock(product), 'Main Warehouse': 50 }))
  assert.equal(product.inventory, units + 50)
  saveForm(store, product, form(store, product, {}, { hasVariants: true, variantsList: [] }))
  assert.deepEqual([product.inventory, units + moved(store)], [0, 0])
  await nextTick()
  assert.equal(load(false).products.find((p) => p.id === product.id)!.inventory, 0)
})

test('a new product starts with its own stock, not with what an earlier one left under its id', async () => {
  const store = load()
  const blank = (units: number) => ({ ...form(store, store.products[0]!, { 'Main Warehouse': units }), name: 'New', sku: '', inventory: units })
  const first = store.createProduct(blank(80))
  const row = store.inventory.find((item) => item.id.startsWith(`product-${first.id}-`))!
  store.adjustStock(row.id, 25, 'Main Warehouse', 'Ana', 'Recount')
  store.deleteProduct(first.id)
  const second = store.createProduct(blank(100))
  assert.equal(second.id, first.id)
  await inAnotherTab((shop) => shop.adjustStock(CAP, 3, AT, 'Ana', 'Recount'))
  assert.equal(store.products.find((p) => p.id === second.id)!.inventory, 100)
})

test('an untouched save keeps where a product is held, what it costs and what is on its way', () => {
  const store = load()
  const { product, id } = catalogueProduct(store)
  const was = store.inventoryById.get(id)!
  saveForm(store, product, form(store, product, store.productStock(product)))
  const now = store.inventoryById.get(id)!
  assert.deepEqual([now.locationId, now.cost, now.incoming], [was.locationId, was.cost, was.incoming])
})

test('a new SKU leaves the stock where it is', () => {
  const store = load()
  const { product, id } = catalogueProduct(store)
  const split = { ...store.inventoryById.get(id)!.stockByLocation }
  const input = form(store, product, {})
  // As the product editor saves it: the variants are the wizard's.
  input.detail.variantsList = []
  input.inventory = product.inventory
  store.saveProductForm(product.id, { ...input, sku: product.sku + 'X' }, 'Ana')
  assert.equal(store.stockHistory.length, 0)
  assert.deepEqual(store.inventoryById.get(id + 'X')!.stockByLocation, split)
})
