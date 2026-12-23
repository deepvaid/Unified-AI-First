// Cancel, refund and mark fulfilled as the app runs them (src/stores/useCommerce.ts):
// what each does to an order, what it leaves alone and reports back, and what the
// merchant changed on a store order kept in the browser under `mp.commerce.orders.v1`,
// so it survives a reload and reaches the other tabs.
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
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useProfitStore } = await import('@/stores/useProfit')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { shopperOrderStatus } = await import('@/storefront/orderStatus')
const { orderStatusOf } = await import('@/commerce/orderRules')

const KEY = 'mp.commerce.orders.v1'
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))
const ADDRESS = { name: 'Ava Brown', line1: '9 Pine Street', city: 'Austin', region: 'TX', postalCode: '78701', country: 'United States' }

function checkoutOrder(id: number) {
  return {
    id,
    orderNumber: `#${id}`,
    date: '2026-12-20',
    channelId: 'northfold-demo',
    salesChannel: 'Northfold (demo)',
    customer: { name: 'Ava Brown', email: 'ava.brown@example.com', address: { line1: '200 Market Street', city: 'San Francisco', region: 'CA', postalCode: '94105', country: 'United States' } },
    lineItems: [{ product: 'Tee', sku: 'NF-TEE', qty: 1, price: '52.00' }],
    shipping: '0.00',
    total: '52.00',
    currency: 'USD',
    payment: { provider: 'stripe' as const, paymentId: `pay_${id}`, paymentStatus: 'Paid' as const, paymentMethod: 'Visa •••• 4242' },
    timeline: [{ text: 'Order placed', date: '2026-12-20' }],
  }
}

/** The app as a tab starts it: its own stores over the same browser storage. */
function openTab() {
  setActivePinia(createPinia())
  return useCommerceStore()
}
type Tab = ReturnType<typeof openTab>
const live = (tab: Tab, id: number) => tab.getOrderById(id)!
const texts = (tab: Tab, id: number) => live(tab, id).timeline.map((e) => e.text)
/** A web order the shop itself made, in the state asked for. */
const seeded = (tab: Tab, test: (o: ReturnType<Tab['getOrderById']> & object) => boolean) => tab.orders.find((o) => !o.pos && !o.paymentId && !o.companyId && test(o))!

test('a cancelled store order, its new address, note and tags are there after a reload', async () => {
  memory.clear()
  const first = openTab()
  first.createCheckoutOrder(checkoutOrder(20001))
  first.packFulfillment(20001)
  first.updateOrderAddress(20001, 'shipping', ADDRESS)
  first.addOrderNote(20001, 'Called the customer')
  first.setOrderTags(20001, ['VIP'])
  assert.equal(first.cancelOrder(20001), true)
  assert.equal(first.cancelOrder(20001), false, 'a second time changes nothing')
  assert.equal(first.fulfillmentById(20001)!.orderStatus, 'Cancelled', 'the queue row says so too')
  const before = texts(first, 20001)
  await settle()

  const again = openTab()
  again.createCheckoutOrder(checkoutOrder(20001))
  const order = live(again, 20001)
  assert.deepEqual([order.status, order.fulfillmentStatus, order.lineItems[0]!.status], ['Cancelled', 'Cancelled', 'Cancelled'])
  assert.deepEqual({ ...order.shippingAddress }, ADDRESS)
  assert.deepEqual([...order.tags], ['VIP'])
  assert.deepEqual(texts(again, 20001), before, 'the timeline reads the same, in the same order')
  assert.equal(again.fulfillmentById(20001)!.orderStatus, 'Cancelled')
  assert.equal(shopperOrderStatus(order).key, 'cancelled')
  assert.equal(again.packFulfillment(20001), false)
})

test('a second tab learns that an order was cancelled', async () => {
  memory.clear()
  const storefront = openTab()
  storefront.createCheckoutOrder(checkoutOrder(20002))
  const admin = openTab()
  admin.createCheckoutOrder(checkoutOrder(20002))
  admin.addOrderNote(20002, 'Out of stock')
  admin.cancelOrder(20002)
  await settle()
  window.dispatchEvent(Object.assign(new Event('storage'), { key: KEY }))
  assert.equal(live(storefront, 20002).status, 'Cancelled')
  assert.equal(storefront.fulfillmentById(20002)!.orderStatus, 'Cancelled')
  assert.equal(texts(storefront, 20002).filter((t) => t === 'Order cancelled').length, 1)
  assert.equal(texts(storefront, 20002).includes('Out of stock'), true)
})

