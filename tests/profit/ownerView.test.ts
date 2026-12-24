import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adSpendBetween } from '../../src/business/profile.ts'
import { SAMPLE_OPERATING, emptyInputs, operatingTotal } from '../../src/profit/inputs.ts'
import type { ProfitInputs } from '../../src/profit/inputs.ts'
import {
  DELIVERY_ROW,
  IN_STORE_RANGE,
  KPI_RULES,
  breakEvenGauge,
  buildOwnerView,
  businessDaysSince,
  categoryBarList,
  costShareBarList,
  ownerPeriod,
  statusOf,
  watchBreakdown,
} from '../../src/profit/ownerView.ts'
import type { OwnerLine, OwnerSale, StockRow } from '../../src/profit/ownerView.ts'
import { amountOf, buildStatement } from '../../src/profit/statement.ts'

/** Wednesday 9 December 2026: nine days into a 31-day month. */
const TODAY = new Date(2026, 11, 9)

let nextId = 1
const line = (revenue: number, cost: number | null, category: string | null = 'Helmets', sku = 'SKU-HELMET', qty = 1): OwnerLine => ({ label: sku, revenue, cost, category, sku, qty })

/** A kept, shipped web order paid by card, by a first-time buyer, unless told otherwise. */
function sale(daysAgo: number, over: Partial<OwnerSale> = {}): OwnerSale {
  const lines = over.lines ?? [line(100, 60)]
  return {
    id: nextId++,
    channel: 'Online Store',
    kind: 'web',
    location: null,
    booked: lines.reduce((sum, entry) => sum + entry.revenue, 0),
    counts: true,
    tax: 0,
    payment: 'card',
    shipped: true,
    paidSource: null,
    daysAgo,
    returning: false,
    refunded: false,
    awaitingDispatch: false,
    ...over,
    lines,
  }
}

const none = emptyInputs()
const withCosts: ProfitInputs = { ...none, operating: SAMPLE_OPERATING }
const kpi = (view: ReturnType<typeof buildOwnerView>, key: string) => view.kpis.find((entry) => entry.key === key)!

test('the month so far is compared with the same days last month', () => {
  const period = ownerPeriod(TODAY)
  assert.deepEqual([period.days, period.daysInMonth], [9, 31])
  assert.deepEqual(period.current, { from: 0, to: 9 })
  assert.deepEqual(period.compared, { current: { from: 0, to: 9 }, previous: { from: 30, to: 39 } })
  assert.deepEqual([period.label, period.previousLabel, period.previousMonth], ['Dec 1–9', 'Nov 1–9', 'November'])

  const first = ownerPeriod(new Date(2026, 11, 1))
  assert.deepEqual(first.compared, { current: { from: 0, to: 1 }, previous: { from: 30, to: 31 } })
  assert.deepEqual([first.label, first.previousLabel], ['Dec 1', 'Nov 1'])
})

test('only the days both months hold are compared: a shorter month, and where the order history ends', () => {
  // 31 December: November has 30 days, and its first day is 60 days ago, a day past the history.
  const december = ownerPeriod(new Date(2026, 11, 31), 60)
  assert.deepEqual(december.compared, { current: { from: 1, to: 30 }, previous: { from: 31, to: 60 } })
  assert.equal(december.previousLabel, 'Nov 2–30')
  // 31 January: December's first two days are out of reach.
  const january = ownerPeriod(new Date(2027, 0, 31), 60)
  assert.deepEqual(january.compared, { current: { from: 0, to: 29 }, previous: { from: 31, to: 60 } })
  assert.equal(january.previousLabel, 'Dec 3–31')
  // 31 March: February ends on the 28th, so the 29th to the 31st have nothing to be compared with.
  const march = ownerPeriod(new Date(2027, 2, 31))
  assert.deepEqual(march.compared, { current: { from: 3, to: 31 }, previous: { from: 31, to: 59 } })
  assert.deepEqual([march.label, march.previousLabel, march.daysInMonth], ['Mar 1–31', 'Feb 1–28', 31])
})

