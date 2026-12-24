import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BUSINESS, adSpend, adSpendBetween } from '../../src/business/profile.ts'
import { SAMPLE_OPERATING, SAMPLE_TAX_RATE, emptyInputs, operatingTotal } from '../../src/profit/inputs.ts'
import type { ProfitInputs } from '../../src/profit/inputs.ts'
import { ONLINE_LOCATION, amountOf, buildStatement, shareOf, splitSales } from '../../src/profit/statement.ts'
import type { SaleFact, Statement } from '../../src/profit/statement.ts'

let nextId = 1
/** A kept web order paid by card, unless told otherwise. */
function sale(over: Partial<SaleFact> & { lines: SaleFact['lines'] }): SaleFact {
  const products = over.lines.reduce((sum, line) => sum + line.revenue, 0)
  return {
    id: nextId++,
    channel: 'Online Store',
    kind: 'web',
    location: null,
    booked: products,
    counts: true,
    tax: 0,
    payment: 'card',
    shipped: true,
    paidSource: null,
    ...over,
  }
}

const line = (revenue: number, cost: number | null, label = 'Scooter') => ({ label, revenue, cost })
const whole = { whole: true, adSpend: adSpendBetween(0, 30) }
const part = { whole: false, adSpend: adSpendBetween(0, 30) }
const none = emptyInputs()
const filled: ProfitInputs = { ...none, operating: SAMPLE_OPERATING, taxRatePct: SAMPLE_TAX_RATE }
const spend = adSpend('Paid search') + adSpend('Social')

/** A small business: a web store, a marketplace and two stores. */
function business(): SaleFact[] {
  return [
    sale({ lines: [line(1000, 600)], paidSource: 'Paid search' }),
    sale({ lines: [line(400, 240), line(100, null, 'Lock')], payment: 'paypal' }),
    sale({ lines: [line(300, 180)], shipped: false }),
    sale({ lines: [line(500, 300)], counts: false }), // refunded: on Sales Summary, not kept
    sale({ channel: 'Amazon', kind: 'marketplace', payment: 'marketplace', lines: [line(1000, 600)], paidSource: 'Paid search' }),
    sale({ channel: 'Amazon', kind: 'marketplace', payment: 'marketplace', lines: [line(200, null, 'Helmet')], paidSource: 'Social' }),
    sale({ channel: 'POS', kind: 'store', location: 'SoHo Flagship', lines: [line(200, 60, 'Tee')], booked: 220, tax: 20, shipped: false }),
    sale({ channel: 'POS', kind: 'store', location: 'Bondi Junction', lines: [line(100, 30, 'Cap')], booked: 110, tax: 10, payment: 'none', shipped: false }),
  ]
}

const lineOf = (statement: Statement, key: string) => statement.lines.find((entry) => entry.key === key)!

test('the lines add up to contribution profit, to the dollar', () => {
  const facts = business()
  const statement = buildStatement(facts, facts, none, whole)
  const costs = statement.lines.filter((entry) => entry.key !== 'revenue' && entry.key !== 'operating' && entry.key !== 'tax')
  assert.equal(statement.revenue, 3300)
  assert.equal(statement.contribution, statement.revenue + costs.reduce((sum, entry) => sum + entry.amount!, 0))
  for (const entry of costs) assert.ok(entry.amount! <= 0, `${entry.key} is a cost`)
  assert.ok(Math.abs(statement.margin - statement.contribution / statement.revenue) < 1e-9)
})

test('net revenue is the sales on Sales Summary, less what was not kept and the tax passed on', () => {
  const facts = business()
  const { detail, revenue } = buildStatement(facts, facts, none, whole)
  assert.equal(detail.revenue.booked, 3830) // every order's total, the refunded one and the tax included
  assert.equal(detail.revenue.notKept, 500)
  assert.equal(detail.revenue.tax, 30)
  assert.equal(detail.revenue.net, 3300)
  assert.equal(detail.revenue.booked - detail.revenue.notKept - detail.revenue.tax, revenue)
  assert.deepEqual([detail.revenue.orders, detail.revenue.ordersNotKept], [7, 1])
})

