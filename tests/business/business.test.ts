import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BUSINESS, PAID_SOURCES, adSpend, adSpendBetween } from '../../src/business/profile.ts'
import { CATALOGUE, CATEGORIES, GEAR_INDEXES, VEHICLE_INDEXES, isVehicle } from '../../src/business/catalogue.ts'
import { ANCHOR_TOTALS, FULFILMENT_STATUSES, ORDER_STATUSES, webOrderFacts } from '../../src/business/orders.ts'
import { CONTACT_COUNT, FIRST_SHOPPERS, contactFact, contactFacts } from '../../src/business/contacts.ts'
import { dailyTotals, monthlyTotals, windowTotal } from '../../src/business/series.ts'
import { OTHER_PRODUCTS, productSales } from '../../src/stores/dashboards/productMix.ts'
import { SOURCES, emailShareByDay, sourceOf } from '../../src/business/attribution.ts'
import { visitsBetween, visitsBy, visitsOn } from '../../src/business/traffic.ts'
import { STORES, STORE_PRODUCTS, STORE_TAX, saleTotal, storeSaleFacts } from '../../src/business/storeSales.ts'

const facts = webOrderFacts()
const days = dailyTotals(facts)
const last30 = windowTotal(days, 0, 30)
const before = windowTotal(days, 30, 60)
const near = (actual: number, target: number, tolerance: number) => Math.abs(actual - target) <= target * tolerance

// ── The catalogue ────────────────────────────────────────────────────────────

test('the shop sells 40 products, each filed under one of its six categories, under no other company’s name', () => {
  assert.equal(CATALOGUE.length, 40)
  assert.equal(new Set(CATALOGUE.map((item) => item.name)).size, 40)
  for (const item of CATALOGUE) {
    assert.ok(CATEGORIES.includes(item.category), item.name)
    assert.ok(item.price > 0, item.name)
    assert.doesNotMatch(item.name, /nike|dyson|samsung|sony|apple|patagonia|levi|kindle|yeti|peloton|segway|xiaomi|trek|specialized/i)
  }
})

test('33 products have a cost price, below what they sell for; seven have none on file', () => {
  const costed = CATALOGUE.filter((item) => item.cost !== undefined)
  assert.equal(costed.length, 33)
  for (const item of costed) {
    const share = item.cost! / item.price
    if (/Gift Card/.test(item.name)) assert.equal(share, 1, 'a gift card is sold at its value')
    else assert.ok(share > 0.25 && share < 0.75, `${item.name}: ${share}`)
  }
  // A vehicle carries less margin than gear.
  const shareOf = (items: typeof costed) => items.reduce((sum, item) => sum + item.cost!, 0) / items.reduce((sum, item) => sum + item.price, 0)
  assert.ok(shareOf(costed.filter(isVehicle)) > shareOf(costed.filter((item) => !isVehicle(item) && !/Gift Card/.test(item.name))))
  // The products without one are all on sale, so they show up in what was sold.
  for (const item of CATALOGUE.filter((entry) => entry.cost === undefined)) assert.ok(item.demand > 0, item.name)
})

test('ad spend is about 7% of web revenue, on the two paid sources, and a little less the 30 days before', () => {
  assert.deepEqual(PAID_SOURCES, ['Paid search', 'Social'])
  for (const source of PAID_SOURCES) assert.ok((SOURCES as readonly string[]).includes(source), source)
  const spend = PAID_SOURCES.reduce((sum, source) => sum + adSpend(source), 0)
  assert.equal(spend, 31_500)
  assert.ok(near(spend, BUSINESS.webRevenue30d * 0.07, 0.02))
  assert.equal(adSpend('Paid search', 1), Math.round(18_500 * BUSINESS.previousWindowShare))
  assert.ok(BUSINESS.shippingCostPerOrder > 5 && BUSINESS.shippingCostPerOrder < 15)
})

