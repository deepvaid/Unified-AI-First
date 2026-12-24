// The Profit report as the app runs it: the Pinia store over the demo business's own orders. The
// stores import each other with '@/', so the resolve hook is registered first.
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

const { createPinia, setActivePinia, disposePinia, getActivePinia } = await import('pinia')
const { useAnalyticsStore } = await import('@/stores/useAnalytics')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useProfitStore } = await import('@/stores/useProfit')
const { amountOf } = await import('@/profit/statement')
const { SAMPLE_OPERATING, operatingTotal, profitStorageKey } = await import('@/profit/inputs')
const { BUSINESS, REVENUE_30D, adSpend } = await import('@/business/profile')
const { CATALOGUE } = await import('@/business/catalogue')
const { localDateKey } = await import('@/utils/localDate')

function startApp() {
  const previous = getActivePinia()
  if (previous) disposePinia(previous)
  const nextWindow = new EventTarget()
  setMaxListeners(0, nextWindow)
  Object.assign(globalThis, { window: nextWindow })
  setActivePinia(createPinia())
  return { profit: useProfitStore(), analytics: useAnalyticsStore() }
}

const PROFIT_KEY = profitStorageKey('2000290')

test('the sales behind net revenue are Sales Summary\'s, to the dollar', () => {
  memory.clear()
  const { profit, analytics } = startApp()
  const summary = analytics.salesBySource({ preset: 'Last 30 days' })
  const { detail, revenue } = profit.statementFor(0)
  assert.equal(Math.round(detail.revenue.booked), summary.revenue)
  assert.equal(detail.revenue.orders + detail.revenue.ordersNotKept, summary.orders)
  // Less what was cancelled, refunded or parked, and the tax the stores passed on.
  assert.equal(Math.round(detail.revenue.booked - detail.revenue.notKept - detail.revenue.tax), revenue)
  assert.ok(detail.revenue.notKept > 0 && detail.revenue.tax > 0)
  assert.ok(revenue > REVENUE_30D * 0.85 && revenue < REVENUE_30D, `net revenue ${revenue}`)
})

test('the whole business keeps about a fifth of its revenue before overheads', () => {
  memory.clear()
  const { profit } = startApp()
  const statement = profit.statementFor(0)
  assert.ok(statement.margin > 0.19 && statement.margin < 0.26, `margin ${statement.margin}`)
  assert.ok(statement.detail.cogs.coverage > 0.78 && statement.detail.cogs.coverage < 0.92, `coverage ${statement.detail.cogs.coverage}`)
  assert.equal(amountOf(statement, 'marketing'), -(adSpend('Paid search') + adSpend('Social')))
  assert.ok(Math.abs(amountOf(statement, 'shipping') + statement.detail.shipping.orders * BUSINESS.shippingCostPerOrder) <= 0.5)
  // A first visit has the sample operating costs and tax rate in, so nothing is still needed.
  assert.deepEqual(statement.progress, { total: 8, confirmed: 6, estimated: 2, needed: 0 })
  assert.ok(statement.netIncome! > 0)
  // Seven catalogue products have no cost price; the demo stores' own lines have none either.
  assert.ok(statement.detail.cogs.missing.length >= 7)
})

test('sales channels and locations each add up to the whole business', () => {
  memory.clear()
  const { profit } = startApp()
  for (const window of [0, 1] as const) {
    const all = profit.statementFor(window)
    for (const by of ['channel', 'location'] as const) {
      const groups = profit.groupsFor(window, by)
      for (const key of ['revenue', 'cogs', 'paymentFees', 'marketplaceFees', 'shipping', 'marketing'] as const) {
        const total = groups.reduce((sum, group) => sum + amountOf(group.statement, key), 0)
        assert.ok(Math.abs(total - amountOf(all, key)) <= groups.length, `${window} ${by} ${key}: ${total} vs ${amountOf(all, key)}`)
      }
      assert.ok(Math.abs(groups.reduce((sum, group) => sum + group.statement.contribution, 0) - all.contribution) <= groups.length * 6)
    }
  }
  const channels = profit.groupsFor(0, 'channel').map((group) => group.label)
  for (const channel of ['Online Store', 'POS', 'Amazon', 'eBay', 'Instagram Shop']) assert.ok(channels.includes(channel), channel)
  const locations = profit.groupsFor(0, 'location').map((group) => group.label)
  assert.equal(locations[0], 'Online orders')
  for (const store of ['SoHo Flagship', 'Bondi Junction', 'Chadstone', 'Robson Street', 'Newmarket']) assert.ok(locations.includes(store), store)
})