test('five headline figures, each with its change on last month and how that reads', () => {
  const sales = [
    // This month so far: ten orders of $100, half from repeat buyers.
    ...Array.from({ length: 10 }, (_, i) => sale(i % 9, { returning: i < 5 })),
    // The same days last month: eight, a quarter from repeat buyers.
    ...Array.from({ length: 8 }, (_, i) => sale(30 + (i % 9), { returning: i < 2 })),
  ]
  const view = buildOwnerView(sales, [], none, TODAY)
  assert.deepEqual(view.kpis.map((entry) => entry.key), ['revenue', 'grossMargin', 'contribution', 'orders', 'returning'])

  assert.deepEqual([kpi(view, 'revenue').value, kpi(view, 'revenue').change, kpi(view, 'revenue').status], ['$1,000', '+25.0%', 'Strong'])
  assert.deepEqual([kpi(view, 'grossMargin').value, kpi(view, 'grossMargin').change, kpi(view, 'grossMargin').status], ['40.0%', '+0.0 pts', 'On track'])
  assert.deepEqual([kpi(view, 'orders').value, kpi(view, 'orders').caption, kpi(view, 'orders').change], ['10', 'Average order value $100', '+25.0%'])
  assert.deepEqual([kpi(view, 'returning').value, kpi(view, 'returning').change, kpi(view, 'returning').status], ['50.0%', '+25.0 pts', 'Strong'])

  // Contribution profit is the month-so-far statement's, with nine days of ad spend.
  const month = sales.filter((entry) => entry.daysAgo < 9)
  const statement = buildStatement(month, month, none, { whole: true, adSpend: adSpendBetween(0, 9) })
  assert.equal(kpi(view, 'contribution').value, `$${statement.contribution.toLocaleString('en-US')}`.replace('$-', '-$'))
  assert.equal(view.grossProfit, statement.revenue + amountOf(statement, 'cogs'))

  // As numbers for a KPI card: a rate in percent, an amount as it is.
  assert.deepEqual(view.kpis.map((entry) => [entry.unit, entry.amount]), [['currency', 1000], ['percent', 40], ['currency', statement.contribution], ['count', 10], ['percent', 50]])

  // A figure a day for the last 30 days, today last.
  for (const entry of view.kpis) assert.equal(entry.series.length, 30)
  assert.equal(kpi(view, 'grossMargin').series.at(-1), 40)
  assert.equal(kpi(view, 'orders').series.at(-1), 2) // i = 0 and i = 9 are both today
  assert.equal(kpi(view, 'revenue').series.reduce((sum, amount) => sum + amount, 0), 1000)
})

test('a longer range draws its own days: a point a week, each as its average day', () => {
  // A $100 order on each of the last 90 days.
  const sales = Array.from({ length: 90 }, (_, daysAgo) => sale(daysAgo))
  const current = { from: 0, to: 90 }
  const period = { ...ownerPeriod(TODAY), current, days: 90, daysInMonth: 90, compared: null }
  const view = buildOwnerView(sales, [], emptyInputs(), TODAY, period, 90)

  assert.equal(kpi(view, 'revenue').value, '$9,000')
  // 90 days are twelve full weeks and the six oldest days; the newest week is last.
  const series = kpi(view, 'revenue').series
  assert.equal(series.length, 13)
  assert.ok(series.every((amount) => amount === 100), 'an average day of each week, so the peak is still a day')
  assert.ok(kpi(view, 'orders').series.every((count) => count === 1))
  assert.ok(kpi(view, 'grossMargin').series.every((rate) => rate === 40), 'a rate is the week’s own, not divided')

  // Up to 45 days it stays a point a day.
  assert.equal(kpi(buildOwnerView(sales, [], emptyInputs(), TODAY, { ...period, current: { from: 0, to: 45 }, days: 45 }, 45), 'revenue').series.length, 45)
})

test('with nothing sold on those days last month there is no change to show', () => {
  const view = buildOwnerView([sale(0), sale(3)], [], none, TODAY)
  for (const entry of view.kpis) assert.deepEqual([entry.change, entry.changeBy, entry.status], [null, null, null], entry.key)
  assert.equal(kpi(view, 'revenue').value, '$200')
})

