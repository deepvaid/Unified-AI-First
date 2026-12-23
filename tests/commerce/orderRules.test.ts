// What may still be done to an order (src/commerce/orderRules.ts), the kept edits of a
// store order (src/commerce/orderEdits.ts) and where its page's stages stand.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { afterRefund, amountRefunded, cancelState, fulfillState, leftToRefund, orderStatusOf, refundedByHand, refundState, skippedText, splitByState, stillToSend } from '../../src/commerce/orderRules.ts'
import type { OrderFacts } from '../../src/commerce/orderRules.ts'
import { isOrderEditsMap, withEdit, withEntries } from '../../src/commerce/orderEdits.ts'
import { canSend, orderStagePosition } from '../../src/commerce/fulfillment.ts'

const order = (patch: Partial<OrderFacts> = {}): OrderFacts => ({ status: 'Processing', fulfillmentStatus: 'Not Ready', paymentStatus: 'Paid', total: '1040.00', ...patch })

test('an order can be cancelled only before it ships', () => {
  assert.deepEqual(cancelState(order()), { allowed: true, reason: '' })
  assert.equal(cancelState(order({ fulfillmentStatus: 'Label Created', paymentStatus: 'Partially Refunded', refunded: '5.00' })).allowed, true)
  assert.equal(cancelState(order({ fulfillmentStatus: 'Shipped' })).reason, 'Already shipped — refund it instead')
  assert.equal(cancelState(order({ fulfillmentStatus: 'Delivered', status: 'Completed' })).allowed, false)
  assert.equal(cancelState(order({ status: 'Completed', fulfillmentStatus: 'Return Requested' })).reason, 'Completed — refund it instead')
  assert.equal(cancelState(order({ status: 'Completed', fulfillmentStatus: 'Fulfilled', paymentStatus: 'Pending' })).reason, 'Already shipped', 'nothing was paid, so nothing to refund instead')
  assert.equal(cancelState(order({ status: 'Cancelled' })).reason, 'Already cancelled')
  assert.equal(cancelState(order({ status: 'Refunded' })).reason, 'Already refunded')
})

test('a register sale is voided, until any of its money is given back', () => {
  const sale = order({ pos: {}, status: 'Completed', fulfillmentStatus: 'Shipped' })
  assert.equal(cancelState(sale).allowed, true)
  assert.equal(cancelState({ ...sale, paymentStatus: 'Partially Refunded', refunded: '10.00' }).allowed, false)
  assert.equal(cancelState({ ...sale, paymentStatus: 'Refunded' }).allowed, false)
})

test('refunds add up to the cent, and stop at the total', () => {
  assert.deepEqual(afterRefund(order(), '5.00'), { refunded: '5.00', paymentStatus: 'Partially Refunded' })
  const part = order({ paymentStatus: 'Partially Refunded', refunded: '5.10' })
  assert.deepEqual([amountRefunded(part), leftToRefund(part), refundState(part).allowed], [5.1, 1034.9, true])
  assert.deepEqual(afterRefund(part, 1034.9), { refunded: '1040.00', paymentStatus: 'Refunded' })
  for (const amount of ['1034.91', '0', '-4', 'x']) assert.equal(afterRefund(part, amount), null, amount)
  assert.equal(afterRefund(order({ paymentStatus: 'Pending' }), '5.00'), null)
  const all = order({ paymentStatus: 'Refunded' })
  assert.deepEqual([amountRefunded(all), leftToRefund(all), refundState(all).reason], [1040, 0, 'Already refunded'])
  assert.equal(refundState(order({ paymentStatus: 'Voided' })).reason, 'Nothing to refund — payment voided')
  assert.equal(refundState(order({ total: '0.00' })).allowed, false)
})

test('a refund is sent by hand when the money arrived outside the store', () => {
  for (const paymentProvider of ['bank_deposit', 'cheque', 'cod'] as const) assert.equal(refundedByHand({ paymentProvider }), true, paymentProvider)
  assert.equal(refundedByHand({ paidOutside: true }), true, 'a sample invoice, a draft marked as paid')
  for (const facts of [{ paymentProvider: 'stripe' }, { paymentProvider: 'maropay' }, {}] as const) assert.equal(refundedByHand(facts), false)
})

test('an order reads Refunded once all its money is back, wherever it had got to, unless it was cancelled', () => {
  for (const status of ['Processing', 'Completed', 'On Hold', 'Refunded']) assert.equal(orderStatusOf(order({ status, paymentStatus: 'Refunded' })), 'Refunded')
  assert.equal(orderStatusOf(order({ status: 'Cancelled', paymentStatus: 'Refunded' })), 'Cancelled')
  assert.equal(orderStatusOf(order({ status: 'Completed', paymentStatus: 'Partially Refunded' })), 'Completed')
})

