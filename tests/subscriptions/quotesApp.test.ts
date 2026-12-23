// What a subscriber is quoted is what they are then charged: a change of plan counts the
// quantity and keeps a product the merchant swapped in, a swap keeps the discount, and a
// charge says the date it really leaves next. Also what an earlier version saved: it still
// loads, and reads right. The stores import each other with '@/', so the resolve hook is
// registered first.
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
const window = Object.assign(new EventTarget(), { localStorage, setInterval: () => 0 })
setMaxListeners(0, window)
Object.assign(globalThis, { localStorage, window })

const { createPinia, setActivePinia } = await import('pinia')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useSubscriptionsStore } = await import('@/stores/useSubscriptions')
const { chargeAmount, deliveryText, nextAfterCharge, ordersPlaced, sendsText, upcomingCharges } = await import('@/subscriptions/contracts')
const { toDecimal } = await import('@/maropay/money')
const { localDateKey } = await import('@/maropay/model')

/** The app on its next start, over what the browser kept. */
function reload() {
  setActivePinia(createPinia())
  const subscriptions = useSubscriptionsStore()
  const commerce = useCommerceStore()
  const of = (name: string) => subscriptions.contracts.find((c) => c.customer.name === name)!
  const price = (name: string) => toDecimal(chargeAmount(of(name)))
  const product = (channelId: string, name: string) => commerce.products.find((p) => p.channelIds?.includes(channelId) && p.name === name)!
  return { subscriptions, commerce, of, price, product }
}
function startApp() {
  memory.clear()
  return reload()
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))
const VH = 'vitaheal-demo'
const DB = 'daybloom-demo'

test('a change of plan is quoted for the whole quantity, and charged at the quote', () => {
  const app = startApp()
  for (const name of ['Olivia Bennett', 'Jacob Turner', 'Hannah Whitfield']) {
    app.subscriptions.setQty(app.of(name).id, 2, 'customer')
    const contract = app.of(name)
    const to = app.subscriptions.plansToChangeTo(contract)[0]!
    const quoted = toDecimal(chargeAmount(app.subscriptions.onPlan(contract, to.id)!))
    assert.ok(app.subscriptions.changePlan(contract.id, to.id, 'customer'))
    assert.equal(app.price(name), quoted, name)
  }
  assert.deepEqual(['Olivia Bennett', 'Jacob Turner', 'Hannah Whitfield'].map(app.price), ['163.74', '117.54', '49.30'])
})

test('a swap keeps the subscriber’s discount on a delivery option too, and after its plan is gone', () => {
  const app = startApp()
  const greens = app.product(DB, 'Daily Greens')
  const hannah = app.of('Hannah Whitfield')
  assert.equal(app.subscriptions.swapStep(hannah, hannah.productId!, undefined)!.price, '23.20')
  assert.equal(app.subscriptions.swapStep(hannah, greens.id, undefined)!.price, '31.20')
  assert.equal(app.subscriptions.swapStep(app.of('Marcus Reyes'), greens.id, undefined)!.price, '31.20')
  const collagen = app.product(VH, 'Collagen+')
  app.subscriptions.deletePlan('plan-3-month')
  assert.equal(app.subscriptions.swapStep(app.of('Emma Collins'), collagen.id, collagen.detail!.variantsList[0]!.id)!.price, '90.27')
})

test('a change of plan keeps the product swapped in, at the new plan’s units and discount', () => {
  const app = startApp()
  const collagen = app.product(VH, 'Collagen+')
  const emma = app.of('Emma Collins')
  assert.ok(app.subscriptions.swapProduct(emma.id, collagen.id, collagen.detail!.variantsList[0]!.id))
  assert.ok(app.subscriptions.changePlan(emma.id, 'plan-monthly', 'merchant'))
  assert.deepEqual([app.of('Emma Collins').plan.renewsAs!.productId, app.price('Emma Collins')], [collagen.id, '34.39'])
  // And back again: three of it, not the plan's own refill rule or the product first bought.
  assert.ok(app.subscriptions.changePlan(emma.id, 'plan-3-month', 'customer'))
  assert.deepEqual([app.of('Emma Collins').plan.renewsAs!.qty, app.price('Emma Collins')], [3, '90.27'])
  const result = app.subscriptions.chargeNow(emma.id)
  assert.ok(result.ok)
  const line = app.commerce.orders.find((o) => o.id === result.order.id)!.lineItems[0]!
  assert.deepEqual([line.product, line.plan!.unitsPerDelivery, line.price], ['Collagen+', 3, '90.27'])

  // A plan's own rule is not a swap: moving off the plan drops it.
  const olivia = app.of('Olivia Bennett')
  assert.ok(app.subscriptions.changePlan(olivia.id, 'plan-3-month', 'merchant'))
  assert.equal(app.of('Olivia Bennett').plan.renewsAs!.name, 'Clear Focus Refill')
  assert.ok(app.subscriptions.changePlan(olivia.id, 'plan-monthly', 'merchant'))
  assert.equal(app.of('Olivia Bennett').plan.renewsAs, undefined)
})