test('a rise past the strong mark is strong, a fall past the watch mark is one to watch', () => {
  const revenue = KPI_RULES.find((rule) => rule.key === 'revenue')!
  assert.deepEqual([10, 9.9, 0, -2, -2.1].map((change) => statusOf(revenue, change)), ['Strong', 'On track', 'On track', 'On track', 'Watch'])
  const margin = KPI_RULES.find((rule) => rule.key === 'grossMargin')!
  assert.deepEqual([1, 0.9, -1, -1.1].map((change) => statusOf(margin, change)), ['Strong', 'On track', 'On track', 'Watch'])
})

test('break-even: what contribution profit has covered of the month\'s fixed costs, and where the month ends at this pace', () => {
  const sales = Array.from({ length: 90 }, (_, i) => sale(i % 9, { lines: [line(1000, 400)] }))
  const view = buildOwnerView(sales, [], withCosts, TODAY)
  const even = view.breakEven!
  const contribution = buildStatement(sales, sales, withCosts, { whole: true, adSpend: adSpendBetween(0, 9) }).contribution
  assert.equal(even.fixedCosts, operatingTotal(SAMPLE_OPERATING))
  assert.equal(even.covered, contribution)
  assert.ok(Math.abs(even.coveredShare - contribution / 67_000) < 1e-9)
  assert.ok(Math.abs(even.monthShare - 9 / 31) < 1e-9)
  assert.equal(even.daysLeft, 22)
  assert.ok(Math.abs(even.projection!.share - (contribution * 31) / 9 / 67_000) < 1e-9)
  assert.equal(even.projection!.left, Math.round((contribution * 31) / 9 - 67_000))

  // As the dashboard's goal gauge: the share covered, the month gone, and the pace.
  const gauge = breakEvenGauge(view)
  assert.equal(gauge.pct, Math.min(100, Math.round(even.coveredShare * 100)))
  assert.deepEqual([gauge.centerValue, gauge.centerCaption], [`${Math.round(even.coveredShare * 100)}%`, 'of $67,000'])
  assert.deepEqual(gauge.footerStats, [
    { label: 'Month gone', value: '29%' },
    { label: 'On pace to finish at', value: `${Math.round(even.projection!.share * 100)}%` },
  ])
})

test('each cost of selling as its own share of net revenue, and what they leave', () => {
  // Web orders by card and one on Amazon: cost of goods, payment fees, marketplace fees, shipping and ads.
  const sales = [
    ...Array.from({ length: 30 }, (_, i) => sale(i % 9, { lines: [line(1000, 400)] })),
    sale(2, { channel: 'Amazon', kind: 'marketplace', lines: [line(1000, 400)] }),
  ]
  const view = buildOwnerView(sales, [], none, TODAY)
  const statement = buildStatement(sales, sales, none, { whole: true, adSpend: adSpendBetween(0, 9) })

  // The statement's own lines, in its order, each a positive amount with its share of revenue.
  assert.deepEqual(view.costs.map((cost) => cost.label), ['Cost of goods', 'Payment fees', 'Marketplace fees', 'Shipping and packaging', 'Marketing'])
  for (const cost of view.costs) {
    assert.equal(cost.amount, -amountOf(statement, cost.key))
    assert.ok(cost.amount > 0, cost.label)
    assert.ok(Math.abs(cost.share - cost.amount / statement.revenue) < 1e-9, cost.label)
  }
  // With what is left they are the whole of net revenue.
  assert.deepEqual(view.left, { amount: statement.contribution, share: statement.margin })
  assert.equal(view.costs.reduce((sum, cost) => sum + cost.amount, 0) + view.left.amount, statement.revenue)
  assert.ok(Math.abs(view.costs.reduce((sum, cost) => sum + cost.share, 0) + view.left.share - 1) < 1e-9)

  // As the dashboard's bar list: a bar as long as the cost's own share, and what is left last.
  const bars = costShareBarList(view)
  assert.deepEqual(bars.rows.map((row) => row.label), [...view.costs.map((cost) => cost.label), 'Left as contribution profit'])
  const goods = view.costs[0]!
  assert.deepEqual([bars.rows[0]!.value, bars.rows[0]!.pct], ['$12,400 · 40.0%', goods.share * 100])
  assert.ok(bars.rows[1]!.pct < bars.rows[0]!.pct)
  assert.equal(bars.rows.at(-1)!.meta, 'Before fixed costs and tax')
  assert.ok(Math.abs(bars.rows.reduce((sum, row) => sum + row.pct, 0) - 100) < 1e-6)
})

