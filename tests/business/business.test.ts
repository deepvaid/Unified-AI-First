import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BUSINESS } from '../../src/business/profile.ts'
import { CATALOGUE, CATEGORIES, GEAR_INDEXES, VEHICLE_INDEXES, isVehicle } from '../../src/business/catalogue.ts'
import { ANCHOR_TOTALS, placedBy, webOrderFacts } from '../../src/business/orders.ts'
import { CONTACT_COUNT, contactFact, contactFacts } from '../../src/business/contacts.ts'
import { dailyTotals, monthlyTotals, productRevenue, windowTotal } from '../../src/business/series.ts'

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

test('the 60 orders other records point at keep their id, number, day and total', () => {
  const anchors = facts.filter((order) => order.anchor)
  assert.equal(anchors.length, 60)
  anchors.forEach((order, daysAgo) => {
    assert.equal(order.id, daysAgo + 1)
    assert.equal(order.number, `#${10000 + daysAgo}`)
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

test('the best sellers are counted from the order lines, and add up to what was taken', () => {
  const rows = productRevenue(facts, 0, 30)
  const lines = facts.filter((o) => o.daysAgo < 30).reduce((sum, o) => sum + o.subtotal, 0)
  assert.ok(Math.abs(rows.reduce((sum, row) => sum + row.revenue, 0) - lines) < 1)
  assert.ok(rows.every((row, i) => i === 0 || rows[i - 1]!.revenue >= row.revenue), 'best seller first')
  assert.ok(isVehicle(CATALOGUE[rows[0]!.product]!), 'a scooter shop’s best seller by revenue is a scooter or an e-bike')
  assert.ok(rows.every((row) => CATALOGUE[row.product]!.demand > 0), 'nothing that cannot be bought was sold')
})

test('ids and order numbers are unique, generated ones start after the anchors and stay under Maropay’s #20000', () => {
  assert.equal(new Set(facts.map((order) => order.id)).size, facts.length)
  assert.equal(new Set(facts.map((order) => order.number)).size, facts.length)
  for (const order of facts.filter((o) => !o.anchor)) {
    assert.ok(order.id > 60)
    assert.equal(order.number, `#${10000 + order.id - 1}`)
    assert.ok(order.id < 10000, 'in-store ids start at 100000 and checkout numbers at #20000')
    assert.ok(order.customer !== null && order.customer >= 0 && order.customer < CONTACT_COUNT)
  }
})

test('the history is the same every time it is asked for', () => {
  assert.equal(webOrderFacts(), facts)
  assert.equal(JSON.stringify(dailyTotals(webOrderFacts())), JSON.stringify(days))
})

test('an order placed later today has not happened yet; earlier days and the anchors are always there', () => {
  const noon = placedBy(facts, 12 * 60)
  const night = placedBy(facts, 24 * 60)
  assert.equal(night.length, facts.length)
  assert.ok(noon.length < night.length)
  assert.ok(noon.some((order) => order.id === 1), 'today’s anchor exists at any hour')
  assert.equal(placedBy(facts, 0).filter((order) => order.daysAgo === 0).length, 1)
  assert.equal(noon.filter((order) => order.daysAgo > 0).length, facts.filter((order) => order.daysAgo > 0).length)
})

test('some customers come back: there are regulars, and nobody orders every day', () => {
  const perCustomer = new Map<number, number>()
  for (const order of facts) if (order.customer !== null) perCustomer.set(order.customer, (perCustomer.get(order.customer) ?? 0) + 1)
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

test('a contact is the same whenever it is built, alone or with the others', () => {
  assert.deepEqual(contactFact(4321), contactFacts()[4321])
  assert.deepEqual(contactFact(4321), contactFact(4321))
})

test('a contact was last active no earlier than it was created, and only buyers have spend', () => {
  for (const contact of contactFacts()) {
    assert.ok(contact.lastActiveDaysAgo <= contact.createdDaysAgo, String(contact.id))
    assert.ok((contact.orders === 0) === (contact.revenue === 0), String(contact.id))
  }
})

test('a believable number of contacts joined in the last 30 days', () => {
  const joined = contactFacts().filter((contact) => contact.createdDaysAgo < 30).length
  assert.ok(joined > 1000 && joined < 3000, `joined ${joined}`)
})

// ── Further back than the orders go ──────────────────────────────────────────

test('the twelve months before this one end on last month and follow the season', () => {
  const months = monthlyTotals(new Date(2026, 11, 1))
  assert.equal(months.length, 12)
  assert.equal(months[0]!.month, '2025-12')
  assert.equal(months.at(-1)!.month, '2026-11')
  const byMonth = Object.fromEntries(months.map((m) => [m.month.slice(5), m.revenue]))
  assert.ok(byMonth['06']! > byMonth['01']!, 'midsummer beats January')
  for (const month of months) assert.ok(near(month.revenue / month.orders, 480_000 / 2798, 0.05), month.month)
})
