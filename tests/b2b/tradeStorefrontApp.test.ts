// Business accounts as a store's shopper pages run them: who is shown trade prices
// (storefrontProducts, from the email signed in on the tab), who is offered a
// subscription plan, the cart following the buyer's discount, and the order an
// approved buyer places, which carries the Wholesale tag and the PO number in the
// tab that placed it and in a tab that opens later (orders are rebuilt from the
// saved checkout session). Then a store that shows prices to approved trade buyers
// only: who sees them, and Hallonvik's buyer ordering by the case. The stores import
// each other with '@/', so the resolve hook is registered first.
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
// The Maropay store reads `window.localStorage` and keeps a clock; neither needs a real timer here.
const window = Object.assign(new EventTarget(), { localStorage, setInterval: () => 0 })
setMaxListeners(0, window)
Object.assign(globalThis, { localStorage, sessionStorage: memoryStorage(tab), window })

const { createPinia, setActivePinia } = await import('pinia')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useMaropayStore } = await import('@/stores/useMaropay')
const { useProductExtrasStore } = await import('@/stores/useProductExtras')
const { usePlgStore } = await import('@/stores/usePlg')
const { useStorefrontCartStore } = await import('@/stores/useStorefrontCart')
const { useStorefrontShopperStore } = await import('@/stores/useStorefrontShopper')
const { useTradeAccountsStore } = await import('@/stores/useTradeAccounts')
const { storefrontProducts } = await import('@/views/Storefront/storefrontCatalog')
const { buyFor, companiesHere, plansOfferedTo, pricesShownOn, storefrontTrade, tradeBuyerOn, tradeDiscountOn } = await import('@/views/Storefront/storefrontTrade')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { retailPriceOf } = await import('@/b2b/pricing')
const { lineKey, stockProblems } = await import('@/storefront/cart')
const { isCompanyDraft } = await import('@/b2b/staffOrder')
const { minOrderShortfall, quickOrderRows } = await import('@/b2b/ordering')
const { invoiceStatus } = await import('@/b2b/invoices')
const { TRADE_ORDER_TAG } = await import('@/b2b/settings')
const { money } = await import('@/maropay/money')
const { storefrontOffer } = await import('@/maropay/storefront')
const { VITAHEAL_PLANS, VITAHEAL_STARTER_KIT_ID, VITAHEAL_TRADE_BUYER_EMAIL } = await import('@/storefront/vitahealDemo')
const { HALLONVIK_CHANNEL_ID: HV, HALLONVIK_TRADE_BUYER_EMAIL } = await import('@/storefront/hallonvikDemo')
const { linePlan } = await import('@/subscriptions/plans')

const VH = 'vitaheal-demo'
const SAMPLE_SHOPPER = 'ava.brown@example.com'
const SETTINGS_KEY = 'mp.vitaheal-demo.trade-settings.v1'
const APPLICATIONS_KEY = 'mp.vitaheal-demo.trade-applications.v2'
/** An application still in review on Vitaheal. */
const APPLICANT = 'marcus.reed@example.com'

/** A tab opening in the browser as it is now: `sameTab` keeps the tab's own storage (a reload), else it is a new tab. */
function openTab(sameTab = false) {
  if (!sameTab) tab.clear()
  setActivePinia(createPinia())
  return {
    commerce: useCommerceStore(), maropay: useMaropayStore(), extras: useProductExtrasStore(), cart: useStorefrontCartStore(),
    shopper: useStorefrontShopperStore(), trade: useTradeAccountsStore(),
  }
}
type Tab = ReturnType<typeof openTab>

const sold = (app: Tab) => storefrontProducts(app.commerce.products, VH)
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))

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