test('an order still to be sent is not a return, not refunded or cancelled, and not a sale parked at a register', () => {
  assert.deepEqual(['Not Ready', 'Picked', 'Label Created', 'Unapproved'].map((fulfillmentStatus) => stillToSend(order({ fulfillmentStatus }))), [true, true, true, true])
  assert.deepEqual(['Shipped', 'Delivered', 'Return Requested', 'Cancelled'].map((fulfillmentStatus) => stillToSend(order({ fulfillmentStatus }))), [false, false, false, false])
  assert.deepEqual([order({ status: 'Cancelled' }), order({ paymentStatus: 'Refunded' }), order({ status: 'On Hold', pos: {} })].map(stillToSend), [false, false, false])
})

test('only an order still to be sent can be marked fulfilled, or take another step', () => {
  assert.equal(fulfillState(order()).allowed, true)
  assert.equal(fulfillState(order({ fulfillmentStatus: 'Packed', paymentStatus: 'Partially Refunded' })).allowed, true)
  assert.equal(fulfillState(order({ status: 'Cancelled', fulfillmentStatus: 'Cancelled' })).reason, 'Cancelled')
  assert.equal(fulfillState(order({ status: 'On Hold', fulfillmentStatus: 'Cancelled' })).allowed, false, 'its fulfillment was cancelled')
  assert.equal(fulfillState(order({ paymentStatus: 'Refunded' })).reason, 'Refunded')
  assert.equal(fulfillState(order({ fulfillmentStatus: 'Delivered' })).reason, 'Already shipped')
  assert.equal(fulfillState(order({ status: 'Completed', fulfillmentStatus: 'Return Requested' })).allowed, false)
  assert.deepEqual([canSend(order()), canSend(order({ paymentStatus: 'Refunded' })), canSend(order({ status: 'Cancelled' })), canSend(order({ paymentStatus: 'Partially Refunded' }))], [true, false, false, true])
})

test('what an action left out is named, by reason', () => {
  const rows = [1, 2, 3, 4, 5, 6].map((id) => ({ id, ...order(id < 5 ? { status: 'Cancelled' } : id === 5 ? { fulfillmentStatus: 'Shipped' } : {}) }))
  const { allowed, skipped } = splitByState(rows, cancelState, (row) => `#${row.id}`)
  assert.deepEqual(allowed.map((row) => row.id), [6])
  assert.equal(skippedText(skipped), 'Left out: #1, #2, #3 and 1 more (already cancelled), #5 (already shipped).')
  assert.equal(skippedText([]), '')
})

test('a delivered or completed order has every stage behind it', () => {
  assert.equal(orderStagePosition({ status: 'Picked', stage: 'Picked' }, 'Processing'), 1)
  assert.equal(orderStagePosition({ status: 'Shipped', stage: 'Shipped' }, 'Processing'), 4)
  assert.equal(orderStagePosition({ status: 'Delivered', stage: 'Shipped' }, 'Completed'), 5)
  assert.equal(orderStagePosition({ status: 'Shipped', stage: 'Shipped' }, 'Completed'), 5)
})

test('kept edits add up, go back on the timeline once and in order, and are checked when read', () => {
  const note = { kind: 'note' as const, text: 'Called', at: '2026-12-21T09:00:00.000Z' }
  const cancelled = { kind: 'event' as const, text: 'Order cancelled', at: '2026-12-21T11:00:00.000Z' }
  const edits = withEdit(withEdit(withEdit(undefined, {}, note), { tags: ['VIP'] }), { cancelled: true }, cancelled)
  assert.deepEqual(edits, { cancelled: true, tags: ['VIP'], entries: [note, cancelled] })

  const timeline = [{ id: 1, kind: 'event' as const, text: 'Order placed', date: '2026-12-20' }, { id: 2, kind: 'event' as const, text: 'Items packed', date: '2026-12-21', at: '2026-12-21T10:00:00.000Z' }]
  const back = withEntries(timeline, edits.entries)
  assert.deepEqual(back.map((line) => [line.id, line.text]), [[1, 'Order placed'], [3, 'Called'], [2, 'Items packed'], [4, 'Order cancelled']])
  assert.equal(withEntries(back, edits.entries).length, 4)

  assert.equal(isOrderEditsMap({ 'acc:1': edits }), true)
  for (const bad of [null, [], { a: 1 }, { a: { entries: 'x' } }, { a: { entries: [], tags: [1] } }, { a: { entries: [], shippingAddress: { name: 'x' } } }]) assert.equal(isOrderEditsMap(bad), false)
})

test('a line kept on an order is dated the day it was where the merchant is', () => {
  const zone = process.env.TZ
  const dayIn = (tz: string, at: string) => {
    process.env.TZ = tz
    return withEntries([], [{ kind: 'event', text: 'Packed', at }])[0]!.date
  }
  assert.equal(dayIn('America/New_York', '2026-12-25T01:30:00.000Z'), '2026-12-24')
  assert.equal(dayIn('Asia/Kolkata', '2026-12-23T19:00:00.000Z'), '2026-12-24')
  if (zone === undefined) delete process.env.TZ
  else process.env.TZ = zone
})