test('ad spend over a run of days: the two windows come to their totals, and a part of one to its share', () => {
  for (const source of PAID_SOURCES) {
    assert.equal(adSpendBetween(0, 30)[source], adSpend(source))
    assert.equal(adSpendBetween(30, 60)[source], adSpend(source, 1))
    assert.equal(adSpendBetween(0, 9)[source], Math.round((adSpend(source) * 9) / 30))
    // Across the two windows, each day at its own window's rate; nothing before the history starts.
    assert.equal(adSpendBetween(28, 32)[source], Math.round((adSpend(source) * 2 + adSpend(source, 1) * 2) / 30))
    assert.equal(adSpendBetween(360, 390)[source], adSpendBetween(360, 366)[source])
  }
})

test('the draft product cannot be bought, and scooters and e-bikes are the only vehicles', () => {
  assert.equal(CATALOGUE[0]!.demand, 0)
  assert.ok(!VEHICLE_INDEXES.includes(0) && !GEAR_INDEXES.includes(0))
  for (const index of VEHICLE_INDEXES) assert.ok(isVehicle(CATALOGUE[index]!) && CATALOGUE[index]!.price >= 200)
  for (const index of GEAR_INDEXES) assert.ok(!isVehicle(CATALOGUE[index]!))
})

// ── Orders ───────────────────────────────────────────────────────────────────

test('the last 30 days of web orders come to the business’s revenue, order count and average order', () => {
  assert.ok(near(last30.revenue, BUSINESS.webRevenue30d, 0.03), `revenue ${last30.revenue}`)
  assert.ok(near(last30.orders, BUSINESS.webRevenue30d / BUSINESS.averageWebOrder, 0.03), `orders ${last30.orders}`)
  assert.ok(near(last30.revenue / last30.orders, BUSINESS.averageWebOrder, 0.03), `average ${last30.revenue / last30.orders}`)
})

test('the 30 days before were a little smaller, so every comparison shows real growth', () => {
  assert.ok(near(before.revenue, BUSINESS.webRevenue30d * BUSINESS.previousWindowShare, 0.03), `revenue ${before.revenue}`)
  assert.ok(before.revenue < last30.revenue && before.orders < last30.orders)
})

test('every order’s lines add up to its subtotal, and subtotal and shipping to its total', () => {
  for (const order of facts) {
    const lines = order.lines.reduce((sum, line) => sum + line.price * line.qty, 0)
    assert.ok(Math.abs(lines - order.subtotal) < 0.005, `${order.number} lines`)
    assert.ok(Math.abs(order.subtotal + order.shipping - order.total) < 0.005, `${order.number} total`)
    assert.ok(order.lines.length >= 1 && order.lines.every((line) => line.qty >= 1 && line.price > 0), order.number)
  }
})

test('the 60 orders other records point at keep their id, day, total and the state they have always been in', () => {
  const anchors = facts.filter((order) => order.anchor)
  assert.equal(anchors.length, 60)
  anchors.forEach((order, daysAgo) => {
    assert.equal(order.id, daysAgo + 1)
    assert.equal(order.status, ORDER_STATUSES[daysAgo % 5])
    assert.equal(order.fulfilment, FULFILMENT_STATUSES[daysAgo % 6])
    assert.equal(order.daysAgo, daysAgo)
    assert.equal(order.total, ANCHOR_TOTALS[daysAgo])
    assert.equal(order.customer, null)
  })
})

test('an anchor order is catalogue products at their prices, and what is left of its total is delivery', () => {
  for (const order of facts.filter((o) => o.anchor)) {
    for (const line of order.lines) assert.equal(line.price, CATALOGUE[line.product]!.price, `${order.number}: a line at its catalogue price`)
    assert.ok(order.lines.every((line) => line.qty <= 2), `${order.number}: no more than two of anything`)
    assert.ok(isVehicle(CATALOGUE[order.lines[0]!.product]!), `${order.number}: starts with a scooter or an e-bike`)
    assert.ok(order.shipping >= 4.99 && order.shipping < 19, `${order.number}: delivery of ${order.shipping}`)
  }
})