test('a month with no marketplace sales has no marketplace row, and a month with nothing sold draws no bars', () => {
  const view = buildOwnerView([sale(1)], [], none, TODAY)
  assert.ok(!view.costs.some((cost) => cost.key === 'marketplaceFees'))

  // Ads were still paid for, so what is left is below zero; there is no revenue to take a share of.
  const empty = costShareBarList(buildOwnerView([], [], none, TODAY))
  assert.ok(empty.rows.every((row) => row.pct === 0 && row.value.endsWith(' · 0.0%')))
})

test('break-even waits for fixed costs, and does not project from the first three days', () => {
  const sales = [sale(0), sale(1), sale(2), sale(3)]
  assert.equal(buildOwnerView(sales, [], none, TODAY).breakEven, null)
  const nothing = { rent: 0, wages: 0, ownerPay: 0, software: 0, loanInterest: 0, other: 0 }
  assert.equal(buildOwnerView(sales, [], { ...none, operating: nothing }, TODAY).breakEven, null)
  const early = buildOwnerView(sales, [], withCosts, new Date(2026, 11, 3))
  assert.equal(early.breakEven!.projection, null)
  assert.equal(breakEvenGauge(early).footerStats![1]!.value, 'Too early')
  assert.ok(buildOwnerView(sales, [], withCosts, new Date(2026, 11, 4)).breakEven!.projection)
  // Without fixed costs the gauge asks for them.
  assert.deepEqual(breakEvenGauge(buildOwnerView(sales, [], none, TODAY)), { kind: 'gauge', pct: 0, centerValue: '—', centerCaption: 'Add fixed costs', footerStats: [] })
})

test('gross profit by category adds up to net revenue and to the statement\'s cost of goods', () => {
  const month = [
    sale(1, { lines: [line(900, 630, 'Electric Scooters', 'SKU-SCOOT')] }),
    sale(2, { lines: [line(200, 100, 'Helmets'), line(100, null, 'Helmets', 'SKU-VISOR')] }), // one line with no cost price
    sale(3, { lines: [line(100, 55, 'Helmets')], booked: 112 }), // $12 of delivery
    sale(4, { kind: 'store', channel: 'POS', location: 'SoHo Flagship', shipped: false, lines: [line(200, 60, null, 'SKU-TEE')], booked: 220, tax: 20 }),
    sale(5, { counts: false, lines: [] }), // refunded: not revenue
  ]
  // Last month the helmets kept more.
  const before = [sale(31, { lines: [line(300, 120, 'Helmets')] }), sale(32, { lines: [line(900, 630, 'Electric Scooters', 'SKU-SCOOT')] })]
  const view = buildOwnerView([...month, ...before], [], none, TODAY)
  const statement = buildStatement(month, month, none, { whole: true, adSpend: adSpendBetween(0, 9) })

  assert.deepEqual(view.categories.map((row) => row.label), ['Electric Scooters', 'Helmets', IN_STORE_RANGE, DELIVERY_ROW])
  assert.equal(Math.round(view.categories.reduce((sum, row) => sum + row.revenue, 0)), statement.revenue)
  const products = view.categories.filter((row) => row.label !== DELIVERY_ROW)
  assert.equal(Math.round(products.reduce((sum, row) => sum + (row.revenue - row.grossProfit), 0)), -amountOf(statement, 'cogs'))
  assert.ok(Math.abs(view.categories.reduce((sum, row) => sum + row.grossProfit, 0) - view.grossProfit) <= 1)
  assert.deepEqual(view.categories.at(-1), { label: DELIVERY_ROW, revenue: 12, grossProfit: 12, margin: 1, marginChange: null })

  const [scooters, helmets, store] = view.categories
  assert.ok(Math.abs(scooters!.margin - 0.3) < 1e-9)
  assert.ok(Math.abs(scooters!.marginChange!) < 1e-9)
  // Helmets: $400 sold, $155 of cost prices and an estimate for the $100 without one.
  assert.ok(helmets!.margin > 0.4 && helmets!.margin < 0.5, `${helmets!.margin}`)
  assert.ok(helmets!.marginChange! < -10)
  // The stores' range did not sell on those days last month.
  assert.equal(store!.marginChange, null)
  assert.ok(Math.abs(store!.margin - 0.7) < 1e-9)

  // As the dashboard's bar list: gross profit and margin on each row, a note where the margin fell.
  const bars = categoryBarList(view)
  assert.deepEqual(bars.rows.map((row) => row.label), view.categories.map((row) => row.label))
  assert.deepEqual([bars.rows[0]!.pct, bars.rows[0]!.value, bars.rows[0]!.meta], [100, '$270 · 30.0%', undefined])
  assert.ok(bars.rows[1]!.value.endsWith('%') && bars.rows[1]!.value.includes(' · 4'), bars.rows[1]!.value)
  assert.ok(bars.rows[1]!.meta!.startsWith('Margin down ') && bars.rows[1]!.meta!.endsWith(' pts on last month'), bars.rows[1]!.meta)
  assert.deepEqual([bars.rows[3]!.value, bars.rows[3]!.meta], ['$12', 'Charged to shoppers; what sending costs is under Shipping'])
})

