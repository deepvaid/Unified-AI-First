// Marking a sample order shipped, as the app runs it (src/stores/useCommerce.ts): it is still shipped after a
// refresh that day, the order says who did it, and it can be taken back while the page is open.
import { mock, test } from 'node:test'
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

const { isSampleShipments } = await import('../../src/commerce/fulfillment.ts')
const KEY = 'mp.commerce.sample-shipments.v1'
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))
const openTab = () => { setActivePinia(createPinia()); return useCommerceStore() }
type Tab = ReturnType<typeof openTab>
const PARCEL = { carrier: 'FedEx', service: 'Standard', trackingNumber: 'FED123456' }
/** A sample order still to send: one of today's, and one that is in the fulfillment queue. */
const toSend = (tab: Tab, queued: boolean) => tab.orders.find((o) => tab.isToSend(o) && !o.companyId && tab.fulfillments.some((f) => f.orderId === o.id) === queued)!
const shown = (tab: Tab, id: number) => {
  const order = tab.getOrderById(id)!
  return { status: tab.shownFulfillmentOf(order).status, tracking: tab.shownFulfillmentOf(order).tracking?.number, last: order.timeline.at(-1)!.text, entries: order.timeline.length }
}

for (const queued of [false, true]) {
  const which = queued ? 'an order in the fulfillment queue' : 'an order of today'

  test(`${which} marked shipped is shipped after a refresh, and says who did it`, async () => {
    memory.clear()
    const first = openTab()
    const { id } = toSend(first, queued)
    const waiting = first.orders.filter(first.isToSend).length
    assert.equal(first.markOrderFulfilled(id, PARCEL, 'Da Vinci for Sarah Chen'), true)
    assert.equal(first.markOrderFulfilled(id, PARCEL), false, 'only once')
    assert.equal(first.orders.filter(first.isToSend).length, waiting - 1)
    const now = shown(first, id)
    assert.equal(now.status, 'Shipped')
    assert.match(now.last, /Da Vinci for Sarah Chen/)
    await settle()
    assert.deepEqual(shown(openTab(), id), now)
  })

  test(`${which} is to send again when the shipment is taken back`, async () => {
    memory.clear()
    const tab = openTab()
    const { id } = toSend(tab, queued)
    const before = shown(tab, id)
    tab.markOrderFulfilled(id, PARCEL)
    assert.equal(tab.takeBackShipment(id), true)
    assert.deepEqual(shown(tab, id), before)
    assert.equal(tab.takeBackShipment(id), false, 'only once')
    await settle()
    assert.deepEqual(shown(openTab(), id), before)
  })
}

test('what another day kept is left alone: the same number is another order by then', () => {
  memory.clear()
  const { id } = toSend(openTab(), false)
  memory.set(KEY, JSON.stringify({ day: '2020-01-01', orders: { [id]: { parcel: PARCEL, at: '2020-01-01T10:00:00.000Z', text: 'Marked fulfilled' } } }))
  assert.notEqual(shown(openTab(), id).status, 'Shipped')
})

test('one refunded or delivered since is not taken back', () => {
  memory.clear()
  const tab = openTab()
  const { id } = toSend(tab, true)
  tab.markOrderFulfilled(id, PARCEL)
  tab.deliverFulfillment(tab.fulfillments.find((f) => f.orderId === id)!.id)
  assert.equal(tab.takeBackShipment(id), false)
})

for (const queued of [false, true]) {
  test(`${queued ? 'an order in the fulfillment queue' : 'an order of today'} can be taken back after a refresh too, and is then as it was`, async () => {
    memory.clear()
    const first = openTab()
    const { id } = toSend(first, queued)
    const all = (tab: Tab) => JSON.stringify([tab.getOrderById(id), tab.fulfillments.find((f) => f.orderId === id) ?? null])
    const before = all(first)
    first.markOrderFulfilled(id, PARCEL)
    await settle()
    const second = openTab()
    assert.equal(second.takeBackShipment(id), true)
    assert.equal(all(second), before)
    await settle()
    assert.equal(all(openTab()), before)
  })
}

test('what is done on the Fulfillment page is kept for the day as well, each step of it', async () => {
  memory.clear()
  const first = openTab()
  const [packed, sent] = first.fulfillments.filter((f) => f.status === 'Picked' && first.fulfillStateOf(first.getOrderById(f.orderId)!).allowed).map((f) => f.id)
  first.packFulfillment(packed!)
  first.markOrderFulfilled(first.fulfillments.find((f) => f.id === sent)!.orderId, PARCEL)
  first.deliverFulfillment(sent!)
  await settle()
  const status = (tab: Tab, id: number) => tab.fulfillments.find((f) => f.id === id)!.status
  const later = openTab()
  assert.deepEqual([status(later, packed!), status(later, sent!)], ['Packed', 'Delivered'])
})

/** What the browser tells the other tabs when one of them saved. */
const tell = () => { const event = new Event('storage'); Object.assign(event, { key: KEY }); window.dispatchEvent(event) }

