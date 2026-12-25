// Web orders and stock as the app's stores run them: an order placed at a store's checkout takes
// its units once, whichever way it is paid; a reload, another tab, an order from before and the
// sample orders take none; a cancellation puts them back, a refund does not; and a restore or
// another theme leaves the stock as seeded.
// The stores import each other with '@/', so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const storageOf = (map: Map<string, string>) => ({
  getItem: (key: string) => map.get(key) ?? null,
  setItem: (key: string, value: string) => { map.set(key, String(value)) },
  removeItem: (key: string) => { map.delete(key) },
  key: (index: number) => [...map.keys()][index] ?? null,
  get length() { return map.size },
  clear: () => map.clear(),
})
let window: EventTarget
/** A new browser: the tabs of the last test are let go. */
function openBrowser() {
  memory.clear()
  const localStorage = storageOf(memory)
  window = Object.assign(new EventTarget(), { localStorage, setInterval: () => 0 })
  setMaxListeners(0, window)
  Object.assign(globalThis, { localStorage, sessionStorage: storageOf(new Map()), window })
}
openBrowser()

const { createPinia, setActivePinia } = await import('pinia')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useMaropayStore } = await import('@/stores/useMaropay')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { useSubscriptionsStore } = await import('@/stores/useSubscriptions')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useRbacStore } = await import('@/stores/useRbac')
const { useRefundsStore } = await import('@/stores/useRefunds')
const { parseDecimal } = await import('@/maropay/money')
const { linePlan } = await import('@/subscriptions/plans')
const { packedLine } = await import('@/subscriptions/orders')
const { VITAHEAL_STARTER_KIT_ID, VITAHEAL_UNWIND_REFILL_ID } = await import('@/storefront/vitahealDemo')

const NF = 'northfold-demo'
const VH = 'vitaheal-demo'
/** The account's first web store, which sells the shared catalogue. */
const SHARED = 'retest-sales-notification'
const LEDGER = 'mp.commerce.inventory.v1'
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))

function openTab() {
  setActivePinia(createPinia())
  return { commerce: useCommerceStore(), maropay: useMaropayStore(), demo: useDemoStores(), subscriptions: useSubscriptionsStore() }
}
type Tab = ReturnType<typeof openTab>
/** What the other tab saved reaches this one. */
const heard = (from: Map<string, string>) => {
  for (const [key, newValue] of memory) if (from.get(key) !== newValue) window.dispatchEvent(Object.assign(new Event('storage'), { key, newValue }))
}

interface Bought { productId: number; variantId?: number; sku: string; qty: number; plan?: ReturnType<typeof linePlan> }
const buy = (lines: Bought[], channelId = NF, more: { methodId?: string; flow?: 'success' | 'declined' | 'manual' } = {}) => (tab: Tab) => {
  const started = tab.maropay.startCheckout({
    channelId, methodId: 'card', flow: 'success', amount: parseDecimal('50.00', 'USD')!, cardLabel: null,
    customer: { name: 'Ava Brown', email: 'ava.brown@example.com' },
    lineItems: lines.map((line) => ({ product: 'Item', price: '10.00', ...line })), ...more,
  })
  assert.ok(started.ok, JSON.stringify(started))
  const step = tab.maropay.confirmCheckout(started.value.id)
  assert.ok(step.ok, JSON.stringify(step))
  return step.value.session.order
}

/** A Northfold variant with at least `units` in stock. */
const stocked = (tab: Tab, units = 4, channelId = NF) => {
  const product = tab.commerce.products.find((p) => p.channelIds?.includes(channelId) && (p.detail?.variantsList ?? []).some((v) => total(v.stock) >= units))!
  const variant = product.detail!.variantsList.find((v) => total(v.stock) >= units)!
  return { productId: product.id, variantId: variant.id, sku: variant.sku }
}
const total = (stock: Record<string, number>) => Object.values(stock).reduce((sum, n) => sum + n, 0)
const left = (tab: Tab, item: { productId: number; variantId?: number }) => {
  const product = tab.commerce.products.find((p) => p.id === item.productId)!
  const variant = product.detail?.variantsList.find((v) => v.id === item.variantId)
  return variant ? total(variant.stock) : product.inventory
}
const moves = (tab: Tab) => tab.commerce.stockHistory.map((m) => [m.reason, m.reference, m.after - m.before])