test('working days since an order: weekends do not count', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 7].map((daysAgo) => businessDaysSince(TODAY, daysAgo)), [0, 1, 2, 3, 3, 3, 5])
})

test('the watch list: stock that runs out, stock that sits, refunds, orders not sent, and what ads bring', () => {
  const stock: StockRow[] = [
    { sku: 'SKU-FAST', label: 'Fast seller', onHand: 5, price: 50, unitCost: 30 }, // 1 a day: 5 days of cover
    { sku: 'SKU-OUT', label: 'Sold out', onHand: 0, price: 50, unitCost: 30 }, // selling with none left
    { sku: 'SKU-DEEP', label: 'Deep stock', onHand: 500, price: 50, unitCost: 20 }, // 1 a day: 500 days
    { sku: 'SKU-STILL', label: 'Not selling', onHand: 100, price: 40, unitCost: null }, // no cost price: estimated
    { sku: 'SKU-GONE', label: 'Not selling, none held', onHand: 0, price: 40, unitCost: 10 },
    { sku: 'SKU-FINE', label: 'A month of cover', onHand: 30, price: 50, unitCost: 30 },
  ]
  const selling = ['SKU-FAST', 'SKU-OUT', 'SKU-DEEP', 'SKU-FINE']
  const sales = [
    // One of each a day for the last 30 days; the cost share of what sold is 60%.
    ...Array.from({ length: 30 }, (_, daysAgo) => sale(daysAgo, { lines: selling.map((sku) => line(50, 30, 'Accessories', sku)) })),
    sale(4, { counts: false, refunded: true, lines: [] }),
    sale(40, { counts: false, refunded: true, lines: [] }),
    sale(41, { counts: false, refunded: true, lines: [] }),
    sale(42),
    // Placed last Friday and on Monday, neither sent: only Friday's has waited more than two working days.
    sale(5, { shipped: false, awaitingDispatch: true }),
    sale(2, { shipped: false, awaitingDispatch: true }),
  ]
  const view = buildOwnerView(sales, stock, none, TODAY)
  assert.deepEqual(view.watch.lowStock, { count: 2, products: ['Sold out', 'Fast seller'] })
  assert.deepEqual(view.watch.slowStock, { count: 2, value: 500 * 20 + Math.round(100 * 40 * 0.6) })
  // 1 of 33 orders refunded in the last 30 days, 2 of 3 in the 30 before.
  assert.ok(Math.abs(view.watch.refunds.rate - 1 / 33) < 1e-9)
  assert.ok(Math.abs(view.watch.refunds.change! - (1 / 33 - 2 / 3) * 100) < 1e-9)
  assert.equal(view.watch.overdue, 1)
  const spend = Object.values(adSpendBetween(0, 9)).reduce((sum, amount) => sum + amount, 0)
  assert.ok(Math.abs(view.watch.adReturn! - Number(kpi(view, 'revenue').value.replace(/[$,]/g, '')) / spend) < 1e-9)

  const rows = watchBreakdown(view).rows
  assert.deepEqual(rows.map((row) => row.label), ['Low on stock', 'Slow stock', 'Refund rate', 'Orders overdue for dispatch', 'Marketing efficiency'])
  assert.deepEqual(rows.map((row) => row.value), ['2 products', '2 products', '3.0%', '1', `${view.watch.adReturn!.toFixed(1)}×`])
  assert.deepEqual(rows.map((row) => row.tone), ['alert', 'default', 'default', 'alert', 'default'])
  assert.match(rows[1]!.meta!, /\$12,400 at cost$/)
  assert.match(rows[2]!.meta!, /^Last 30 days · −\d+\.\d pts on the 30 before$/)
})