test('a marketplace keeps less of a sale than the shop\'s own web store', () => {
  memory.clear()
  const { profit } = startApp()
  const margin = Object.fromEntries(profit.groupsFor(0, 'channel').map((group) => [group.label, group.statement.margin]))
  assert.ok(margin['Online Store']! > margin['Amazon']!, `${margin['Online Store']} vs ${margin['Amazon']}`)
  assert.ok(margin['POS']! > margin['Online Store']!) // no shipping, no ads, and clothing carries more margin
})

test('the 30 days before are a statement of their own, a little smaller', () => {
  memory.clear()
  const { profit } = startApp()
  const [now, before] = [profit.statementFor(0), profit.statementFor(1)]
  assert.ok(before.revenue < now.revenue && before.revenue > now.revenue * 0.8, `${before.revenue} vs ${now.revenue}`)
  assert.equal(amountOf(before, 'marketing'), -(adSpend('Paid search', 1) + adSpend('Social', 1)))
})

test('what the merchant gives is kept for the account, and brings net income', () => {
  memory.clear()
  const first = startApp()
  first.profit.fillSample()
  const statement = first.profit.statementFor(0)
  assert.equal(amountOf(statement, 'operating'), -operatingTotal(SAMPLE_OPERATING))
  assert.equal(statement.missing, 0)
  assert.equal(statement.netIncome, statement.contribution + amountOf(statement, 'operating') + amountOf(statement, 'tax'))
  assert.ok(statement.netIncome! > 0)
  assert.ok(memory.has(PROFIT_KEY))

  // A reload: a new app on the same browser.
  const again = startApp()
  assert.deepEqual(again.profit.inputs, first.profit.inputs)
  assert.equal(again.profit.statementFor(0).netIncome, statement.netIncome)

  again.profit.connectAccounting('xero')
  assert.equal(again.profit.statementFor(0).lines.find((line) => line.key === 'operating')!.source, 'From Xero')
  again.profit.disconnectAccounting()
  assert.equal(again.profit.statementFor(0).lines.find((line) => line.key === 'operating')!.source, 'Entered by you')

  again.profit.setShippingCost(12)
  assert.equal(again.profit.statementFor(0).lines.find((line) => line.key === 'shipping')!.provenance, 'entered')
  again.profit.clearCosts()
  assert.equal(again.profit.statementFor(0).netIncome, null)
  // Only what was asked: the tax rate and the shipping cost stay.
  assert.equal(again.profit.inputs.taxRatePct, 25)
  assert.equal(again.profit.inputs.shippingCostPerOrder, 12)
  // A clear is kept: the sample figures do not come back on the next visit.
  assert.ok(memory.has(PROFIT_KEY))
  assert.equal(startApp().profit.statementFor(0).netIncome, null)
})

