import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  formatOrderDate,
  itemsLabel,
  lineTotal,
  money,
  orderSummaryText,
  productsLabel,
  type OrderFacts,
} from '../../src/service/orderSummary.ts'

const item = (product: string, qty: number, price: string, discountPct = 0) => ({
  product, sku: 'SKU-1', qty, price, status: 'Processing', coupon: discountPct ? 'WELCOME20' : null, discountPct,
})

const order = (patch: Partial<OrderFacts> = {}): OrderFacts => ({
  orderNumber: '#10000', date: '2026-11-06', status: 'Processing', fulfillmentStatus: 'Not Ready',
  paymentStatus: 'Paid', subtotal: '129.00', shipping: '0.00', total: '129.00', currency: 'USD', courier: null, trackingNumber: null,
  lineItems: [item('Nike Air Max', 1, '89.00'), item('Hydro Flask', 2, '20.00')],
  ...patch,
})

test('money, dates and item counts read the way a customer would', () => {
  assert.equal(money('12.5'), '$12.50')
  assert.equal(money(1180), '$1,180.00', 'thousands are grouped')
  assert.equal(money('101.50', 'AUD'), 'A$101.50', 'in the order\'s own currency')
  assert.equal(formatOrderDate('2026-11-06'), 'Nov 6, 2026', 'a day key is a local date, not UTC midnight')
  assert.equal(formatOrderDate('not a date'), 'not a date')
  assert.equal(itemsLabel(order()), '3 items', 'units, not lines')
  assert.equal(itemsLabel(order({ lineItems: [item('Mug', 1, '9.00')] })), '1 item')
  assert.equal(lineTotal(item('Mug', 2, '10.00', 20)), 16)
  assert.equal(productsLabel(order()), 'Nike Air Max + 1 more', 'other lines, not units')
  assert.equal(productsLabel(order({ lineItems: [item('Mug', 3, '9.00')] })), 'Mug')
  assert.equal(productsLabel(order({ lineItems: [] })), 'No items')
})

test('the reply summary lists items, total, status and tracking', () => {
  const text = orderSummaryText(order({ courier: 'UPS', trackingNumber: '1Z900000000' }))
  assert.equal(text, [
    'Order #10000 — placed Nov 6, 2026',
    '• Nike Air Max × 1 — $89.00',
    '• Hydro Flask × 2 — $40.00',
    'Total $129.00 · Processing · Payment paid',
    'Tracking: UPS 1Z900000000',
  ].join('\n'))
  const discounted = orderSummaryText(order({ total: '16.00', lineItems: [item('Mug', 2, '10.00', 20)] }))
  assert.ok(discounted.includes('• Mug × 2 — $16.00 (20% off)'), 'a line shows what it cost after its discount')
  const lines = (patch: Partial<OrderFacts>) => orderSummaryText(order(patch)).split('\n').slice(3, -1)
  assert.deepEqual(lines({ shipping: '7.01', total: '136.01' }), ['Shipping $7.01'], 'the lines come to the total')
  assert.deepEqual(lines({ shipping: '5.00', total: '104.00' }), ['Shipping $5.00', 'Discount −$30.00'], 'a discount on the whole order')
  assert.deepEqual(lines({ total: '0.00' }), [], 'nothing charged')
  assert.ok(!orderSummaryText(order()).includes('Tracking'), 'no tracking line before it ships')
})

test('a register sale reads as its receipt does: its store\'s money, and each row under its own name', () => {
  const totals = {
    subtotal: 125, discounts: [{ key: 'order', label: 'Sale discount 20%', amount: -25 }], discountTotal: -25,
    taxMode: 'inclusive' as const, taxes: [{ label: 'GST', rate: 0.1, amount: 9.23 }], total: 100, rounding: 0, surcharge: 1.5, surchargePct: 1.5,
  }
  const sale = (patch: Partial<OrderFacts> = {}, own: Partial<typeof totals> = {}) => orderSummaryText(order({
    orderNumber: 'POS-12050', status: 'Completed', currency: 'AUD', total: '101.50', lineItems: [item('Court sneaker', 1, '125.00', 20)],
    pos: { rungAt: '', locationId: 'loc-bondi', registerId: '', staffId: '', origin: 'in_store', hasReceipt: true, totals: { ...totals, ...own } }, ...patch,
  })).split('\n').slice(1)
  // The line has the discount off already, so it is not taken off twice.
  assert.deepEqual(sale(), [
    '• Court sneaker × 1 — A$100.00 (20% off)',
    'Card surcharge 1.5% A$1.50',
    'Total A$101.50 · Completed · Payment paid',
  ])
  const exclusive = sale({ currency: 'CAD', total: '105.00' }, { taxMode: 'exclusive' as never, taxes: [{ label: 'GST', rate: 0.05, amount: 5 }], surcharge: 0, total: 105 })
  assert.deepEqual(exclusive.slice(1), ['GST 5% CA$5.00', 'Total CA$105.00 · Completed · Payment paid'])
  assert.equal(sale({ status: 'Refunded', paymentStatus: 'Refunded', total: '-101.50' }).at(-1), 'Total A$101.50 · Refunded · Payment refunded')
})