test('up to three things to act on: what is slipping, what needs a hand, what is going well', () => {
  const stock: StockRow[] = [{ sku: 'SKU-HELMET', label: 'Halocap Urban Helmet', onHand: 3, price: 100, unitCost: 60 }]
  const sales = [
    // Helmets keep 40% this month, against 60% on the same days last month; more of them sold.
    ...Array.from({ length: 12 }, (_, i) => sale(i % 9)),
    ...Array.from({ length: 10 }, (_, i) => sale(30 + (i % 9), { lines: [line(100, 40)] })),
  ]
  const alerts = buildOwnerView(sales, stock, none, TODAY).alerts
  assert.deepEqual(alerts.map((alert) => alert.tone), ['error', 'warning', 'success'])
  assert.equal(alerts[0]!.title, 'Margin on Helmets fell 20.0 pts on last month.')
  assert.equal(alerts[0]!.body, '40.0% this month so far, against Nov 1–9.')
  assert.deepEqual(alerts[0]!.action, { label: 'See products', target: 'products' })
  assert.equal(alerts[1]!.title, '1 product has under 10 days of stock.')
  assert.equal(alerts[1]!.body, 'Halocap Urban Helmet.')
  assert.equal(alerts[2]!.title, 'Net revenue is up 20.0% on last month.')
})

test('a figure that fell is named when no category did, and orders not sent when stock is fine', () => {
  const sales = [
    ...Array.from({ length: 8 }, (_, i) => sale(i % 9)),
    ...Array.from({ length: 10 }, (_, i) => sale(30 + (i % 9))),
    sale(6, { shipped: false, awaitingDispatch: true }),
  ]
  const alerts = buildOwnerView(sales, [], none, TODAY).alerts
  assert.deepEqual(alerts.map((alert) => alert.tone), ['error', 'warning'])
  assert.equal(alerts[0]!.title, 'Net revenue is down 10.0% on last month.')
  assert.equal(alerts[1]!.title, '1 order has waited more than 2 business days to ship.')
})

test('with nothing to say there is still one line, and never more than three', () => {
  const quiet = buildOwnerView([], [], none, TODAY)
  assert.deepEqual(quiet.alerts.map((alert) => [alert.tone, alert.action]), [['info', null]])
  assert.deepEqual(quiet.categories, [])
  assert.equal(kpi(quiet, 'revenue').value, '$0')
})

test('a category whose only sales were refunded shows what its goods cost, and no fallen margin', () => {
  const view = buildOwnerView([
    sale(1), sale(2),
    sale(31), sale(32),
    sale(33, { lines: [line(2000, 1200, 'E-Bikes', 'SKU-EBIKE')] }),
    sale(3, { counts: false, refunded: true, booked: 2000, lines: [], lost: [{ ...line(0, 1200, 'E-Bikes', 'SKU-EBIKE'), sold: 2000 }] }),
  ], [], none, TODAY)
  const bikes = view.categories.find((row) => row.label === 'E-Bikes')!
  assert.deepEqual([bikes.revenue, bikes.grossProfit, bikes.marginChange], [0, -1200, null])
  assert.ok(view.alerts.every((alert) => !alert.title.includes('E-Bikes')))
  assert.deepEqual(categoryBarList(view).rows.find((row) => row.label === 'E-Bikes'), { label: 'E-Bikes', value: '-$1,200', pct: 0, meta: 'Refunded; the goods did not go back into stock' })
})
