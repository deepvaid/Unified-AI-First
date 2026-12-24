import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reportForSales, revenueSplit, statedAmount, storeReport, type ReportInput, type ReportProduct, type StoreReport } from '../../src/merchandising/reports.ts'

const product = (title: string, price: number, ...tags: string[]): ReportProduct => ({ title, price, category: tags[0] ?? '', tags })
const clothing: ReportInput = {
  seed: 'northfold-demo',
  revenue: 48_200,
  products: [
    product('Breton Stripe Top', 52, 'Tops', 'Women'),
    product('Merino Crewneck Sweater', 128, 'Knitwear', 'Women', 'New in'),
    product('Waxed Field Jacket', 240, 'Outerwear', 'Men'),
    product('Lambswool Cardigan Sweater', 148, 'Knitwear', 'Men'),
    product('Organic Cotton Tee', 38, 'Tops', 'Men', 'Sale'),
  ],
  engines: ['Goes well with'],
  redirected: ['returns', 'return policy'],
}
const sum = (amounts: number[]): number => amounts.reduce((total, amount) => total + amount, 0)

test('a store’s stated revenue is read as a number', () => {
  assert.equal(statedAmount('$48.2K'), 48_200)
  assert.equal(statedAmount('$1.2M'), 1_200_000)
  assert.equal(statedAmount('$9,450'), 9_450)
  assert.equal(statedAmount('none'), 0)
})

test('the rows are the store’s own: its collections, words from its products, its engines', () => {
  const report = storeReport(clothing)!
  const collections = new Set(clothing.products.flatMap((p) => p.tags))
  assert.ok(report.collectionsReport.rows.length > 0)
  for (const row of report.collectionsReport.rows) assert.ok(collections.has(row.collection), row.collection)
  const words = clothing.products.flatMap((p) => [p.title, ...p.tags]).join(' ').toLowerCase()
  assert.ok(report.searchReport.queries.length > 0)
  for (const query of report.searchReport.queries) assert.ok(words.includes(query.term.replace(/s$/, '')), query.term)
  assert.deepEqual(report.recommendationsReport.rows.map((row) => row.engine), ['Goes well with'])
})

test('shoppers search for what a store sells, not for the shelves it arranges', () => {
  const terms = storeReport(clothing)!.searchReport.queries.map((query) => query.term)
  assert.ok(terms.includes('knitwear'))
  assert.ok(terms.includes('sweater'), 'a word two product names share')
  assert.ok(!terms.includes('new in') && !terms.includes('sale'))
})

test('the figures add up: the rows to no more than Merchandise Cloud’s part, and that to less than the store sold', () => {
  const report = storeReport(clothing)!
  const { revenue, mcRevenue, avgOrderValue, productsSold, visits, uniqueVisitors } = report.snapshot
  assert.equal(revenue, 48_200)
  assert.ok(mcRevenue > 0 && mcRevenue < revenue)
  const rows = sum([
    ...report.searchReport.queries.map((row) => row.revenue),
    ...report.collectionsReport.rows.map((row) => row.revenue),
    ...report.recommendationsReport.rows.map((row) => row.revenue),
  ])
  assert.ok(rows <= mcRevenue + 3, `${rows} of ${mcRevenue}`)
  const orders = revenue / avgOrderValue
  assert.ok(productsSold >= Math.floor(orders), 'an order holds at least one product')
  assert.ok(visits > orders && uniqueVisitors < visits)
})

test('each row’s counts follow from its revenue', () => {
  const report = storeReport(clothing)!
  const aov = report.snapshot.avgOrderValue
  for (const query of report.searchReport.queries) {
    assert.ok(Math.abs(query.count * (query.conversion / 100) * aov - query.revenue) <= aov, query.term)
  }
  for (const row of report.recommendationsReport.rows) assert.ok(row.impressions > row.clicks && row.clicks > 0)
})

test('the same store reads the same on every load, and a store that sold twice as much shows more', () => {
  assert.deepEqual(storeReport(clothing), storeReport(clothing))
  const twice = storeReport({ ...clothing, revenue: clothing.revenue * 2 })!
  const once = storeReport(clothing)!
  assert.ok(twice.snapshot.visits > once.snapshot.visits)
  assert.ok(twice.searchReport.queries[0]!.count > once.searchReport.queries[0]!.count)
})