test('the owner view is the month so far over the same orders, and the same on every start', () => {
  memory.clear()
  const { profit } = startApp()
  const view = profit.ownerView
  assert.deepEqual(view.kpis.map((kpi) => kpi.key), ['revenue', 'grossMargin', 'contribution', 'orders', 'returning'])
  assert.ok(view.alerts.length >= 1 && view.alerts.length <= 3)
  // A first visit has the sample fixed costs in, so break-even shows.
  assert.equal(view.breakEven!.fixedCosts, operatingTotal(SAMPLE_OPERATING))
  assert.ok(view.breakEven!.covered > 0)

  // Categories add up to net revenue: the shop's six, the stores' range and what delivery brought.
  const revenue = Number(view.kpis[0]!.value.replace(/[$,]/g, ''))
  assert.ok(revenue > 0)
  assert.ok(Math.abs(view.categories.reduce((sum, row) => sum + row.revenue, 0) - revenue) <= 1)
  const labels = view.categories.map((row) => row.label)
  for (const label of ['Electric Scooters', 'E-Bikes', 'Helmets', 'Accessories', 'In-store range']) assert.ok(labels.includes(label), label)
  // Scooters and e-bikes keep less of a sale than gear does.
  const margin = Object.fromEntries(view.categories.map((row) => [row.label, row.margin]))
  assert.ok(margin['Electric Scooters']! < margin['Helmets']!)

  // Some products sell faster than the shelf holds; a few orders in a hundred are refunded.
  assert.ok(view.watch.lowStock.count >= 1 && view.watch.lowStock.count < 40)
  assert.ok(view.watch.refunds.rate > 0.01 && view.watch.refunds.rate < 0.06, `refund rate ${view.watch.refunds.rate}`)
  assert.ok(view.watch.adReturn! > 5)

  assert.equal(JSON.stringify(startApp().profit.ownerView), JSON.stringify(view))
  profit.clearCosts()
  assert.equal(profit.ownerView.breakEven, null)
})

test('goals reconcile with reports and edits follow only the active account', async () => {
  memory.clear()
  const { profit } = startApp()
  const { useAccountsStore } = await import('@/stores/useAccounts')
  const accounts = useAccountsStore()
  const account = accounts.activeId
  const annual = profit.progress.revenue.actual
  assert.equal(profit.targets.revenue, 6_000_000)
  const fullYear = profit.totalsFor(0, 365)
  assert.ok(Math.abs(fullYear.revenue - 6_000_000) < 180_000)
  assert.ok(Math.abs(fullYear.contribution - 1_500_000) < 150_000)
  for (const period of ['year', 'quarter', 'month'] as const) {
    profit.goalPeriod = period
    const statement = profit.statementFor('goal')
    const view = profit.viewFor(0, profit.calendar.elapsed)
    assert.equal(amountOf(statement, 'operating'), -Math.round(operatingTotal(SAMPLE_OPERATING) * profit.calendar.operatingMonths))
    for (const split of ['channel', 'location'] as const) {
      const groups = profit.groupsFor('goal', split)
      assert.ok(Math.abs(groups.reduce((total, row) => total + row.statement.revenue, 0) - statement.revenue) <= groups.length)
    }
    for (const key of ['revenue', 'contribution'] as const) {
      assert.equal(profit.progress[key].actual, view.kpis.find(kpi => kpi.key === key)!.amount)
    }
  }
  assert.equal(profit.viewFor(0, 30).left.amount, profit.statementFor(0).contribution)
  assert.equal(profit.viewFor(30, 30).left.amount, profit.statementFor(1).contribution)
  const targets = { revenue: 7_000_000, contribution: 1_600_000 }
  assert.ok(profit.saveGoals(targets))
  profit.chooseGoalPeriod('month')
  // The dashboard shows the goals for its own dates: the choice stays.
  profit.goalPeriod = 'quarter'
  accounts.activeId = 'another-account'
  assert.equal(profit.targets.revenue, 6_000_000)
  assert.equal(profit.goalPeriod, 'year')
  accounts.activeId = account
  assert.deepEqual(profit.targets, targets)
  // The period chosen is kept with the account, as its targets are.
  assert.equal(profit.goalPeriod, 'month')
  profit.goalPeriod = 'year'
  assert.equal(profit.progress.revenue.actual, annual)
})