test('a paid order takes its units from where it ships, once, and says so in the movements', async () => {
  openBrowser()
  const tab = openTab()
  const item = stocked(tab)
  const had = left(tab, item)
  const product = tab.commerce.products.find((p) => p.id === item.productId)!
  const inventory = product.inventory
  const placed = buy([{ ...item, qty: 2 }])(tab)!
  assert.equal(left(tab, item), had - 2)
  assert.equal(product.inventory, inventory - 2, 'the product’s own count follows')
  assert.deepEqual(moves(tab), [['Web order', placed.orderNumber, -2]])
  assert.equal(tab.commerce.stockHistory[0]!.location, tab.commerce.getOrderById(placed.id)!.fulfilledFromLocation)
  await settle()

  for (let reload = 0; reload < 2; reload++) {
    const again = openTab()
    assert.ok(again.commerce.getOrderById(placed.id), 'the order is there again')
    assert.equal(left(again, item), had - 2, 'and took nothing more')
    assert.equal(again.commerce.stockHistory.length, 1)
    await settle()
  }
})

test('another tab shows the order and its stock, and takes none', async () => {
  openBrowser()
  const admin = openTab()
  await settle()
  const shop = openTab()
  const item = stocked(shop)
  const had = left(shop, item)
  const before = new Map(memory)
  const placed = buy([{ ...item, qty: 3 }])(shop)!
  await settle()
  heard(before)
  await settle()
  for (const tab of [admin, shop]) {
    assert.ok(tab.commerce.getOrderById(placed.id))
    assert.equal(left(tab, item), had - 3)
    assert.equal(tab.commerce.stockHistory.length, 1)
  }
  // Cancelled in the admin: the shop's tab has the units back, once.
  const then = new Map(memory)
  assert.equal(admin.commerce.cancelOrder(placed.id), true)
  await settle()
  heard(then)
  await settle()
  assert.equal(shop.commerce.cancelOrder(placed.id), false)
  for (const tab of [admin, shop]) {
    assert.equal(left(tab, item), had)
    assert.deepEqual(moves(tab), [['Web order cancelled', placed.orderNumber, 3], ['Web order', placed.orderNumber, -3]])
  }
})

test('an order still to be paid takes its units too; a declined card takes none', () => {
  openBrowser()
  const tab = openTab()
  const item = stocked(tab)
  const had = left(tab, item)
  assert.equal(buy([{ ...item, qty: 1 }], NF, { flow: 'declined' })(tab), null)
  assert.equal(left(tab, item), had)
  const order = buy([{ ...item, qty: 1 }], NF, { flow: 'manual' })(tab)!
  assert.notEqual(tab.commerce.getOrderById(order.id)!.paymentStatus, 'Paid')
  assert.equal(left(tab, item), had - 1)
})

test('cancelling puts the units back up to the moment the parcel leaves, after a reload too; a shipped order keeps them', async () => {
  openBrowser()
  let tab = openTab()
  const item = stocked(tab, 6)
  const had = left(tab, item)
  const packed = buy([{ ...item, qty: 2 }])(tab)!
  const sent = buy([{ ...item, qty: 1 }])(tab)!
  const row = (id: number) => tab.commerce.fulfillments.find((f) => f.orderId === id)!.id
  tab.commerce.packFulfillment(row(packed.id))
  tab.commerce.pickFulfillmentCarrier(row(packed.id), { carrier: 'UPS', service: 'Standard', trackingNumber: 'T1' })
  tab.commerce.markShipped([row(sent.id)])
  await settle()

  tab = openTab()
  assert.equal(tab.commerce.cancelOrder(sent.id), false)
  assert.equal(left(tab, item), had - 3)
  assert.equal(tab.commerce.cancelOrder(packed.id), true)
  assert.equal(tab.commerce.cancelOrder(packed.id), false)
  assert.equal(left(tab, item), had - 1)
  await settle()

  tab = openTab()
  assert.equal(tab.commerce.getOrderById(packed.id)!.status, 'Cancelled')
  assert.equal(left(tab, item), had - 1)
})

