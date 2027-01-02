// A refund as an order keeps it (src/commerce/refunds.ts) and the Refunds report's rules
// (src/commerce/refundReport.ts): an order's rows come to what was given back, to the cent, and every
// split of the report comes to the same total.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_REFUND_REASONS, isOrderRefund, isReasonsByAccount, reasonProblems } from '../../src/commerce/refunds.ts'
import { byGiver, byItem, byReason, refundTotals, refundsOf, saleOf } from '../../src/commerce/refundReport.ts'
import type { RefundOrder, RefundRow } from '../../src/commerce/refundReport.ts'
import { PLACES, beIn } from '../support/places.ts'

const names = { staff: (id: string) => ({ s1: 'Ana', s2: 'Ben' })[id] ?? id, location: (id: string) => (id === 'loc-1' ? 'Bondi' : id) }

const line = (sku: string, qty: number, price: string, discountPct = 0) => ({ product: sku.toUpperCase(), sku, qty, price, status: 'Shipped', coupon: null, discountPct })

function web(over: Partial<RefundOrder> = {}): RefundOrder {
  return {
    id: 1, orderNumber: '#1', customer: { name: 'Ada', email: '', avatar: '' }, date: '2026-12-01', paymentStatus: 'Partially Refunded',
    total: '100.00', subtotal: '100.00', shipping: '0.00', refunded: '30.00', lineItems: [line('a', 2, '30.00'), line('b', 1, '40.00')], salesChannel: 'Online Store', ...over,
  }
}

const till = (over: Partial<RefundOrder> = {}): RefundOrder => web({
  salesChannel: 'POS',
  tenders: [{ type: 'cash', amount: 60 }, { type: 'card', amount: 40 }],
  pos: { locationId: 'loc-1', registerId: 'r', staffId: 's1', origin: 'in_store', hasReceipt: true, totals: { subtotal: 100, discounts: [], discountTotal: 0, taxMode: 'exclusive', taxes: [], total: 100, rounding: 0 } },
  ...over,
})

const comes = (rows: RefundRow[]) => Math.round(rows.reduce((sum, row) => sum + row.amount, 0) * 100) / 100

test('each refund is a row, with who gave it, why, where and what came back', () => {
  const [row, ...more] = refundsOf(till({ refunds: [{ at: '2026-12-04T02:00:00.000Z', amount: '30.00', reason: 'Faulty or damaged', by: 's2', units: [1, 0], restocked: false }] }), names)
  assert.equal(more.length, 0)
  assert.equal(row!.by, 'Ben')
  assert.equal(row!.place, 'Bondi')
  assert.equal(row!.reason, 'Faulty or damaged')
  assert.equal(row!.restocked, false)
  assert.deepEqual(row!.items, [{ sku: 'a', product: 'A', units: 1, amount: 30 }])
})

test('money given back before refunds were kept is a row of its own, with nothing made up about it', () => {
  const rows = refundsOf(web({ refunded: '45.00', refunds: [{ at: '2026-12-02', amount: '30.00', reason: 'Other', by: 'Cy' }] }), names)
  assert.equal(comes(rows), 45)
  assert.deepEqual([rows[0]!.amount, rows[0]!.by, rows[0]!.reason, rows[0]!.day], [15, null, null, '2026-12-01'])
})

test('rows never come to more than was given back, and an order with nothing given back has none', () => {
  assert.equal(comes(refundsOf(web({ refunded: '30.00', refunds: [{ at: '2026-12-02', amount: '50.00' }] }), names)), 30)
  assert.deepEqual(refundsOf(web({ paymentStatus: 'Paid', refunded: undefined }), names), [])
  assert.deepEqual(refundsOf(web({ paymentStatus: 'Voided', refunded: undefined }), names), [])
})

test('all the money in one go is for every item; a part of it with no items said is money only', () => {
  const [whole] = refundsOf(web({ paymentStatus: 'Refunded', refunded: undefined, refunds: [{ at: '2026-12-02', amount: '100.00' }] }), names)
  assert.deepEqual(whole!.items.map((item) => [item.sku, item.units, item.amount]), [['a', 2, 60], ['b', 1, 40]])
  assert.equal(whole!.restocked, null, 'nobody said where the items went')
  const [part] = refundsOf(web({ refunds: [{ at: '2026-12-02', amount: '30.00', restocked: true }] }), names)
  assert.deepEqual([part!.items, part!.restocked], [[], null])
})

test('what each item was refunded comes to the refund to the cent', () => {
  const lineItems = [line('a', 1, '10.00'), line('b', 1, '10.00'), line('c', 1, '10.00', 50)]
  const [row] = refundsOf(web({ lineItems, refunded: '9.99', refunds: [{ at: '2026-12-02', amount: '9.99', units: [1, 1, 1] }] }), names)
  assert.equal(Math.round(row!.items.reduce((sum, item) => sum + item.amount, 0) * 100), 999)
})

test('the cash part follows the way the money goes back: cards first, then cash', () => {
  const rows = refundsOf(till({ refunded: '70.00', refunds: [{ at: '2026-12-02', amount: '30.00' }, { at: '2026-12-03', amount: '40.00' }] }), names)
  assert.deepEqual(rows.map((row) => row.cash), [0, 30])
})

