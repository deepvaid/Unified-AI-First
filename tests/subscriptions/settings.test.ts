import { test } from 'node:test'
import assert from 'node:assert/strict'
import { VITAHEAL_PLANS, vitahealSubscriptions } from '../../src/storefront/vitahealDemo.ts'
import { CANCEL_REASONS, allowedActions, contractFromLine, recordFailure } from '../../src/subscriptions/contracts.ts'
import type { SubscriptionContract } from '../../src/subscriptions/contracts.ts'
import { linePlan } from '../../src/subscriptions/plans.ts'
import type { SubscriptionPlan } from '../../src/subscriptions/plans.ts'
import { DEFAULT_SELF_SERVICE, changesClosed, copySelfService, isSelfServiceSettings, selfServiceErrors, shopperActions } from '../../src/subscriptions/settings.ts'

const [THREE_MONTH, MONTHLY] = VITAHEAL_PLANS as [SubscriptionPlan, SubscriptionPlan]
const TODAY = '2026-11-18'

/** Electrolytes monthly, bought today: next charge 18 Dec 2026, no minimum. */
function monthly(plan = MONTHLY): SubscriptionContract {
  return contractFromLine({
    id: 'sub-3001', number: 'S-3001', channelId: 'vitaheal-demo',
    customer: { name: 'Linnea Berg', email: 'linnea.berg@example.com' },
    productId: 2005,
    line: { product: 'Vitaheal Electrolytes', sku: 'VTH-ELE-LEM', qty: 1, price: '22.39', plan: linePlan(plan) },
    currency: 'USD', paymentMethod: 'Visa •••• 4242', methodId: 'card', order: { id: 900030, number: '#20030' }, date: TODAY,
  })
}

test('the defaults are what a shopper could always do: every seeded subscriber is offered what their status allows', () => {
  assert.deepEqual(DEFAULT_SELF_SERVICE, {
    skip: true, pause: true, changeFrequency: true, changeQuantity: true, cutoffDays: 0, maxPauseDeliveries: null, cancelReasons: [...CANCEL_REASONS],
  })
  for (const c of vitahealSubscriptions(TODAY)) assert.deepEqual(shopperActions(c, DEFAULT_SELF_SERVICE, TODAY), allowedActions(c, 'customer'), c.number)
  // On the day of the charge itself, too.
  assert.deepEqual(shopperActions(monthly(), DEFAULT_SELF_SERVICE, '2026-12-18'), allowedActions(monthly(), 'customer'))
  // And once the charge date has passed with no one charging it: renewals are charged by hand, so nothing closes.
  assert.deepEqual(shopperActions(monthly(), DEFAULT_SELF_SERVICE, '2027-01-30'), allowedActions(monthly(), 'customer'))
  assert.equal(changesClosed(monthly(), DEFAULT_SELF_SERVICE, '2027-01-30'), false)
})

test('a store switches off what it does not offer; cancelling is always offered', () => {
  const settings = { ...copySelfService(DEFAULT_SELF_SERVICE), skip: false, pause: false, changeFrequency: false, changeQuantity: false }
  assert.deepEqual(shopperActions(monthly(), settings, TODAY), ['address', 'charge', 'cancel'])
})

test('changes to a delivery close the store’s cutoff before it is charged; ordering now, paying and cancelling do not', () => {
  const settings = { ...copySelfService(DEFAULT_SELF_SERVICE), cutoffDays: 3 }
  // 18 Dec is the charge: on 15 Dec it is still three days ahead, on 16 Dec only two.
  assert.ok(shopperActions(monthly(), settings, '2026-12-15').includes('skip'))
  assert.deepEqual(shopperActions(monthly(), settings, '2026-12-16'), ['charge', 'cancel'])
  const declined = recordFailure({ ...monthly(), nextChargeOn: TODAY }, 'payment', TODAY, 'merchant')
  assert.deepEqual(shopperActions(declined, settings, '2026-11-20'), ['retry', 'cancel'])
  // What the account page says while they are closed; without a cutoff they never close.
  assert.equal(changesClosed(monthly(), settings, '2026-12-15'), false)
  assert.equal(changesClosed(monthly(), settings, '2026-12-16'), true)
  assert.equal(changesClosed(monthly(), DEFAULT_SELF_SERVICE, '2026-12-18'), false)
  assert.equal(changesClosed({ nextChargeOn: null }, settings, '2026-12-16'), false)
  // An overdue delivery, whatever the cutoff, is still the shopper's to change.
  assert.equal(changesClosed(monthly(), settings, '2026-12-19'), false)
})

test('the plan’s minimum holds whatever the settings say', () => {
  const held = monthly(THREE_MONTH)
  assert.ok(!shopperActions(held, DEFAULT_SELF_SERVICE, TODAY).includes('cancel'))
})

test('saved settings are read back only when they still look like settings; a copy shares nothing', () => {
  assert.ok(isSelfServiceSettings(DEFAULT_SELF_SERVICE))
  assert.ok(isSelfServiceSettings({ ...DEFAULT_SELF_SERVICE, cutoffDays: 2, maxPauseDeliveries: 3 }))
  for (const broken of [null, {}, { ...DEFAULT_SELF_SERVICE, cutoffDays: -1 }, { ...DEFAULT_SELF_SERVICE, maxPauseDeliveries: 0 }, { ...DEFAULT_SELF_SERVICE, cancelReasons: [] }, { ...DEFAULT_SELF_SERVICE, skip: 'yes' }]) {
    assert.equal(isSelfServiceSettings(broken), false, JSON.stringify(broken))
  }
  const copy = copySelfService(DEFAULT_SELF_SERVICE)
  copy.cancelReasons.push('Moving abroad')
  assert.equal(DEFAULT_SELF_SERVICE.cancelReasons.length, CANCEL_REASONS.length)
})

test('the settings form saves whole numbers in range and a list of distinct reasons; whatever it saves is read back', () => {
  const settings = (changes: Partial<typeof DEFAULT_SELF_SERVICE>) => ({ ...copySelfService(DEFAULT_SELF_SERVICE), ...changes })
  assert.deepEqual(selfServiceErrors(copySelfService(DEFAULT_SELF_SERVICE)), {})
  assert.deepEqual(selfServiceErrors(settings({ cutoffDays: 30, maxPauseDeliveries: 12 })), {})
  assert.ok(selfServiceErrors(settings({ cutoffDays: 31 })).cutoffDays)
  assert.ok(selfServiceErrors(settings({ cutoffDays: 1.5 })).cutoffDays)
  assert.ok(selfServiceErrors(settings({ maxPauseDeliveries: 0 })).maxPauseDeliveries)
  assert.equal(selfServiceErrors(settings({ cancelReasons: [] })).cancelReasons, 'Keep at least one reason.')
  assert.equal(selfServiceErrors(settings({ cancelReasons: ['Too expensive', '  '] })).cancelReasons, 'Give every reason some words, or remove it.')
  assert.equal(selfServiceErrors(settings({ cancelReasons: ['Too expensive', ' too expensive '] })).cancelReasons, 'Each reason can be listed once.')
  // Settings the form accepts are settings the store reads back.
  for (const ok of [settings({ cutoffDays: 0 }), settings({ cutoffDays: 30, maxPauseDeliveries: 1 }), settings({ cancelReasons: ['Moving abroad'] })]) {
    assert.deepEqual(selfServiceErrors(ok), {})
    assert.ok(isSelfServiceSettings(ok))
  }
})