test('a refund leaves the stock alone; cancelling the refunded order, still here, puts it back', () => {
  openBrowser()
  const tab = openTab()
  const item = stocked(tab)
  const had = left(tab, item)
  const order = buy([{ ...item, qty: 2 }])(tab)!
  assert.equal(tab.commerce.refundOrder(order.id, '50.00', 'Changed their mind').ok, true)
  assert.equal(left(tab, item), had - 2)
  assert.equal(tab.commerce.cancelOrder(order.id), true)
  assert.equal(left(tab, item), had)
})

test('a refund through the store’s payment provider says why and who in the Refunds report, after a reload too', async () => {
  openBrowser()
  const tab = openTab()
  const order = buy([{ ...stocked(tab), qty: 2 }])(tab)!
  assert.equal(tab.commerce.refundOrder(order.id, '20.00', 'Late delivery').ok, true)
  await settle()
  const me = useRbacStore().currentUser!.name
  for (const refunds of [useRefundsStore(), (openTab(), useRefundsStore())]) {
    assert.deepEqual(refunds.refunds.filter((row) => row.orderId === order.id).map((row) => [row.amount, row.reason, row.by]), [[20, 'Late delivery', me]])
  }
})

test('an order leaves from the location that has the whole line; when none does it names each, after a reload too', async () => {
  openBrowser()
  const tab = openTab()
  const item = stocked(tab)
  const variantIn = (t: Tab) => t.commerce.products.find((p) => p.id === item.productId)!.detail!.variantsList.find((v) => v.id === item.variantId)!
  variantIn(tab).stock = { 'Oxford Warehouse': 1, 'Retail Hub - TX': 4 }
  const whole = tab.commerce.getOrderById(buy([{ ...item, qty: 3 }])(tab)!.id)!
  assert.equal(whole.fulfilledFromLocation, 'Retail Hub - TX')
  assert.equal(tab.commerce.pickedFrom(whole), 'Retail Hub - TX')
  assert.deepEqual({ ...variantIn(tab).stock }, { 'Oxford Warehouse': 1, 'Retail Hub - TX': 1 })

  const split = buy([{ ...item, qty: 2 }])(tab)!
  assert.deepEqual({ ...variantIn(tab).stock }, { 'Oxford Warehouse': 0, 'Retail Hub - TX': 0 })
  await settle()
  for (const t of [tab, openTab()]) {
    const order = t.commerce.getOrderById(split.id)!
    assert.equal(t.commerce.pickedFrom(order), 'Oxford Warehouse and Retail Hub - TX')
    assert.equal(t.commerce.pickedFrom(order, order.lineItems[0]), 'Oxford Warehouse and Retail Hub - TX')
    const queued = t.commerce.fulfillments.find((f) => f.orderId === split.id)!
    assert.equal(queued.location, 'Oxford Warehouse', 'the queue files it under the one it leaves from')
    assert.equal(queued.events[0]!.text, 'Fulfillment created, items picked at Oxford Warehouse and Retail Hub - TX')
    await settle()
  }
  tab.commerce.cancelOrder(split.id)
  assert.deepEqual({ ...variantIn(tab).stock }, { 'Oxford Warehouse': 1, 'Retail Hub - TX': 1 })
})