test('only the approved trade buyer signed in on the tab is shown trade prices; everyone else sees the usual ones', () => {
  browser.clear()
  const app = openTab()
  const usual = sold(app)
  assert.ok(usual.length > 0)
  assert.equal(tradeDiscountOn(VH), 0)
  assert.ok(usual.every((p) => retailPriceOf(p) === null), 'nobody signed in')

  // The checkout's sample shopper is no trade buyer: a test payment signs the tab in as them.
  app.shopper.signIn(VH, SAMPLE_SHOPPER)
  assert.equal(tradeDiscountOn(VH), 0)
  assert.deepEqual(sold(app).map((p) => p.price), usual.map((p) => p.price))

  // An email with an application still in review is not one either.
  app.shopper.signIn(VH, 'marcus.reed@example.com')
  assert.equal(tradeDiscountOn(VH), 0)

  app.shopper.signIn(VH, VITAHEAL_TRADE_BUYER_EMAIL.toUpperCase())
  assert.equal(tradeDiscountOn(VH), 30)
  const trade = sold(app)
  assert.deepEqual(trade.map((p) => p.id), usual.map((p) => p.id), 'the same products, in the same order')
  for (const [i, product] of trade.entries()) {
    const before = usual[i]!
    assert.equal(retailPriceOf(product), before.price, product.name)
    assert.equal(Number(product.price), Math.round(Number(before.price) * 70) / 100, product.name)
    assert.deepEqual(product.detail?.variantsList.map((v) => retailPriceOf(v)), before.detail?.variantsList.map((v) => v.price), product.name)
  }
  // The store's own products are never changed: the admin still reads the usual prices (hidden refills included).
  const own = app.commerce.products.filter((p) => p.channelIds?.includes(VH))
  assert.ok(own.length > usual.length && own.every((p) => retailPriceOf(p) === null))
  // The buyer's prices are for this store only.
  assert.equal(tradeDiscountOn('northfold-demo'), 0)

  // Signing out, the merchant revoking the account, or pausing the price list: usual prices again.
  app.shopper.signOut(VH)
  assert.deepEqual(sold(app).map((p) => p.price), usual.map((p) => p.price))
  app.shopper.signIn(VH, VITAHEAL_TRADE_BUYER_EMAIL)
  assert.equal(tradeDiscountOn(VH), 30)
  const list = app.extras.pricingConfigurations.find((p) => p.channelId === VH)!
  const { id: _, productCount: _count, channelId: _channel, ...input } = list
  app.extras.updatePricingConfiguration(list.id, { ...input, status: 'Draft' })
  assert.equal(tradeDiscountOn(VH), 0)
  app.extras.updatePricingConfiguration(list.id, { ...input, status: 'Active' })
  assert.equal(tradeDiscountOn(VH), 30)
  assert.ok(app.trade.revoke(app.trade.buyerFor(VH, VITAHEAL_TRADE_BUYER_EMAIL)!.id))
  assert.equal(tradeDiscountOn(VH), 0)
  assert.deepEqual(sold(app).map((p) => p.price), usual.map((p) => p.price))
})

test('what the pages read as `trade`: the store’s settings, the buyer, their discount, and bank transfer for the buyer alone', () => {
  browser.clear()
  const app = openTab()
  const trade = storefrontTrade(() => VH)
  assert.equal(trade.settings.value.enabled, true)
  assert.equal(trade.settings.value.minOrder, 250)
  assert.deepEqual([trade.buyer.value, trade.discount.value, trade.bankTransfer.value], [undefined, 0, false])
  app.shopper.signIn(VH, SAMPLE_SHOPPER)
  assert.deepEqual([trade.buyer.value, trade.discount.value, trade.bankTransfer.value], [undefined, 0, false])
  app.shopper.signIn(VH, VITAHEAL_TRADE_BUYER_EMAIL)
  assert.equal(trade.buyer.value?.applicant.email, VITAHEAL_TRADE_BUYER_EMAIL)
  assert.deepEqual([trade.discount.value, trade.bankTransfer.value], [30, true])
  // The store switches bank transfer off: the buyer keeps their prices and loses that way to pay.
  app.trade.saveSettings(VH, { ...app.trade.settingsFor(VH), bankTransfer: false })
  assert.deepEqual([trade.discount.value, trade.bankTransfer.value], [30, false])
  // A store without business accounts: off, and nobody is a buyer there.
  const elsewhere = storefrontTrade(() => 'northfold-demo')
  assert.deepEqual([elsewhere.settings.value.enabled, elsewhere.buyer.value, elsewhere.discount.value, elsewhere.bankTransfer.value], [false, undefined, 0, false])
})

test('an approved trade buyer is offered no subscription plan, so a plan’s discount never stacks on a trade price', () => {
  browser.clear()
  const app = openTab()
  const productId = VITAHEAL_PLANS[0]!.productIds[0]!
  const offered = plansOfferedTo(VH, productId).map((p) => p.id)
  assert.ok(offered.length > 0, 'the product is sold on a plan')
  app.shopper.signIn(VH, SAMPLE_SHOPPER)
  assert.deepEqual(plansOfferedTo(VH, productId).map((p) => p.id), offered)
  app.shopper.signIn(VH, VITAHEAL_TRADE_BUYER_EMAIL)
  assert.deepEqual(plansOfferedTo(VH, productId), [])
  app.shopper.signOut(VH)
  assert.deepEqual(plansOfferedTo(VH, productId).map((p) => p.id), offered)
})

