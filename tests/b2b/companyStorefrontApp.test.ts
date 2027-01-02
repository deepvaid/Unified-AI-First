// What a company sees on a store, as the app runs it: its tax, prices without GST, the products kept for it, and one
// login that buys for two companies. Beside tradeStorefrontApp.test.ts, which has the rest of business accounts: every
// tab a test opens is a whole app in memory, so one file with all of them runs out of it.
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

/** What the browser keeps for every tab, and what one tab keeps for itself. */
const browser = new Map<string, string>()
const tab = new Map<string, string>()
const localStorage = memoryStorage(browser)
const window = Object.assign(new EventTarget(), { localStorage, setInterval: () => 0 })
setMaxListeners(0, window)
Object.assign(globalThis, { localStorage, sessionStorage: memoryStorage(tab), window })

const { createPinia, setActivePinia } = await import('pinia')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useMaropayStore } = await import('@/stores/useMaropay')
const { useStorefrontCartStore } = await import('@/stores/useStorefrontCart')
const { useStorefrontShopperStore } = await import('@/stores/useStorefrontShopper')
const { useTradeAccountsStore } = await import('@/stores/useTradeAccounts')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { storefrontProducts } = await import('@/views/Storefront/storefrontCatalog')
const { buyFor, companiesHere, storefrontTrade, tradeBuyerOn } = await import('@/views/Storefront/storefrontTrade')
const { retailPriceOf } = await import('@/b2b/pricing')
const { money } = await import('@/maropay/money')

const { usePlgStore } = await import('@/stores/usePlg')
const { tradeDiscountOn } = await import('@/views/Storefront/storefrontTrade')
const { lineKey } = await import('@/storefront/cart')
const { stockProblems } = await import('@/storefront/cart')
const { isCompanyDraft } = await import('@/b2b/staffOrder')
const { VITAHEAL_TRADE_BUYER_EMAIL } = await import('@/storefront/vitahealDemo')
const { useProductExtrasStore } = await import('@/stores/useProductExtras')
const VH = 'vitaheal-demo'

/** A tab opening in the browser as it is now: `sameTab` keeps the tab's own storage (a reload), else it is a new tab. */
function openTab(sameTab = false) {
  if (!sameTab) tab.clear()
  setActivePinia(createPinia())
  return { commerce: useCommerceStore(), maropay: useMaropayStore(), cart: useStorefrontCartStore(), shopper: useStorefrontShopperStore(), trade: useTradeAccountsStore(), extras: useProductExtrasStore() }
}
const SAMPLE_SHOPPER = 'ava.brown@example.com'
const sold = (app: Tab) => storefrontProducts(app.commerce.products, VH)
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))