test('the best sellers are counted from order lines: the top five by what they took, then the rest', () => {
  const orders = facts.filter((o) => o.daysAgo < 30).map((o) => ({
    lineItems: o.lines.map((line) => ({ product: CATALOGUE[line.product]!.name, qty: line.qty, price: line.price.toFixed(2), discountPct: 0 })),
  }))
  const rows = productSales(orders)
  assert.equal(rows.length, 6)
  assert.equal(rows[5]!.name, OTHER_PRODUCTS)
  const named = rows.slice(0, 5)
  assert.ok(named.every((row, i) => i === 0 || named[i - 1]!.value >= row.value), 'best seller first')
  const lines = facts.filter((o) => o.daysAgo < 30).reduce((sum, o) => sum + o.subtotal, 0)
  assert.ok(Math.abs(rows.reduce((sum, row) => sum + row.value, 0) - lines) < 5, 'adds up to what the lines came to')
  assert.ok(isVehicle(CATALOGUE.find((item) => item.name === rows[0]!.name)!), 'a scooter shop’s best seller by revenue is a scooter or an e-bike')
  assert.deepEqual(productSales([]), [])
  assert.deepEqual(productSales([{ lineItems: [{ product: 'A', qty: 2, price: '10.00', discountPct: 50 }] }]), [{ name: 'A', value: 10 }])
})

test('ids and order numbers are unique, and generated ids start after the anchors', () => {
  assert.equal(new Set(facts.map((order) => order.id)).size, facts.length)
  assert.equal(new Set(facts.map((order) => order.number)).size, facts.length)
  for (const order of facts.filter((o) => !o.anchor)) {
    assert.ok(order.id > 60)
    assert.ok(order.id < 100000, 'in-store ids start at 100000')
    assert.ok(order.customer !== null && order.customer >= 0 && order.customer < CONTACT_COUNT)
  }
})

test('order numbers count up in the order the orders were placed, above the checkout series starting at #20000', () => {
  const placed = [...facts].sort((a, b) => b.daysAgo - a.daysAgo || a.minute - b.minute || a.id - b.id)
  placed.forEach((order, i) => assert.equal(order.number, `#${100000 + i}`))
  assert.ok(placed.length > 20000)
})

test('nearly every generated order is paid and sent; today’s are still being packed', () => {
  const generated = facts.filter((order) => !order.anchor)
  const share = (test: (order: (typeof facts)[number]) => boolean) => generated.filter(test).length / generated.length
  assert.ok(share((o) => o.status === 'Completed') > 0.85)
  assert.ok(share((o) => o.status === 'Cancelled') > 0.01 && share((o) => o.status === 'Cancelled') < 0.05)
  assert.ok(share((o) => o.status === 'Refunded') > 0.01 && share((o) => o.status === 'Refunded') < 0.05)
  for (const order of generated) {
    if (order.daysAgo === 0) assert.ok(order.status !== 'Completed' && order.status !== 'Refunded', `${order.number}: placed today`)
    if (order.daysAgo >= 3) assert.ok(order.status !== 'Processing', `${order.number}: nothing waits three days to be sent`)
    if (order.status === 'On Hold') assert.ok(order.daysAgo <= 5 && order.fulfilment === 'Unapproved', order.number)
    if (order.status === 'Cancelled') assert.equal(order.fulfilment, 'Cancelled')
    if (order.status === 'Completed') assert.equal(order.fulfilment, 'Shipped')
  }
})

test('the history is the same every time it is asked for', () => {
  assert.equal(webOrderFacts(), facts)
  assert.equal(JSON.stringify(dailyTotals(webOrderFacts())), JSON.stringify(days))
})

test('some customers come back: there are regulars, and nobody orders every day', () => {
  const perCustomer = new Map<number, number>()
  for (const order of facts) if (order.daysAgo < 60 && order.customer !== null) perCustomer.set(order.customer, (perCustomer.get(order.customer) ?? 0) + 1)
  const repeat = [...perCustomer.values()].filter((count) => count > 1).length
  assert.ok(repeat / perCustomer.size > 0.08 && repeat / perCustomer.size < 0.4, `repeat share ${repeat / perCustomer.size}`)
  assert.ok(Math.max(...perCustomer.values()) <= 12)
})