test('the cart follows the buyer’s discount: lines bought once are re-priced when it changes, and only then', async () => {
  browser.clear()
  const app = openTab()
  const follow = () => app.cart.followTradeDiscount(VH, tradeDiscountOn(VH), sold(app))
  const product = sold(app).find((p) => !p.detail?.options.length)!
  const usual = product.price
  const tradePrice = (Math.round(Number(usual) * 70) / 100).toFixed(2)

  // Nobody signed in: a line keeps the price it was added at, even after the store's price moves.
  app.cart.add(VH, product, 2)
  follow()
  assert.equal(app.cart.linesFor(VH)[0]!.price, usual)
  app.cart.carts[VH]![0]!.price = '1.00'
  follow()
  assert.equal(app.cart.linesFor(VH)[0]!.price, '1.00', 'no discount, before or after: nothing is re-priced')
  app.cart.carts[VH]![0]!.price = usual

  // The buyer signs in: the same line, at their price.
  app.shopper.signIn(VH, VITAHEAL_TRADE_BUYER_EMAIL)
  follow()
  assert.deepEqual(app.cart.linesFor(VH).map((l) => [l.productId, l.price, l.qty]), [[product.id, tradePrice, 2]])
  // What they add from now on comes at the trade price already.
  app.cart.add(VH, sold(app).find((p) => p.id === product.id)!, 1)
  assert.deepEqual(app.cart.linesFor(VH).map((l) => [l.price, l.qty]), [[tradePrice, 3]])

  // A reload while the merchant revokes the account: the tab comes back to a shopper without a discount,
  // and the cart, which remembers what its lines were priced at, puts them back at the usual price.
  await settle()
  const reloaded = openTab(true)
  assert.equal(reloaded.shopper.emailFor(VH), VITAHEAL_TRADE_BUYER_EMAIL)
  assert.deepEqual(reloaded.cart.linesFor(VH).map((l) => l.price), [tradePrice])
  assert.ok(reloaded.trade.revoke(reloaded.trade.buyerFor(VH, VITAHEAL_TRADE_BUYER_EMAIL)!.id))
  reloaded.cart.followTradeDiscount(VH, tradeDiscountOn(VH), sold(reloaded))
  assert.deepEqual(reloaded.cart.linesFor(VH).map((l) => [l.price, l.qty]), [[usual, 3]])
})

test('a subscription put in the cart before the buyer signed in is bought once, at their price, and their order is a trade order only', () => {
  browser.clear()
  const app = openTab()
  const plan = VITAHEAL_PLANS[0]!
  const product = sold(app).find((p) => p.id === plan.productIds[0])!
  const usual = product.price
  // Signed out: one bought once, two on the plan at its price per delivery, and the starter kit, sold only on a plan.
  const kit = sold(app).find((p) => p.id === VITAHEAL_STARTER_KIT_ID)!
  assert.equal(kit.purchaseOption, 'subscription')
  app.cart.add(VH, product, 1)
  app.cart.add(VH, product, 2, { plan: linePlan(plan), price: '1.00' })
  app.cart.add(VH, kit, 1, { plan: linePlan(VITAHEAL_PLANS.find((p) => p.productIds.includes(kit.id))!), price: '69.99' })
  assert.deepEqual(app.cart.linesFor(VH).map((l) => [l.plan?.id ?? null, l.qty]).slice(0, 2), [[null, 1], [plan.id, 2]])

  // The buyer signs in: what the layout's two watchers do. The kit can't be bought once, so it is taken out, and the cart page says so.
  app.shopper.signIn(VH, VITAHEAL_TRADE_BUYER_EMAIL)
  assert.deepEqual(plansOfferedTo(VH, product.id), [])
  app.cart.followTradeDiscount(VH, tradeDiscountOn(VH), sold(app))
  app.cart.buyOnce(VH, sold(app))
  assert.deepEqual(app.cart.planOnlyFor(VH), [kit.name])
  assert.deepEqual(app.cart.cutFor(VH), [])
  const tradePrice = sold(app).find((p) => p.id === product.id)!.price
  assert.equal(tradePrice, (Math.round(Number(usual) * 70) / 100).toFixed(2))
  const lines = app.cart.linesFor(VH)
  assert.deepEqual(lines.map((l) => [l.productId, l.price, l.qty]), [[product.id, tradePrice, 3]], 'one line, bought once, at the trade price')
  assert.ok(lines.every((l) => !l.plan))

  const amount = money(Math.round(Number(tradePrice) * 100) * 3, 'USD')
  const lineItems = lines.map((l) => ({ product: l.name, sku: l.sku, qty: l.qty, price: l.price, productId: l.productId, ...(l.plan ? { plan: l.plan } : {}) }))
  const started = app.maropay.startCheckout({
    channelId: VH, methodId: 'card', flow: 'success', amount, customer: { name: 'Hannah Whitfield', email: VITAHEAL_TRADE_BUYER_EMAIL }, lineItems, trade: true,
  })
  assert.ok(started.ok)
  const paid = app.maropay.confirmCheckout(started.value.id)
  assert.ok(paid.ok)
  assert.deepEqual(app.commerce.orders.find((o) => o.id === paid.value.session.order!.id)!.tags, [TRADE_ORDER_TAG])
})