test('money given back before refunds were kept went back first, so later cash is credited to who gave it', () => {
  const sale = till({ paymentStatus: 'Refunded', refunded: undefined, refunds: [{ at: '2026-12-23T03:00:00.000Z', amount: '60.00', by: 's2' }] })
  sale.pos!.rungAt = '2026-12-23T01:00:00.000Z'
  assert.deepEqual(refundsOf(sale, names).map((row) => [row.by, row.amount, row.cash]), [[null, 40, 0], ['Ben', 60, 60]])
})

for (const there of PLACES) {
  test(`${there.place}: a refund given now, on an online order of today, comes after what was given back before`, (t) => {
    beIn(t, there)
    const rows = refundsOf(web({ date: there.today, refunded: '45.00', refunds: [{ at: there.at, amount: '30.00', by: 'Cy' }] }), names)
    assert.deepEqual(rows.map((row) => [row.amount, row.by, row.day]), [[15, null, there.today], [30, 'Cy', there.today]])
  })
}

test('a refund given at another store counts there', () => {
  const [row] = refundsOf(till({ refunds: [{ at: '2026-12-04T02:00:00.000Z', amount: '30.00', locationId: 'loc-2' }] }), names)
  assert.equal(row!.place, 'loc-2')
})

test('items nobody has said anything about are counted apart from the ones not back in stock', () => {
  const orders = [
    till({ id: 1, refunds: [{ at: '2026-12-02', amount: '30.00', units: [1, 0], restocked: false }] }),
    till({ id: 2, refunds: [{ at: '2026-12-02', amount: '30.00', units: [1, 0] }] }),
  ]
  const rows = orders.flatMap((order) => refundsOf(order, names))
  const totals = refundTotals(rows, [])
  assert.deepEqual([totals.notRestocked.units, totals.stockUnknown], [1, 1])
  assert.deepEqual(byItem(rows).map((row) => [row.units, row.notRestocked, row.stockUnknown]), [[2, 1, 1]])
})

test('every split of the report comes to its total', () => {
  const orders = [
    till({ id: 1, refunded: '30.00', refunds: [{ at: '2026-12-02', amount: '30.00', reason: 'Changed mind', by: 's1', units: [1, 0], restocked: true }] }),
    till({ id: 2, refunded: '40.00', refunds: [{ at: '2026-12-02', amount: '40.00', reason: 'Faulty or damaged', by: 's2', units: [0, 1], restocked: false }] }),
    web({ id: 3, refunded: '5.50', refunds: [{ at: '2026-12-02', amount: '5.50', by: 'Cy' }] }),
    web({ id: 4, paymentStatus: 'Paid', refunded: undefined }),
    web({ id: 5, paymentStatus: 'Voided', refunded: undefined }),
  ]
  const rows = orders.flatMap((order) => refundsOf(order, names))
  const sales = orders.flatMap((order) => saleOf(order, names) ?? [])
  const totals = refundTotals(rows, sales)
  assert.equal(sales.length, 4, 'a voided order brought nothing in')
  assert.deepEqual([totals.amount, totals.count, totals.withoutItem, totals.share], [75.5, 3, 5.5, 75.5 / 400])
  assert.deepEqual(totals.notRestocked, { units: 1, amount: 40 })
  assert.equal(byReason(rows).reduce((sum, row) => sum + row.amount, 0), 75.5)
  assert.equal(byReason(rows).find((row) => row.reason === null)!.amount, 5.5)
  const givers = byGiver(rows, sales)
  assert.equal(givers.reduce((sum, row) => sum + row.amount, 0), 75.5)
  assert.equal(givers.find((row) => row.by === 'Ana')!.share, 30 / 200, 'against both sales Ana rang up')
  assert.equal(givers.find((row) => row.by === 'Ben')!.share, null, 'Ben sold nothing')
  assert.equal(byItem(rows).reduce((sum, row) => sum + row.amount, 0) + totals.withoutItem, 75.5)
  assert.equal(byItem(rows).find((row) => row.sku === 'b')!.mainReason, 'Faulty or damaged')
})

test('nothing sold has no share of sales', () => {
  assert.equal(refundTotals([], []).share, null)
})

test('a list of reasons needs a name for each, once', () => {
  assert.deepEqual(reasonProblems(DEFAULT_REFUND_REASONS).filter(Boolean), [])
  assert.deepEqual(reasonProblems([{ label: 'Other', restock: true }, { label: ' ', restock: true }, { label: 'other ', restock: false }]), [undefined, 'Enter a reason', 'This reason is already in the list'])
})

test('what the browser kept is checked before it is used', () => {
  assert.ok(isOrderRefund({ at: '2026-12-02', amount: '5.00', units: [1], restocked: true, by: 's1', reason: 'Other' }))
  assert.ok(!isOrderRefund({ at: '2026-12-02', amount: 5 }))
  assert.ok(!isOrderRefund({ at: '2026-12-02', amount: '5.00', units: ['1'] }))
  assert.ok(isReasonsByAccount({ a: [...DEFAULT_REFUND_REASONS] }))
  assert.ok(!isReasonsByAccount({ a: [] }), 'an account always has a reason to pick')
  assert.ok(!isReasonsByAccount({ a: [{ label: 'Other' }] }))
})