test('a new, copied, renamed or deleted product changes nothing the shop has already earned', () => {
  memory.clear()
  const { profit } = startApp()
  const commerce = useCommerceStore()
  const past = () => ({ categories: profit.viewFor(0, 30).categories, contribution: profit.progress.contribution.actual, statement: profit.statementFor(0) })
  const before = structuredClone(past())
  commerce.createProduct({ name: 'Draft', category: 'Helmets', inventory: 0, variants: 1, type: 'product', publishStatus: 'Draft' } as never)
  assert.deepEqual(past(), before)
  commerce.duplicateProduct(1004)
  assert.deepEqual(past(), before)
  const sold = commerce.products.find((p) => p.id === 1005)!
  commerce.updateProductDraft(1005, { ...sold, sku: 'CITY-LITE' } as never)
  assert.deepEqual(past(), before)
  commerce.deleteProduct(1003)
  assert.deepEqual(past(), before)
})

test('money given back comes off profit in full: the goods still cost what they cost', () => {
  memory.clear()
  const { profit } = startApp()
  const commerce = useCommerceStore()
  // A shop product with a cost price, and a demo store's own product, which has none here.
  const buy = (id: number, line: { product: string; sku: string; price: string; productId: number }) => commerce.createCheckoutOrder({
    id, orderNumber: `T-${id}`, customer: { name: 'Iris Vale', email: 'iris@example.com', address: { line1: '9 Elm Street', city: 'Boise', region: 'ID', postalCode: '83702', country: 'United States' } },
    lineItems: [{ ...line, id: 1, qty: 1 }], total: line.price, shipping: '0.00', date: localDateKey(new Date()), salesChannel: 'Online Store', channelType: 'online_store', timeline: [],
    payment: { paymentStatus: 'Paid', paymentMethod: 'Visa ending 4242', provider: 'stripe', paymentId: '' },
  } as never)
  const known = commerce.products.find((p) => p.id === 1005)!
  const cogs = () => amountOf(profit.statementFor(0), 'cogs')!
  const costed = () => profit.statementFor(0).detail.cogs.known
  const start = costed()
  buy(990001, { product: known.name, sku: known.sku!, price: '449.00', productId: known.id })
  const cost = CATALOGUE[5]!.cost!
  assert.ok(Math.abs(costed() - start - cost) < 0.01, `a shop product costs its cost price, ${cost}: ${costed() - start}`)
  buy(990002, { product: 'Merino Crewneck', sku: 'NF-TEST', price: '228.00', productId: 3001 })
  const before = { cogs: cogs(), revenue: profit.statementFor(0).revenue }
  for (const id of [990001, 990002]) assert.equal(commerce.refundOrder(id, '100.00', 'Goodwill').ok, true)
  const after = profit.statementFor(0)
  assert.equal(after.revenue, before.revenue - 200)
  assert.equal(cogs(), before.cogs)
})