test('an approved buyer’s order: paid by bank transfer, tagged Wholesale with its PO number, in this tab and in one opened later', async () => {
  browser.clear()
  const app = openTab()
  app.shopper.signIn(VH, VITAHEAL_TRADE_BUYER_EMAIL)
  const buyer = app.trade.buyerFor(VH, VITAHEAL_TRADE_BUYER_EMAIL)!
  const product = sold(app).find((p) => !p.detail?.options.length)!
  const amount = money(Math.round(Number(product.price) * 100) * 20, 'USD')
  const lineItems = [{ product: product.name, sku: product.sku, qty: 20, price: product.price, productId: product.id }]
  const customer = { name: 'Hannah Whitfield', email: buyer.applicant.email }

  // Any other shopper: the store's own methods, and no bank transfer.
  assert.equal(storefrontOffer(app.maropay.state, VH, amount).methods.some((m) => m.id === 'bank_deposit'), false)
  const refused = app.maropay.startCheckout({ channelId: VH, methodId: 'bank_deposit', flow: 'manual', amount, customer, lineItems })
  assert.equal(refused.ok, false)

  const offered = storefrontOffer(app.maropay.state, VH, amount, { tradeBankTransfer: true }).methods.find((m) => m.id === 'bank_deposit')
  assert.equal(offered?.label, 'Bank transfer')
  const started = app.maropay.startCheckout({
    channelId: VH, methodId: 'bank_deposit', flow: 'manual', amount, customer, lineItems, tradeBankTransfer: true, trade: true, poNumber: 'PO-48213',
  })
  assert.ok(started.ok)
  const step = app.maropay.confirmCheckout(started.value.id)
  assert.ok(step.ok)
  const orderId = step.value.session.order!.id
  const order = app.commerce.orders.find((o) => o.id === orderId)!
  assert.deepEqual(order.tags, [TRADE_ORDER_TAG])
  assert.equal(order.poNumber, 'PO-48213')
  assert.equal(order.customer.email, VITAHEAL_TRADE_BUYER_EMAIL, 'the buyer’s own order, not the sample shopper’s')
  assert.equal(order.channelId, VH)
  assert.equal(order.companyId, buyer.companyId)
  assert.equal(app.trade.invoiceFor(VH, orderId), undefined)
  assert.equal(order.paymentMethod, 'Bank transfer')
  assert.equal(order.paymentStatus, 'Pending')

  // The merchant opens the order in another tab: it is rebuilt from the saved session, with both.
  await settle()
  const admin = openTab()
  const rebuilt = admin.commerce.orders.find((o) => o.id === orderId)
  assert.ok(rebuilt, 'the order is there after a reload')
  assert.deepEqual(rebuilt.tags, [TRADE_ORDER_TAG])
  assert.equal(rebuilt.poNumber, 'PO-48213')

  // An order without the mark carries neither.
  const plain = admin.maropay.startCheckout({ channelId: VH, methodId: 'card', flow: 'success', amount, customer: { name: 'Ava Brown', email: SAMPLE_SHOPPER }, lineItems })
  assert.ok(plain.ok)
  const paid = admin.maropay.confirmCheckout(plain.value.id)
  assert.ok(paid.ok)
  const usualOrder = admin.commerce.orders.find((o) => o.id === paid.value.session.order!.id)!
  assert.deepEqual(usualOrder.tags, [])
  assert.equal('poNumber' in usualOrder, false)
})

test('every store there is today but the candy wholesaler shows its prices to everyone: nothing changes for them', () => {
  browser.clear()
  const app = openTab()
  const stores = useSalesChannelsStore().channels.filter((c) => c.type === 'web_store' && c.id !== HV)
  assert.ok(stores.length > 5)
  for (const store of stores) {
    assert.equal(app.trade.settingsFor(store.id).access, 'everyone', store.id)
    assert.equal(pricesShownOn(store.id), true, `${store.id}, nobody signed in`)
  }
  // Hallonvik sells to the trade only: its prices are for its approved buyer, signed in.
  assert.equal(app.trade.settingsFor(HV).access, 'approved')
  assert.equal(pricesShownOn(HV), false, 'nobody signed in')
  app.shopper.signIn(HV, HALLONVIK_TRADE_BUYER_EMAIL)
  assert.equal(pricesShownOn(HV), true, 'its approved buyer')
  app.shopper.signOut(HV)
  app.shopper.signIn(VH, SAMPLE_SHOPPER)
  assert.equal(pricesShownOn(VH), true)
  assert.equal(storefrontTrade(() => VH).pricesShown.value, true)
})