// ── Contacts ─────────────────────────────────────────────────────────────────

test('exactly the business’s subscribers are subscribed, out of all its contacts', () => {
  const all = contactFacts()
  assert.equal(all.length, BUSINESS.contacts)
  assert.equal(all.filter((contact) => contact.status === 'Subscribed').length, BUSINESS.subscribers)
})

test('every contact has its own id and its own email address', () => {
  const all = contactFacts()
  assert.equal(new Set(all.map((contact) => contact.id)).size, all.length)
  assert.equal(new Set(all.map((contact) => contact.email)).size, all.length)
  assert.equal(all[0]!.id, 1)
  assert.equal(all.at(-1)!.id, BUSINESS.contacts)
})

test('a contact is the same person whenever it is built, alone or with the others', () => {
  const who = (contact: ReturnType<typeof contactFact>) => [contact.id, contact.firstName, contact.lastName, contact.email, contact.phone, contact.status, contact.location]
  for (const index of [0, 51, 4321, 53999]) assert.deepEqual(who(contactFact(index)), who(contactFacts()[index]!))
  assert.deepEqual(contactFact(4321), contactFact(4321))
})

test('the people the app has always had are the first contacts, under the addresses their orders and tickets carry', () => {
  const all = contactFacts()
  assert.deepEqual([all[0]!.firstName, all[0]!.lastName, all[0]!.email], ['James', 'Anderson', 'james.anderson@email.com'])
  assert.equal(all[1]!.email, 'sofia.thompson@email.com')
  FIRST_SHOPPERS.forEach(([first, last], i) => assert.deepEqual([all[i]!.firstName, all[i]!.lastName], [first, last]))
  assert.equal(all[49]!.email, 'leah.rogers@email.com')
  assert.deepEqual(all.slice(50, 53).map((contact) => contact.email), ['rohan.bhatia@example.com', 'laura.anderson@example.com', 'abhinav.marla@example.com'])
})

test('the contacts who bounced are the 1,243 the Bounced Emails segment counts', () => {
  assert.equal(contactFacts().filter((contact) => contact.status === 'Bounced').length, 1243)
})

test('a contact’s history includes the web orders they placed in the last year', () => {
  const all = contactFacts()
  const placed = new Map<number, { orders: number; oldest: number; newest: number }>()
  for (const order of facts) {
    const index = order.customer ?? order.daysAgo % FIRST_SHOPPERS.length
    const seen = placed.get(index) ?? { orders: 0, oldest: 0, newest: Infinity }
    placed.set(index, { orders: seen.orders + 1, oldest: Math.max(seen.oldest, order.daysAgo), newest: Math.min(seen.newest, order.daysAgo) })
  }
  for (const [index, seen] of placed) {
    const contact = all[index]!
    assert.ok(contact.orders >= seen.orders && contact.revenue > 0, String(contact.id))
    assert.ok(contact.lastActiveDaysAgo <= seen.newest && contact.createdDaysAgo >= seen.oldest, String(contact.id))
  }
})

test('a contact was last active no earlier than it was created, and only buyers have spend', () => {
  for (const contact of contactFacts()) {
    assert.ok(contact.lastActiveDaysAgo <= contact.createdDaysAgo, String(contact.id))
    assert.ok((contact.orders === 0) === (contact.revenue === 0), String(contact.id))
  }
})

test('a believable number of contacts joined in the last 30 days', () => {
  const joined = contactFacts().filter((contact) => contact.createdDaysAgo < 30).length
  // The "New Signups - 30 Days" segment says 2,341.
  assert.ok(joined > 2100 && joined < 2500, `joined ${joined}`)
})

// ── Where orders come from ───────────────────────────────────────────────────