test('a store’s tax: added for a guest and for a company whose certificate nobody checked; none once staff accept it, for its shops too, and an order keeps its own', async () => {
  const TQ = 'torqline-demo'
  browser.clear()
  let now = openTab()
  await settle()
  const goods = money(48740, 'USD')
  const taxFor = (email: string) => {
    if (email) now.shopper.signIn(TQ, email); else now.shopper.signOut(TQ)
    const shown = storefrontTrade(() => TQ)
    return [shown.taxOn(goods)?.amount, shown.taxChecking.value]
  }
  assert.deepEqual(taxFor(''), ['36.56', false])
  assert.deepEqual(taxFor('nina.kowalski@example.com'), ['0.00', false])
  assert.deepEqual(taxFor('luis.salgado@example.com'), ['0.00', false], 'a shop has its business’s decision')
  assert.equal(storefrontTrade(() => VH).taxOn(goods), undefined, 'a store that charges none')

  assert.equal(now.trade.approve('ta-4001', { group: 'Wholesale' }), true)
  const vargas = now.trade.companyById('co-ta-4001')!
  assert.deepEqual(taxFor('elena.vargas@example.com'), ['36.56', true])
  const [certificate] = now.trade.certificatesOf(vargas)
  now.trade.decideTax(vargas, { exempt: false, certificate: certificate!, reason: 'resale', number: '' })
  assert.deepEqual(taxFor('elena.vargas@example.com'), ['36.56', false], 'looked at, and not accepted')
  now.trade.decideTax(vargas, { exempt: true, certificate: certificate!, reason: 'resale', number: 'AZ-1' })
  await settle()
  now = openTab()
  await settle()
  assert.deepEqual(taxFor('elena.vargas@example.com'), ['0.00', false], 'kept in the browser')

  // The order is rebuilt from the checkout on every load: its tax is not worked out again.
  const shop = now.trade.companies.find(({ name }) => name === 'Northside Westerville')!
  const admin = now.trade.adminFor(shop)!
  const placed = await now.maropay.placeOnAccount({
    channelId: TQ, methodId: 'on_account', flow: 'manual', amount: money(12685, 'USD'), trade: true, companyId: shop.id, placedBy: 'Dana Reyes', customer: { name: admin.name, email: admin.email },
    lineItems: [{ product: 'Oil filter', sku: 'TQ-FLT-2105', qty: 20, price: '5.90', productId: 5 }], tax: { label: 'Sales tax', ratePct: 7.5, amount: '8.85' },
  })
  assert.ok(placed.ok)
  await settle()
  for (const one of [now, openTab()]) {
    const order = one.commerce.getOrderById(placed.value.createdOrder!.id)!
    assert.deepEqual([order.subtotal, order.tax?.amount, order.total], ['118.00', '8.85', '126.85'])
  }
  browser.clear()
})

test('a store whose prices have GST in them: its business buyer sees them without it, the cart follows, checkout adds it, and a restore puts the store’s own tax back', async () => {
  const TQ = 'torqline-demo', PADS = 4001
  browser.clear()
  let now = openTab()
  await settle()
  const pads = () => storefrontProducts(now.commerce.products, TQ).find(({ id }) => id === PADS)!
  const view = () => storefrontTrade(() => TQ)
  useSalesChannelsStore().setTax(TQ, { label: 'GST', ratePct: 10, included: true })
  await settle()
  now = openTab()
  await settle()
  assert.equal(useSalesChannelsStore().channels.find(({ id }) => id === TQ)!.webStore!.tax!.label, 'GST', 'kept in the browser')

  assert.deepEqual([pads().price, view().exTax.value, view().taxOn(money(6499, 'USD'))], ['64.99', '', { label: 'GST', ratePct: 10, amount: '5.91', included: true }], 'a guest')
  now.cart.add(TQ, pads(), 2)
  const before = view().pricedBy.value
  now.shopper.signIn(TQ, 'nina.kowalski@example.com')
  assert.deepEqual([pads().price, retailPriceOf(pads()), view().exTax.value], ['44.31', '59.08', 'ex GST'], 'a resale certificate for sales tax does not free her from GST')
  assert.notEqual(view().pricedBy.value, before)
  now.cart.followTradeDiscount(TQ, view().pricedBy.value, storefrontProducts(now.commerce.products, TQ))
  assert.equal(now.cart.subtotal(TQ, 'USD').amount, 8862)
  assert.deepEqual(view().taxOn(money(8862, 'USD')), { label: 'GST', ratePct: 10, amount: '8.86' })
  assert.equal(view().exTaxNote(money(4431, 'USD'), ({ amount }) => `$${amount / 100}`), 'ex GST · $48.74 with GST')
  assert.equal(view().taxChecking.value, false)

  now.trade.saveSettings(TQ, { ...now.trade.settingsFor(TQ), withoutTax: false })
  assert.deepEqual([pads().price, view().exTax.value, view().taxOn(money(4874, 'USD'))!.included], ['48.74', '', true], 'the store shows them with it')

  useSalesChannelsStore().restoreDemoHistory(TQ)
  await settle()
  assert.deepEqual(useSalesChannelsStore().channels.find(({ id }) => id === TQ)!.webStore!.tax, { label: 'Sales tax', ratePct: 7.5 })
  browser.clear()
})