test('a payments reset forgets the changes, and a value that is not ours is not read', async () => {
  memory.clear()
  const commerce = openTab()
  commerce.createCheckoutOrder(checkoutOrder(20003))
  commerce.cancelOrder(20003)
  await settle()
  commerce.clearPaymentSummary(20003)
  commerce.forgetCheckoutFulfillments(useAccountsStore().activeId)
  await settle()
  assert.deepEqual(JSON.parse(memory.get(KEY)!), {})

  memory.set(KEY, JSON.stringify({ [`${useAccountsStore().activeId}:20003`]: { cancelled: 'yes', entries: 4 } }))
  const next = openTab()
  next.createCheckoutOrder(checkoutOrder(20003))
  assert.equal(live(next, 20003).status, 'Processing')
})

test('refunds add up: partly refunded until they reach the total', () => {
  memory.clear()
  const commerce = openTab()
  const id = seeded(commerce, (o) => o.paymentStatus === 'Paid' && parseFloat(o.total) > 100).id
  const total = parseFloat(live(commerce, id).total)
  assert.equal(commerce.refundOrder(id, '5.00', '').ok, true)
  assert.deepEqual([live(commerce, id).paymentStatus, live(commerce, id).refunded], ['Partially Refunded', '5.00'])
  const row = commerce.fulfillments.find((f) => f.orderId === id)
  if (row) assert.equal(row.paymentStatus, 'Partially Refunded')
  assert.equal(commerce.refundOrder(id, total.toFixed(2), '').ok, false, 'more than is left')
  assert.equal(live(commerce, id).paymentStatus, 'Partially Refunded')
  assert.equal(commerce.refundOrder(id, (total - 5).toFixed(2), 'Damaged').ok, true)
  assert.equal(live(commerce, id).paymentStatus, 'Refunded')
  assert.equal(commerce.refundOrder(id, '1.00', '').ok, false)
  assert.equal(texts(commerce, id).filter((t) => t.startsWith('Refund of')).length, 2)
})

test('a register sale refunded in part stays a sale; refunded in full it is one no more', () => {
  memory.clear()
  const commerce = openTab()
  const sale = commerce.addPosOrder({ locationId: 'loc-bondi', registerId: 'reg-bondi-1', staffId: 'assoc-1', total: 249, tender: 'cash', itemCount: 1, lines: [{ sku: 'X', name: 'Tote', qty: 1, price: 226.36 }] })
  commerce.refundOrder(sale.id, '10.00', '')
  assert.deepEqual([live(commerce, sale.id).status, live(commerce, sale.id).paymentStatus], ['Completed', 'Partially Refunded'])
  assert.equal(commerce.cancelOrder(sale.id), false, 'part of the money is back already')
  commerce.refundOrder(sale.id, '239.00', '')
  assert.deepEqual([live(commerce, sale.id).status, live(commerce, sale.id).paymentStatus], ['Refunded', 'Refunded'])
})

test('net revenue goes down by what a partial refund gave back, not by the whole order', () => {
  memory.clear()
  const commerce = openTab()
  const profit = useProfitStore()
  const net = () => profit.statementFor(0).detail.revenue
  const id = seeded(commerce, (o) => o.id <= 25 && o.paymentStatus === 'Paid' && parseFloat(o.total) > 100).id
  const before = net()
  commerce.refundOrder(id, '40.00', '')
  const after = net()
  assert.equal(Math.round((before.net - after.net) * 100) / 100, 40)
  assert.equal(Math.round((after.notKept - before.notKept) * 100) / 100, 40)
  assert.equal(after.orders, before.orders)
})

test('a refunded order is not packed or shipped, and a delivered one refunded later keeps its state on reload', async () => {
  memory.clear()
  const commerce = openTab()
  commerce.createCheckoutOrder(checkoutOrder(20004))
  commerce.applyPaymentSummary(20004, { provider: 'stripe', paymentId: 'pay_20004', paymentStatus: 'Refunded', refunded: '52.00' })
  assert.equal(commerce.packFulfillment(20004), false)
  assert.deepEqual(commerce.markShipped([20004]), [])
  assert.equal(commerce.markOrderFulfilled(20004), false)

  commerce.createCheckoutOrder(checkoutOrder(20005))
  commerce.markShipped([20005], 'TRACK-5')
  commerce.deliverFulfillment(20005)
  await settle()
  const again = openTab()
  again.createCheckoutOrder({ ...checkoutOrder(20005), payment: { ...checkoutOrder(20005).payment, paymentStatus: 'Refunded', refunded: '52.00' } as never })
  assert.deepEqual([live(again, 20005).status, live(again, 20005).fulfillmentStatus, live(again, 20005).trackingNumber], ['Completed', 'Shipped', 'TRACK-5'])
})