test('a full refund keeps the goods’ cost, unless they went back into stock or never left', () => {
  memory.clear()
  const { profit } = startApp()
  const commerce = useCommerceStore()
  const cost = () => profit.statementFor(0).detail.cogs.known
  const find = (test: (order: (typeof commerce.orders)[number]) => boolean) => commerce.orders.find((o) => o.lineItems.every((l) => l.productId === undefined && l.sku !== '') && test(o))!
  const recent = new Set(Array.from({ length: 25 }, (_, back) => localDateKey(new Date(Date.now() - back * 86_400_000))))
  const paid = (o: (typeof commerce.orders)[number]) => o.paymentStatus === 'Paid' && recent.has(o.date.slice(0, 10)) && !o.paymentId
  const refund = (order: (typeof commerce.orders)[number]) => assert.equal(commerce.refundOrder(order.id, Math.abs(parseFloat(order.total)).toFixed(2), 'Changed mind').ok, true)

  const shipped = find((o) => paid(o) && !o.pos && o.fulfillmentStatus === 'Shipped' && o.lineItems.some((l) => l.sku === commerce.products[5]!.sku))
  let before = cost()
  const sent = () => profit.statementFor(0).detail.shipping.orders
  const fees = () => profit.statementFor(0).detail.paymentFees.reduce((sum, group) => sum + group.fee, 0)
  const paidFees = fees()
  const orders = sent()
  refund(shipped)
  assert.ok(Math.abs(cost() - before) < 0.01, 'only the money went back')
  assert.equal(sent(), orders, 'and what sending it cost stays')

  const waiting = find((o) => paid(o) && !o.pos && commerce.isToSend(o) && o.lineItems.some((l) => l.sku === commerce.products[5]!.sku))
  before = cost()
  refund(waiting)
  assert.ok(before - cost() > 100, 'it never left')
  assert.equal(sent(), orders, 'nor was it counted as sent')
  assert.ok(Math.abs(fees() - paidFees) < 0.01, 'the gateway keeps its fee, sent or not')

  const till = () => find((o) => paid(o) && !!o.pos && o.lineItems.length > 0)
  for (const [restockAt, kept] of [['loc-bondi', false], [undefined, true]] as const) {
    const sale = till()
    before = cost()
    assert.equal(commerce.refundPosOrder(sale.id, { units: sale.lineItems.map((l) => l.qty), restockAt }).ok, true)
    assert.equal(before - cost() < 0.01, kept, restockAt ? 'back on the shelf' : 'brought back, not fit to sell')
  }
})

test('what refunded goods cost is the same sum in the statement and by category, and a return on its way still counts', () => {
  memory.clear()
  const { profit } = startApp()
  const commerce = useCommerceStore()
  for (const days of [3, 30]) {
    const view = profit.viewFor(0, days)
    const byCategory = view.categories.reduce((sum, row) => sum + row.grossProfit, 0)
    assert.ok(Math.abs(byCategory - view.grossProfit) <= 1, `${days} days: ${byCategory} and ${view.grossProfit}`)
  }
  const refunded = () => profit.statementFor(0).detail.cogs.refunded
  const waiting = commerce.orders.filter((o) => o.paymentStatus === 'Refunded' && o.fulfillmentStatus === 'Return Requested')
  assert.ok(waiting.length > 0)
  let before = refunded()
  for (const order of waiting) order.refunds = order.refunds!.map((refund) => ({ ...refund, restocked: true }))
  assert.ok(before - refunded() > 100, 'once back in stock, not any more')

  // Three of one thing at the register, one brought back and put on the shelf.
  const cost = () => profit.statementFor(0).detail.cogs.known
  const tee = commerce.posOrders.flatMap((o) => o.lineItems).find((l) => l.sku)!
  const sale = commerce.addPosOrder({ locationId: 'loc-bondi', registerId: 'reg-bondi-1', staffId: 'assoc-1', total: 3 * Number(tee.price), tender: 'cash', itemCount: 3, lines: [{ sku: tee.sku, name: tee.product, qty: 3, price: Number(tee.price) }] })
  before = cost()
  assert.equal(commerce.refundPosOrder(sale.id, { amount: Number(tee.price), units: [1], restockAt: 'loc-bondi' }).ok, true)
  const back = before - cost()
  assert.ok(back > 0)
  assert.equal(commerce.refundPosOrder(sale.id, { amount: Number(tee.price), units: [1] }).ok, true)
  assert.ok(Math.abs(before - back - cost()) < 0.01, 'brought back, not fit to sell: still spent')
})

