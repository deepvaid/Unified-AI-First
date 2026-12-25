// Commerce in an account someone signed up for: empty at first, then what is made in it, kept; the demo
// company's lists stay as they were, and a theme's collections, plans and price lists are the account's.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)
register('../support/bareRouter.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
  clear: () => memory.clear(),
}
Object.assign(globalThis, { localStorage, sessionStorage: localStorage, window: Object.assign(new EventTarget(), { localStorage, sessionStorage: localStorage }) })

const { createApp, nextTick } = await import('vue')
const { createPinia } = await import('pinia')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { usePlgStore } = await import('@/stores/usePlg')
const { useProductExtrasStore } = await import('@/stores/useProductExtras')
const { useRetailStore } = await import('@/stores/useRetail')
const { useAccountRecords } = await import('@/composables/useAccountRecords')
const { HOME_WAREHOUSE } = await import('@/commerce/stockLocations')

const DEMO = '2000290'

/** The app as a page load leaves it: what the browser kept is still there, and the stores made here are in. */
async function load() {
  createApp({}).use(createPinia())
  const app = { accounts: useAccountsStore(), commerce: useCommerceStore(), extras: useProductExtrasStore(), retail: useRetailStore(), stores: useDemoStores() }
  await nextTick()
  await nextTick()
  return app
}
type App = Awaited<ReturnType<typeof load>>

/** A new account with the empty store a trial comes with, as signing up leaves it. */
async function signUp(app: App, companyName = 'Birch Supply') {
  const id = usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName, ownerName: null })
  app.accounts.switchTo(id)
  const store = app.stores.createTrialStore(id, companyName)
  await nextTick()
  return { id, store }
}
const open = async (app: App, id: string) => { app.accounts.switchTo(id); await nextTick() }

/** Every list this area states, as an account's pages read it. */
function lists({ commerce, extras, retail }: App, id: string) {
  const records = useAccountRecords(id)
  return {
    promotions: commerce.promotions, giftCards: commerce.customGiftCards, giftCardProducts: commerce.purchasableGiftCards, posPrices: commerce.priceLists,
    catalog: extras.catalog, feeds: extras.productFeeds, templates: extras.feedTemplates, priceLists: extras.pricingConfigurations, collections: extras.collections,
    products: records.products.value, orders: records.orders.value, holds: records.orderHolds.value, invoices: records.tradeInvoices.value,
    plans: records.subscriptionPlans.value, subscriptions: records.subscriptions.value, registerSales: commerce.posOrders, registers: retail.registerList,
    imports: records.inventoryImports.value, stock: records.inventory.value,
  }
}
/** The demo company's lists, to compare. When a register was last seen, and what it sold by now, go with the clock. */
const kept = (app: App) => JSON.stringify({
  ...lists(app, DEMO), registers: app.retail.registerList.map(({ id, status }) => [id, status]), registerSales: 0,
  orders: useAccountRecords(DEMO).orders.value.filter(({ pos }) => !pos).map(({ id }) => id),
})

const COUPON = { title: 'Opening week', method: 'Order', mechanism: 'Code', code: 'OPEN10', discountType: 'Percentage', value: 10, salesChannels: ['Birch Supply'], startDate: '2026-12-01', status: 'Active' } as const
const PRICE_LIST = { title: 'Trade', description: '', salesChannel: 'Birch Supply', audienceAttribute: 'Customer Group', audienceOperator: 'Equal', audienceValue: 'Wholesale', startDate: '', startTime: '', endDate: '', endTime: '', adjustment: 'Decrease', percentage: 20, status: 'Active' } as const
const SEO = { title: '', metaDescription: '', urlHandle: '', ogTitle: '', ogDescription: '' }

test('a new account has none of the demo company’s rows, and what it needs to start', async () => {
  memory.clear()
  const app = await load()
  const { id } = await signUp(app)
  for (const [name, rows] of Object.entries(lists(app, id))) assert.equal(rows.length, 0, name)
  assert.deepEqual(app.extras.taxCategories.map(({ name }) => name), ['Standard General Merchandise'])
  assert.deepEqual(app.retail.locationList.map(({ name }) => name), [HOME_WAREHOUSE])
  assert.deepEqual(app.retail.staffList.map(({ role }) => role), ['admin'])
})