test('one login buys for two companies: each has its own prices, tax, credit and cart, and an order is the company’s it was placed for', async () => {
  const TQ = 'torqline-demo', AVERY = 'avery.keene@example.com'
  browser.clear()
  let now = openTab()
  await settle()
  now.shopper.signIn(TQ, AVERY)
  const pads = () => storefrontProducts(now.commerce.products, TQ).find(({ id }) => id === 4001)!
  const here = () => tradeBuyerOn(TQ)!
  const [northside, own] = ['Northside Tire & Brake', 'Clintonville Auto Care'].map((name) => companiesHere(TQ).find(({ company }) => company.name === name)!)
  assert.deepEqual([companiesHere(TQ).length, northside!.isCompanyAdmin, own!.isCompanyAdmin], [2, false, true], 'a role in each')

  buyFor(TQ, northside!.companyId)
  now.cart.add(TQ, pads(), 10)
  assert.deepEqual([here().company.name, pads().price, storefrontTrade(() => TQ).taxOn(money(48740, 'USD'))?.amount], ['Northside Tire & Brake', '48.74', '0.00'])
  buyFor(TQ, own!.companyId)
  assert.deepEqual([here().company.name, pads().price, storefrontTrade(() => TQ).taxOn(money(48740, 'USD'))?.amount, now.cart.count(TQ), now.cart.waitingCount(TQ, northside!.companyId)], ['Clintonville Auto Care', '64.99', '36.56', 0, 10])
  buyFor(TQ, 'somebody-else')
  assert.equal(here().companyId, own!.companyId)

  // A reload keeps the company and both carts; the next sign-in on another tab starts with the last one.
  await settle()
  now = openTab(true)
  await settle()
  assert.deepEqual([here().companyId, now.cart.waitingCount(TQ, northside!.companyId)], [own!.companyId, 10])
  buyFor(TQ, northside!.companyId)
  assert.deepEqual([now.cart.count(TQ), now.cart.linesFor(TQ)[0]!.price], [10, '48.74'])
  await settle()
  now = openTab()
  now.shopper.signIn(TQ, AVERY)
  assert.equal(here().companyId, northside!.companyId)

  const order = { channelId: TQ, methodId: 'on_account', flow: 'manual' as const, amount: money(48740, 'USD'), trade: true as const, customer: { name: 'Avery Keene', email: AVERY }, lineItems: [{ product: 'Pads', sku: 'TQ-BRK-4471', qty: 10, price: '48.74', productId: 4001 }] }
  const placed = await now.maropay.placeOnAccount({ ...order, companyId: northside!.companyId })
  assert.ok(placed.ok)
  await settle()
  assert.equal(now.commerce.getOrderById(placed.value.createdOrder!.id)?.companyId, northside!.companyId)
  assert.equal((await now.maropay.placeOnAccount({ ...order, companyId: own!.companyId })).ok, false, 'this company has no account to pay on')
  browser.clear()
})

test('products kept for dealers: gone from the store for everybody else, back for them, and kept after a reload', async () => {
  const TQ = 'torqline-demo'
  browser.clear()
  let now = openTab()
  await settle()
  const seen = () => storefrontProducts(now.commerce.products, TQ).filter(({ id }) => [4003, 4004].includes(id)).length
  const [draft] = now.trade.accessFor(TQ)
  assert.deepEqual([draft!.status, seen()], ['Draft', 2], 'the sample rule hides nothing yet')
  now.trade.saveAccess(TQ, { ...draft!, status: 'Active' })
  assert.equal(seen(), 0)
  now.shopper.signIn(TQ, 'nina.kowalski@example.com')
  assert.deepEqual([seen(), storefrontProducts(now.commerce.products, TQ).find(({ id }) => id === 4003)!.retailPrice !== undefined], [2, true], 'at the dealer’s price')
  await settle()
  now = openTab()
  await settle()
  assert.deepEqual([seen(), now.trade.accessFor(TQ).length], [0, 1])
  now.trade.deleteAccess(TQ, draft!.id)
  assert.equal(seen(), 2)
  browser.clear()
})