test('a query the store sends to a page is not listed as finding nothing', () => {
  const none = storeReport(clothing)!.searchReport.noResultQueries.map((row) => row.term)
  assert.ok(none.length > 0)
  assert.ok(!none.includes('returns'))
  const all = storeReport({ ...clothing, redirected: [] })!.searchReport.noResultQueries
  assert.ok(all.every((row) => row.count > 0))
})

test('with no engine switched on there are no recommendation rows', () => {
  const report = storeReport({ ...clothing, engines: [] })!
  assert.deepEqual(report.recommendationsReport.rows, [])
  assert.ok(report.searchReport.queries.length > 0)
})

test('a store that has sold nothing, or has nothing priced, has no report', () => {
  assert.equal(storeReport({ ...clothing, revenue: 0 }), null)
  assert.equal(storeReport({ ...clothing, products: [] }), null)
  assert.equal(storeReport({ ...clothing, products: [product('Sample', 0, 'Tops')] }), null)
})

// The scooter shop's and the fashion store's reports are written rows: their sizes against each other
// and their rates. What the store sold decides the amounts.
const written: StoreReport = {
  snapshot: { revenue: 486_200, mcRevenue: 214_900, avgOrderValue: 196.05, productsSold: 6470, visits: 88_400, uniqueVisitors: 61_200 },
  searchReport: {
    queries: [
      { term: 'electric scooter', count: 4210, ctr: 38.2, conversion: 4.6, revenue: 38_000 },
      { term: 'helmet', count: 2980, ctr: 41.5, conversion: 5.1, revenue: 29_800 },
    ],
    noResultQueries: [{ term: 'hoverboard', count: 312 }],
  },
  collectionsReport: { rows: [
    { collection: 'collections/best-sellers', views: 18_400, revenue: 92_300, conversion: 4.2 },
    { collection: 'collections/sale', views: 12_800, revenue: 154_200, conversion: 5.6 },
  ] },
  recommendationsReport: { rows: [{ engine: 'Popular Products', impressions: 64_200, clicks: 5140, revenue: 48_200 }] },
}
const sold = { revenue: 255_461, mcRevenue: 111_139, avgOrderValue: 202.27, productsSold: 2369, visits: 91_996, uniqueVisitors: 63_690 }

test('a written report’s rows add up to 80 to 90% of what Merchandising brought', () => {
  for (const snapshot of [sold, written.snapshot]) {
    const report = reportForSales(written, snapshot)
    assert.deepEqual(report.snapshot, snapshot)
    const rows = sum([...report.searchReport.queries, ...report.collectionsReport.rows, ...report.recommendationsReport.rows].map((row) => row.revenue))
    assert.ok(rows >= snapshot.mcRevenue * 0.8 && rows <= snapshot.mcRevenue * 0.9, `${rows} of ${snapshot.mcRevenue}`)
  }
})

test('a written report agrees with itself: searches and views times conversion times the average order is the row’s revenue', () => {
  const report = reportForSales(written, sold)
  for (const row of report.searchReport.queries) assert.ok(Math.abs(row.count * (row.conversion / 100) * sold.avgOrderValue - row.revenue) <= sold.avgOrderValue, row.term)
  for (const row of report.collectionsReport.rows) assert.ok(Math.abs(row.views * (row.conversion / 100) * sold.avgOrderValue - row.revenue) <= sold.avgOrderValue, row.collection)
  const [engine] = report.recommendationsReport.rows
  assert.ok(Math.abs(engine!.clicks / engine!.impressions - 5140 / 64_200) < 0.001, 'its click-through rate stays')
})

test('a store that sold nothing in the period has empty written rows, not a division by nothing', () => {
  const report = reportForSales(written, { ...sold, revenue: 0, mcRevenue: 0, avgOrderValue: 0 })
  assert.deepEqual([report.searchReport.queries, report.collectionsReport.rows, report.recommendationsReport.rows], [[], [], []])
})

test('the parts of a store’s sales add up to what it sold', () => {
  for (const snapshot of [sold, written.snapshot]) {
    const split = revenueSplit(reportForSales(written, snapshot))
    assert.equal(sum(Object.values(split)), snapshot.revenue)
    assert.equal(split.search + split.collections + split.recommendations + split.other, snapshot.mcRevenue)
    assert.ok(Object.values(split).every((part) => part >= 0))
  }
})