test('email is credited with a steady share, and more for two weeks after a campaign, up to a ceiling', () => {
  const dayRevenue = Array.from({ length: 30 }, () => 14_000)
  const share = emailShareByDay([{ daysAgo: 10, revenue: 14 * 1_400 }], dayRevenue)
  assert.equal(share.length, 30)
  // 1,400 of a 14,000 day on top of the steady 16%, on the day of the send and the 13 after it.
  for (let daysAgo = 0; daysAgo <= 10; daysAgo++) assert.ok(Math.abs(share[daysAgo]! - 0.26) < 1e-9, String(daysAgo))
  assert.equal(share[11], 0.16)
  assert.equal(emailShareByDay([{ daysAgo: 0, revenue: 14 * 100_000 }], [14_000])[0], 0.36, 'never more than the ceiling')
  assert.equal(emailShareByDay([], [0])[0], 0.16)
})

test('an order’s source is always the same, and the shares come out as stated', () => {
  assert.equal(sourceOf(4321, 0.2), sourceOf(4321, 0.2))
  const tally = new Map<string, number>()
  for (let id = 61; id < 20_061; id++) tally.set(sourceOf(id, 0.2), (tally.get(sourceOf(id, 0.2)) ?? 0) + 1)
  assert.deepEqual([...tally.keys()].sort(), [...SOURCES].sort())
  const share = (source: string) => tally.get(source)! / 20_000
  assert.ok(near(share('Email'), 0.2, 0.06), `email ${share('Email')}`)
  assert.ok(near(share('Direct'), 0.8 * 0.34, 0.06), `direct ${share('Direct')}`)
  assert.ok(near(share('Referral'), 0.8 * 0.09, 0.1), `referral ${share('Referral')}`)
  // With no email at all, nothing is credited to it.
  for (let id = 61; id < 500; id++) assert.notEqual(sourceOf(id, 0), 'Email')
})

// ── Visits ───────────────────────────────────────────────────────────────────

test('the last 30 days of visits come to the business’s figure, and the 30 before were a little fewer', () => {
  const last = visitsBetween(0, 30)
  const earlier = visitsBetween(30, 60)
  assert.ok(Math.abs(last - BUSINESS.visits30d) <= 30, `visits ${last}`)
  assert.ok(earlier < last && earlier > last * 0.9, `earlier ${earlier}`)
  assert.equal(visitsOn(3), visitsOn(3))
  assert.equal(visitsBetween(0, 7), [0, 1, 2, 3, 4, 5, 6].reduce((sum, d) => sum + visitsOn(d), 0))
})

test('a split of visits adds up to the visits, in its stated proportions', () => {
  for (const split of ['device', 'country', 'source'] as const) {
    const parts = visitsBy(split, 0, 30)
    assert.ok(Math.abs(parts.reduce((sum, part) => sum + part.visits, 0) - visitsBetween(0, 30)) <= parts.length, split)
  }
  const device = visitsBy('device', 0, 30)
  assert.equal(device[0]!.label, 'Mobile')
  assert.ok(near(device[0]!.visits / visitsBetween(0, 30), 0.62, 0.05))
  // Mobile's share is growing, desktop's shrinking.
  const share = (label: string, from: number, to: number) => visitsBy('device', from, to).find((part) => part.label === label)!.visits / visitsBetween(from, to)
  assert.ok(share('Mobile', 0, 30) > share('Mobile', 30, 60))
  assert.ok(share('Desktop', 0, 30) < share('Desktop', 30, 60))
  assert.deepEqual(visitsBy('source', 0, 30).map((part) => part.label).sort(), [...SOURCES].sort())
})

// ── In-store sales ───────────────────────────────────────────────────────────

test('the stores ring up the business’s in-store revenue, a little less in the 30 days before', () => {
  const sales = storeSaleFacts()
  const total = (from: number, to: number) => sales.filter((sale) => sale.daysAgo >= from && sale.daysAgo < to).reduce((sum, sale) => sum + saleTotal(sale), 0)
  assert.ok(near(total(0, 30), BUSINESS.storeRevenue30d, 0.05), `in store ${total(0, 30)}`)
  assert.ok(total(30, 60) < total(0, 30))
  assert.equal(storeSaleFacts(), sales)
})