test('cost of goods uses cost prices, and the average cost share where a product has none', () => {
  const facts = business()
  const statement = buildStatement(facts, facts, none, whole)
  // Online lines with a cost: 1000+400+300+1000 for 600+240+180+600, a cost share of 60%.
  assert.equal(statement.detail.cogs.known, 600 + 240 + 180 + 600 + 60 + 30)
  assert.ok(Math.abs(statement.detail.cogs.ratio - 0.6) < 1e-9)
  assert.ok(Math.abs(statement.detail.cogs.estimated - 300 * 0.6) < 1e-9)
  assert.deepEqual(statement.detail.cogs.missing, [{ label: 'Helmet', revenue: 200 }, { label: 'Lock', revenue: 100 }])
  const cogs = lineOf(statement, 'cogs')
  assert.equal(cogs.amount, -(1710 + 180))
  assert.equal(cogs.provenance, 'estimated')
  assert.equal(cogs.source, '91% from cost prices') // 3000 of 3300
  assert.equal(cogs.action, 'refine')
})

test('money given back takes nothing off what the goods cost, with a cost price or without', () => {
  const before = business()
  const after = business()
  // Half of the second order, and a quarter of the third, given back.
  Object.assign(after[1]!, { returned: 250, lines: [{ ...line(200, 240), sold: 400 }, { ...line(50, null, 'Lock'), sold: 100 }] })
  Object.assign(after[2]!, { returned: 75, lines: [{ ...line(225, 180), sold: 300 }] })
  const cogs = (facts: SaleFact[]) => lineOf(buildStatement(facts, facts, none, whole), 'cogs').amount
  assert.equal(cogs(after), cogs(before))
})

test('a sale refunded in full keeps what its goods cost when they are not back in stock', () => {
  const facts = business()
  const before = buildStatement(facts, facts, none, whole)
  // The fourth is refunded: $500 of goods that cost 300, and a Lock with no cost price that sold for 100.
  facts[3]!.lost = [{ ...line(0, 300), sold: 500 }, { ...line(0, null, 'Lock'), sold: 100 }]
  const after = buildStatement(facts, facts, none, whole)
  const share = before.detail.cogs.ratio
  assert.equal(after.revenue, before.revenue)
  assert.equal(after.detail.revenue.orders, before.detail.revenue.orders)
  assert.ok(Math.abs(after.detail.cogs.refunded - (300 + 100 * share)) < 1e-9)
  assert.equal(before.contribution - after.contribution, Math.round(300 + 100 * share))
  assert.equal(before.detail.cogs.refunded, 0)
  const parts = splitSales(facts, 'channel').map((group) => buildStatement(group.facts, facts, none, part).detail.cogs.refunded)
  assert.ok(Math.abs(parts.reduce((sum, amount) => sum + amount, 0) - after.detail.cogs.refunded) < 1e-9)
})

test('with a cost price on everything, cost of goods is from data', () => {
  const facts = [sale({ lines: [line(100, 60)] })]
  const cogs = lineOf(buildStatement(facts, facts, none, whole), 'cogs')
  assert.deepEqual([cogs.provenance, cogs.source, cogs.action, cogs.amount], ['data', 'Cost prices', 'view', -60])
})

test('payment fees follow how each sale was paid; a marketplace charges its selling fee instead', () => {
  const facts = business()
  const statement = buildStatement(facts, facts, none, whole)
  const byLabel = Object.fromEntries(statement.detail.paymentFees.map((group) => [group.label, group]))
  // Cards: 1000, 300 and the 220 rung up in store (tax is charged to the card too).
  assert.equal(byLabel['Cards and wallets']!.payments, 3)
  assert.ok(Math.abs(byLabel['Cards and wallets']!.fee - (1520 * 0.029 + 3 * 0.3)) < 1e-9)
  assert.ok(Math.abs(byLabel['PayPal']!.fee - (500 * 0.0349 + 0.49)) < 1e-9)
  assert.equal(byLabel['Cash, gift cards and transfers']!.fee, 0)
  assert.deepEqual(statement.detail.marketplaceFees, [{ channel: 'Amazon', rate: 0.15, sales: 1200, fee: 180 }])
  assert.equal(lineOf(statement, 'marketplaceFees').amount, -180)
})