test('an order refunded in full reads Refunded, in the queue too, and one not sent yet can still be cancelled', () => {
  memory.clear()
  const commerce = openTab()
  const summary = (id: number, paymentStatus: 'Paid' | 'Refunded') => ({ provider: 'stripe' as const, paymentId: `pay_${id}`, paymentStatus, ...(paymentStatus === 'Refunded' ? { refunded: '52.00' } : {}) })
  const reads = (id: number) => [orderStatusOf(live(commerce, id)), commerce.fulfillmentById(id)!.orderStatus]
  // Through the store's payment provider: one delivered, one still in the warehouse.
  for (const id of [20007, 20008]) commerce.createCheckoutOrder(checkoutOrder(id))
  commerce.markShipped([20007], 'TRACK-7')
  commerce.deliverFulfillment(20007)
  for (const id of [20007, 20008]) commerce.applyPaymentSummary(id, summary(id, 'Refunded'))
  assert.deepEqual([reads(20007), reads(20008)], [['Refunded', 'Refunded'], ['Refunded', 'Refunded']])
  assert.equal(commerce.shownFulfillmentOf(live(commerce, 20007)).status, 'Delivered', 'it still says how far it got')
  // The shopper's bank sent the refund back: the order is where it was.
  commerce.applyPaymentSummary(20007, summary(20007, 'Paid'))
  assert.deepEqual(reads(20007), ['Completed', 'Completed'])
  assert.equal(commerce.cancelOrder(20008), true)
  assert.deepEqual(reads(20008), ['Cancelled', 'Cancelled'])
  // By hand, on an order no provider tracks.
  const queued = seeded(commerce, (o) => o.paymentStatus === 'Paid' && o.status === 'Processing' && commerce.fulfillments.some((f) => f.orderId === o.id))
  assert.equal(commerce.refundOrder(queued.id, queued.total, '').ok, true)
  assert.deepEqual([orderStatusOf(queued), commerce.fulfillments.find((f) => f.orderId === queued.id)!.orderStatus], ['Refunded', 'Refunded'])
  assert.equal(commerce.isToSend(queued), false)
})

test('a refund on a paid sample invoice, or on a draft marked as paid, is recorded for the merchant to send', () => {
  memory.clear()
  const commerce = openTab()
  const draft = commerce.convertDraftToOrder(commerce.draftOrders[0]!.id)!
  for (const id of [64001, draft.id]) {
    assert.equal(commerce.refundOrder(id, '5.00', 'Damaged').ok, true)
    assert.equal(live(commerce, id).timeline.at(-1)!.text, 'Refund of $5.00 recorded, to be sent by hand — Damaged')
  }
  const card = seeded(commerce, (o) => !o.pos && o.paymentStatus === 'Paid' && parseFloat(o.total) > 5)
  assert.equal(commerce.refundOrder(card.id, '5.00', '').ok, true)
  assert.equal(card.timeline.at(-1)!.text, 'Refund of $5.00 issued')
})

test('Mark shipped and Mark fulfilled return only what they changed', () => {
  memory.clear()
  const commerce = openTab()
  const row = commerce.fulfillments.find((f) => f.orderStatus === 'Cancelled' && f.status !== 'Shipped')!
  const open = commerce.fulfillments.find((f) => f.orderStatus === 'Processing' && f.status === 'Picked')!
  assert.deepEqual(commerce.markShipped([row.id, open.id]), [open.id])

  const cancelled = seeded(commerce, (o) => o.status === 'Cancelled').id
  const waiting = seeded(commerce, (o) => o.status === 'Processing' && o.fulfillmentStatus === 'Not Ready' && !commerce.fulfillments.some((f) => f.orderId === o.id)).id
  assert.deepEqual(commerce.markOrdersFulfilled([cancelled, waiting]), [waiting])
  assert.equal(live(commerce, cancelled).fulfillmentStatus, 'Cancelled')
  assert.equal(live(commerce, cancelled).trackingNumber, null)
  assert.deepEqual(commerce.cancelOrders([cancelled, waiting]), [], 'one is cancelled already, the other has left')
})

test('Mark fulfilled sends the carrier and tracking number the merchant gave', () => {
  memory.clear()
  const commerce = openTab()
  const parcel = { carrier: 'FedEx', service: 'Standard', trackingNumber: '7712 3456' }
  const plain = seeded(commerce, (o) => o.status === 'Processing' && o.fulfillmentStatus === 'Not Ready' && !commerce.fulfillments.some((f) => f.orderId === o.id)).id
  assert.equal(commerce.markOrderFulfilled(plain, parcel), true)
  assert.deepEqual([live(commerce, plain).courier, live(commerce, plain).trackingNumber], ['FedEx', '7712 3456'])
  // Through the order's own fulfillment, where it has one.
  commerce.createCheckoutOrder(checkoutOrder(20006))
  assert.equal(commerce.markOrderFulfilled(20006, parcel), true)
  assert.deepEqual([live(commerce, 20006).courier, live(commerce, 20006).trackingNumber], ['FedEx', '7712 3456'])
  assert.equal(commerce.fulfillmentById(20006)!.parcel!.carrier, 'FedEx')
})
