// A sale rung up on the register beside the demo store's checkout, as the app's stores run
// them: checkouts take ids from 900001 (the Maropay mock adapter), so a register sale must
// never take the next id after a checkout, or the following checkout lands on it and two
// orders share one id. The stores import each other with '@/', so the resolve hook is
// registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

function memoryStorage(memory: Map<string, string>) {
  return {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, String(value)) },
    removeItem: (key: string) => { memory.delete(key) },
    key: (index: number) => [...memory.keys()][index] ?? null,
    get length() { return memory.size },
    clear: () => memory.clear(),
  }
}

const memory = new Map<string, string>()
const localStorage = memoryStorage(memory)
// The Maropay store reads `window.localStorage` and keeps a clock; neither needs a real timer here.
const window = Object.assign(new EventTarget(), { localStorage, setInterval: () => 0 })
setMaxListeners(0, window)
Object.assign(globalThis, { localStorage, sessionStorage: memoryStorage(new Map()), window })

const { createPinia, setActivePinia } = await import('pinia')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useMaropayStore } = await import('@/stores/useMaropay')
const { money } = await import('@/maropay/money')

const VH = 'vitaheal-demo'

/** One-time checkout of an Unwind bag on the Vitaheal demo store: the checkout's order. */
function checkout(maropay: ReturnType<typeof useMaropayStore>, commerce: ReturnType<typeof useCommerceStore>) {
  const unwind = commerce.products.find((p) => p.channelIds?.includes(VH) && p.name === 'Unwind')!
  const bag = unwind.detail!.variantsList.find((v) => v.title === 'Bag')!
  const started = maropay.startCheckout({
    channelId: VH, methodId: 'card', flow: 'success', amount: money(3999, 'USD'),
    customer: { name: 'Ava Brown', email: 'ava.brown@example.com' },
    lineItems: [{ product: unwind.name, sku: bag.sku, qty: 1, price: '39.99', productId: unwind.id, variantId: bag.id, variantTitle: bag.title }],
  })
  assert.ok(started.ok, JSON.stringify(started))
  const paid = maropay.confirmCheckout(started.value.id)
  assert.ok(paid.ok, JSON.stringify(paid))
  return paid.value.session.order!
}

function sale(commerce: ReturnType<typeof useCommerceStore>) {
  return commerce.addPosOrder({
    locationId: 'loc-1', registerId: 'reg-1', staffId: 'staff-1', total: 39, tender: 'card', itemCount: 1,
    lines: [{ sku: 'TEE-001-BLK-M', name: 'Classic crew tee — Black', qty: 1, price: 39 }],
  })
}

const uniqueIds = (commerce: ReturnType<typeof useCommerceStore>) => {
  const ids = commerce.orders.map((o) => o.id)
  assert.equal(new Set(ids).size, ids.length, `ids used twice: ${ids.filter((id, i) => ids.indexOf(id) !== i).join(', ')}`)
  const numbers = commerce.orders.map((o) => o.orderNumber)
  assert.equal(new Set(numbers).size, numbers.length, `numbers used twice: ${numbers.filter((n, i) => numbers.indexOf(n) !== i).join(', ')}`)
}

test('a register sale between two checkouts takes an id of its own, and the second checkout keeps its own', () => {
  memory.clear()
  setActivePinia(createPinia())
  const commerce = useCommerceStore()
  const maropay = useMaropayStore()

  const first = checkout(maropay, commerce)
  const rungUp = sale(commerce)
  const second = checkout(maropay, commerce)

  assert.notEqual(rungUp.id, first.id)
  assert.notEqual(rungUp.id, second.id, 'the register sale took the id the next checkout gets')
  assert.ok(rungUp.id < 800_000, 'register sales stay clear of drafts (800001-) and checkouts (900001-)')
  assert.match(rungUp.orderNumber, /^POS-/)
  uniqueIds(commerce)
})

test('register sales count up from their own range, after the seeded sales', () => {
  memory.clear()
  setActivePinia(createPinia())
  const commerce = useCommerceStore()
  const seededMax = Math.max(...commerce.posOrders.map((o) => o.id))
  const a = sale(commerce)
  const b = sale(commerce)
  assert.ok(a.id > seededMax)
  assert.equal(b.id, a.id + 1)
  uniqueIds(commerce)
})
