// Renewals as the app's stores run them: "Charge now" (and the shopper's Order now)
// ships the renewal step the subscription saved, checks that product first and records
// a failed renewal without taking money when it is gone or out of stock (not on a
// shopper's early Order now), and a swap of product is the fix. Also the self-service
// settings each store keeps, and how the product editor saves how a product is sold. The rules alone
// are in contracts.test.ts and settings.test.ts. The stores import each other with '@/',
// so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
  clear: () => memory.clear(),
}
// The Maropay store reads `window.localStorage` and keeps a clock; neither needs a real timer here.
const window = Object.assign(new EventTarget(), { localStorage, setInterval: () => 0 })
setMaxListeners(0, window)
Object.assign(globalThis, { localStorage, window })

const { createPinia, setActivePinia } = await import('pinia')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useSubscriptionsStore } = await import('@/stores/useSubscriptions')
const { VITAHEAL_CLEAR_FOCUS_REFILL_ID, VITAHEAL_STARTER_KIT_ID, VITAHEAL_UNWIND_REFILL_ID } = await import('@/storefront/vitahealDemo')
const { catalogFor } = await import('@/storefront/catalog')
const { DEFAULT_SELF_SERVICE } = await import('@/subscriptions/settings')
const { contractFromLine } = await import('@/subscriptions/contracts')
const { linePlan, renewalStep } = await import('@/subscriptions/plans')
const { localDateKey } = await import('@/maropay/model')

const VH = 'vitaheal-demo'
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))

function startApp() {
  memory.clear()
  setActivePinia(createPinia())
  return { commerce: useCommerceStore(), subscriptions: useSubscriptionsStore() }
}
const byName = (app: ReturnType<typeof startApp>, name: string) => app.subscriptions.contracts.find((c) => c.channelId === VH && c.customer.name === name)!

test('Charge now on the kit ships three Unwind refill bags at the saved price, as a renewal order', () => {
  const app = startApp()
  const henry = byName(app, 'Henry Walsh')
  const result = app.subscriptions.chargeNow(henry.id)
  assert.ok(result.ok, JSON.stringify(result))
  const order = app.commerce.orders.find((o) => o.id === result.order.id)!
  assert.deepEqual(order.tags, ['Subscription', 'Renewal'])
  const [line] = order.lineItems
  assert.deepEqual([line!.product, line!.sku, line!.qty, line!.price, line!.productId, line!.plan?.unitsPerDelivery], ['Unwind Refill', 'VTH-UNW-RFL', 1, '83.97', VITAHEAL_UNWIND_REFILL_ID, 3])
  assert.equal(order.total, '83.97')
  assert.equal(app.subscriptions.contractById(henry.id)!.history[0]!.kind, 'renewal')
})

test('Charge now on a renewal whose product is out of stock, or gone, records a failed renewal and places no order', () => {
  const app = startApp()
  const maya = byName(app, 'Maya Reyes')
  const before = app.commerce.orders.length
  const tries = maya.failure!.attempts
  const held = app.subscriptions.chargeNow(maya.id)
  assert.deepEqual(held, { ok: false, failed: 'out_of_stock', message: 'Nothing was charged: Clear Focus Refill is out of stock.' })
  assert.equal(app.subscriptions.contractById(maya.id)!.failure!.attempts, tries + 1)

  const henry = byName(app, 'Henry Walsh')
  app.commerce.deleteProduct(VITAHEAL_UNWIND_REFILL_ID)
  const gone = app.subscriptions.chargeNow(henry.id)
  assert.equal(gone.ok, false)
  assert.equal(!gone.ok && gone.failed, 'product_removed')
  const now = app.subscriptions.contractById(henry.id)!
  assert.deepEqual([now.status, now.failure?.reason], ['Payment failed', 'product_removed'])
  assert.equal(app.commerce.orders.length, before, 'no order, so no money taken')
  // The shopper cannot try that again (only the store can fix it); the merchant's Retry checks again and still finds nothing.
  assert.equal(app.subscriptions.chargeNow(henry.id, 'customer').ok, false)
  assert.equal(app.subscriptions.contractById(henry.id)!.failure!.attempts, 1)
  assert.equal(app.subscriptions.chargeNow(henry.id).ok, false)
  assert.equal(app.subscriptions.contractById(henry.id)!.failure!.attempts, 2)
  assert.equal(app.commerce.orders.length, before)
})

