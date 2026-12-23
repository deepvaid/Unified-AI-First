import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toCsv } from '../../src/utils/exportCsv.ts'
import { VITAHEAL_PLANS, VITAHEAL_STARTER_KIT_ID, VITAHEAL_UNWIND_REFILL_ID, vitahealProducts, vitahealSubscriptions } from '../../src/storefront/vitahealDemo.ts'
import { cancel, contractFromLine, pause, skipDate } from '../../src/subscriptions/contracts.ts'
import type { SubscriptionContract } from '../../src/subscriptions/contracts.ts'
import { ORDER_KINDS, UPCOMING_ORDER_COLUMNS, orderKind, packedLine, upcomingOrders } from '../../src/subscriptions/orders.ts'
import { linePlan, planForProduct, renewalStep } from '../../src/subscriptions/plans.ts'
import type { SubscriptionPlan } from '../../src/subscriptions/plans.ts'

const [THREE_MONTH, MONTHLY] = VITAHEAL_PLANS as [SubscriptionPlan, SubscriptionPlan]
const TODAY = '2026-11-18'
const WEEKLY: SubscriptionPlan = { ...MONTHLY, id: 'plan-weekly', name: 'Weekly', intervalUnit: 'week' }

function subscribed(id: string, plan: SubscriptionPlan, started: string, over: Partial<SubscriptionContract> = {}, productId = 2005): SubscriptionContract {
  const products = vitahealProducts()
  const product = products.find((p) => p.id === productId)!
  const sold = planForProduct(plan, productId)
  return {
    ...contractFromLine({
      id, number: id.replace('sub-', 'S-'), channelId: 'vitaheal-demo',
      customer: { name: 'Linnea Berg', email: 'linnea.berg@example.com' },
      productId,
      line: { product: product.name, sku: product.sku, qty: 1, price: '22.39', plan: linePlan(sold, renewalStep(sold, productId, products, 'USD')) },
      currency: 'USD', paymentMethod: 'Visa •••• 4242', methodId: 'card', order: { id: 1, number: '#1' }, date: started,
    }),
    ...over,
  }
}

test('an order’s kind is read from its tags', () => {
  assert.deepEqual(ORDER_KINDS, ['One-time', 'Subscription first order', 'Subscription recurring'])
  assert.equal(orderKind([]), 'One-time')
  assert.equal(orderKind(['VIP', 'Wholesale']), 'One-time')
  assert.equal(orderKind(['Subscription']), 'Subscription first order')
  assert.equal(orderKind(['Subscription', 'Renewal']), 'Subscription recurring')
})

test('the next 30 days count every charge date: a weekly plan’s four or five, a monthly plan’s one', () => {
  // Weekly from 12 Nov: 19 and 26 Nov, 3, 10 and 17 Dec, all within 18 Nov to 18 Dec.
  const weekly = subscribed('sub-4001', WEEKLY, '2026-11-12')
  // Monthly from 25 Oct: 25 Nov only; 25 Dec is past the 30 days.
  const monthly = subscribed('sub-4002', MONTHLY, '2026-10-25')
  const rows = upcomingOrders([weekly, monthly], TODAY)
  assert.deepEqual(rows, [{ productId: 2005, product: 'Vitaheal Electrolytes', sku: 'VTH-ELE-LEM', orders: 6, units: 6, firstOn: '2026-11-19' }])
  assert.equal(upcomingOrders([weekly], TODAY)[0]!.orders, 5)
  assert.equal(upcomingOrders([monthly], TODAY)[0]!.orders, 1)
})

test('renewals are counted by the product they ship, with their units; skipped, paused and cancelled ones are not', () => {
  // The kit on the 3-month supply from 30 Aug: its renewal on 30 Nov ships three Unwind refill bags.
  const kit = subscribed('sub-4003', THREE_MONTH, '2026-08-30', {}, VITAHEAL_STARTER_KIT_ID)
  const twoKits = { ...subscribed('sub-4004', THREE_MONTH, '2026-08-30', {}, VITAHEAL_STARTER_KIT_ID), qty: 2 }
  assert.deepEqual(upcomingOrders([kit, twoKits], TODAY), [
    { productId: VITAHEAL_UNWIND_REFILL_ID, product: 'Unwind Refill', sku: 'VTH-UNW-RFL', orders: 2, units: 9, firstOn: '2026-11-30' },
  ])
  const weekly = subscribed('sub-4005', WEEKLY, '2026-11-12')
  assert.equal(upcomingOrders([skipDate(weekly, '2026-12-03', TODAY, 'customer')], TODAY)[0]!.orders, 4)
  assert.deepEqual(upcomingOrders([pause(weekly, TODAY, 'merchant'), cancel(weekly, 'Too expensive', TODAY, 'merchant')], TODAY), [])
})

test('a charge date that passed with no one charging it is due today; a held renewal counts once, on its next try', () => {
  // Monthly from 1 Sep: due 1 Oct, never charged. Today, then 18 Dec, one month on.
  const overdue = subscribed('sub-4006', MONTHLY, '2026-09-01')
  assert.deepEqual(upcomingOrders([overdue], TODAY), [{ productId: 2005, product: 'Vitaheal Electrolytes', sku: 'VTH-ELE-LEM', orders: 2, units: 2, firstOn: TODAY }])
  const failure = { reason: 'out_of_stock' as const, attempts: 1, lastAttemptOn: '2026-11-15', nextRetryOn: '2026-11-20' }
  const held = subscribed('sub-4007', MONTHLY, '2026-10-15', { status: 'Payment failed', failure })
  assert.deepEqual(upcomingOrders([held], TODAY).map((r) => [r.orders, r.firstOn]), [[1, '2026-11-20']])
  // A try that is overdue is today; no tries left, nothing.
  assert.deepEqual(upcomingOrders([{ ...held, failure: { ...failure, nextRetryOn: '2026-11-16' } }], TODAY).map((r) => r.firstOn), [TODAY])
  assert.deepEqual(upcomingOrders([{ ...held, failure: { ...failure, nextRetryOn: null } }], TODAY), [])
})

test('the seeded store’s next 30 days come out as a CSV a merchant can plan stock from', () => {
  const rows = upcomingOrders(vitahealSubscriptions(TODAY), TODAY)
  for (const row of rows) assert.ok(row.orders >= 1 && row.units >= row.orders)
  // The renewal held for stock is in it: the very product the merchant needs more of.
  assert.ok(rows.some((row) => row.product === 'Clear Focus Refill'), JSON.stringify(rows.map((row) => row.product)))
  const csv = toCsv(rows, UPCOMING_ORDER_COLUMNS)
  assert.equal(csv.split('\n')[0], 'Product,SKU,Orders,Units,First order')
  assert.equal(csv.split('\n').length, rows.length + 1)
})

test('the warehouse packs units, not deliveries: two of a 3-month supply is six', () => {
  assert.deepEqual(packedLine({ qty: 2, price: '83.97', plan: linePlan(THREE_MONTH) }), { qty: 6, unitPrice: 27.99 })
  assert.deepEqual(packedLine({ qty: 2, price: '31.99', plan: linePlan(MONTHLY) }), { qty: 2, unitPrice: 31.99 })
  assert.deepEqual(packedLine({ qty: 3, price: '39.99' }), { qty: 3, unitPrice: 39.99 })
})