test('a store that shows prices to approved trade buyers only shows them to its approved buyer, signed in, and to nobody else', () => {
  browser.clear()
  const app = openTab()
  app.trade.saveSettings(VH, { ...app.trade.settingsFor(VH), access: 'approved' })
  const trade = storefrontTrade(() => VH)
  assert.equal(trade.pricesShown.value, false, 'nobody signed in')
  app.shopper.signIn(VH, SAMPLE_SHOPPER)
  assert.equal(trade.pricesShown.value, false, 'a shopper without a business account')
  app.shopper.signIn(VH, APPLICANT)
  assert.equal(trade.pricesShown.value, false, 'an application still in review')
  app.shopper.signIn(VH, VITAHEAL_TRADE_BUYER_EMAIL)
  assert.equal(trade.pricesShown.value, true, 'the approved buyer')
  // Only on this store: the buyer is not a buyer of another, which keeps showing its prices to everyone.
  assert.equal(pricesShownOn('northfold-demo'), true)
  // Signing out, or the merchant revoking the account, hides them again.
  app.shopper.signOut(VH)
  assert.equal(trade.pricesShown.value, false)
  app.shopper.signIn(VH, VITAHEAL_TRADE_BUYER_EMAIL)
  assert.equal(trade.pricesShown.value, true)
  assert.ok(app.trade.revoke(app.trade.buyerFor(VH, VITAHEAL_TRADE_BUYER_EMAIL)!.id))
  assert.equal(trade.pricesShown.value, false)
  // Back to everyone: the shopper sees prices again, signed in or not.
  app.trade.saveSettings(VH, { ...app.trade.settingsFor(VH), access: 'everyone' })
  assert.equal(trade.pricesShown.value, true)
  app.shopper.signOut(VH)
  assert.equal(trade.pricesShown.value, true)
})

test('an approval made in the admin\'s tab shows the buyer prices in the storefront tab straight away', async () => {
  browser.clear()
  tab.clear()
  const shopTab = createPinia()
  setActivePinia(shopTab)
  const shop = { trade: useTradeAccountsStore(), shopper: useStorefrontShopperStore() }
  shop.trade.saveSettings(VH, { ...shop.trade.settingsFor(VH), access: 'approved' })
  shop.shopper.signIn(VH, APPLICANT)
  const trade = storefrontTrade(() => VH)
  assert.equal(trade.pricesShown.value, false)
  await settle()

  // The admin's tab, on the same browser, reads the store's settings and approves the application.
  setActivePinia(createPinia())
  const admin = useTradeAccountsStore()
  assert.equal(admin.settingsFor(VH).access, 'approved', 'the setting is kept in the browser')
  admin.approve(admin.applicationsFor(VH).find((a) => a.applicant.email === APPLICANT)!.id, { group: 'Wholesale' })
  await settle()

  // The browser tells the storefront tab, whose buyer now sees prices.
  setActivePinia(shopTab)
  window.dispatchEvent(Object.assign(new Event('storage'), { key: APPLICATIONS_KEY, newValue: browser.get(APPLICATIONS_KEY) ?? null }))
  await settle()
  assert.equal(trade.pricesShown.value, true)
})

test('settings this browser saved before the choice existed show prices to everyone, and are not written again on load', async () => {
  browser.clear()
  const app = openTab()
  const { access: _, ...before } = { ...app.trade.settingsFor(VH), minOrder: 400 }
  const saved = JSON.stringify(before)
  browser.clear()
  browser.set(SETTINGS_KEY, saved)
  const reloaded = openTab()
  assert.equal(reloaded.trade.settingsFor(VH).minOrder, 400, 'the saved settings are read')
  assert.equal(reloaded.trade.settingsFor(VH).access, 'everyone')
  assert.equal(pricesShownOn(VH), true)
  await settle()
  assert.equal(browser.get(SETTINGS_KEY), saved)
})