test('an order picked at two locations still names both once it is cancelled, or its store’s products are put back', async () => {
  openBrowser()
  let tab = openTab()
  const item = stocked(tab)
  const stock = () => tab.commerce.products.find((p) => p.id === item.productId)!.detail!.variantsList.find((v) => v.id === item.variantId)!
  const both = 'Oxford Warehouse and Retail Hub - TX'
  const says = (t: Tab, id: number) => {
    const order = t.commerce.getOrderById(id)!
    return [t.commerce.pickedFrom(order), t.commerce.pickedFrom(order, order.lineItems[0]), t.commerce.fulfillments.find((f) => f.orderId === id)!.events[0]!.text]
  }
  const named = [both, both, `Fulfillment created, items picked at ${both}`]
  const place = () => {
    stock().stock = { 'Oxford Warehouse': 1, 'Retail Hub - TX': 1 }
    return buy([{ ...item, qty: 2 }])(tab)!.id
  }
  const cancelled = place()
  assert.equal(tab.commerce.cancelOrder(cancelled), true)
  assert.deepEqual({ ...stock().stock }, { 'Oxford Warehouse': 1, 'Retail Hub - TX': 1 })
  assert.deepEqual(says(tab, cancelled), named)
  await settle()
  tab = openTab()
  assert.deepEqual(says(tab, cancelled), named)

  const kept = place()
  for (const change of [() => tab.demo.apply(NF, 'lumos'), () => tab.demo.restore(NF)]) {
    assert.equal(change(), true)
    assert.deepEqual(says(tab, kept), named)
    await settle()
    tab = openTab()
    assert.deepEqual(says(tab, kept), named)
  }
})

test('no location is listed twice in the fulfillment queue', () => {
  openBrowser()
  const tab = openTab()
  buy([{ ...stocked(tab), qty: 1 }])(tab)
  const names = [...new Set(tab.commerce.fulfillments.map((f) => f.location))]
  assert.equal(new Set(names.map((name) => name.toLowerCase())).size, names.length, names.join(', '))
})

test('store orders are listed newest first, after a reload too', async () => {
  openBrowser()
  const tab = openTab()
  const placed = [1, 2, 3].map(() => buy([{ ...stocked(tab), qty: 1 }])(tab)!.id).reverse()
  await settle()
  for (const t of [tab, openTab()]) assert.deepEqual(t.commerce.orders.slice(0, 3).map((o) => o.id), placed)
})

test('an order paid outside the store reads the same after a reload, its payment where it happened', async () => {
  openBrowser()
  const tab = openTab()
  tab.maropay.connectProvider(NF, 'cod')
  const order = buy([{ ...stocked(tab), qty: 1 }], NF, { methodId: 'cod', flow: 'manual' })(tab)!
  const later = () => new Promise((resolve) => setTimeout(resolve, 5))
  await later()
  tab.commerce.packFulfillment(tab.commerce.fulfillments.find((f) => f.orderId === order.id)!.id)
  await later()
  assert.ok(tab.maropay.markManualPayment(tab.maropay.paymentForOrder(order.id)!.id, 'received', 'k1').ok)
  await later()
  assert.ok(tab.commerce.refundOrder(order.id, '5.00', 'Damaged').ok)
  const texts = (t: Tab) => t.commerce.getOrderById(order.id)!.timeline.map((e) => e.text)
  const before = texts(tab)
  assert.deepEqual(before.map((text) => /placed via|awaiting|packed|captured|Refund/.exec(text)?.[0]), ['placed via', 'awaiting', 'packed', 'captured', 'Refund'])
  await settle()
  assert.deepEqual(texts(openTab()), before)
})

test('a delivery of three units counts as three items, as in the fulfillment queue, and dates read one way', () => {
  openBrowser()
  const tab = openTab()
  const plan = linePlan(tab.subscriptions.plans.find((p) => p.channelId === VH && p.unitsPerDelivery === 3)!)
  const id = buy([{ ...stocked(tab, 10, VH), qty: 2, plan }], VH)(tab)!.id
  const order = tab.commerce.getOrderById(id)!
  assert.equal(order.itemCount, 6)
  assert.equal(tab.commerce.fulfillments.find((f) => f.orderId === id)!.productQty, 6)
  const started = order.timeline.find((e) => e.text.startsWith('Subscription started'))!.text
  assert.match(started, /\(6 units every 3 months\)/)
  assert.match(started, /next charge [A-Z][a-z]{2} \d{1,2}, \d{4}$/)
})