test('a payment fee is counted once a gateway took the money: cancelling and refunding change nothing, and a transfer has none', () => {
  memory.clear()
  const { profit } = startApp()
  const commerce = useCommerceStore()
  const fees = () => profit.statementFor(0).detail.paymentFees.reduce((sum, group) => sum + group.fee, 0)
  const buy = (id: number, payment: object) => commerce.createCheckoutOrder({
    id, orderNumber: `T-${id}`, customer: { name: 'Iris Vale', email: 'iris@example.com', address: { line1: '9 Elm Street', city: 'Boise', region: 'ID', postalCode: '83702', country: 'United States' } },
    lineItems: [{ id: 1, product: 'Merino Crewneck', sku: 'NF-TEST', price: '100.00', productId: 3001, qty: 1 }], total: '100.00', shipping: '0.00', date: localDateKey(new Date()), salesChannel: 'Online Store', channelType: 'online_store', timeline: [],
    payment: { paymentStatus: 'Paid', paymentId: '', ...payment },
  } as never)
  const start = fees()
  const near = (expected: number, step: string) => assert.ok(Math.abs(fees() - start - expected) < 0.001, `${step}: ${fees() - start}`)
  buy(990011, { paymentMethod: 'Visa ending 4242', provider: 'stripe' })
  near(3.2, 'paid by card')
  assert.equal(commerce.refundOrder(990011, '40.00', 'Goodwill').ok, true)
  near(3.2, 'refunded in part')
  assert.equal(commerce.cancelOrder(990011), true)
  near(3.2, 'cancelled')
  assert.equal(commerce.refundOrder(990011, '60.00', 'Goodwill').ok, true)
  near(3.2, 'refunded in full')
  buy(990012, { paymentMethod: 'Direct bank transfer', provider: 'bank_deposit' })
  near(3.2, 'a bank transfer')
  assert.equal(commerce.refundOrder(990012, '100.00', 'Goodwill').ok, true)
  near(3.2, 'a bank transfer refunded')
})

test('an order costs shipping when something in it is sent: not for a gift card or a service alone, and pay later has its own fee', () => {
  memory.clear()
  const { profit } = startApp()
  const commerce = useCommerceStore()
  const [gift, tune, lock] = [/Gift Card/, /Tune-Up/, /Lock/].map((name) => commerce.products.find((p) => p.publishStatus !== 'Draft' && name.test(p.name))!)
  const buy = (id: number, items: { name: string; sku?: string; id: number }[], method = 'Visa ending 4242') => {
    commerce.createCheckoutOrder({
      id, orderNumber: `T-${id}`, customer: { name: 'Iris Vale', email: 'iris@example.com', address: { line1: '9 Elm Street', city: 'Boise', region: 'ID', postalCode: '83702', country: 'United States' } },
      lineItems: items.map((p, i) => ({ id: i + 1, product: p.name, sku: p.sku, price: '50.00', productId: p.id, qty: 1 })), total: (50 * items.length).toFixed(2), shipping: '0.00', date: localDateKey(new Date()), salesChannel: 'Online Store', channelType: 'online_store', timeline: [],
      payment: { paymentStatus: 'Paid', paymentId: '', paymentMethod: method, provider: 'stripe' },
    } as never)
    commerce.markOrderFulfilled(id)
    assert.match(commerce.shownFulfillmentOf(commerce.getOrderById(id)!).status, /Shipped|Fulfilled|Delivered/)
  }
  const sent = () => profit.statementFor(0).detail.shipping.orders
  const start = sent()
  buy(990021, [gift!])
  buy(990022, [gift!, tune!])
  assert.equal(sent(), start)
  // A variant or a copy of the gift card, and one sold before its product was deleted.
  buy(990024, [{ ...gift!, sku: `${gift!.sku}-100` }])
  buy(990025, [commerce.duplicateProduct(gift!.id)!])
  commerce.deleteProduct(gift!.id)
  assert.equal(sent(), start)
  buy(990023, [tune!, lock!], 'Klarna')
  assert.equal(sent(), start + 1)
  const klarna = profit.statementFor(0).detail.paymentFees.find((group) => group.label === 'Klarna')!
  assert.deepEqual([klarna.payments, klarna.charged, klarna.rate], [1, 100, '5.99% + 30¢'])
  assert.ok(Math.abs(klarna.fee - 6.29) < 1e-9)
})
