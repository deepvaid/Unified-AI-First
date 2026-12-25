// The reports of an account someone signed up for: empty at first, then worked out from its own records.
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
const { useAnalyticsStore } = await import('@/stores/useAnalytics')
const { skuFactsOf, useCommerceStore } = await import('@/stores/useCommerce')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { usePlgStore } = await import('@/stores/usePlg')
const { useProfitStore } = await import('@/stores/useProfit')
const { useRefundsStore } = await import('@/stores/useRefunds')
const { DEFAULT_GOALS } = await import('@/profit/goals')
const { SAMPLE_OPERATING, SAMPLE_TAX_RATE, emptyInputs } = await import('@/profit/inputs')
const { amountOf } = await import('@/profit/statement')
const { localDateKey } = await import('@/utils/localDate')

const DEMO = '2000290'
const LAST_30 = { preset: 'Last 30 days' } as const
/** The app as a page load leaves it: what the browser kept is still there. */
function load() {
  createApp({}).use(createPinia())
  return { accounts: useAccountsStore(), analytics: useAnalyticsStore(), commerce: useCommerceStore(), profit: useProfitStore(), refunds: useRefundsStore() }
}
type App = ReturnType<typeof load>
const signUp = () => usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName: 'Birch Supply', ownerName: null })

/** Every list and figure the reports are drawn from, small enough to compare. */
const figures = ({ analytics, profit, refunds }: App) => JSON.stringify([
  analytics.salesBySource(LAST_30), analytics.chartData, analytics.rfmAnalyzed, analytics.rfmSegments, analytics.customReports, analytics.abReports, analytics.recurringReports,
  analytics.websiteReports, analytics.testCampaignReports, analytics.transactionalReports,
  profit.inputs, profit.targets, profit.statementFor(0), refunds.report(LAST_30, null).totals, refunds.places,
])

/** A web order placed today for two of a product the account made, $10 of it given back. */
function sell({ commerce }: App, accountId: string, costPrice = '') {
  const variant = { id: 1, title: 'Default', sku: 'BM-1', manageInventory: true, allowBackorder: false, costPrice, price: '20.00', stock: {} }
  const product = commerce.createProduct({
    name: 'Birch Mug', sku: 'BM-1', category: 'Kitchen', vendor: '', price: '20.00', inventory: 50, variants: 1, type: 'product', publishStatus: 'Published',
    detail: { variantsList: [variant] } as never,
  })
  const like = commerce.orders.find((order) => order.channelType === 'web_store')!
  commerce.orders.unshift({
    ...like, id: 990001, orderNumber: '#BIRCH-1', date: localDateKey(new Date()), accountId, channelId: null, salesChannel: 'Birch Supply',
    subtotal: '40.00', shipping: '5.00', total: '45.00', status: 'Completed', paymentStatus: 'Partially Refunded', paymentMethod: 'Visa •••• 4242',
    refunded: '10.00', refunds: [{ amount: '10.00', at: new Date().toISOString(), reason: 'Changed mind' }],
    customer: { name: 'Ann Oak', email: 'ann@oak.example', avatar: '' },
    lineItems: [{ ...like.lineItems[0]!, product: product.name, sku: 'BM-1', productId: product.id, qty: 2, price: '20.00', discountPct: 0 }],
  })
}

test('a new account has no reports, figures, costs or goals of the demo company', () => {
  memory.clear()
  const app = load()
  app.accounts.switchTo(DEMO)
  const demo = figures(app)
  assert.deepEqual(app.profit.targets, DEFAULT_GOALS)

  app.accounts.switchTo(signUp())
  const { analytics, profit, refunds } = app
  assert.deepEqual(analytics.salesBySource(LAST_30), { channels: [], revenue: 0, orders: 0, prior: null })
  assert.deepEqual([analytics.chartData, analytics.rfmSegments, analytics.customReports, analytics.abReports, analytics.recurringReports, analytics.websiteReports, analytics.testCampaignReports, analytics.transactionalReports], [[], [], [], [], [], [], [], []])
  assert.equal(analytics.erfmReady, false)
  assert.deepEqual(refunds.refunds, [])
  assert.deepEqual(refunds.places, { stores: [], online: [] })
  assert.equal(profit.statementFor(0).revenue, 0)
  assert.equal(profit.hasGoals, false)

  app.accounts.switchTo(DEMO)
  assert.equal(figures(app), demo)
})

test('it starts with no sample costs or tax rate, and keeps its own', async () => {
  memory.clear()
  let app = load()
  const id = signUp()
  app.accounts.switchTo(id)
  await nextTick()
  assert.deepEqual(app.profit.inputs, emptyInputs())
  app.profit.setTaxRate(20)
  assert.equal(app.profit.saveGoals({ revenue: 12_000, contribution: 3_000 }), true)
  assert.equal(app.profit.hasGoals, true)

  app = load()
  app.accounts.switchTo(id)
  await nextTick()
  assert.deepEqual([app.profit.inputs.operating, app.profit.inputs.taxRatePct, app.profit.targets.revenue], [null, 20, 12_000])
  app.accounts.switchTo(DEMO)
  await nextTick()
  assert.deepEqual([app.profit.inputs.operating, app.profit.inputs.taxRatePct, app.profit.targets], [SAMPLE_OPERATING, SAMPLE_TAX_RATE, DEFAULT_GOALS])
})