test('a backorder takes what there is, and a cancellation puts back no more than that', () => {
  openBrowser()
  const tab = openTab()
  const item = stocked(tab)
  const variant = tab.commerce.products.find((p) => p.id === item.productId)!.detail!.variantsList.find((v) => v.id === item.variantId)!
  variant.allowBackorder = true
  variant.stock = { 'Oxford Warehouse': 2 }
  const order = buy([{ ...item, qty: 5 }])(tab)!
  assert.equal(left(tab, item), 0)
  tab.commerce.cancelOrder(order.id)
  assert.equal(left(tab, item), 2)
})

test('the shared catalogue: the order ships from where its product is, and the ledger keeps the count', async () => {
  openBrowser()
  const tab = openTab()
  const product = tab.commerce.products.find((p) => !p.channelIds?.length && p.inventory > 50)!
  const had = product.inventory
  const order = buy([{ productId: product.id, sku: product.sku, qty: 2 }], SHARED)(tab)!
  assert.equal(product.inventory, had - 2)
  const [move] = tab.commerce.stockHistory
  const row = tab.commerce.inventory.find((r) => r.sku === product.sku)!
  assert.equal(move!.location, row.locationId)
  assert.equal(tab.commerce.productStock(product)[tab.commerce.getOrderById(order.id)!.fulfilledFromLocation], row.stockByLocation[row.locationId])
  await settle()
  const again = openTab()
  assert.equal(again.commerce.products.find((p) => p.id === product.id)!.inventory, had - 2)
  again.commerce.cancelOrder(order.id)
  assert.equal(again.commerce.products.find((p) => p.id === product.id)!.inventory, had)
})

test('a kit made from its parts takes them, and can be made as often as they still allow', () => {
  openBrowser()
  const { commerce, maropay, demo, subscriptions } = openTab()
  const tab = { commerce, maropay, demo, subscriptions }
  const [helmet, lock] = commerce.products.filter((p) => !p.channelIds?.length && p.inventory > 20 && p.inventory < 200)
  const part = (p: typeof helmet, qty: number) => ({ productId: p!.id, name: p!.name, sku: p!.sku, qty, price: p!.price, inStock: p!.inventory })
  const makes = () => Math.min(helmet!.inventory, Math.floor(lock!.inventory / 2))
  const kit = commerce.createProduct({
    name: 'Starter set', sku: 'SET-1', category: 'Kit', vendor: '—', price: '90.00', inventory: makes(), variants: 1, type: 'kit', publishStatus: 'Published',
    components: [part(helmet, 1), part(lock, 2)],
  })
  const had = [helmet!.inventory, lock!.inventory]
  const order = buy([{ productId: kit.id, sku: kit.sku, qty: 3 }], SHARED)(tab)!
  assert.deepEqual([helmet!.inventory, lock!.inventory], [had[0]! - 3, had[1]! - 6])
  const live = commerce.products.find((p) => p.id === kit.id)!
  assert.equal(live.inventory, makes())
  commerce.cancelOrder(order.id)
  assert.deepEqual([helmet!.inventory, lock!.inventory], had)
  assert.equal(live.inventory, makes())
})