test('a shopper’s early Order now on a renewal that is out of stock records nothing: the subscription stays active and the minimum still holds', () => {
  const app = startApp()
  // Clear Focus bought today on the 3-month supply: its renewals send Clear Focus Refill, which is out of stock.
  const focus = app.commerce.products.find((p) => p.channelIds?.includes(VH) && p.name === 'Clear Focus')!
  const original = focus.detail!.variantsList.find((v) => v.title === 'Original')!
  const plan = app.subscriptions.plans.find((p) => p.id === 'plan-3-month')!
  const step = renewalStep(plan, focus.id, app.commerce.products.filter((p) => p.channelIds?.includes(VH)), 'USD')
  assert.equal(step?.name, 'Clear Focus Refill')
  const contract = contractFromLine({
    id: 'sub-9001', number: 'S-9001', channelId: VH, customer: { name: 'Olivia Bennett', email: 'olivia.bennett@example.com' }, productId: focus.id,
    line: { product: focus.name, sku: original.sku, qty: 1, price: '86.08', plan: linePlan(plan, step), variantId: original.id, variantTitle: original.title },
    currency: 'USD', paymentMethod: 'Visa •••• 4242', methodId: 'card', order: { id: 990001, number: '#99001' }, date: localDateKey(Date.now()),
  })
  app.subscriptions.contracts.unshift(contract)
  const before = app.commerce.orders.length
  assert.ok(app.subscriptions.shopperActions(contract).includes('charge'))
  assert.deepEqual(app.subscriptions.chargeNow(contract.id, 'customer'), { ok: false, message: 'Nothing was charged: Clear Focus Refill is out of stock.' })
  const now = app.subscriptions.contractById(contract.id)!
  assert.deepEqual([now.status, now.failure, now.history.length], ['Active', undefined, 1])
  assert.equal(app.subscriptions.cancel(contract.id, 'Too expensive', 'customer'), false, 'one order of three: the shopper still cannot cancel')
  assert.equal(app.commerce.orders.length, before)
  // The merchant's Charge now records the failed renewal, as before.
  assert.equal(app.subscriptions.chargeNow(contract.id).ok, false)
  assert.deepEqual([app.subscriptions.contractById(contract.id)!.status, app.subscriptions.contractById(contract.id)!.failure?.reason], ['Payment failed', 'out_of_stock'])
})

test('swapping the product fixes a held renewal: Retry then charges the new one', () => {
  const app = startApp()
  const maya = byName(app, 'Maya Reyes')
  const focus = app.commerce.products.find((p) => p.channelIds?.includes(VH) && p.name === 'Clear Focus')!
  const refill = focus.detail!.variantsList.find((v) => v.title === 'Refill')!
  assert.ok(app.subscriptions.swapProduct(maya.id, focus.id, refill.id))
  const result = app.subscriptions.chargeNow(maya.id)
  assert.ok(result.ok, JSON.stringify(result))
  const line = app.commerce.orders.find((o) => o.id === result.order.id)!.lineItems[0]!
  assert.deepEqual([line.product, line.variantTitle, line.sku, line.price], ['Clear Focus', 'Refill', refill.sku, '81.87'])
  const now = app.subscriptions.contractById(maya.id)!
  assert.equal(now.status, 'Active')
  assert.equal(now.failure, undefined)
  // A product of another store, or one the store does not have, is not a swap.
  assert.equal(app.subscriptions.swapProduct(maya.id, 1, undefined), false)
  assert.equal(app.commerce.products.find((p) => p.id === VITAHEAL_CLEAR_FOCUS_REFILL_ID)?.hiddenFromStorefront, true)
})