test('what is made in the account is kept over a reload, and is in no other account', async () => {
  memory.clear()
  let app = await load()
  await open(app, DEMO)
  const before = kept(app)
  const { id, store } = await signUp(app)

  const { commerce, extras } = app
  const candle = commerce.createProduct({ name: 'Birch Candle', sku: 'BC-1', category: 'Candles', vendor: 'Birch', price: '20.00', inventory: 12, variants: 1, type: 'product', publishStatus: 'Published', channelIds: [store.id] })
  commerce.createPromotion(COUPON)
  commerce.issueGiftCard({ initialValue: 50, email: 'ann@example.com', expiration: 'none', status: 'Active' })
  commerce.createPurchasableGiftCard({ name: 'Gift card', slug: 'gift-card', kind: 'Digital', denominations: [25], status: 'Active', tags: [], collections: [] })
  extras.importCatalog('spring.csv', 3)
  extras.addPricingConfiguration(PRICE_LIST)
  extras.addCollection({ title: 'Gifts', parent: 'Root', description: '', type: 'Manual', status: 'Active', matchMode: 'all', rules: [], productItemIds: ['BC-1'], seo: SEO, imageName: '' })
  extras.addCollection({ title: 'Under 30', parent: 'Root', description: '', type: 'Automated', status: 'Active', matchMode: 'all', rules: [{ field: 'Price', operator: 'Less than', value: '30' }], productItemIds: [], seo: SEO, imageName: '' })

  const line = { id: 1, name: 'Birch Candle', sku: 'BC-1', price: 20, qty: 2, custom: false }
  const DRAFT = { customer: 'Ann Lee', email: 'ann@example.com', phone: '', salesChannel: 'Birch Supply', lineItems: [line], shippingAddress: null, billingAddress: null, shippingMethod: 'Free', discount: { type: 'None', value: 0 }, notes: '' }
  const order = commerce.convertDraftToOrder(commerce.createDraftOrder(DRAFT).id)!
  assert.deepEqual([order.orderNumber, order.fulfilledFromLocation], ['#1001', HOME_WAREHOUSE])
  commerce.addOrderNote(order.id, 'Gift wrap')
  commerce.createDraftOrder(DRAFT)

  const [row] = useAccountRecords(id).inventory.value
  assert.deepEqual([row!.stockByLocation, row!.incoming], [{ [HOME_WAREHOUSE]: 12 }, 0])
  assert.ok(commerce.adjustStock(row!.id, 9, HOME_WAREHOUSE, 'Sam', 'Damaged'))
  const count = commerce.startStocktake([row!], HOME_WAREHOUSE, 'Full location', false, 'Sam')
  await nextTick()
  // The products a hand-picked collection holds list it, so the store's own page for it has them.
  assert.deepEqual(commerce.products.find((p) => p.id === candle.id)!.collections, ['Gifts'])

  // At once in another account: neither in its lists nor lost from this one.
  await open(app, DEMO)
  assert.equal(kept(app), before)
  const demo = useAccountRecords(DEMO)
  assert.deepEqual([demo.stockHistory.value.length, demo.stocktakes.value.length, demo.products.value.some((p) => p.id === candle.id)], [0, 0, false])

  app = await load()
  await open(app, id)
  const made = lists(app, id)
  assert.deepEqual(made.promotions.map(({ code }) => code), ['OPEN10'])
  assert.deepEqual([made.giftCards.length, made.giftCardProducts.length, made.catalog.length, made.products.length], [1, 1, 3, 1])
  assert.deepEqual(made.priceLists.map(({ title, channelId }) => [title, channelId]), [['Trade', store.id]])
  assert.deepEqual(made.collections.map(({ title, salesChannels }) => [title, salesChannels]), [['Under 30', []], ['Gifts', [store.id]]])
  const records = useAccountRecords(id)
  assert.deepEqual(records.stockHistory.value.map(({ before: was, after }) => [was, after]), [[12, 9]])
  assert.deepEqual(records.stocktakes.value.map((take) => take.id), [count])
  assert.deepEqual([records.drafts.value.length, made.orders.map(({ id: number }) => number)], [1, [order.id]])
  assert.ok(app.commerce.getOrderById(order.id)!.timeline.some(({ text }) => text === 'Gift wrap'))

  await open(app, DEMO)
  assert.equal(kept(app), before)
})