test('with a swapped product the store no longer has, no other plan is offered', () => {
  const app = startApp()
  const collagen = app.product(VH, 'Collagen+')
  const jacob = app.of('Jacob Turner')
  assert.ok(app.subscriptions.swapProduct(jacob.id, collagen.id, collagen.detail!.variantsList[0]!.id))
  app.commerce.products.splice(app.commerce.products.indexOf(collagen), 1)
  assert.deepEqual(app.subscriptions.plansToChangeTo(app.of('Jacob Turner')), [])
  assert.equal(app.subscriptions.changePlan(jacob.id, 'plan-3-month', 'customer'), false)
})

test('the date said before a charge is the date after it, past a delivery already skipped', () => {
  const app = startApp()
  const olivia = app.of('Olivia Bennett')
  const [, second, third] = upcomingCharges(olivia, 3)
  assert.ok(app.subscriptions.skipDate(olivia.id, second!, 'customer'))
  const said = nextAfterCharge(app.of('Olivia Bennett'), localDateKey(Date.now()))
  assert.equal(said, third)
  assert.ok(app.subscriptions.chargeNow(olivia.id).ok)
  assert.equal(app.of('Olivia Bennett').nextChargeOn, said)
})

test('a quantity counts in what a subscription says it sends', () => {
  const app = startApp()
  app.subscriptions.changePlan(app.of('Olivia Bennett').id, 'plan-3-month', 'merchant')
  app.subscriptions.setQty(app.of('Olivia Bennett').id, 3, 'merchant')
  assert.equal(deliveryText(app.of('Olivia Bennett')), '9 units every 3 months')
  assert.equal(sendsText(app.of('Olivia Bennett')), '9 × Clear Focus Refill')
  assert.equal(deliveryText(app.of('Hannah Whitfield')), 'every month')
  app.subscriptions.setQty(app.of('Hannah Whitfield').id, 2, 'customer')
  assert.equal(deliveryText(app.of('Hannah Whitfield')), '2 units every month')
})

test('a plan is held by everyone who has not cancelled', () => {
  const app = startApp()
  assert.equal(app.subscriptions.activeSubscribers('plan-3-month'), 3)
  assert.equal(app.subscriptions.subscribersOn('plan-3-month'), 5)
  // Jacob and Olivia run, Sophie is paused; Lily cancelled.
  assert.equal(app.subscriptions.subscribersOn('plan-monthly'), 3)
})

test('every seeded subscription counts the orders its history lists', () => {
  const app = startApp()
  const counts = app.subscriptions.contracts.filter((c) => c.channelId === DB).map(ordersPlaced)
  assert.deepEqual(counts, app.subscriptions.contracts.filter((c) => c.channelId === DB)
    .map((c) => c.history.filter((e) => /^(Subscription started|Renewal charged)/.test(e.text)).length))
  assert.equal(counts.every((n) => n > 0), true)
})

test('subscriptions an earlier version saved still load, counted right, and a swap made then is kept', async () => {
  const app = startApp()
  const greens = app.product(DB, 'Daily Greens')
  app.subscriptions.swapProduct(app.of('Hannah Whitfield').id, greens.id, undefined)
  app.subscriptions.setQty(app.of('Marcus Reyes').id, 2, 'customer')
  await settle()
  const key = 'mp.demo-store.daybloom-demo.subscriptions.v3'
  const saved = JSON.parse(memory.get(key)!)
  // As that version wrote them: no kind on the seeded events, no discount, no mark on the swap.
  for (const c of saved) {
    delete c.plan.discountPct
    delete c.plan.swapped
    for (const event of c.history) delete event.kind
  }
  memory.set(key, JSON.stringify(saved))

  const next = reload()
  assert.equal(next.of('Marcus Reyes').qty, 2)
  assert.equal(ordersPlaced(next.of('Hannah Whitfield')) > 0, true)
  assert.equal(next.subscriptions.swapStep(next.of('Marcus Reyes'), greens.id, undefined)!.price, '31.20')
  const other = next.subscriptions.plansToChangeTo(next.of('Hannah Whitfield'))[0]!
  assert.ok(next.subscriptions.changePlan(next.of('Hannah Whitfield').id, other.id, 'customer'))
  assert.equal(next.of('Hannah Whitfield').plan.renewsAs!.name, 'Daily Greens')
})

test('a store that switched off skip and pause stops offering them where it sells its plans', () => {
  const app = startApp()
  const benefits = () => app.subscriptions.offeredFor(VH, 2005).flatMap((plan) => plan.benefits)
  assert.ok(benefits().includes('Skip or cancel anytime'))
  app.subscriptions.saveSelfService(VH, { ...app.subscriptions.selfServiceFor(VH), skip: false, pause: false })
  assert.ok(benefits().includes('Cancel anytime'))
  assert.equal(app.subscriptions.promiseOn(VH, 'Skip or pause anytime.'), '')
  assert.equal(app.subscriptions.promiseOn(DB, 'Pause, skip or cancel any time.'), 'Pause, skip or cancel any time.')
})