test('its first sale is in every report at once, and in none of the demo company’s', async () => {
  memory.clear()
  const app = load()
  app.accounts.switchTo(DEMO)
  const demo = figures(app)
  const id = signUp()
  app.accounts.switchTo(id)
  sell(app, id)
  await nextTick()
  const { analytics, profit, refunds } = app

  const { channels, revenue } = analytics.salesBySource(LAST_30)
  assert.equal(revenue, 45)
  assert.deepEqual(channels.map(({ channel, orders }) => [channel, orders]), [['Direct', 1]])
  assert.deepEqual(analytics.chartData.map(({ revenue, orders }) => [revenue, orders]), [[45, 1]])
  assert.deepEqual(refunds.places, { stores: [], online: ['Birch Supply'] })
  assert.equal(refunds.report(LAST_30, null).totals.amount, 10)

  const statement = profit.statementFor(0)
  assert.equal(statement.revenue, 35)
  assert.ok(!statement.lines.some(({ key }) => key === 'marketing'), 'no ad account is connected')
  assert.equal(profit.ownerView.watch.adReturn, null)
  assert.deepEqual(profit.ownerView.categories.map(({ label }) => label).filter((label) => label !== 'Delivery and adjustments'), ['Kitchen'])
  assert.deepEqual(profit.ownerView.kpis.map(({ change }) => change), [null, null, null, null, null])

  app.accounts.switchTo(DEMO)
  await nextTick()
  assert.equal(figures(app), demo)
})

test('its own cost prices are used, and running costs count from the first sale', async () => {
  memory.clear()
  const app = load()
  const id = signUp()
  app.accounts.switchTo(id)
  sell(app, id, '6.00')
  await nextTick()
  const { cogs } = app.profit.statementFor(0).detail
  assert.deepEqual([cogs.known, cogs.estimated], [12, 0])
  app.profit.saveOperating({ rent: 3_000, wages: 0, ownerPay: 0, software: 0, loanInterest: 0, other: 0 })
  assert.equal(amountOf(app.profit.statementFor(0), 'operating'), -100)
  assert.equal(amountOf(app.profit.statementFor(1), 'operating'), 0)
  assert.ok(amountOf(app.profit.statementFor('goal'), 'operating') >= -200)
})

test('past orders keep their profit once their product is deleted, or goes with its theme', async () => {
  memory.clear()
  let app = load()
  const id = signUp()
  app.accounts.switchTo(id)
  sell(app, id, '6.00')
  await nextTick()
  const sold = () => {
    const { detail, contribution } = app.profit.statementFor(0)
    return [detail.cogs.known, detail.cogs.estimated, contribution, app.profit.ownerView.categories.map(({ label }) => label)]
  }
  const before = sold()
  assert.deepEqual(before.slice(0, 2), [12, 0])
  app.commerce.deleteProduct(app.commerce.products.find(({ sku }) => sku === 'BM-1')!.id)
  await nextTick()
  assert.deepEqual(sold(), before)

  // Kept over a reload, and for this account alone.
  app = load()
  app.accounts.switchTo(DEMO)
  assert.deepEqual(app.commerce.pastSkus, [])
  app.commerce.deleteProduct(1005)
  assert.deepEqual(app.commerce.pastSkus, [])
  app.accounts.switchTo(id)
  assert.deepEqual(app.commerce.pastSkus, [{ sku: 'BM-1', cost: 6, category: 'Kitchen', sent: true }])

  const store = useDemoStores().createTrialStore(id, 'Birch Supply')
  useDemoStores().apply(store.id, 'vitaheal')
  await nextTick()
  const costs = new Map(app.commerce.products.filter((product) => product.channelIds?.includes(store.id)).flatMap(skuFactsOf).map(({ sku, cost }) => [sku, cost]))
  assert.ok([...costs.values()].some(Boolean))
  useDemoStores().apply(store.id, 'northfold')
  for (const [sku, cost] of costs) assert.equal(app.commerce.pastSkus.find((fact) => fact.sku === sku)?.cost, cost)
})

test('a custom report made in it is kept, and is in no other account', async () => {
  memory.clear()
  let app = load()
  const id = signUp()
  app.accounts.switchTo(id)
  app.analytics.customReports.unshift({ id: 1, name: 'Birch weekly', reportType: 'Campaign Based', scheduleMode: 'Once', updatedAt: '2026-12-25T10:00:00' })
  app.accounts.switchTo(DEMO)
  assert.ok(app.analytics.customReports.length > 1 && !app.analytics.customReports.some(({ name }) => name === 'Birch weekly'))

  app = load()
  app.accounts.switchTo(id)
  assert.deepEqual(app.analytics.customReports.map(({ name }) => name), ['Birch weekly'])
})