test('Hallonvik’s approved buyer orders by the case: every tub and case in quick order with its pack, the $500 minimum, and bank transfer', async () => {
  browser.clear()
  const app = openTab()
  const trade = storefrontTrade(() => HV)
  // Signed out: no prices, no quick order rows to price, no bank transfer.
  assert.deepEqual([trade.pricesShown.value, trade.buyer.value, trade.bankTransfer.value], [false, undefined, false])
  app.shopper.signIn(HV, HALLONVIK_TRADE_BUYER_EMAIL)
  assert.equal(trade.buyer.value?.applicant.email, HALLONVIK_TRADE_BUYER_EMAIL)
  // The catalogue prices are the trade prices: no discount, so no usual price beside them.
  assert.deepEqual([trade.pricesShown.value, trade.discount.value, trade.bankTransfer.value, trade.settings.value.minOrder], [true, 0, true, 500])

  const rows = quickOrderRows(storefrontProducts(app.commerce.products, HV))
  assert.equal(rows.length, 18, 'nine tubs and nine cases, one row each')
  for (const row of rows) {
    // The pack is in the name, the article number is the SKU, the price is the catalogue's.
    assert.match(row.name, /, ([\d.]+ kg tub|case of \d+ × \d+ g)$/, row.name)
    assert.equal(row.sku, row.product.detail!.specs!.find((s) => s.label === 'Article number')!.value)
    assert.deepEqual([row.price, row.retailPrice, row.variantTitle], [row.product.price, null, ''])
  }
  assert.deepEqual(rows.filter((row) => !row.inStock).map((row) => row.name), ['Sugar-Free Licorice Coins, case of 24 × 80 g'])

  // A mixed order: ten sour raspberry tubs come to $315.00, $185.00 short of the minimum; six cases of fruit gummies take it past.
  const line = (name: string, qty: number) => {
    const row = rows.find((r) => r.name === name)!
    return money(Math.round(Number(row.price) * 100) * qty, 'USD')
  }
  const tubs = line('Sour Raspberry Hearts, 2.5 kg tub', 10)
  assert.deepEqual(minOrderShortfall(tubs, 500), money(18500, 'USD'))
  const mixed = money(tubs.amount + line('Fruit Gummy Mix, case of 20 × 100 g', 6).amount, 'USD')
  assert.equal(mixed.amount, 51300)
  assert.equal(minOrderShortfall(mixed, 500), null)

  // Checkout offers the buyer bank transfer beside the store's own methods, and the order carries the PO number and the Wholesale tag.
  const offer = storefrontOffer(app.maropay.state, HV, mixed, { tradeBankTransfer: trade.bankTransfer.value })
  assert.ok(offer.methods.some((m) => m.id === 'card'), 'cards, as on every store')
  assert.equal(offer.methods.find((m) => m.id === 'bank_deposit')?.label, 'Bank transfer')
  const gummies = rows.find((r) => r.name === 'Fruit Gummy Mix, case of 20 × 100 g')!
  const raspberry = rows.find((r) => r.name === 'Sour Raspberry Hearts, 2.5 kg tub')!
  const lineItems = [
    { product: raspberry.name, sku: raspberry.sku, qty: 10, price: raspberry.price, productId: raspberry.product.id },
    { product: gummies.name, sku: gummies.sku, qty: 6, price: gummies.price, productId: gummies.product.id },
  ]
  const started = app.maropay.startCheckout({
    channelId: HV, methodId: 'bank_deposit', flow: 'manual', amount: mixed, customer: { name: 'Clara Holm', email: HALLONVIK_TRADE_BUYER_EMAIL },
    lineItems, tradeBankTransfer: true, trade: true, poNumber: 'SS-2291',
  })
  assert.ok(started.ok)
  const placed = app.maropay.confirmCheckout(started.value.id)
  assert.ok(placed.ok)
  const order = app.commerce.orders.find((o) => o.id === placed.value.session.order!.id)!
  assert.deepEqual([order.channelId, order.tags, order.poNumber, order.paymentMethod, order.customer.email], [HV, [TRADE_ORDER_TAG], 'SS-2291', 'Bank transfer', HALLONVIK_TRADE_BUYER_EMAIL])

  // Signed out again: prices go, and so does bank transfer.
  app.shopper.signOut(HV)
  assert.deepEqual([trade.pricesShown.value, trade.bankTransfer.value], [false, false])
  assert.equal(storefrontOffer(app.maropay.state, HV, mixed, { tradeBankTransfer: trade.bankTransfer.value }).methods.some((m) => m.id === 'bank_deposit'), false)
  await settle()
})

