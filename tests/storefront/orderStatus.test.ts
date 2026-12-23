import { test } from 'node:test'
import assert from 'node:assert/strict'
import { paidWithLine, shopperOrderStatus } from '../../src/storefront/orderStatus.ts'
import type { ShopperOrder } from '../../src/storefront/orderStatus.ts'

// An order as checkout places it: Processing, not ready, paid.
const placed: ShopperOrder = { status: 'Processing', fulfillmentStatus: 'Not Ready', paymentStatus: 'Paid', trackingNumber: null, courier: null }
const status = (over: Partial<ShopperOrder>, invoice?: Parameters<typeof shopperOrderStatus>[1]) => shopperOrderStatus({ ...placed, ...over }, invoice)

test('a new order is being prepared', () => {
  const s = status({})
  assert.deepEqual([s.key, s.label, s.tracking], ['preparing', 'Preparing', null])
  assert.match(s.message, /packing your order/)
  for (const fulfillmentStatus of ['Ready For Fulfillment', 'Unapproved']) assert.equal(status({ fulfillmentStatus }).key, 'preparing')
  assert.equal(status({ status: 'On Hold' }).key, 'preparing')
})

test('a shipped order is on its way, with its tracking when it has one', () => {
  const s = status({ fulfillmentStatus: 'Shipped', trackingNumber: '1Z999', courier: 'UPS' })
  assert.deepEqual([s.key, s.label], ['shipped', 'Shipped'])
  assert.deepEqual(s.tracking, { number: '1Z999', courier: 'UPS' })
  assert.equal(s.message, 'On its way with UPS, tracking number 1Z999.')
  assert.equal(status({ fulfillmentStatus: 'Shipped', trackingNumber: '1Z999' }).message, 'On its way, tracking number 1Z999.')
  assert.equal(status({ fulfillmentStatus: 'Shipped' }).message, 'This order has shipped.')
})

test('a completed order that shipped has been delivered, and so has one being returned', () => {
  const s = status({ status: 'Completed', fulfillmentStatus: 'Shipped', trackingNumber: '1Z1' })
  assert.deepEqual([s.key, s.label], ['delivered', 'Delivered'])
  assert.deepEqual(s.tracking, { number: '1Z1', courier: null })
  assert.equal(status({ fulfillmentStatus: 'Return Requested' }).key, 'delivered')
  // Completed but never shipped (a seed can say so) is still being prepared.
  assert.equal(status({ status: 'Completed' }).key, 'preparing')
})

test('a cancelled order says so first, and whether the payment came back', () => {
  assert.equal(status({ status: 'Cancelled', fulfillmentStatus: 'Cancelled', paymentStatus: 'Voided' }).message, 'This order was cancelled, so nothing will be sent.')
  const refunded = status({ status: 'Cancelled', paymentStatus: 'Refunded' })
  assert.equal(refunded.key, 'cancelled')
  assert.match(refunded.message, /Your payment has been refunded\.$/)
  assert.equal(status({ fulfillmentStatus: 'Cancelled' }).label, 'Cancelled')
})

test('an order whose payment failed or was voided is not being packed: it waits on the payment', () => {
  for (const paymentStatus of ['Failed', 'Voided']) {
    const s = status({ paymentStatus })
    assert.deepEqual([s.key, s.label, s.tracking], ['payment-problem', 'Payment not received', null], paymentStatus)
    assert.match(s.message, /will not be sent until it is paid\. Please contact us\.$/)
  }
  // A cancel still says so first, and a parcel already sent is still on its way.
  assert.equal(status({ status: 'Cancelled', paymentStatus: 'Failed' }).key, 'cancelled')
  assert.equal(status({ fulfillmentStatus: 'Shipped', paymentStatus: 'Failed' }).key, 'shipped')
})

test('an order still waiting for its money says so, except cash on delivery, which is paid on arrival', () => {
  for (const paymentProvider of ['bank_deposit', 'cheque', 'maropay', undefined]) {
    const s = status({ paymentStatus: 'Pending', paymentProvider })
    assert.deepEqual([s.key, s.label, s.tracking], ['awaiting-payment', 'Awaiting payment', null], String(paymentProvider))
    assert.match(s.message, /as soon as your payment arrives/)
  }
  assert.equal(status({ paymentStatus: 'Pending', paymentProvider: 'cod' }).key, 'preparing')
  assert.equal(status({ fulfillmentStatus: 'Shipped', paymentStatus: 'Pending', paymentProvider: 'cod' }).key, 'shipped')
  // An authorised payment is taken when the order ships, and a dispute leaves the order where it is.
  assert.equal(status({ paymentStatus: 'Authorised' }).key, 'preparing')
  assert.equal(status({ paymentStatus: 'Disputed' }).key, 'preparing')
})

test('an order on account ships before it is paid: it is being packed, and says when its invoice is due', () => {
  const invoice = { number: 'INV-1004', due: '2027-01-21' }
  const s = status({ paymentStatus: 'Pending', paymentProvider: 'bank_deposit' }, invoice)
  assert.deepEqual([s.key, s.label], ['preparing', 'Preparing'])
  assert.equal(s.message, 'We are packing your order. Its tracking number shows here once it ships. Invoice INV-1004 is due Jan 21, 2027.')
  assert.equal(status({ fulfillmentStatus: 'Shipped', paymentStatus: 'Pending' }, invoice).key, 'shipped')
  // Paid, it reads as any paid order; cancelled, its invoice is voided and nothing is due.
  assert.doesNotMatch(status({}, { ...invoice, receipt: { date: '2026-12-23', method: 'Cheque' } }).message, /INV-1004/)
  assert.equal(status({ status: 'Cancelled', paymentStatus: 'Voided' }, { ...invoice, voidedOn: '2026-12-23' }).key, 'cancelled')
})

test('a fully refunded order is refunded; a partial refund leaves the order where it was', () => {
  assert.equal(status({ status: 'Refunded', paymentStatus: 'Refunded' }).key, 'refunded')
  assert.equal(status({ status: 'Completed', fulfillmentStatus: 'Shipped', paymentStatus: 'Refunded' }).label, 'Refunded')
  assert.equal(status({ status: 'Completed', fulfillmentStatus: 'Shipped', paymentStatus: 'Partially Refunded' }).key, 'delivered')
})

test('the payment line says paid only of an order that is; one paid outside the store says how to pay', () => {
  const line = (over: Partial<ShopperOrder>) => paidWithLine({ ...placed, paymentMethod: 'Direct bank transfer', paymentProvider: 'bank_deposit', ...over })
  assert.equal(line({ paymentStatus: 'Pending' }), 'Pay by Direct bank transfer')
  assert.equal(line({ paymentStatus: 'Pending', paymentProvider: 'cod' }), 'Pay by Direct bank transfer')
  for (const paymentStatus of ['Paid', 'Partially Refunded', 'Refunded']) assert.equal(line({ paymentStatus }), 'Paid with Direct bank transfer')
  assert.equal(line({ paymentStatus: 'Pending', status: 'Cancelled' }), '')
  assert.equal(line({ paymentStatus: 'Refunded', status: 'Cancelled' }), 'Paid with Direct bank transfer')
  // A bank debit on its way reads as on the receipt; a card that was never charged says nothing.
  assert.equal(line({ paymentStatus: 'Pending', paymentProvider: 'stripe' }), 'Paid with Direct bank transfer')
  assert.equal(line({ paymentStatus: 'Voided', paymentProvider: 'stripe' }), '')
  assert.equal(line({ paymentMethod: '—' }), '')
})