test('subscriptions: the first order and each renewal take a whole delivery, a hidden refill’s too', () => {
  openBrowser()
  const tab = openTab()
  const units = (id: number) => tab.commerce.products.find((p) => p.id === id)!.inventory
  const kit = tab.commerce.products.find((p) => p.id === VITAHEAL_STARTER_KIT_ID)!
  const had = [units(kit.id), units(VITAHEAL_UNWIND_REFILL_ID)]
  const henry = tab.subscriptions.contracts.find((c) => c.channelId === VH && c.customer.name === 'Henry Walsh')!
  const renewed = tab.subscriptions.chargeNow(henry.id)
  assert.ok(renewed.ok)
  assert.equal(units(VITAHEAL_UNWIND_REFILL_ID), had[1]! - 3, 'three refill bags')

  const item = stocked(tab, 20, VH)
  const before = left(tab, item)
  const plan = { ...linePlan(tab.subscriptions.plans.find((p) => p.id === 'plan-3-month')!), unitsPerDelivery: 3 }
  buy([{ ...item, qty: 2, plan }], VH)(tab)
  assert.equal(left(tab, item), before - 6)

  // The starter kit has a count of its own: a box leaves, not its parts.
  buy([{ productId: kit.id, sku: kit.sku, qty: 1, plan: { ...plan, unitsPerDelivery: 1 } }], VH)(tab)
  assert.deepEqual([units(kit.id), units(VITAHEAL_UNWIND_REFILL_ID)], [had[0]! - 1, had[1]! - 3])
})

test('an open order holds what it took, a whole delivery included, until it ships or is cancelled', () => {
  openBrowser()
  const tab = openTab()
  const samples = tab.commerce.orderHolds.length
  assert.ok(samples > 0 && tab.commerce.orderHolds.every((held) => !held.offCount), 'the sample orders hold units still in the count')
  const held = (orderId: number) => tab.commerce.orderHolds.filter((h) => h.orderId === orderId)
  const item = stocked(tab, 4, VH)
  const plan = tab.subscriptions.plans.find((p) => p.channelId === VH && linePlan(p).unitsPerDelivery === 3)!
  const order = buy([{ ...item, qty: 1, plan: linePlan(plan) }], VH)(tab)!
  assert.equal(held(order.id).reduce((sum, h) => sum + h.qty, 0), 3)
  assert.ok(held(order.id).every((h) => h.offCount))
  tab.commerce.markShipped([tab.commerce.fulfillments.find((f) => f.orderId === order.id)!.id])
  assert.deepEqual(held(order.id), [])

  const next = buy([{ ...item, qty: 1 }], VH)(tab)!
  assert.equal(held(next.id).length, 1)
  assert.equal(tab.commerce.cancelOrder(next.id), true)
  assert.deepEqual(held(next.id), [])
  assert.equal(tab.commerce.orderHolds.length, samples)
})

test('Restore puts the stock back as seeded; an order from before then takes and puts back nothing', async () => {
  openBrowser()
  let tab = openTab()
  await settle()
  const item = stocked(tab)
  const had = left(tab, item)
  const order = buy([{ ...item, qty: 2 }])(tab)!
  await settle()
  assert.equal(tab.demo.restore(NF), true)
  assert.equal(left(tab, item), had)
  await settle()
  tab = openTab()
  await settle()
  assert.ok(tab.commerce.getOrderById(order.id), 'a retail order stays')
  assert.equal(left(tab, item), had)
  assert.equal(tab.commerce.cancelOrder(order.id), true)
  assert.equal(left(tab, item), had, 'nothing on top of the seeded stock')
})

test('another theme and back: the stock is as seeded, whatever was ordered in between', async () => {
  openBrowser()
  const tab = openTab()
  await settle()
  const item = stocked(tab)
  const had = left(tab, item)
  const first = buy([{ ...item, qty: 2 }])(tab)!
  assert.equal(tab.demo.apply(NF, 'lumos'), true)
  const lamp = stocked(tab)
  const lamps = left(tab, lamp)
  const second = buy([{ ...lamp, qty: 1 }])(tab)!
  assert.equal(left(tab, lamp), lamps - 1)
  assert.equal(tab.demo.apply(NF, 'northfold'), true)
  assert.equal(left(tab, item), had)
  tab.commerce.cancelOrders([first.id, second.id])
  assert.equal(left(tab, item), had)
})