test('prices by quantity follow the cart: a step, packs, a quantity that is refused, and a guest when the list is for everyone', async () => {
  browser.clear()
  const admin = openTab()
  const product = sold(admin).find((p) => !p.detail?.options.length && p.purchaseOption !== 'subscription')!
  const { id: _id, productCount: _count, channelId: _channel, ...input } = admin.extras.pricingConfigurations.find((p) => p.channelId === VH)!
  const items = [{ productId: product.id, steps: [{ from: 12, price: '9.00' }], min: 6, pack: 6 }]
  const everyone = admin.extras.addPricingConfiguration({ ...input, title: 'By the box', audienceValue: '', percentage: 0, items })
  await settle()

  const store = openTab()
  const one = () => sold(store).find((p) => p.id === product.id)!
  const line = () => store.cart.linesFor(VH)[0]!
  const problem = () => stockProblems(store.cart.linesFor(VH), sold(store))[0]
  assert.ok(one().terms && sold(store).filter((p) => 'terms' in p).length === 1, 'the other products are as they were')
  store.cart.add(VH, one())
  assert.deepEqual([line().qty, line().price, problem()], [6, product.price, ''], 'no quantity asked for is the smallest order')
  store.cart.add(VH, one(), 6)
  assert.deepEqual([line().qty, line().price], [12, '9.00'], 'the line costs what all of it comes to')
  store.cart.setQty(VH, lineKey(line()), 13, one())
  assert.deepEqual([line().qty, problem()], [13, 'Sold in packs of 6: order 12 or 18.'], 'a wrong quantity is said, never changed')
  store.cart.setQty(VH, lineKey(line()), 6, one())
  assert.equal(line().price, product.price, 'fewer again cost more again')

  // The merchant ends the list: the line goes back to the store's own price and any quantity.
  store.cart.setQty(VH, lineKey(line()), 12, one())
  const trade = storefrontTrade(() => VH)
  store.cart.followTradeDiscount(VH, trade.pricedBy.value, sold(store))
  store.extras.updatePricingConfiguration(everyone.id, { ...input, title: 'By the box', audienceValue: '', percentage: 0, items, status: 'Draft' })
  store.cart.followTradeDiscount(VH, trade.pricedBy.value, sold(store))
  assert.deepEqual([line().price, problem()], [product.price, ''])
  browser.clear()
})

test('a customer a price list names sees their own price, after a reload too, and not on a plan without it', async () => {
  browser.clear()
  const admin = openTab()
  const usual = sold(admin)
  const wholesale = admin.extras.pricingConfigurations.find((p) => p.channelId === VH)!
  const { id: _id, productCount: _count, channelId: _channel, ...input } = wholesale
  const customers = [{ id: 1, name: 'Ava Brown', email: SAMPLE_SHOPPER }]
  admin.extras.addPricingConfiguration({ ...input, title: 'Ava’s contract', audienceValue: '', customers, percentage: 20 })
  await settle()

  const store = openTab()
  assert.ok(sold(store).every((p) => p.priceName === undefined && retailPriceOf(p) === null), 'a guest sees the usual prices')
  store.shopper.signIn(VH, SAMPLE_SHOPPER)
  const own = sold(store)[0]!
  assert.deepEqual([own.priceName, retailPriceOf(own), Number(own.price)], ['Your price', usual[0]!.price, Math.round(Number(usual[0]!.price) * 80) / 100])
  // A business buyer of the store keeps the trade price, under its own name.
  store.shopper.signIn(VH, VITAHEAL_TRADE_BUYER_EMAIL)
  assert.deepEqual([tradeDiscountOn(VH), sold(store)[0]!.priceName], [30, undefined])

  // A lower plan: the customer stays on the list and pays the usual price; the group's price goes on.
  usePlgStore().applyDemoPreset('paid-essential')
  assert.equal(tradeDiscountOn(VH), 30)
  store.shopper.signIn(VH, SAMPLE_SHOPPER)
  assert.equal(tradeDiscountOn(VH), 0)
  assert.deepEqual(store.extras.pricingConfigurations.find((p) => p.title === 'Ava’s contract')?.customers, customers)
  browser.clear()
})