test('a payment\'s fee stays when all of it is given back, also a register sale booked as a minus', () => {
  const facts = business()
  const cards = (statement: Statement) => statement.detail.paymentFees.find((group) => group.label === 'Cards and wallets')!
  const before = buildStatement(facts, facts, none, whole)
  facts[3]!.paymentTaken = true // $500 by card
  facts.push(sale({ channel: 'POS', kind: 'store', location: 'SoHo Flagship', lines: [], booked: -220, counts: false, paymentTaken: true, shipped: false }))
  facts.push(sale({ channel: 'Amazon', kind: 'marketplace', payment: 'marketplace', lines: [], booked: 300, counts: false, paymentTaken: true, shipped: false }))
  const after = buildStatement(facts, facts, none, whole)
  assert.deepEqual([cards(after).payments, cards(after).charged], [cards(before).payments + 2, cards(before).charged + 720])
  assert.ok(Math.abs(cards(after).fee - cards(before).fee - (720 * 0.029 + 0.6)) < 1e-9)
  assert.equal(after.revenue, before.revenue)
  assert.deepEqual(after.detail.marketplaceFees, before.detail.marketplaceFees, 'a marketplace gives its fee back')
})

test('shipping is a cost per order sent, an estimate until the merchant gives their own', () => {
  const facts = business()
  const estimate = buildStatement(facts, facts, none, whole)
  // Four kept, and the one refunded after it was sent.
  assert.deepEqual(estimate.detail.shipping, { orders: 5, perOrder: BUSINESS.shippingCostPerOrder, estimated: true })
  assert.equal(lineOf(estimate, 'shipping').amount, -Math.round(5 * BUSINESS.shippingCostPerOrder))
  assert.equal(lineOf(estimate, 'shipping').provenance, 'estimated')

  const own = buildStatement(facts, facts, { ...none, shippingCostPerOrder: 12.5 }, whole)
  assert.equal(lineOf(own, 'shipping').amount, -63)
  assert.deepEqual([lineOf(own, 'shipping').provenance, lineOf(own, 'shipping').source], ['entered', 'Your cost per order'])
})

test('ad spend is the whole business\'s, and a channel carries its part of what the ads brought', () => {
  const facts = business()
  assert.equal(lineOf(buildStatement(facts, facts, none, whole), 'marketing').amount, -spend)

  const groups = splitSales(facts, 'channel')
  const shares = Object.fromEntries(groups.map((group) => [group.label, buildStatement(group.facts, facts, none, part)]))
  // Paid search brought 1000 to the web store and 1000 to Amazon; Social brought only Amazon's 200.
  assert.equal(lineOf(shares['Online Store']!, 'marketing').amount, -Math.round(adSpend('Paid search') / 2))
  assert.equal(lineOf(shares['Amazon']!, 'marketing').amount, -Math.round(adSpend('Paid search') / 2 + adSpend('Social')))
  assert.equal(shares['POS']!.lines.some((entry) => entry.key === 'marketing' || entry.key === 'shipping'), false)
})

test('the channels, and the locations, add up to the whole business', () => {
  const facts = business()
  const all = buildStatement(facts, facts, none, whole)
  for (const by of ['channel', 'location'] as const) {
    const parts = splitSales(facts, by).map((group) => buildStatement(group.facts, facts, none, part))
    for (const key of ['revenue', 'cogs', 'paymentFees', 'marketplaceFees', 'shipping', 'marketing'] as const) {
      const total = parts.reduce((sum, statement) => sum + amountOf(statement, key), 0)
      assert.ok(Math.abs(total - amountOf(all, key)) <= parts.length, `${by} ${key}: ${total} vs ${amountOf(all, key)}`)
    }
  }
})

test('split by location, an order with no store behind it is an online order', () => {
  const groups = splitSales(business(), 'location')
  assert.deepEqual(groups.map((group) => group.label), [ONLINE_LOCATION, 'SoHo Flagship', 'Bondi Junction'])
  assert.equal(groups[0]!.facts.length, 6)
  assert.deepEqual(splitSales(business(), 'channel').map((group) => group.label), ['Online Store', 'Amazon', 'POS'])
})