test('coupons of the demo company are still kept for its accounts while someone’s own is on screen', async () => {
  memory.clear()
  let app = await load()
  await open(app, DEMO)
  // Sample register sales are timed from now, so two that are close can change places between two loads.
  const orderIds = () => {
    const web = app.commerce.orders.filter(({ pos }) => !pos).map(({ id: number }) => number)
    const register = app.commerce.orders.filter(({ pos }) => pos).map(({ id: number }) => number)
    return { web, register, webFirst: !app.commerce.orders[0]!.pos }
  }
  const ids = orderIds()
  app.commerce.createPromotion({ ...COUPON, code: 'DEMO5' })
  const { id } = await signUp(app)
  assert.deepEqual(app.commerce.promotions, [])
  app.commerce.createPromotion(COUPON)
  await nextTick()

  // Opened first in the signed-up account: the demo company's rows are there on the way back.
  app = await load()
  assert.equal(app.accounts.activeId, id)
  assert.deepEqual(app.commerce.promotions.map(({ code }) => code), ['OPEN10'])
  await open(app, DEMO)
  assert.equal(app.commerce.promotions[0]!.code, 'DEMO5')
  assert.ok(!app.commerce.promotions.some(({ code }) => code === 'OPEN10'))
  assert.ok(app.commerce.posOrders.length > 0)
  assert.ok(app.extras.collections.length > 20 && app.extras.pricingConfigurations.length >= 5)
  // The register's sales are back where they were: after the web orders. (One can have been rung up meanwhile.)
  const back = orderIds()
  assert.deepEqual([back.web, back.webFirst], [ids.web, ids.webFirst])
  assert.ok(ids.register.every((number) => back.register.includes(number)))
})

test('a theme’s collections, plans and price lists are the account’s, and a deleted one stays deleted', async () => {
  memory.clear()
  let app = await load()
  const { id, store } = await signUp(app)
  assert.ok(app.stores.apply(store.id, 'vitaheal'))
  await nextTick()
  const { subscriptionPlans, products } = useAccountRecords(id)
  const { collections, pricingConfigurations } = app.extras
  assert.ok(products.value.length > 0 && collections.length > 0 && subscriptionPlans.value.length > 0 && pricingConfigurations.length > 0)
  assert.ok([...collections.flatMap((c) => c.salesChannels), ...pricingConfigurations.map((p) => p.channelId), ...subscriptionPlans.value.map((p) => p.channelId)].every((channel) => channel === store.id))
  const count = collections.length
  app.extras.deleteCollection(collections[0]!.id)
  await nextTick()

  app = await load()
  assert.equal(app.accounts.activeId, id)
  assert.equal(app.extras.collections.length, count - 1)
  assert.equal(useAccountRecords(id).subscriptionPlans.value.length, subscriptionPlans.value.length)
  await open(app, DEMO)
  assert.ok(!app.extras.collections.some((c) => c.salesChannels.includes(store.id)))
  assert.ok(!useAccountRecords(DEMO).subscriptionPlans.value.some((plan) => plan.channelId === store.id))
})

test('with Retail comes a first store and its register, once', async () => {
  memory.clear()
  const app = await load()
  const { id } = await signUp(app)
  useAccountsStore().followPlans((account) => (account.id === id ? ['commerce', 'retail'] : null), () => false)
  await nextTick()
  assert.deepEqual(app.retail.storeLocations.map(({ name }) => name), ['Main store'])
  assert.deepEqual(app.retail.registerList.map(({ name, locationId }) => [name, locationId]), [['Register 1', app.retail.storeLocations[0]!.id]])
  await open(app, DEMO)
  assert.ok(app.retail.locationList.length > 2)
  await open(app, id)
  assert.equal(app.retail.registerList.length, 1)
})
