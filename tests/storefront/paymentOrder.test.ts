// One order of payment methods, whichever page sets it: the checkout builder (methods), the
// Payments page's lineup (providers) or Maropay's page (its own methods).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildScenario } from '../../src/maropay/scenarios.ts'
import { money } from '../../src/maropay/money.ts'
import type { MaropayAccountState } from '../../src/maropay/model.ts'
import type { ProviderKind } from '../../src/maropay/providers.ts'
import { storefrontOffer } from '../../src/maropay/storefront.ts'
import { connectProvider, reorderLineup, setProviderStatus, updateCheckoutOptions } from '../../src/services/maropay/mockAdapter.ts'
import { checkoutLineup, orderFromLineup, orderFromMethods, orderFromMove } from '../../src/storefront/paymentOrder.ts'
import { ATLAS, context, env } from '../maropay/fixtures.ts'

const offer = (state: MaropayAccountState, order: string[]) => storefrontOffer(state, ATLAS, money(9995, 'USD'), { order })
const shopper = (state: MaropayAccountState, order: string[]) => offer(state, order).methods.map((m) => m.id)

/** Stripe and cash on delivery, no Maropay. */
function stripeAndCash(): MaropayAccountState {
  const state = buildScenario('m05', context())
  assert.ok(setProviderStatus(state, ATLAS, 'bank_deposit', 'inactive', env()).ok)
  assert.ok(connectProvider(state, ATLAS, 'cod', env()).ok)
  assert.deepEqual(shopper(state, []), ['card', 'apple_pay', 'google_pay', 'cod'])
  return state
}
const onPayments = (state: MaropayAccountState, order: string[], lineup: ProviderKind[]) => {
  assert.ok(reorderLineup(state, ATLAS, lineup, env()).ok)
  return orderFromLineup(state, ATLAS, order)
}

test('the order set in the checkout builder is the one the Payments page lists and the offer keeps', () => {
  const state = stripeAndCash()
  assert.deepEqual(checkoutLineup(state, ATLAS, []), ['stripe', 'bank_deposit', 'cod'])
  const order = ['cod', 'card', 'apple_pay', 'google_pay']
  assert.deepEqual(checkoutLineup(state, ATLAS, order), ['cod', 'bank_deposit', 'stripe'], 'a provider with nothing at checkout keeps its place')
  assert.deepEqual(shopper(state, order), order)
  assert.equal(offer(state, order).defaultMethodId, 'cod', 'the first one is the one picked to start with')
  assert.equal(offer(state, order).acceptedMarks[0], 'Cash on delivery')
  assert.ok(!storefrontOffer(state, ATLAS, money(9995, 'USD'), { off: ['cod'] }).acceptedMarks.includes('Cash on delivery'), 'a method the builder hides is not shown as a way to pay')
  // One hidden from the list is still a way to pay while its express button shows.
  const applePay = (shownExpress?: () => []) => storefrontOffer(state, ATLAS, money(9995, 'USD'), { off: ['apple_pay'], shownExpress }).acceptedMarks.includes('Apple Pay')
  assert.equal(applePay(), true)
  assert.equal(applePay(() => []), false)
  assert.deepEqual(offer(state, order).express.map((m) => m.id), ['apple_pay', 'google_pay'])
  assert.deepEqual(offer(state, ['google_pay', 'apple_pay']).express.map((m) => m.id), ['apple_pay', 'google_pay'], 'the express buttons have an order of their own')
})

test('a move on the Payments page reaches shoppers after the builder has set an order', () => {
  const state = stripeAndCash()
  let order = onPayments(state, ['cod', 'card', 'apple_pay', 'google_pay'], ['stripe', 'bank_deposit', 'cod'])
  assert.deepEqual(shopper(state, order), ['card', 'apple_pay', 'google_pay', 'cod'])
  assert.deepEqual(order, [], 'nothing left that the lineup does not say')
  order = onPayments(state, order, ['cod', 'stripe', 'bank_deposit'])
  assert.deepEqual(shopper(state, order), ['cod', 'card', 'apple_pay', 'google_pay'])
  assert.deepEqual(checkoutLineup(state, ATLAS, order), ['cod', 'stripe', 'bank_deposit'])
})

test('a move of providers keeps the order the builder gave the methods inside one', () => {
  const state = stripeAndCash()
  const order = onPayments(state, ['google_pay', 'cod', 'card', 'apple_pay'], ['cod', 'stripe', 'bank_deposit'])
  assert.deepEqual(shopper(state, order), ['cod', 'google_pay', 'card', 'apple_pay'])
  assert.deepEqual(checkoutLineup(state, ATLAS, order), ['cod', 'stripe', 'bank_deposit'])
})

test('a provider switched off and on again keeps its place in both', () => {
  const state = stripeAndCash()
  const order = ['cod', 'google_pay', 'card', 'apple_pay']
  const listed = checkoutLineup(state, ATLAS, order)
  assert.ok(setProviderStatus(state, ATLAS, 'cod', 'inactive', env()).ok)
  assert.deepEqual(checkoutLineup(state, ATLAS, order), listed)
  const moved = onPayments(state, order, ['stripe', 'cod', 'bank_deposit'])
  assert.ok(setProviderStatus(state, ATLAS, 'cod', 'active', env()).ok)
  assert.deepEqual(shopper(state, moved), ['google_pay', 'card', 'apple_pay', 'cod'])
})

test('in the builder, an order put back to the store’s own is no order of its own', () => {
  const own = ['card', 'apple_pay', 'cod']
  const once = orderFromMove(own, [], 'cod', -1)
  assert.deepEqual(once, ['card', 'cod', 'apple_pay'])
  assert.deepEqual(orderFromMove(own, once, 'cod', 1), [])
})

test('Maropay’s own order reaches shoppers after the builder has set one, and moves nothing else', () => {
  const state = buildScenario('m10', context())
  assert.deepEqual(shopper(state, []), ['card', 'apple_pay', 'google_pay', 'paypal', 'bank_deposit'])
  const order = ['bank_deposit', 'card', 'apple_pay', 'google_pay', 'paypal']
  const methodOrder = ['google_pay', 'card', 'apple_pay']
  assert.ok(updateCheckoutOptions(state, ATLAS, { methodOrder }, env()).ok)
  const next = orderFromMethods(state, ATLAS, order, methodOrder)
  assert.deepEqual(shopper(state, next), ['bank_deposit', 'google_pay', 'card', 'apple_pay', 'paypal'])
  assert.deepEqual(checkoutLineup(state, ATLAS, next), ['bank_deposit', 'maropay', 'paypal'])
  assert.deepEqual(orderFromMethods(state, ATLAS, [], methodOrder), [], 'no order of the builder’s: Maropay’s is enough')
})