test('net income waits for operating costs and a tax rate, and says how many are missing', () => {
  const facts = business()
  const waiting = buildStatement(facts, facts, none, whole)
  assert.equal(waiting.netIncome, null)
  assert.equal(waiting.missing, 2)
  assert.deepEqual([lineOf(waiting, 'operating').provenance, lineOf(waiting, 'tax').provenance], ['needed', 'needed'])
  assert.deepEqual([lineOf(waiting, 'operating').action, lineOf(waiting, 'tax').action], ['add', 'add'])
  assert.deepEqual(waiting.progress, { total: 8, confirmed: 4, estimated: 2, needed: 2 })

  const half = buildStatement(facts, facts, { ...none, taxRatePct: 25 }, whole)
  assert.equal(half.missing, 1)
  assert.equal(half.netIncome, null)
  assert.deepEqual([lineOf(half, 'tax').amount, lineOf(half, 'tax').provenance, lineOf(half, 'tax').source], [null, 'entered', '25% of profit'])
})

test('with both given, net income is contribution less overheads less tax on what is left', () => {
  const big = Array.from({ length: 400 }, () => sale({ lines: [line(1000, 500)], shipped: false }))
  const statement = buildStatement(big, big, filled, whole)
  const operating = operatingTotal(SAMPLE_OPERATING)
  assert.equal(lineOf(statement, 'operating').amount, -operating)
  const beforeTax = statement.contribution - operating
  assert.ok(beforeTax > 0)
  assert.equal(lineOf(statement, 'tax').amount, -Math.round(beforeTax * 0.25))
  assert.equal(statement.netIncome, beforeTax - Math.round(beforeTax * 0.25))
  assert.equal(statement.missing, 0)
  assert.deepEqual([lineOf(statement, 'operating').provenance, lineOf(statement, 'operating').source], ['entered', 'Entered by you'])
})

test('a loss is not taxed, and figures from accounting software count as data', () => {
  const small = [sale({ lines: [line(1000, 500)], shipped: false })]
  const statement = buildStatement(small, small, { ...filled, accounting: 'xero' }, whole)
  assert.equal(lineOf(statement, 'tax').amount, 0)
  assert.ok(statement.netIncome! < 0)
  assert.deepEqual([lineOf(statement, 'operating').provenance, lineOf(statement, 'operating').source], ['data', 'From Xero'])
  assert.deepEqual([lineOf(statement, 'tax').provenance, lineOf(statement, 'tax').source], ['data', '25% of profit · From Xero'])
  // Revenue, cost of goods, payment fees, marketing, operating costs and tax; shipping is the one estimate.
  assert.deepEqual(statement.progress, { total: 7, confirmed: 6, estimated: 1, needed: 0 })
})

test('one channel or store stops at contribution profit: overheads are the business\'s', () => {
  const facts = business()
  const amazon = buildStatement(splitSales(facts, 'channel')[1]!.facts, facts, filled, part)
  assert.equal(amazon.lines.some((entry) => entry.key === 'operating' || entry.key === 'tax'), false)
  assert.equal(amazon.netIncome, null)
  assert.equal(amazon.missing, 0)
})

test('the 30 days before use that window\'s ad spend', () => {
  const facts = business()
  const before = buildStatement(facts, facts, none, { whole: true, adSpend: adSpendBetween(30, 60) })
  assert.equal(lineOf(before, 'marketing').amount, -(adSpend('Paid search', 1) + adSpend('Social', 1)))
  assert.ok(adSpend('Paid search', 1) < adSpend('Paid search'))
})

test('nothing sold is a statement of noughts, not a fault', () => {
  const statement = buildStatement([], [], none, part)
  assert.deepEqual([statement.revenue, statement.contribution, statement.margin, statement.netIncome], [0, 0, 0, null])
  assert.equal(Object.is(lineOf(statement, 'cogs').amount, -0), false)
})

test('a line as a share of net revenue: revenue is the whole, and the lines add up to the margin', () => {
  const facts = business()
  const statement = buildStatement(facts, facts, none, whole)
  assert.equal(shareOf(statement, lineOf(statement, 'revenue').amount), 1)
  const sold = statement.lines.filter((entry) => entry.key !== 'operating' && entry.key !== 'tax')
  const shares = sold.reduce((sum, entry) => sum + shareOf(statement, entry.amount)!, 0)
  assert.ok(Math.abs(shares - statement.margin) < 1e-9)
  assert.ok(shareOf(statement, lineOf(statement, 'cogs').amount)! < 0)
  // Still needed, or nothing sold: no share to show.
  assert.equal(shareOf(statement, lineOf(statement, 'operating').amount), null)
  assert.equal(shareOf(buildStatement([], [], none, part), 0), null)
})
