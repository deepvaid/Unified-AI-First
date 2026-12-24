import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fromDecimal, toDecimal } from '../../src/maropay/money.ts'
import {
  VITAHEAL_CHANNEL_ID, VITAHEAL_CLEAR_FOCUS_REFILL_ID, VITAHEAL_PLANS, VITAHEAL_STARTER_KIT_ID, VITAHEAL_UNWIND_REFILL_ID,
  vitahealProducts, vitahealSubscriptionOrders, vitahealSubscriptions,
} from '../../src/storefront/vitahealDemo.ts'
import {
  CANCEL_REASONS, FAILURE_REASON_LABELS, allowedActions, cancel, cancelOpensOn, changePlan, chargeAmount, contractFromLine, contractsFor,
  contractsOfOrder, dayLabel, deliveryName, failedChargeText, failureText, nextContractNumber, orderSequence, ordersPlaced, pause, pauseFor, recordFailure, recordRenewal, renewalLine, reschedule,
  rescheduleError, resume, setAddress, setQty, statusLabel, skipDate, skipNext, statusCounts, swapProduct, swappedSinceFailure, upcomingCharges,
} from '../../src/subscriptions/contracts.ts'
import type { SubscriptionContract } from '../../src/subscriptions/contracts.ts'
import { linePlan, planForProduct, renewalStep, renewalStepOf } from '../../src/subscriptions/plans.ts'
import type { SubscriptionPlan } from '../../src/subscriptions/plans.ts'

const [THREE_MONTH, MONTHLY] = VITAHEAL_PLANS as [SubscriptionPlan, SubscriptionPlan]
const TODAY = '2026-11-18'

/** Electrolytes on the 3-month supply, bought today: the build prompt's S7 purchase. */
function bought(): SubscriptionContract {
  return contractFromLine({
    id: 'sub-2001',
    number: 'S-2001',
    channelId: VITAHEAL_CHANNEL_ID,
    customer: { name: 'Linnea Berg', email: 'linnea.berg@example.com' },
    productId: 2005,
    line: { product: 'Vitaheal Electrolytes', sku: 'VTH-ELE-LEM', qty: 1, price: '585.90', plan: linePlan(THREE_MONTH) },
    currency: 'SEK',
    paymentMethod: 'Visa •••• 4242',
    methodId: 'card',
    order: { id: 900003, number: '#20003' },
    date: TODAY,
  })
}

test('a line bought in a variant keeps it on the subscription; a line without a choice keeps none', () => {
  assert.equal('variantId' in bought(), false)
  assert.equal('variantTitle' in bought(), false)
  const starter = contractFromLine({
    id: 'sub-2002',
    number: 'S-2002',
    channelId: VITAHEAL_CHANNEL_ID,
    customer: { name: 'Linnea Berg', email: 'linnea.berg@example.com' },
    productId: 2005,
    line: { product: 'Vitaheal Electrolytes', sku: 'VTH-ELE-STA', qty: 1, price: '104.97', plan: linePlan(THREE_MONTH), variantId: 20053, variantTitle: 'Starter Pack (both flavours)' },
    currency: 'USD',
    paymentMethod: 'Visa •••• 4242',
    methodId: 'card',
    order: { id: 900004, number: '#20004' },
    date: TODAY,
  })
  assert.equal(starter.variantId, 20053)
  assert.equal(starter.variantTitle, 'Starter Pack (both flavours)')
  assert.equal(starter.sku, 'VTH-ELE-STA')
  // An action keeps it.
  assert.equal(skipNext(starter, TODAY, 'customer').variantTitle, 'Starter Pack (both flavours)')
})

test('a checkout line on a plan starts an active subscription, charged again one interval later', () => {
  const contract = bought()
  assert.equal(contract.status, 'Active')
  assert.equal(contract.startedOn, TODAY)
  assert.equal(contract.nextChargeOn, '2027-02-18')
  assert.equal(contract.history.length, 1)
  assert.deepEqual(contract.history[0]!.order, { id: 900003, number: '#20003' })
  assert.equal(toDecimal(chargeAmount(contract)), '585.90')
  assert.equal(toDecimal(chargeAmount({ ...contract, qty: 2 })), '1171.80')
})

// ── The build prompt's acceptance cases (S8) ─────────────────────────────────

test('skipping moves the next charge by one interval and says so in the history', () => {
  const skipped = skipNext(bought(), TODAY, 'customer')
  assert.equal(skipped.nextChargeOn, '2027-05-18')
  assert.equal(skipped.status, 'Active')
  assert.equal(skipped.history[0]!.text, 'Skipped the delivery of 18 Feb 2027. Next charge 18 May 2027')
  assert.equal(skipped.history[0]!.actor, 'customer')
  assert.equal(skipNext(skipped, TODAY, 'merchant').nextChargeOn, '2027-08-18')
})