test('two tabs compete for shop credit, one bill survives reload and one payment restores the credit', async () => {
  browser.clear()
  const app = openTab()
  const channelId = 'torqline-demo'
  const buyer = app.trade.buyerFor(channelId, 'luis.salgado@example.com')!
  const input = {
    channelId, methodId: 'on_account', flow: 'manual' as const, amount: money(500000, 'USD'), trade: true as const,
    customer: { name: buyer.name, email: buyer.email }, companyId: buyer.companyId, poNumber: 'DUB-500',
    lineItems: [{ product: 'Brake pads', sku: 'BP', qty: 100, price: '50.00', productId: 101 }],
  }
  assert.equal(app.maropay.startCheckout({ ...input, amount: money(500001, 'USD') }).ok, false)
  const first = app.maropay.startCheckout(input)
  assert.ok(first.ok)
  app.trade.setTerms(buyer.company, { creditLimit: 5000, paymentTerms: 'net15' })
  assert.equal(app.maropay.confirmCheckout(first.value.id).ok, false)
  await settle()
  const second = openTab()
  const [one, two] = await Promise.all([app.maropay.placeOnAccount(input), second.maropay.placeOnAccount(input)])
  assert.ok(one.ok)
  assert.equal(two.ok, false)
  const { session, payment } = one.value
  const bill = session.invoice!
  assert.equal(bill.number, 'INV-1004')
  assert.equal(bill.terms, 'net15')
  assert.equal(payment!.expectedResolutionAt, null)
  assert.equal(app.commerce.getOrderById(bill.orderId)?.companyId, buyer.companyId)
  const lastLine = (tab: Tab) => tab.commerce.getOrderById(bill.orderId)!.timeline.at(-1)!.text
  assert.equal(lastLine(app), 'Placed on account (Net 15), invoice INV-1004')
  assert.equal(app.maropay.confirmCheckout(session.id).ok, true)
  assert.equal(app.trade.creditFor(buyer.company).available.amount, 0)
  await settle()
  const merchant = openTab()
  const receipt = { method: 'Cheque' as const, date: bill.issued }
  assert.equal(await merchant.maropay.recordInvoicePayment(bill, receipt), true)
  assert.equal(lastLine(merchant), 'Payment of $5,000.00 received by cheque, invoice INV-1004')
  assert.equal(await second.maropay.recordInvoicePayment(bill, receipt), false)
  await settle()
  const fresh = openTab()
  assert.equal(fresh.trade.invoicesFor(buyer.company).length, 2)
  assert.deepEqual(fresh.trade.invoiceFor(channelId, bill.orderId)?.receipt, receipt)
  assert.equal(fresh.trade.creditFor(buyer.company).available.amount, 500000)
  assert.equal(fresh.commerce.getOrderById(bill.orderId)?.paymentStatus, 'Paid')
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

test('cancelling an order on account voids its unpaid invoice and frees the credit; a paid invoice stays paid', async () => {
  browser.clear()
  const app = openTab()
  const channelId = 'torqline-demo'
  const buyer = app.trade.buyerFor(channelId, 'luis.salgado@example.com')!
  const input = {
    channelId, methodId: 'on_account', flow: 'manual' as const, amount: money(38992, 'USD'), trade: true as const,
    customer: { name: buyer.name, email: buyer.email }, companyId: buyer.companyId,
    lineItems: [{ product: 'Brake pads', sku: 'BP', qty: 1, price: '389.92', productId: 101 }],
  }
  const free = () => app.trade.creditFor(buyer.company).available.amount
  const before = free()
  const one = await app.maropay.placeOnAccount(input)
  const two = await app.maropay.placeOnAccount(input)
  assert.ok(one.ok && two.ok)
  const [open, paid] = [one.value.session.invoice!, two.value.session.invoice!]
  assert.equal(free(), before - 77984)
  await settle()

  assert.equal(await app.maropay.recordInvoicePayment(paid, { method: 'Cheque', date: paid.issued }), true)
  assert.equal(app.commerce.cancelOrder(open.orderId), true)
  assert.equal(app.commerce.cancelOrder(paid.orderId), true)
  await settle()
  const today = open.issued
  const check = (tab: Tab) => {
    const read = (orderId: number) => tab.trade.invoiceFor(channelId, orderId)!
    assert.deepEqual([invoiceStatus(read(open.orderId), today), invoiceStatus(read(paid.orderId), today)], ['Voided', 'Paid'])
    assert.equal(tab.trade.creditFor(buyer.company).available.amount, before)
    const orders = [open, paid].map((bill) => tab.commerce.getOrderById(bill.orderId)!)
    assert.deepEqual(orders.map((o) => [o.status, o.paymentStatus]), [['Cancelled', 'Voided'], ['Cancelled', 'Paid']])
    assert.ok(orders[0]!.timeline.some((e) => e.text === `Invoice ${open.number} voided`))
    // After a reload too: placed on account, then paid by cheque. No bank had a part in either.
    assert.deepEqual(orders.map((o) => o.timeline.filter((e) => /account|cheque/.test(e.text)).length), [1, 2])
    assert.ok(orders.every((o) => o.timeline.every((e) => !/Bank deposit|authorisation/.test(e.text))))
  }
  check(app)
  const fresh = openTab()
  check(fresh)
  // No payment is taken on a voided invoice, and the paid one can still be refunded.
  assert.equal(await fresh.maropay.recordInvoicePayment(open, { method: 'Card', date: today }), false)
  assert.equal(fresh.commerce.refundOrder(paid.orderId, '389.92', '').ok, true)
  assert.equal(fresh.commerce.getOrderById(paid.orderId)!.paymentStatus, 'Refunded')
})

test('restore twice drops only this store’s B2B checkouts, even after removal and in a stale tab', async () => {
  browser.clear()
  const app = openTab()
  const channelId = 'torqline-demo'
  const buyer = app.trade.buyerFor(channelId, 'luis.salgado@example.com')!
  const input = {
    channelId, methodId: 'card', flow: 'success' as const, amount: money(50000, 'USD'),
    customer: { name: buyer.name, email: buyer.email },
    lineItems: [{ product: 'Brake pads', sku: 'BP', qty: 10, price: '50.00', productId: 101 }],
  }
  function place(params: Parameters<typeof app.maropay.startCheckout>[0]) {
    const started = app.maropay.startCheckout(params)
    assert.ok(started.ok)
    const confirmed = app.maropay.confirmCheckout(started.value.id)
    assert.ok(confirmed.ok)
    return confirmed.value.session
  }
  const retail = place(input)
  const card = place({ ...input, trade: true })
  const charged = place({ ...input, methodId: 'on_account', flow: 'manual', trade: true })
  const elsewhere = place({ ...input, channelId: VH, customer: { name: 'Hannah', email: VITAHEAL_TRADE_BUYER_EMAIL }, trade: true })
  const stale = app.maropay.startCheckout({ ...input, trade: true })
  assert.ok(stale.ok)
  assert.ok(app.trade.removeUser(buyer))
  await settle()
  const { useDemoStores } = await import('@/stores/useDemoStores')
  const second = openTab()
  const demos = useDemoStores()
  await settle()
  const sequence = second.maropay.state.counters.checkout_order
  for (let n = 0; n < 2; ++n) {
    assert.ok(demos.restore(channelId))
    await settle()
    assert.ok(second.commerce.getOrderById(retail.order!.id))
    assert.ok(second.commerce.getOrderById(elsewhere.order!.id))
    assert.equal(second.commerce.getOrderById(card.order!.id), undefined)
    assert.equal(second.commerce.getOrderById(charged.order!.id), undefined)
    assert.equal(second.trade.invoicesFor(buyer.company).length, 1)
    assert.equal(second.trade.buyerFor(channelId, buyer.email)?.id, buyer.id)
    assert.equal(second.maropay.state.counters.checkout_order, sequence)
  }
  assert.equal(app.maropay.confirmCheckout(stale.value.id).ok, false)
  const reloaded = openTab()
  assert.ok(reloaded.commerce.getOrderById(retail.order!.id))
  assert.ok(reloaded.commerce.getOrderById(elsewhere.order!.id))
  assert.equal(reloaded.commerce.getOrderById(charged.order!.id), undefined)
  assert.equal(reloaded.maropay.state.payments.some(p => p.id === charged.paymentId), false)
})

test('a browser storage failure cannot leave an invoice without an order or release credit early', async () => {
  browser.clear()
  const app = openTab()
  const channelId = 'torqline-demo'
  const buyer = app.trade.buyerFor(channelId, 'luis.salgado@example.com')!
  const input = {
    channelId, methodId: 'on_account', flow: 'manual' as const, amount: money(50000, 'USD'), trade: true as const,
    customer: { name: buyer.name, email: buyer.email }, companyId: buyer.companyId,
    lineItems: [{ product: 'Brake pads', sku: 'BP', qty: 10, price: '50.00', productId: 101 }],
  }
  const save = localStorage.setItem
  const failSave = (key: string, value: string) => {
    if (key.startsWith('mp.maropay.')) throw new Error('Storage full')
    save(key, value)
  }
  try {
    localStorage.setItem = failSave
    assert.equal((await app.maropay.placeOnAccount(input)).ok, false)
    assert.equal(app.trade.creditFor(buyer.company).available.amount, 500000)
    localStorage.setItem = save
    const result = await app.maropay.placeOnAccount(input)
    assert.ok(result.ok)
    const bill = result.value.session.invoice!
    await settle()
    localStorage.setItem = failSave
    assert.equal(await app.maropay.recordInvoicePayment(bill, { date: bill.issued, method: 'Card' }), false)
    assert.equal(app.trade.creditFor(buyer.company).available.amount, 450000)
    assert.equal(app.commerce.getOrderById(bill.orderId)?.paymentStatus, 'Pending')
    assert.equal(app.trade.invoiceFor(channelId, bill.orderId)?.receipt, undefined)
  } finally {
    localStorage.setItem = save
  }
})