test('two tabs follow each other, and neither undoes what the other had not heard of', async () => {
  memory.clear()
  const [a, b] = [openTab(), openTab()]
  const [x, y] = a.orders.filter((o) => a.isToSend(o) && !o.companyId && !a.fulfillments.some((f) => f.orderId === o.id)).map((o) => o.id)
  a.markOrderFulfilled(x!, PARCEL)
  b.markOrderFulfilled(y!, PARCEL)
  await settle() // both saved, the second over the first
  tell()
  await settle()
  tell()
  for (const tab of [a, b]) for (const id of [x!, y!]) assert.equal(shown(tab, id).status, 'Shipped')
  await settle()
  for (const id of [x!, y!]) assert.equal(shown(openTab(), id).status, 'Shipped')
  // One takes it back: the other follows, and does not put it back.
  b.takeBackShipment(x!)
  await settle()
  tell()
  await settle()
  for (const tab of [a, b, openTab()]) assert.notEqual(shown(tab, x!).status, 'Shipped')
})

test('an order made from a draft is not kept: another one gets its number after a refresh', async () => {
  memory.clear()
  const first = openTab()
  const [draft, other] = first.draftOrders.map((d) => d.id)
  const made = first.convertDraftToOrder(draft!)!
  assert.equal(first.markOrderFulfilled(made.id, PARCEL), true)
  await settle()
  const later = openTab()
  const next = later.convertDraftToOrder(other!)!
  assert.equal(next.id, made.id)
  tell()
  assert.notEqual(later.shownFulfillmentOf(next).status, 'Shipped')
  assert.ok(!next.trackingNumber)
})

test('taken back after midnight, its line is gone from the timeline too', () => {
  memory.clear()
  const tab = openTab()
  const { id } = toSend(tab, false)
  const before = shown(tab, id)
  tab.markOrderFulfilled(id, PARCEL)
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 24 * 3600 * 1000 })
  try {
    assert.equal(tab.takeBackShipment(id), true)
    assert.deepEqual(shown(tab, id), before)
  } finally { mock.timers.reset() }
})

test('what is not a shipment is not taken from the browser', () => {
  const good = { parcel: PARCEL, at: new Date().toISOString(), text: 'Marked fulfilled' }
  const kept = (shipment: unknown) => isSampleShipments({ day: '2026-12-25', orders: { 5: shipment } })
  assert.ok(kept(good) && kept(null))
  for (const bad of [{ ...good, at: 'garbage' }, { ...good, at: 5 }, { ...good, parcel: {} }, { ...good, parcel: { ...PARCEL, trackingNumber: '' } }, { ...good, text: null }, 'x', 7, undefined]) assert.equal(kept(bad), false, JSON.stringify(bad))
  // And one that is damaged leaves every order as it was.
  memory.clear()
  memory.set(KEY, '{"day":')
  assert.equal(openTab().orders.filter((o) => o.timeline.some((e) => /^Marked fulfilled/.test(e.text))).length, 0)
})

test('an order whose parcel has left cannot be marked again, whatever else it waits for', () => {
  memory.clear()
  const tab = openTab()
  const left = tab.fulfillments.filter((f) => f.status === 'Shipped' || f.status === 'Delivered').map((f) => tab.getOrderById(f.orderId)!)
  assert.ok(left.length)
  for (const order of left) assert.equal(tab.fulfillStateOf(order).allowed, false, order.orderNumber)
})

test('an order of a web store can be taken back after a refresh, with its label and its packing', async () => {
  memory.clear()
  const first = openTab()
  const sample = first.orders.find((o) => first.isToSend(o) && !o.companyId)!
  first.createCheckoutOrder({ id: 20001, orderNumber: '#20001', date: sample.date, channelId: 'northfold-demo', salesChannel: 'Northfold (demo)', customer: { name: 'Ava Brown', email: 'ava.brown@example.com', address: { line1: '200 Market Street', city: 'San Francisco', region: 'CA', postalCode: '94105', country: 'United States' } }, lineItems: [{ product: 'Tee', sku: 'NF-TEE', qty: 1, price: '52.00' }], shipping: '0.00', total: '52.00', currency: 'USD', payment: { provider: 'stripe', paymentId: 'pay_1', paymentStatus: 'Paid', paymentMethod: 'Visa •••• 4242' }, timeline: [{ text: 'Order placed', date: sample.date }] } as never)
  const item = first.fulfillments.find((f) => f.orderNumber === '#20001')!
  const id = item.orderId
  first.packFulfillment(item.id)
  const before = shown(first, id)
  first.markOrderFulfilled(id, PARCEL, 'Da Vinci for Sarah Chen')
  assert.equal(shown(first, id).status, 'Shipped')
  await settle()
  // Its progress and where it stood are both in the browser, which is what a refresh starts from.
  const kept = JSON.parse(memory.get(KEY)!) as { was: Record<string, { status: string }> }
  assert.deepEqual(Object.values(kept.was).map((was) => was.status), ['Packed'])
  assert.equal(first.takeBackShipment(id), true)
  assert.deepEqual(shown(first, id), before)
})

test('a step that is taken back leaves the notes around it where they were', () => {
  memory.clear()
  const tab = openTab()
  const item = tab.fulfillments.find((f) => f.status === 'Picked' && tab.fulfillStateOf(tab.getOrderById(f.orderId)!).allowed)!
  tab.packFulfillment(item.id)
  tab.addOrderNote(item.orderId, 'Fragile')
  const lines = () => tab.getOrderById(item.orderId)!.timeline.map((e) => e.text)
  const before = lines()
  tab.markOrderFulfilled(item.orderId, PARCEL)
  tab.addOrderNote(item.orderId, 'Called')
  tab.takeBackShipment(item.orderId)
  assert.deepEqual(lines(), [...before, 'Called'])
})
