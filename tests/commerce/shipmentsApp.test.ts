// Marking a sample order shipped, as the app runs it (src/stores/useCommerce.ts): it is still shipped after a
// refresh that day, the order says who did it, and it can be taken back while the page is open.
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