test('cancelling needs a reason, ends the charges and records who did it and why', () => {
  assert.equal(cancel(bought(), '  ', TODAY, 'merchant').status, 'Active')
  const cancelled = cancel(bought(), CANCEL_REASONS[0], TODAY, 'merchant')
  assert.equal(cancelled.status, 'Cancelled')
  assert.equal(cancelled.nextChargeOn, null)
  assert.equal(cancelled.cancelReason, 'Too expensive')
  assert.equal(cancelled.history[0]!.text, 'Cancelled. Reason: Too expensive')
  assert.deepEqual(allowedActions(cancelled), [])
  assert.equal(cancel(cancelled, 'Something else', TODAY, 'merchant'), cancelled)
})

test('a renewal records its order and moves the next charge on', () => {
  const renewed = recordRenewal(bought(), { id: 900010, number: '#20010' }, TODAY, 'merchant')
  // Charged early: the following charge keeps its place, one interval after the date that was due.
  assert.equal(renewed.nextChargeOn, '2027-05-18')
  assert.deepEqual(renewed.history[0]!.order, { id: 900010, number: '#20010' })
  assert.match(renewed.history[0]!.text, /^Renewal charged to Visa •••• 4242: order #20010\. Next charge 18 May 2027$/)
  assert.deepEqual(contractsOfOrder([renewed], 900010).map((c) => c.id), ['sub-2001'])
  assert.deepEqual(contractsOfOrder([renewed], 900003).map((c) => c.id), ['sub-2001'])
  assert.deepEqual(contractsOfOrder([renewed], 1), [])
  // The first order is order 1, the renewal order 2; an order it did not place has no number.
  assert.deepEqual([orderSequence(renewed, 900003), orderSequence(renewed, 900010), orderSequence(renewed, 1)], [1, 2, null])
})

test('an order with two lines on plans started two subscriptions, and finds both', () => {
  const first = bought()
  const second = { ...bought(), id: 'sub-2002', number: 'S-2002' }
  const other = contractFromLine({
    id: 'sub-2003', number: 'S-2003', channelId: VITAHEAL_CHANNEL_ID, customer: first.customer, productId: 2005,
    line: { product: 'Vitaheal Electrolytes', sku: 'VTH-ELE-LEM', qty: 1, price: '22.39', plan: linePlan(MONTHLY) },
    currency: 'USD', paymentMethod: 'Visa •••• 4242', methodId: 'card', order: { id: 900004, number: '#20004' }, date: TODAY,
  })
  assert.deepEqual(contractsOfOrder([first, other, second], 900003).map((c) => c.number), ['S-2001', 'S-2002'])
})

test('a skipped delivery or a change places no order, so the order numbers count only orders', () => {
  const renewed = recordRenewal(skipNext(bought(), TODAY, 'customer'), { id: 900011, number: '#20011' }, TODAY, 'merchant')
  assert.equal(orderSequence(renewed, 900011), 2)
})

test('every failure reason has a short label for the list', () => {
  assert.deepEqual(FAILURE_REASON_LABELS, { payment: 'Card declined', out_of_stock: 'Out of stock', product_removed: 'No longer sold' })
})

test('the shopper reads a renewal the store cannot send as on hold; a declined card and every other status as they are', () => {
  const due = { ...bought(), nextChargeOn: TODAY }
  assert.equal(statusLabel(recordFailure(due, 'out_of_stock', TODAY, 'merchant')), 'On hold')
  assert.equal(statusLabel(recordFailure(due, 'product_removed', TODAY, 'merchant')), 'On hold')
  assert.equal(statusLabel(recordFailure(due, 'payment', TODAY, 'merchant')), 'Payment failed')
  // Saved before reasons existed: a failed payment.
  assert.equal(statusLabel({ status: 'Payment failed' }), 'Payment failed')
  assert.equal(statusLabel(bought()), 'Active')
  assert.equal(statusLabel(pause(bought(), TODAY, 'customer')), 'Paused')
})

// ── The other actions ────────────────────────────────────────────────────────

test('a failed payment that is retried becomes active again, counted from the day it was paid', () => {
  const failed = recordFailure({ ...bought(), nextChargeOn: '2026-11-10' }, 'payment', '2026-11-10', 'merchant')
  assert.deepEqual(allowedActions(failed), ['retry', 'swap', 'cancel'])
  const retried = recordRenewal(failed, { id: 900011, number: '#20011' }, TODAY, 'merchant')
  assert.equal(retried.status, 'Active')
  assert.equal(retried.nextChargeOn, '2027-02-18')
  assert.equal('failure' in retried, false, 'the failure is cleared once paid')
})

test('pausing keeps the charge date for later; resuming brings it back, or uses today when it has passed', () => {
  const paused = pause(bought(), TODAY, 'merchant')
  assert.equal(paused.status, 'Paused')
  assert.deepEqual(allowedActions(paused), ['resume', 'cancel'])
  assert.equal(skipNext(paused, TODAY, 'customer'), paused)
  assert.equal(recordRenewal(paused, { id: 1, number: '#1' }, TODAY, 'merchant'), paused)

  const soon = resume(paused, '2026-12-01', 'customer')
  assert.equal(soon.status, 'Active')
  assert.equal(soon.nextChargeOn, '2027-02-18')
  const late = resume(paused, '2027-03-05', 'customer')
  assert.equal(late.nextChargeOn, '2027-03-05')
  assert.equal(late.history[0]!.text, 'Resumed. Next charge 5 Mar 2027')
})

test('the next charge can be moved to a later day, never to today or the past', () => {
  assert.equal(rescheduleError('2026-11-19', TODAY), null)
  assert.equal(rescheduleError(TODAY, TODAY), 'Choose a date after today.')
  assert.equal(rescheduleError('2026-01-01', TODAY), 'Choose a date after today.')
  assert.equal(rescheduleError('', TODAY), 'Choose a date.')
  assert.equal(rescheduleError('2026-13-40', TODAY), 'Choose a date.')
  const moved = reschedule(bought(), '2027-03-01', TODAY, 'merchant')
  assert.equal(moved.nextChargeOn, '2027-03-01')
  assert.equal(moved.history[0]!.text, 'Next charge moved to 1 Mar 2027')
  assert.equal(reschedule(bought(), TODAY, TODAY, 'merchant').history.length, 1)
})

test('changing plan takes the new plan’s price for the product’s unit price', () => {
  const monthly = changePlan(bought(), MONTHLY, fromDecimal('279.00', 'SEK'), TODAY, 'customer')
  assert.equal(monthly.plan.id, MONTHLY.id)
  assert.equal(monthly.price, '223.20')
  assert.equal(monthly.nextChargeOn, '2027-02-18')
  assert.equal(monthly.history[0]!.text, 'Plan changed from 3-month supply to Monthly subscription (1 unit every month)')
  assert.equal(changePlan(monthly, MONTHLY, fromDecimal('279.00', 'SEK'), TODAY, 'customer'), monthly)
})

test('an action never changes the subscription it was given', () => {
  const contract = bought()
  const before = JSON.stringify(contract)
  skipNext(contract, TODAY, 'customer')
  pause(contract, TODAY, 'customer')
  cancel(contract, 'Too expensive', TODAY, 'customer')
  assert.equal(JSON.stringify(contract), before)
})

test('each status offers its own actions, to the merchant and to the shopper', () => {
  assert.deepEqual(allowedActions({ status: 'Active' }), ['skip', 'reschedule', 'pause', 'changePlan', 'swap', 'quantity', 'address', 'charge', 'cancel'])
  assert.deepEqual(allowedActions({ status: 'Paused' }), ['resume', 'cancel'])
  assert.deepEqual(allowedActions({ status: 'Payment failed' }), ['retry', 'swap', 'cancel'])
  assert.deepEqual(allowedActions({ status: 'Cancelled' }), [])
  // The shopper orders now ('charge') but never moves the date or swaps the product.
  assert.deepEqual(allowedActions({ status: 'Active' }, 'customer'), ['skip', 'pause', 'changePlan', 'quantity', 'address', 'charge', 'cancel'])
  assert.deepEqual(allowedActions({ status: 'Paused' }, 'customer'), ['resume', 'cancel'])
  assert.deepEqual(allowedActions({ status: 'Payment failed' }, 'customer'), ['retry', 'cancel'])
})

test('dates read day first', () => {
  assert.equal(dayLabel('2027-02-18'), '18 Feb 2027')
  assert.equal(dayLabel('2027-02-18T10:00:00Z'), '18 Feb 2027')
})

// ── The Vitaheal (demo) subscribers ──────────────────────────────────────────

test('the demo store has nine subscribers, with every status to show', () => {
  const seeded = vitahealSubscriptions(TODAY)
  assert.equal(seeded.length, 9)
  assert.deepEqual(statusCounts(seeded), { Active: 5, Paused: 1, Cancelled: 1, 'On hold': 1, 'Payment failed': 1 })
  assert.equal(new Set(seeded.map((c) => c.number)).size, 9)
  assert.equal(nextContractNumber(seeded), 'S-1010')
  assert.equal(nextContractNumber([]), 'S-1001')
  for (const c of seeded) {
    assert.equal(c.channelId, VITAHEAL_CHANNEL_ID)
    assert.match(c.customer.email, /@example\.com$/)
    assert.equal(c.customer.address?.country, 'United States')
    assert.match(c.customer.address?.region ?? '', /^[A-Z]{2}$/, `${c.number} has a state`)
    assert.equal(c.currency, 'USD')
    assert.ok(c.history.length >= 1 && c.history.at(-1)!.text === 'Subscription started', `${c.number} starts its history`)
    assert.ok(c.history.every((e, i, all) => i === 0 || e.date <= all[i - 1]!.date), `${c.number} history is newest first`)
  }
})

test('their dates follow the day the store is opened', () => {
  for (const today of [TODAY, '2027-06-30', '2028-02-29']) {
    for (const c of vitahealSubscriptions(today)) {
      if (c.status === 'Active' || c.status === 'Paused') assert.ok(c.nextChargeOn! > today, `${c.number} is charged after ${today}`)
      if (c.status === 'Payment failed') assert.ok(c.nextChargeOn! <= today, `${c.number} failed on or before ${today}`)
      if (c.status === 'Cancelled') assert.equal(c.nextChargeOn, null)
      assert.ok(c.startedOn < today)
    }
  }
})

test('a seeded price is the plan’s price for the product: Electrolytes monthly is $22.39', () => {
  const jacob = vitahealSubscriptions(TODAY).find((c) => c.customer.name === 'Jacob Turner')!
  assert.equal(jacob.product, 'Vitaheal Electrolytes')
  assert.equal(jacob.price, '22.39')
  assert.equal(jacob.currency, 'USD')
  assert.equal(jacob.plan.name, 'Monthly subscription')
})

test('a shopper sees their own subscriptions in a store, whatever the case of the email', () => {
  const all = [...vitahealSubscriptions(TODAY), bought(), { ...bought(), id: 'sub-2002', number: 'S-2002', status: 'Cancelled' as const }]
  const mine = contractsFor(all, VITAHEAL_CHANNEL_ID, ' Linnea.Berg@Example.com ')
  assert.deepEqual(mine.map((c) => c.status), ['Active', 'Cancelled'])
  assert.equal(contractsFor(all, 'neelam-store', 'linnea.berg@example.com').length, 0)
  assert.equal(contractsFor(all, VITAHEAL_CHANNEL_ID, 'nobody@example.com').length, 0)
})

// ── Subscriptions for BKM: renewal rules, minimum orders, failed renewals ───

const products = vitahealProducts()
const KIT_PLAN = planForProduct(THREE_MONTH, VITAHEAL_STARTER_KIT_ID)
const ADDRESS = { line1: '418 Maple Avenue', city: 'Minneapolis', region: 'MN', postalCode: '55401', country: 'United States' }

/** The Unwind starter kit on the 3-month supply, bought today: $69.99 now, then three refill bags. */
function kit(): SubscriptionContract {
  return contractFromLine({
    id: 'sub-2101',
    number: 'S-2101',
    channelId: VITAHEAL_CHANNEL_ID,
    customer: { name: 'Linnea Berg', email: 'linnea.berg@example.com', address: { ...ADDRESS } },
    productId: VITAHEAL_STARTER_KIT_ID,
    line: { product: 'Unwind Starter Kit', sku: 'VTH-UNW-KIT', qty: 1, price: '69.99', plan: linePlan(KIT_PLAN, renewalStep(KIT_PLAN, VITAHEAL_STARTER_KIT_ID, products, 'USD')) },
    currency: 'USD',
    paymentMethod: 'Visa •••• 4242',
    methodId: 'card',
    order: { id: 900020, number: '#20020' },
    date: TODAY,
  })
}
const renew = (c: SubscriptionContract, n: number, on = TODAY) => recordRenewal(c, { id: 900100 + n, number: `#2010${n}` }, on, 'merchant')

test('the kit first, then refills: every renewal ships three Unwind refill bags at the plan’s price', () => {
  const c = kit()
  assert.equal(c.product, 'Unwind Starter Kit')
  assert.equal(c.price, '69.99')
  assert.equal(ordersPlaced(c), 1)
  // What the next charge takes is the refills', not the kit's.
  assert.equal(toDecimal(chargeAmount(c)), '83.97')
  const first = renewalLine(c, products)
  assert.equal(first.blocked, null)
  assert.deepEqual({ ...first.line, plan: first.line.plan.unitsPerDelivery }, {
    productId: VITAHEAL_UNWIND_REFILL_ID, variantId: VITAHEAL_UNWIND_REFILL_ID * 10 + 1, product: 'Unwind Refill', sku: 'VTH-UNW-RFL', qty: 1, price: '83.97', plan: 3,
  })
  // And the one after: still refills, never the kit again.
  const renewed = renew(c, 1)
  assert.equal(ordersPlaced(renewed), 2)
  assert.equal(renewed.history[0]!.kind, 'renewal')
  assert.equal(renewalLine(renewed, products).line.product, 'Unwind Refill')
})

test('a skipped order places no order: the count and the renewal step stay, and cancelling opens a delivery later', () => {
  const c = kit()
  assert.equal(cancelOpensOn(c), '2027-05-18')
  const skipped = skipNext(c, TODAY, 'customer')
  assert.equal(ordersPlaced(skipped), 1)
  assert.deepEqual(renewalLine(skipped, products).line, renewalLine(c, products).line)
  assert.equal(cancelOpensOn(skipped), '2027-08-18')
})

test('a later edit of the plan does not change an existing subscriber’s renewal or minimum', () => {
  const c = kit()
  const edited: SubscriptionPlan = {
    ...THREE_MONTH, discountPct: 10, minOrders: 6,
    renewals: [{ sourceProductId: VITAHEAL_STARTER_KIT_ID, firstUnits: 1, renewsAs: { productId: VITAHEAL_CLEAR_FOCUS_REFILL_ID, qty: 2 } }],
  }
  // A new subscriber gets the edited rule …
  const now = planForProduct(edited, VITAHEAL_STARTER_KIT_ID)
  assert.equal(renewalStep(now, VITAHEAL_STARTER_KIT_ID, products, 'USD')!.name, 'Clear Focus Refill')
  // … the existing one keeps what they bought.
  assert.equal(renewalLine(c, products).line.product, 'Unwind Refill')
  assert.equal(c.plan.minOrders, 3)
  assert.equal(cancelOpensOn(c), '2027-05-18')
  // Moving plan keeps the minimum agreed at the start.
  const moved = changePlan(bought(), MONTHLY, fromDecimal('279.00', 'SEK'), TODAY, 'merchant')
  assert.equal(moved.plan.minOrders, 3)
})

test('moving from a plan without a minimum onto the 3-month supply takes on its three orders, counted from the move', () => {
  const monthly = contractFromLine({
    id: 'sub-2003', number: 'S-2003', channelId: VITAHEAL_CHANNEL_ID, customer: { name: 'Olivia Bennett', email: 'olivia.bennett@example.com' },
    productId: 2006, line: { product: 'Clear Focus', sku: 'VTH-CF', qty: 1, price: '32.79', plan: linePlan(MONTHLY) },
    currency: 'USD', paymentMethod: 'Visa •••• 4242', methodId: 'card', order: { id: 900030, number: '#20030' }, date: TODAY,
  })
  assert.equal('minOrders' in monthly.plan, false)
  assert.ok(allowedActions(monthly, 'customer').includes('cancel'))
  const moved = changePlan(monthly, THREE_MONTH, fromDecimal('40.99', 'USD'), TODAY, 'customer')
  // One order placed on the monthly plan, then three on the 3-month supply.
  assert.equal(moved.plan.minOrders, 4)
  assert.ok(!allowedActions(moved, 'customer').includes('cancel'))
  assert.equal(cancel(moved, 'Too expensive', TODAY, 'customer'), moved)
  const third = renew(renew(renew(moved, 1, '2027-02-18'), 2, '2027-05-18'), 3, '2027-08-18')
  assert.ok(!allowedActions(renew(renew(moved, 1, '2027-02-18'), 2, '2027-05-18'), 'customer').includes('cancel'))
  assert.ok(allowedActions(third, 'customer').includes('cancel'))
  // A move between two plans without a minimum takes none.
  const { minOrders: _min, ...noMinimum } = THREE_MONTH
  assert.equal('minOrders' in changePlan(monthly, { ...noMinimum, id: 'plan-other' }, fromDecimal('40.99', 'USD'), TODAY, 'customer').plan, false)
})

test('the shopper cannot cancel before the third order; the merchant can, at any time', () => {
  const c = kit()
  assert.ok(!allowedActions(c, 'customer').includes('cancel'))
  assert.ok(allowedActions(c, 'merchant').includes('cancel'))
  assert.equal(cancel(c, 'Too expensive', TODAY, 'customer'), c, 'the rule refuses it too')
  assert.equal(cancel(c, 'Too expensive', TODAY, 'merchant').status, 'Cancelled')
  assert.deepEqual(allowedActions(pause(c, TODAY, 'merchant'), 'customer'), ['resume'])
  // The third order placed: it opens.
  const third = renew(renew(c, 1, '2027-02-18'), 2, '2027-05-18')
  assert.equal(ordersPlaced(third), 3)
  assert.equal(cancelOpensOn(third), null)
  assert.ok(allowedActions(third, 'customer').includes('cancel'))
  assert.equal(cancel(third, 'Too expensive', '2027-05-20', 'customer').status, 'Cancelled')
  // A plan without a minimum: any time.
  assert.equal(cancelOpensOn({ ...c, plan: linePlan(MONTHLY) }), null)
})

test('a renewal that is not charged waits with its reason, its tries and the next one: 1, 3 and 7 days later', () => {
  const once = recordFailure(kit(), 'out_of_stock', TODAY, 'merchant')
  assert.equal(once.status, 'Payment failed')
  assert.deepEqual(once.failure, { reason: 'out_of_stock', attempts: 1, lastAttemptOn: TODAY, nextRetryOn: '2026-11-19', product: 'Unwind Refill' })
  assert.equal(once.history[0]!.text, 'Renewal not charged: Unwind Refill is out of stock. Next try 19 Nov 2026')
  assert.equal(once.nextChargeOn, kit().nextChargeOn, 'the charge date keeps its place')
  const twice = recordFailure(once, 'out_of_stock', '2026-11-19', 'merchant')
  assert.equal(twice.failure!.nextRetryOn, '2026-11-22')
  const thrice = recordFailure(twice, 'out_of_stock', '2026-11-22', 'merchant')
  assert.equal(thrice.failure!.nextRetryOn, '2026-11-29')
  const spent = recordFailure(thrice, 'out_of_stock', '2026-11-29', 'merchant')
  assert.deepEqual([spent.failure!.attempts, spent.failure!.nextRetryOn], [4, null])
  assert.match(spent.history[0]!.text, /No more tries$/)
  // Said by reason.
  assert.equal(failureText({ reason: 'payment' }, kit()), 'Visa •••• 4242 was declined')
  assert.equal(failureText({ reason: 'product_removed' }, kit()), 'Unwind Refill is no longer sold')
  assert.equal(failureText({ reason: 'payment' }, bought()), 'Visa •••• 4242 was declined')
})

test('on a failed renewal the merchant retries or swaps; the shopper tries the payment again only when the card was declined', () => {
  const stock = recordFailure(kit(), 'out_of_stock', TODAY, 'merchant')
  const gone = recordFailure(kit(), 'product_removed', TODAY, 'merchant')
  const card = recordFailure(kit(), 'payment', TODAY, 'merchant')
  for (const failed of [stock, gone, card]) assert.deepEqual(allowedActions(failed), ['retry', 'swap', 'cancel'])
  // The store cannot send it: the shopper may leave, minimum or not.
  assert.deepEqual(allowedActions(stock, 'customer'), ['cancel'])
  assert.deepEqual(allowedActions(gone, 'customer'), ['cancel'])
  // A declined card before the third order: pay again, not cancel.
  assert.deepEqual(allowedActions(card, 'customer'), ['retry'])
})

test('Charge now finds a renewal’s product gone, unpublished, or without enough on hand', () => {
  const c = kit()
  const refill = products.find((p) => p.id === VITAHEAL_UNWIND_REFILL_ID)!
  const others = products.filter((p) => p !== refill)
  const withRefill = (changes: Record<string, unknown>, variant: Record<string, unknown> = {}) => [...others, {
    ...refill, ...changes, detail: { ...refill.detail!, variantsList: refill.detail!.variantsList.map((v) => ({ ...v, ...variant })) },
  }]
  assert.equal(renewalLine(c, others).blocked, 'product_removed')
  assert.equal(renewalLine(c, withRefill({ publishStatus: 'Draft' })).blocked, 'product_removed')
  // Three bags per delivery: two on hand is not enough, unless stock is not tracked or backorders are taken.
  assert.equal(renewalLine(c, withRefill({}, { stock: { 'Oxford Warehouse': 2 } })).blocked, 'out_of_stock')
  assert.equal(renewalLine(c, withRefill({}, { stock: { 'Oxford Warehouse': 2 }, allowBackorder: true })).blocked, null)
  assert.equal(renewalLine({ ...c, qty: 2 }, withRefill({}, { stock: { 'Oxford Warehouse': 5 } })).blocked, 'out_of_stock')
  // Without a rule: the subscription's own product, in its own SKU.
  assert.equal(renewalLine(bought(), products).line.sku, 'VTH-ELE-LEM')
  assert.equal(renewalLine(bought(), products).blocked, null)
})

test('the merchant swaps what renewals send; that is how a renewal held for stock is fixed', () => {
  const maya = vitahealSubscriptions(TODAY).find((c) => c.customer.name === 'Maya Reyes')!
  assert.equal(renewalLine(maya, products).blocked, 'out_of_stock')
  const focus = products.find((p) => p.name === 'Clear Focus')!
  const refillVariant = focus.detail!.variantsList.find((v) => v.title === 'Refill')!
  const step = renewalStepOf(focus, { variantId: refillVariant.id, qty: 3, discountPct: 30 }, 'USD')!
  const swapped = swapProduct(maya, step, TODAY, 'merchant')
  assert.equal(swapped.history[0]!.text, 'Product changed: each renewal now sends 3 × Clear Focus (Refill)')
  assert.equal(renewalLine(swapped, products).blocked, null)
  // Until a retry, the held renewal still names the product that was out of stock, not the one swapped in.
  assert.equal(failureText(swapped.failure!, swapped), 'Clear Focus Refill is out of stock')
  // A failure saved before the product was kept names what the subscription sends now.
  assert.equal(failureText({ reason: 'out_of_stock' }, swapped), 'Clear Focus is out of stock')
  assert.equal(toDecimal(chargeAmount(swapped)), '81.87')
  assert.equal(swapProduct(swapped, step, TODAY, 'merchant'), swapped, 'the same product again changes nothing')
  const cancelled = cancel(maya, 'Too expensive', TODAY, 'merchant')
  assert.equal(swapProduct(cancelled, step, TODAY, 'merchant'), cancelled, 'a cancelled subscription sends nothing more')
})

test('quantity and delivery address change from the next delivery; nonsense changes nothing', () => {
  const two = setQty(kit(), 2, TODAY, 'customer')
  assert.equal(two.qty, 2)
  assert.equal(toDecimal(chargeAmount(two)), '167.94')
  assert.equal(two.history[0]!.text, 'Quantity changed from 1 to 2')
  for (const qty of [0, 1.5, 100, 1]) assert.equal(setQty(kit(), qty, TODAY, 'customer').qty, 1)
  const moved = setAddress(kit(), { line1: ' 75 Beacon Street ', city: 'Boston', region: 'MA', postalCode: '02108', country: 'United States' }, TODAY, 'customer')
  assert.deepEqual(moved.customer.address, { line1: '75 Beacon Street', city: 'Boston', region: 'MA', postalCode: '02108', country: 'United States' })
  assert.equal(moved.history[0]!.text, 'Delivery address changed to 75 Beacon Street, Boston')
  assert.equal(setAddress(kit(), { ...ADDRESS, line1: ' ' }, TODAY, 'customer').history.length, 1)
  assert.equal(setAddress(kit(), { ...ADDRESS }, TODAY, 'customer').history.length, 1)
  // The checkout's own rule: a US address needs its state and a real ZIP code.
  for (const wrong of [{ region: ' ' }, { postalCode: 'abc' }, { country: ' ' }, { country: 'USA', region: '' }]) {
    assert.equal(setAddress(kit(), { line1: '75 Beacon Street', city: 'Boston', region: 'MA', postalCode: '02108', country: 'United States', ...wrong }, TODAY, 'merchant').history.length, 1)
  }
  assert.equal(setAddress(kit(), { ...ADDRESS, line1: '75 Beacon Street', country: 'USA' }, TODAY, 'merchant').customer.address?.country, 'United States')
})

test('one of the coming deliveries can be skipped by its date; the dates around it stay', () => {
  const c = kit()
  assert.deepEqual(upcomingCharges(c, 3), ['2027-02-18', '2027-05-18', '2027-08-18'])
  const later = skipDate(c, '2027-05-18', TODAY, 'customer')
  assert.equal(later.nextChargeOn, '2027-02-18')
  assert.deepEqual(upcomingCharges(later, 3), ['2027-02-18', '2027-08-18', '2027-11-18'])
  assert.equal(later.history[0]!.text, 'Skipped the delivery of 18 May 2027. Next charge 18 Feb 2027')
  // The renewal charged on its day moves the next charge past the skipped one.
  const renewed = renew(later, 1, '2027-02-18')
  assert.equal(renewed.nextChargeOn, '2027-08-18')
  assert.equal('skipped' in renewed, false)
  // The next one is the same as skipping it; a date that is not coming changes nothing.
  assert.equal(skipDate(c, '2027-02-18', TODAY, 'customer').nextChargeOn, '2027-05-18')
  assert.equal(skipDate(c, '2027-03-01', TODAY, 'customer'), c)
  // A reschedule moves every later date, so nothing stays skipped.
  assert.equal('skipped' in reschedule(later, '2027-02-25', TODAY, 'merchant'), false)
})

test('a pause for a number of deliveries skips them and starts again by itself', () => {
  const paused = pauseFor(kit(), 2, TODAY, 'customer')
  assert.equal(paused.status, 'Active')
  assert.equal(paused.nextChargeOn, '2027-08-18')
  assert.equal(paused.history[0]!.text, 'Paused for 2 deliveries. Next charge 18 Aug 2027')
  assert.equal(pauseFor(kit(), 0, TODAY, 'customer').history.length, 1)
})

test('the seeded subscribers show the rules: the kit after its first order, one past its third, two held renewals', () => {
  const seeded = vitahealSubscriptions(TODAY)
  const named = (name: string) => seeded.find((c) => c.customer.name === name)!
  const henry = named('Henry Walsh')
  assert.equal(henry.product, 'Unwind Starter Kit')
  assert.equal(ordersPlaced(henry), 1)
  assert.equal(henry.plan.renewsAs?.name, 'Unwind Refill')
  assert.equal(henry.price, '69.99')
  assert.equal(toDecimal(chargeAmount(henry)), '83.97')
  assert.ok(!allowedActions(henry, 'customer').includes('cancel'))
  assert.equal(cancelOpensOn(henry), upcomingCharges(henry, 2)[1])
  const emma = named('Emma Collins')
  assert.ok(ordersPlaced(emma) >= 3)
  assert.ok(allowedActions(emma, 'customer').includes('cancel'))
  // Two held renewals, each with its reason and a try still to come or none left.
  const noah = named('Noah Patel')
  const maya = named('Maya Reyes')
  assert.deepEqual([noah.failure?.reason, maya.failure?.reason], ['payment', 'out_of_stock'])
  for (const held of [noah, maya]) {
    assert.ok(held.failure!.lastAttemptOn <= TODAY && (held.failure!.nextRetryOn === null || held.failure!.nextRetryOn > TODAY), held.number)
    assert.ok(held.failure!.attempts >= 1)
  }
  assert.deepEqual([maya.variantTitle, maya.sku], ['Original', 'VTH-FOC-ORG'])
  // Every seeded subscriber counts its orders from its history.
  for (const c of seeded) assert.ok(ordersPlaced(c) >= 1, c.number)
})

test('two subscribers’ orders are seeded, tagged by kind, and each finds its subscription', () => {
  const seeded = vitahealSubscriptions(TODAY)
  const orders = vitahealSubscriptionOrders(TODAY)
  assert.deepEqual(orders.map((o) => o.tags.join('+')).sort(), ['Subscription', 'Subscription', 'Subscription+Renewal', 'Subscription+Renewal'])
  assert.equal(new Set(orders.map((o) => o.id)).size, orders.length)
  for (const order of orders) {
    const [contract, ...more] = contractsOfOrder(seeded, order.id)
    assert.ok(contract, order.orderNumber)
    assert.equal(more.length, 0, order.orderNumber)
    // A first order is order 1; a renewal comes after it.
    assert.equal(orderSequence(contract, order.id) === 1, !order.tags.includes('Renewal'), order.orderNumber)
    assert.equal(order.channelId, VITAHEAL_CHANNEL_ID)
    assert.equal(order.customer.email, contract.customer.email)
    assert.equal(order.lineItems[0]!.plan?.id, contract.plan.id)
    assert.ok(order.date <= TODAY)
  }
  // The kit's first order is the kit itself, at its first-order price.
  const kitOrder = orders.find((o) => o.lineItems[0]!.productId === VITAHEAL_STARTER_KIT_ID)!
  assert.deepEqual([kitOrder.lineItems[0]!.price, kitOrder.total, kitOrder.lineItems[0]!.plan?.unitsPerDelivery], ['69.99', '69.99', 1])
})

test('a renewal held for stock, once swapped, says what it sends now; one charged early has not failed on a day to come', () => {
  const maya = vitahealSubscriptions(TODAY).find((c) => c.customer.name === 'Maya Reyes')!
  assert.equal(swappedSinceFailure(maya), false)
  const focus = products.find((p) => p.name === 'Clear Focus')!
  const swapped = swapProduct(maya, renewalStepOf(focus, { variantId: focus.detail!.variantsList[0]!.id, qty: 3, discountPct: 30 }, 'USD')!, TODAY, 'merchant')
  assert.equal(swappedSinceFailure(swapped), true)
  assert.equal(swappedSinceFailure(recordFailure(swapped, 'payment', TODAY, 'merchant')), false, 'a retry since is about the new product')
  assert.equal(swappedSinceFailure(swapProduct(bought(), renewalStepOf(focus, { qty: 3, discountPct: 30 }, 'USD')!, TODAY, 'merchant')), false)

  const early = recordFailure(bought(), 'out_of_stock', TODAY, 'merchant')
  assert.equal(failedChargeText(early, TODAY), 'On hold, due 18 Feb 2027')
  assert.equal(failedChargeText(early, '2027-02-19'), 'On hold, due 18 Feb 2027', 'waiting for stock is not a failure, whatever the day')
  const declined = recordFailure(bought(), 'payment', TODAY, 'merchant')
  assert.equal(failedChargeText(declined, TODAY), 'Failed, due 18 Feb 2027')
  assert.equal(failedChargeText(declined, '2027-02-18'), 'Failed 18 Feb 2027')
})

test('a delivery goes by what it sends: the subscription’s product, or the one swapped in', () => {
  assert.equal(deliveryName(bought()), 'Vitaheal Electrolytes delivery')
  const focus = products.find((p) => p.name === 'Clear Focus')!
  const refill = focus.detail!.variantsList.find((v) => v.title === 'Refill')!
  const swapped = swapProduct({ ...bought(), qty: 2 }, renewalStepOf(focus, { variantId: refill.id, qty: 1, discountPct: 0 }, 'USD')!, TODAY, 'merchant')
  assert.equal(deliveryName(swapped), 'delivery of 2 × Clear Focus (Refill)')
})