test('staff order for a shop in the name of whoever manages the business: on the shop’s credit, and the order keeps who took it and who set a price', async () => {
  browser.clear()
  const app = openTab()
  const channelId = 'torqline-demo'
  const shop = app.trade.companies.find(({ name }) => name === 'Northside Westerville')!
  const admin = app.trade.adminFor(shop)!
  assert.notEqual(admin.companyId, shop.id)
  const before = app.trade.creditFor(shop).available.amount
  const input = {
    channelId, methodId: 'on_account', flow: 'manual' as const, amount: money(11800, 'USD'), trade: true as const, companyId: shop.id, poNumber: 'WES-7',
    customer: { name: admin.name, email: admin.email },
    lineItems: [{ product: 'Oil filter', sku: 'TQ-FLT-2105', qty: 20, price: '5.90', productId: 5, priceSet: { by: 'Dana Reyes', instead: '6.20' } }],
  }
  assert.equal(app.maropay.startCheckout(input).ok, false, 'in the store, a buyer orders for their own company only')
  const placed = await app.maropay.placeOnAccount({ ...input, placedBy: 'Dana Reyes' })
  assert.ok(placed.ok)
  await settle()
  const id = placed.value.createdOrder!.id
  for (const one of [app, openTab()]) {
    const order = one.commerce.getOrderById(id)!
    assert.deepEqual([order.companyId, order.placedBy, order.poNumber, order.customer.name], [shop.id, 'Dana Reyes', 'WES-7', admin.name])
    assert.deepEqual(order.lineItems[0]!.priceSet, { by: 'Dana Reyes', instead: '6.20' })
    assert.equal(order.timeline.some(({ text }) => text === `Dana Reyes placed the order for ${admin.name}`), true)
    assert.equal(one.trade.invoiceFor(channelId, id)?.companyId, shop.id)
    assert.equal(one.trade.creditFor(shop).available.amount, before - 11800)
  }
  browser.clear()
})

test('a company’s draft keeps what its page needs: the products, a price set by hand, the PO number and how it is paid', async () => {
  browser.clear()
  const app = openTab()
  const shop = app.trade.companies.find(({ name }) => name === 'Northside Dublin')!
  const input = {
    customer: 'Luis Salgado', email: 'luis.salgado@example.com', phone: '', salesChannel: 'Torqline Auto Parts (demo)', companyId: shop.id, poNumber: 'DUB-9', payBy: 'on_account' as const,
    lineItems: [{ id: 1, name: 'Oil filter', sku: 'TQ-FLT-2105', price: 5.9, qty: 12, custom: false, productId: 5, priceSet: true as const }],
    shippingAddress: null, billingAddress: null, shippingMethod: 'Free', discount: { type: 'None', value: 0 }, notes: '',
  }
  const { id } = app.commerce.createDraftOrder(input)
  await settle()
  const kept = openTab().commerce.draftOrders.find((draft) => draft.id === id)!
  assert.deepEqual([kept.companyId, kept.poNumber, kept.payBy, kept.total], [shop.id, 'DUB-9', 'on_account', '70.80'])
  assert.deepEqual([kept.lineItems[0]!.productId, kept.lineItems[0]!.priceSet, isCompanyDraft(kept)], [5, true, true])
  assert.equal(isCompanyDraft({ ...kept, discount: { type: 'Percentage' } }), false, 'a discount on all of it stays on the other page')
  // In the name of another buyer it is still the company's.
  app.commerce.updateDraftOrder(id, { ...input, email: 'eden.rowe@example.com' })
  assert.equal(app.commerce.draftOrders.find((draft) => draft.id === id)!.companyId, shop.id)
  browser.clear()
})
