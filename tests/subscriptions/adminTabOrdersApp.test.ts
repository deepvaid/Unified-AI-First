// Orders the admin makes beside an open storefront, as the app's stores run them: a
// renewal charged in the admin tab after the store's tab took a checkout (the Vitaheal
// script keeps the store in one tab and the admin in another), and a draft marked as
// paid. Neither takes the id or number of another order, and the admin's save keeps
// the store's checkouts. Each tab is a Pinia of its own on one shared browser; a save
// reaches the other tab as a storage event, as in a browser. The stores import each
// other with '@/', so the resolve hook is registered first.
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
const { useSubscriptionsStore } = await import('@/stores/useSubscriptions')
const { money } = await import('@/maropay/money')
const { linePlan } = await import('@/subscriptions/plans')

const VH = 'vitaheal-demo'
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))

/** A tab: its own stores, on the browser as it is now. */
function openTab() {
  const pinia = createPinia()
  setActivePinia(pinia)
  return { pinia, commerce: useCommerceStore(), maropay: useMaropayStore(), subscriptions: useSubscriptionsStore() }
}
type Tab = ReturnType<typeof openTab>

/** What another tab saved since `before`, as this one hears of it: a storage event per key that changed. */
function fromOtherTab(before: Map<string, string>): void {
  for (const [key, value] of memory) {
    if (before.get(key) !== value) window.dispatchEvent(Object.assign(new Event('storage'), { key, newValue: value }))
  }
}

/** The store's tab pays for Unwind (Bag) on the monthly plan: the checkout's order. */
function subscribe(shop: Tab) {
  const unwind = shop.commerce.products.find((p) => p.channelIds?.includes(VH) && p.name === 'Unwind')!
  const bag = unwind.detail!.variantsList.find((v) => v.title === 'Bag')!
  const plan = shop.subscriptions.plans.find((p) => p.id === 'plan-monthly')!
  const started = shop.maropay.startCheckout({
    channelId: VH, methodId: 'card', flow: 'success', amount: money(3199, 'USD'),
    customer: { name: 'Ava Brown', email: 'ava.brown@example.com' },
    lineItems: [{ product: unwind.name, sku: bag.sku, qty: 1, price: '31.99', productId: unwind.id, variantId: bag.id, variantTitle: bag.title, plan: linePlan(plan) }],
  })
  assert.ok(started.ok)
  const paid = shop.maropay.confirmCheckout(started.value.id)
  assert.ok(paid.ok)
  return paid.value.session.order!
}

const numbersAreUnique = (tab: Tab) => {
  const numbers = tab.commerce.orders.map((o) => o.orderNumber)
  assert.equal(new Set(numbers).size, numbers.length, numbers.filter((n, i) => numbers.indexOf(n) !== i).join())
  const ids = tab.commerce.orders.map((o) => o.id)
  assert.equal(new Set(ids).size, ids.length)
}

test('Charge now in an admin tab opened before the store’s checkout is an order of its own, and keeps the store’s order', async () => {
  memory.clear()
  const admin = openTab()
  await settle()

  const shop = openTab()
  await settle()
  const before = new Map(memory)
  const first = subscribe(shop)
  await settle()
  fromOtherTab(before)
  await settle()

  // Back in the admin tab, which nobody reloaded: the new subscriber is there, and so is the store's order.
  setActivePinia(admin.pinia)
  const contract = admin.subscriptions.contracts.find((c) => c.history.some((e) => e.order?.id === first.id))
  assert.ok(contract, 'the admin tab has the new subscriber')
  assert.ok(admin.commerce.orders.some((o) => o.id === first.id), 'the admin tab lists the store’s order')
  const charged = admin.subscriptions.chargeNow(contract.id)
  assert.ok(charged.ok, JSON.stringify(charged))
  assert.notEqual(charged.order.id, first.id)
  assert.notEqual(charged.order.number, first.orderNumber)
  numbersAreUnique(admin)

  // After a reload both orders are there: the admin's save did not drop the store's checkout.
  const reloaded = openTab()
  assert.ok(reloaded.commerce.orders.some((o) => o.id === first.id), 'the store’s order')
  assert.ok(reloaded.commerce.orders.some((o) => o.id === charged.order.id), 'the renewal')
  numbersAreUnique(reloaded)
})

test('a draft marked as paid takes an id and number of its own: no seeded order’s, and no later renewal’s', () => {
  memory.clear()
  const admin = openTab()
  const draftFor = (email: string) => admin.commerce.createDraftOrder({
    customer: 'Hannah Whitfield', email, phone: '', salesChannel: 'Vitaheal (demo)', shippingAddress: null, billingAddress: null, shippingMethod: 'Standard',
    lineItems: [{ id: 1, name: 'Electrolytes', sku: 'VH-ELEC', price: 19.59, qty: 20, custom: false }], discount: { type: 'None', value: 0 }, notes: '',
  })
  // No checkout yet: the seeded subscription orders hold the highest ids.
  const emailed = admin.commerce.convertDraftToOrder(draftFor('hannah.whitfield@example.com').id)!
  numbersAreUnique(admin)

  // A renewal, then another draft, then another renewal: each its own order.
  const henry = admin.subscriptions.contracts.find((c) => c.channelId === VH && c.customer.name === 'Henry Walsh')!
  const firstRenewal = admin.subscriptions.chargeNow(henry.id)
  assert.ok(firstRenewal.ok, JSON.stringify(firstRenewal))
  const second = admin.commerce.convertDraftToOrder(draftFor('hannah.whitfield@example.com').id)!
  const secondRenewal = admin.subscriptions.chargeNow(henry.id)
  assert.ok(secondRenewal.ok, JSON.stringify(secondRenewal))
  assert.ok(![emailed.id, second.id].includes(secondRenewal.order.id))
  const renewal = admin.commerce.orders.find((o) => o.id === secondRenewal.order.id)!
  assert.deepEqual(renewal.tags, ['Subscription', 'Renewal'], 'the renewal, not the draft')
  assert.equal(renewal.customer.name, 'Henry Walsh')
  numbersAreUnique(admin)
})
