// The variant a shopper picks on a plan, as the app's stores carry it: from the checkout
// into the subscription (startFromCheckout), onto the renewal order "Charge now" places,
// and into the price a change of plan charges (changePlan). The rules alone are in
// contracts.test.ts; this runs the stores, so dropping the variant anywhere on the way
// fails here. The stores import each other with '@/', so the resolve hook is registered first.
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

const localStorage = memoryStorage(new Map())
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

test('the Starter Pack bought on the 3-month supply stays the Starter Pack: on the subscription, its renewal order and a change of plan', () => {
  setActivePinia(createPinia())
  const commerce = useCommerceStore()
  const maropay = useMaropayStore()
  const subscriptions = useSubscriptionsStore()

  const product = commerce.products.find((p) => p.channelIds?.includes(VH) && p.name === 'Vitaheal Electrolytes')!
  const starter = product.detail!.variantsList.find((v) => v.title === 'Starter Pack (both flavours)')!
  assert.equal(starter.price, '49.99')
  const plan = subscriptions.plans.find((p) => p.id === 'plan-3-month')!
  // 3 × 49.99 less 30%, as the product page prices it.
  const price = '104.97'
  const started = maropay.startCheckout({
    channelId: VH, methodId: 'card', flow: 'success', amount: money(10497, 'USD'),
    customer: { name: 'Ava Brown', email: 'ava.brown@example.com' },
    lineItems: [{ product: product.name, sku: starter.sku, qty: 1, price, productId: product.id, variantId: starter.id, variantTitle: starter.title, plan: linePlan(plan) }],
  })
  assert.ok(started.ok)
  const paid = maropay.confirmCheckout(started.value.id)
  assert.ok(paid.ok)

  const firstOrder = paid.value.session.order!.id
  const contract = subscriptions.contracts.find((c) => c.history.some((e) => e.order?.id === firstOrder))
  assert.ok(contract, 'the checkout started a subscription')
  assert.equal(contract.variantId, starter.id)
  assert.equal(contract.variantTitle, 'Starter Pack (both flavours)')
  assert.equal(contract.price, price)

  // Charge now: the renewal order ships the same variant.
  const charged = subscriptions.chargeNow(contract.id)
  assert.ok(charged.ok)
  const renewalId = subscriptions.contractById(contract.id)!.history.map((e) => e.order?.id).filter((id) => id !== undefined && id !== firstOrder)
  assert.equal(renewalId.length, 1, 'one renewal order')
  const renewal = commerce.orders.find((o) => o.id === renewalId[0])!
  assert.deepEqual(renewal.lineItems.map((l) => [l.sku, l.variantId, l.variantTitle]), [[starter.sku, starter.id, 'Starter Pack (both flavours)']])

  // The merchant moves it to the monthly plan: priced from the Starter Pack, not the cheapest flavour.
  assert.ok(subscriptions.changePlan(contract.id, 'plan-monthly', 'merchant'))
  const moved = subscriptions.contractById(contract.id)!
  assert.equal(moved.plan.id, 'plan-monthly')
  assert.equal(moved.price, '39.99')
  assert.equal(moved.variantId, starter.id)
})