test('sample orders, and an order placed before web orders took stock, never take any', async () => {
  openBrowser()
  let tab = openTab()
  assert.equal(tab.commerce.stockHistory.length, 0, 'the sample orders took none')
  const item = stocked(tab)
  const order = buy([{ ...item, qty: 2 }])(tab)!
  await settle()
  // As the version before this one left it: the order is kept, the stock untouched.
  for (const key of [LEDGER, 'mp.demo-store.northfold-demo.products.v4']) memory.delete(key)
  tab = openTab()
  const had = left(tab, item)
  assert.ok(tab.commerce.getOrderById(order.id))
  assert.equal(tab.commerce.stockHistory.length, 0)
  tab.commerce.cancelOrder(order.id)
  assert.equal(left(tab, item), had)
  // A sample order gives none back either.
  const sample = tab.commerce.orders.find((o) => !o.pos && !o.paymentId && o.status === 'Processing' && tab.commerce.cancelStateOf(o).allowed)!
  assert.equal(tab.commerce.cancelOrder(sample.id), true)
  assert.equal(tab.commerce.stockHistory.length, 0)
})

test('a web order during a stocktake asks for a recount before it can be posted', () => {
  openBrowser()
  const { commerce, ...rest } = openTab()
  const tab = { commerce, ...rest }
  const item = stocked(tab)
  const row = commerce.inventory.find((r) => r.id.endsWith(`:${item.variantId}`))!
  const location = Object.keys(row.stockByLocation)[0]!
  const id = commerce.startStocktake([row], location, 'Selected SKUs', false, 'Counter')
  const take = commerce.stocktakes.find((t) => t.id === id)!
  take.lines[0]!.counted = take.lines[0]!.expected
  take.status = 'In review'
  const order = buy([{ ...item, qty: 1 }])(tab)!
  assert.equal(commerce.postStocktake(id, 'Reviewer'), false)
  commerce.cancelOrder(order.id)
  assert.equal(commerce.postStocktake(id, 'Reviewer'), true)
})

test('a payments reset forgets the orders: the next one with the same number gives back only its own units', async () => {
  openBrowser()
  const tab = openTab()
  const item = stocked(tab, 8)
  const had = left(tab, item)
  const first = buy([{ ...item, qty: 5 }])(tab)!
  tab.maropay.resetScenario()
  assert.equal(left(tab, item), had - 5)
  const next = buy([{ ...item, qty: 1 }])(tab)!
  assert.equal(next.id, first.id)
  tab.commerce.cancelOrder(next.id)
  assert.equal(left(tab, item), had - 5)
  await settle()
  const [kept, ...more] = Object.values(JSON.parse(memory.get(LEDGER)!).webOrders as Record<string, { taken: { units: number }[]; settled?: true }>)
  assert.deepEqual([kept!.taken.map((t) => t.units), kept!.settled, more.length], [[1], true, 0])
  assert.ok(useAccountsStore().activeId)
})

test('a store order’s refunds stay on its timeline after a reload, once each', async () => {
  openBrowser()
  const first = openTab()
  const line = stocked(first)
  const order = buy([{ productId: line.productId, sku: line.sku, qty: 1 }])(first)!
  const refunds = (tab: Tab) => tab.commerce.getOrderById(order.id)!.timeline.filter((e) => e.text.startsWith('Refund of')).map((e) => e.text)
  assert.equal(first.commerce.refundOrder(order.id, '5.00', 'Damaged').ok, true)
  assert.equal(refunds(first).length, 1)
  assert.match(refunds(first)[0]!, /\$5\.00 issued .* — Damaged$/)
  await settle()
  assert.deepEqual(refunds(openTab()), refunds(first))
})

test('the sample orders count the units they send, as the fulfillment queue does', () => {
  openBrowser()
  const { commerce } = openTab()
  for (const order of commerce.orders) {
    if (order.lineItems.length) assert.equal(order.itemCount, order.lineItems.reduce((sum, li) => sum + packedLine(li).qty, 0), order.orderNumber)
  }
  const draft = commerce.draftOrders.find((d) => d.items > d.lineItems.length)!
  assert.equal(commerce.convertDraftToOrder(draft.id)!.itemCount, draft.items)
})