test('saving a product in the editor keeps how it is sold unless the form changes it: the kit stays on a plan only, a refill stays hidden', () => {
  const app = startApp()
  const save = (id: number, changes: { purchaseOption?: 'both' | 'subscription'; hiddenFromStorefront?: boolean } = {}) => {
    const p = app.commerce.products.find((product) => product.id === id)!
    app.commerce.updateProductDraft(id, {
      name: p.name, sku: p.sku, category: p.category, vendor: p.vendor, price: p.price, inventory: p.inventory, variants: p.variants,
      type: p.type, publishStatus: p.publishStatus, ...(p.detail ? { detail: p.detail } : {}), ...(p.components ? { components: p.components } : {}), ...changes,
    })
    return app.commerce.products.find((product) => product.id === id)!
  }
  const sold = () => catalogFor(app.commerce.products, VH, true).map((p) => p.id)
  // Left out of the form: unchanged.
  assert.equal(save(VITAHEAL_STARTER_KIT_ID).purchaseOption, 'subscription')
  assert.equal(save(VITAHEAL_UNWIND_REFILL_ID).hiddenFromStorefront, true)
  assert.ok(sold().includes(VITAHEAL_STARTER_KIT_ID) && !sold().includes(VITAHEAL_UNWIND_REFILL_ID))
  // The defaults are kept as no key at all.
  assert.equal('purchaseOption' in save(VITAHEAL_STARTER_KIT_ID, { purchaseOption: 'both' }), false)
  assert.equal('hiddenFromStorefront' in save(VITAHEAL_UNWIND_REFILL_ID, { hiddenFromStorefront: false }), false)
  assert.ok(sold().includes(VITAHEAL_UNWIND_REFILL_ID))
  // And set again.
  assert.equal(save(VITAHEAL_STARTER_KIT_ID, { purchaseOption: 'subscription' }).purchaseOption, 'subscription')
  assert.equal(save(VITAHEAL_UNWIND_REFILL_ID, { hiddenFromStorefront: true }).hiddenFromStorefront, true)
  assert.ok(!sold().includes(VITAHEAL_UNWIND_REFILL_ID))
})

test('editing the plan leaves an existing subscriber’s renewal and minimum as they bought them', () => {
  const app = startApp()
  const henry = byName(app, 'Henry Walsh')
  const plan = app.subscriptions.plans.find((p) => p.id === 'plan-3-month')!
  const { id: _id, channelId: _channelId, ...input } = plan
  app.subscriptions.updatePlan(plan.id, { ...input, discountPct: 10, minOrders: 6, renewals: [] })
  const now = app.subscriptions.contractById(henry.id)!
  assert.deepEqual(now.plan, henry.plan)
  assert.equal(now.plan.renewsAs?.price, '83.97')
})

test('the shopper cannot cancel before the plan’s minimum; the merchant can', () => {
  const app = startApp()
  const henry = byName(app, 'Henry Walsh')
  assert.equal(app.subscriptions.cancel(henry.id, 'Too expensive', 'customer'), false)
  assert.ok(!app.subscriptions.shopperActions(henry).includes('cancel'))
  assert.equal(app.subscriptions.cancel(henry.id, 'Too expensive', 'merchant'), true)
  const emma = byName(app, 'Emma Collins')
  assert.ok(app.subscriptions.shopperActions(emma).includes('cancel'))
})

test('each store keeps its own self-service settings, saved only when changed, and a reseed puts the defaults back', async () => {
  const app = startApp()
  await settle()
  assert.deepEqual(app.subscriptions.selfServiceFor(VH), DEFAULT_SELF_SERVICE)
  assert.equal(memory.has('mp.vitaheal-demo.subscription-settings.v1'), false)
  app.subscriptions.saveSelfService(VH, { ...DEFAULT_SELF_SERVICE, skip: false })
  await settle()
  assert.equal(JSON.parse(memory.get('mp.vitaheal-demo.subscription-settings.v1')!).skip, false)
  const henry = byName(app, 'Henry Walsh')
  assert.ok(!app.subscriptions.shopperActions(henry).includes('skip'))
  assert.equal(app.subscriptions.selfServiceFor('northfold-demo').skip, true)

  // Read back on the next start; a restore or an applied theme starts again from the defaults.
  setActivePinia(createPinia())
  const next = useSubscriptionsStore()
  assert.equal(next.selfServiceFor(VH).skip, false)
  next.reseedDemo(VH)
  await settle()
  assert.equal(next.selfServiceFor(VH).skip, true)
  assert.equal(memory.has('mp.vitaheal-demo.subscription-settings.v1'), false)
})