test('every store has sales today and every day, in proportion to its size, at its own registers and by its own staff', () => {
  const sales = storeSaleFacts()
  assert.ok(near(STORES.reduce((sum, store) => sum + store.share, 0), 1, 0.001))
  for (const store of STORES) {
    const own = sales.filter((sale) => sale.locationId === store.id)
    for (let daysAgo = 0; daysAgo < BUSINESS.historyDays; daysAgo++) assert.ok(own.some((sale) => sale.daysAgo === daysAgo), `${store.id} day ${daysAgo}`)
    assert.ok(own.every((sale) => store.registers.includes(sale.registerId) && store.staff.includes(sale.staffId)), store.id)
    assert.ok(own.every((sale) => sale.customerName === undefined || store.members.includes(sale.customerName)), store.id)
    const taken = own.filter((sale) => sale.daysAgo < 30).reduce((sum, sale) => sum + saleTotal(sale), 0)
    assert.ok(near(taken, BUSINESS.storeRevenue30d * store.share, 0.12), `${store.id} ${taken}`)
  }
})

test('a sale is shelf prices less any markdown, plus tax; refunds and parked sales fall where they can', () => {
  for (const sale of storeSaleFacts()) {
    const shelf = sale.lines.reduce((sum, line) => sum + STORE_PRODUCTS[line.product]!.price * line.qty, 0)
    assert.ok(Math.abs(sale.subtotal - shelf * (1 - sale.discountPct / 100)) < 0.006)
    assert.ok(Math.abs(sale.gross - sale.subtotal * (1 + STORE_TAX)) < 0.006)
    assert.ok([0, 10, 15, 20].includes(sale.discountPct))
    if (sale.status === 'refunded' || sale.status === 'partial_refund') assert.ok(sale.daysAgo > 0)
    if (sale.status === 'suspended') assert.equal(sale.daysAgo, 0)
    assert.ok(sale.minute >= 9 * 60 && sale.minute < 20 * 60)
  }
})

// ── Further back than the orders go ──────────────────────────────────────────

test('the twelve months before this one end on last month and follow the season', () => {
  const months = monthlyTotals(new Date(2026, 11, 1))
  assert.equal(months.length, 12)
  assert.equal(months[0]!.month, '2025-12')
  assert.equal(months.at(-1)!.month, '2026-11')
  const byMonth = Object.fromEntries(months.map((m) => [m.month.slice(5), m.revenue]))
  assert.ok(byMonth['06']! > byMonth['01']!, 'midsummer beats January')
  for (const month of months) assert.ok(near(month.revenue / month.orders, 480_000 / (2040 + 720), 0.05), month.month)
})

test('monthly totals and the selected product sales period reconcile to web orders', async () => {
  const { ROWS } = await import('../../src/current/pages/commerce/reports/monthly-totals/data.ts')
  const { summaryRows } = await import('../../src/current/pages/commerce/reports/sales-summary/data.ts')
  const { SAMPLE_TODAY } = await import('../../src/current/kit/seed.ts')
  const cents = (amount: number) => Math.round(amount * 100)
  assert.equal(ROWS.reduce((sum, row) => sum + row.value.orders, 0), facts.length)
  assert.equal(cents(ROWS.reduce((sum, row) => sum + row.value.grand, 0)), cents(facts.reduce((sum, order) => sum + order.total, 0)))
  const through = SAMPLE_TODAY.getDate()
  const previousMonthDays = new Date(SAMPLE_TODAY.getFullYear(), SAMPLE_TODAY.getMonth(), 0).getDate()
  const products = summaryRows(through + previousMonthDays - 1, through)
  assert.equal(cents(products.reduce((sum, row) => sum + row.sales, 0)), cents(ROWS[1]!.value.product))
})
