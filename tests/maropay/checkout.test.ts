import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildScenario } from '../../src/maropay/scenarios.ts'
import { applyRate, money } from '../../src/maropay/money.ts'
import { parseState, refundMessage } from '../../src/maropay/model.ts'
import type { ShopperFlow } from '../../src/maropay/model.ts'
import { storefrontOffer } from '../../src/maropay/storefront.ts'
import {
  applyProcessorEvent, capturePayment, completeCheckoutAction, confirmCheckoutSession, createCheckoutSession, deactivateStore,
  markManualPayment, refundPayment, setCaptureMode, setMethodEnabled, setProviderStatus, voidPayment,
} from '../../src/services/maropay/mockAdapter.ts'
import { ATLAS, NOW, context, env } from './fixtures.ts'

function checkout(flow: ShopperFlow, scenario: 'm10' | 'm05' = 'm10', methodId = 'card') {
  const state = buildScenario(scenario, context())
  const session = createCheckoutSession(state, {
    channelId: ATLAS, methodId, flow, amount: money(4999, 'USD'),
    customer: { name: 'Ava Brown', email: 'ava@email.com' }, lineItems: [{ product: 'Tee', sku: 'SKU-1', qty: 1, price: '49.99' }],
  }, env())
  assert.ok(session.ok)
  return { state, sessionId: session.ok ? session.value.id : '' }
}

test('successful checkout captures once and creates exactly one order — repeat clicks change nothing', () => {
  const { state, sessionId } = checkout('success')
  const first = confirmCheckoutSession(state, sessionId, env())
  const second = confirmCheckoutSession(state, sessionId, env())
  assert.ok(first.ok && second.ok)
  const payment = first.ok ? first.value.payment! : null
  assert.equal(payment?.status, 'captured')
  assert.ok(first.ok && first.value.createdOrder, 'first confirm creates the order')
  assert.equal(second.ok && second.value.createdOrder, null, 'second confirm does not')
  assert.equal(state.payments.filter((p) => p.flow === 'success').length, 1)
  assert.equal(state.movements.filter((m) => m.paymentId === payment?.id).length, 1)
})

test('declined and abandoned payments never create an order', () => {
  for (const [flow, outcome] of [['declined', null], ['auth_required', 'abandoned'], ['redirect', 'abandoned']] as const) {
    const { state, sessionId } = checkout(flow)
    const step = confirmCheckoutSession(state, sessionId, env())
    const final = outcome ? completeCheckoutAction(state, sessionId, outcome, env()) : step
    assert.ok(final.ok)
    assert.equal(final.ok && final.value.payment?.status, 'failed', flow)
    assert.equal(final.ok && final.value.session.order, null, `${flow} has no order`)
  }
})

test('authentication and redirects complete into a captured payment', () => {
  for (const flow of ['auth_required', 'redirect'] as const) {
    const { state, sessionId } = checkout(flow)
    const waiting = confirmCheckoutSession(state, sessionId, env())
    assert.equal(waiting.ok && waiting.value.payment, null, `${flow} waits for the shopper`)
    const done = completeCheckoutAction(state, sessionId, 'completed', env())
    assert.equal(done.ok && done.value.payment?.status, 'captured')
    assert.ok(done.ok && done.value.createdOrder)
  }
})

test('M13: a delayed payment is pending, then confirmed once; duplicates and late failures are ignored', () => {
  const state = buildScenario('m13', context())
  const pending = state.payments.find((p) => p.status === 'processing')!
  assert.ok(pending.orderId, 'the order exists while payment is pending')
  const confirm = applyProcessorEvent(state, { id: 'evt-1', paymentId: pending.id, kind: 'captured' }, env())
  assert.ok(confirm.ok && confirm.value.applied)
  assert.equal(pending.status, 'captured')
  const duplicate = applyProcessorEvent(state, { id: 'evt-1', paymentId: pending.id, kind: 'captured' }, env())
  assert.equal(duplicate.ok && duplicate.value.reason, 'duplicate')
  const late = applyProcessorEvent(state, { id: 'evt-2', paymentId: pending.id, kind: 'failed' }, env())
  assert.equal(late.ok && late.value.reason, 'stale_state')
  assert.equal(pending.status, 'captured')
  assert.equal(pending.captures.length, 1)
  assert.equal(state.movements.filter((m) => m.paymentId === pending.id).length, 1, 'no duplicate charge')
})

test('a delayed payment that fails is marked failed, not paid', () => {
  const state = buildScenario('m13', context())
  const pending = state.payments.find((p) => p.status === 'processing')!
  applyProcessorEvent(state, { id: 'evt-f', paymentId: pending.id, kind: 'failed' }, env())
  assert.equal(pending.status, 'failed')
  assert.equal(state.movements.filter((m) => m.paymentId === pending.id).length, 0)
})

test('manual capture: authorise now, capture or cancel later', () => {
  const state = buildScenario('m10', context())
  setCaptureMode(state, ATLAS, 'manual', env())
  const session = createCheckoutSession(state, { channelId: ATLAS, methodId: 'card', flow: 'success', amount: money(2000, 'USD'), customer: { name: 'A', email: 'a@x.com' }, lineItems: [{ product: 'P', sku: 'S', qty: 1, price: '20.00' }] }, env())
  const step = session.ok ? confirmCheckoutSession(state, session.value.id, env()) : null
  const payment = step?.ok ? step.value.payment! : null
  assert.equal(payment?.status, 'authorised')
  assert.ok(capturePayment(state, payment!.id, 'cap-1', env()).ok)
  assert.ok(capturePayment(state, payment!.id, 'cap-1', env()).ok, 'same key is a no-op')
  assert.equal(payment!.captures.length, 1)
  assert.equal(voidPayment(state, payment!.id, env()).ok, false, 'a captured payment can’t be cancelled')
})

test('an expired authorisation can’t be captured', () => {
  const state = buildScenario('m10', context())
  setCaptureMode(state, ATLAS, 'manual', env())
  const session = createCheckoutSession(state, { channelId: ATLAS, methodId: 'card', flow: 'success', amount: money(2000, 'USD'), customer: { name: 'A', email: 'a@x.com' }, lineItems: [{ product: 'P', sku: 'S', qty: 1, price: '20.00' }] }, env())
  const step = session.ok ? confirmCheckoutSession(state, session.value.id, env()) : null
  const payment = step?.ok ? step.value.payment! : null
  const result = capturePayment(state, payment!.id, 'late', env(NOW + 8 * 86_400_000))
  assert.equal(!result.ok && result.error.code, 'deadline_passed')
})

const INPUT = { amount: money(100, 'USD'), customer: { name: 'A', email: 'a@x.com' }, lineItems: [{ product: 'P', sku: 'S', qty: 1, price: '1.00' }] }

test('checkout is refused for a Maropay method the store isn’t live for, and for a method nobody offers', () => {
  const notLive = buildScenario('m06', context())
  const refused = createCheckoutSession(notLive, { channelId: ATLAS, methodId: 'apple_pay', flow: 'success', ...INPUT }, env())
  assert.equal(!refused.ok && refused.error.code, 'store_not_live')
  assert.match(!refused.ok ? refused.error.message : '', /PayPal/)
  const live = buildScenario('m10', context())
  const noKlarna = createCheckoutSession(live, { channelId: ATLAS, methodId: 'klarna', flow: 'success', ...INPUT }, env())
  assert.equal(!noKlarna.ok && noKlarna.error.code, 'method_unavailable')
})

test('after Maropay stops, cards go through the merchant’s own PayPal and never touch the Maropay balance', () => {
  const state = buildScenario('m14', context())
  deactivateStore(state, ATLAS, env())
  const movements = state.movements.length
  const session = createCheckoutSession(state, { channelId: ATLAS, methodId: 'card', flow: 'success', ...INPUT }, env())
  assert.ok(session.ok)
  const step = confirmCheckoutSession(state, session.ok ? session.value.id : '', env())
  const payment = step.ok ? step.value.payment! : null
  assert.equal(payment?.provider, 'paypal')
  assert.equal(payment?.status, 'captured')
  assert.deepEqual(payment?.fee, money(0, 'USD'))
  assert.ok(step.ok && step.value.createdOrder)
  assert.equal(state.movements.length, movements)
})

test('a card through the merchant’s Stripe captures (or declines) like any card, with Stripe recorded and no Maropay fee', () => {
  const state = buildScenario('m15', context())
  assert.equal(state.bindings[0]!.activation, 'inactive')
  const paid = createCheckoutSession(state, { channelId: ATLAS, methodId: 'card', flow: 'success', ...INPUT }, env())
  const done = confirmCheckoutSession(state, paid.ok ? paid.value.id : '', env())
  const payment = done.ok ? done.value.payment! : null
  assert.equal(payment?.provider, 'stripe')
  assert.equal(payment?.status, 'captured')
  assert.equal(payment?.methodLabel, 'Visa •••• 4242', 'the prototype’s default card when none was typed')
  assert.equal(state.movements.length, 0)
  assert.equal(state.milestones.firstPaymentId, null, 'a Stripe payment is not Maropay’s first')
  const typed = createCheckoutSession(state, { channelId: ATLAS, methodId: 'card', flow: 'success', cardLabel: 'Mastercard •••• 8810', ...INPUT }, env())
  const typedDone = confirmCheckoutSession(state, typed.ok ? typed.value.id : '', env())
  assert.equal(typedDone.ok ? typedDone.value.payment?.methodLabel : null, 'Mastercard •••• 8810', 'the card the shopper typed is the one on the record')
  const declined = createCheckoutSession(state, { channelId: ATLAS, methodId: 'card', flow: 'declined', ...INPUT }, env())
  const failed = confirmCheckoutSession(state, declined.ok ? declined.value.id : '', env())
  assert.equal(failed.ok && failed.value.payment?.status, 'failed')
})

test('a manual method places the order with payment pending; marking it received captures once, by hand', () => {
  const state = buildScenario('m10', context())
  const session = createCheckoutSession(state, { channelId: ATLAS, methodId: 'bank_deposit', flow: 'manual', ...INPUT }, env())
  assert.ok(session.ok)
  assert.equal(session.ok && session.value.methodLabel, 'Direct bank transfer')
  const step = confirmCheckoutSession(state, session.ok ? session.value.id : '', env())
  const payment = step.ok ? step.value.payment! : null
  assert.equal(payment?.provider, 'bank_deposit')
  assert.equal(payment?.status, 'processing')
  assert.equal(payment?.expectedResolutionAt, null)
  assert.ok(step.ok && step.value.createdOrder, 'the order exists while the money is on its way')
  assert.equal(markManualPayment(state, payment!.id, 'received', 'bank-1', env(NOW, 'store_ops', [ATLAS])).ok, true, 'store operations can record it')
  assert.equal(payment!.status, 'captured')
  assert.deepEqual(payment!.fee, money(0, 'USD'))
  assert.equal(state.movements.filter((m) => m.paymentId === payment!.id).length, 0)
  assert.ok(markManualPayment(state, payment!.id, 'received', 'bank-1', env()).ok, 'same key is a no-op')
  assert.equal(payment!.captures.length, 1)
  assert.equal(markManualPayment(state, payment!.id, 'received', 'bank-2', env()).ok, false, 'already recorded')
  const maropayPayment = state.payments.find((p) => p.provider === 'maropay')!
  assert.equal(markManualPayment(state, maropayPayment.id, 'received', 'x', env()).ok, false, 'only manual payments are recorded by hand')
  const other = createCheckoutSession(state, { channelId: ATLAS, methodId: 'bank_deposit', flow: 'manual', ...INPUT }, env())
  const pending = confirmCheckoutSession(state, other.ok ? other.value.id : '', env())
  const never = pending.ok ? pending.value.payment! : null
  assert.ok(markManualPayment(state, never!.id, 'not_received', 'bank-3', env()).ok)
  assert.equal(never!.status, 'failed')
})

test('a refund of money that arrived outside the store is only recorded: the merchant is told to send it', () => {
  const state = buildScenario('m10', context())
  const session = createCheckoutSession(state, { channelId: ATLAS, methodId: 'bank_deposit', flow: 'manual', ...INPUT }, env())
  const step = confirmCheckoutSession(state, session.ok ? session.value.id : '', env())
  const payment = step.ok ? step.value.payment! : null
  markManualPayment(state, payment!.id, 'received', 'bank-1', env())
  const result = refundPayment(state, payment!.id, money(50, 'USD'), 'Damaged', 'refund-1', env())
  assert.ok(result.ok)
  assert.equal(payment!.timeline.at(-1)!.text, 'Refund of $0.50 recorded, to be sent by hand — Damaged')
  assert.equal(refundMessage(result.ok ? result.value.refund : null!), 'Refund of $0.50 recorded. Send the money to the shopper yourself.')
  const sent = { amount: money(50, 'USD'), status: 'succeeded' as const }
  assert.equal(refundMessage({ ...sent, provider: 'stripe' }), 'Refunded $0.50 through Stripe.')
  assert.equal(refundMessage({ ...sent, provider: 'maropay' }), 'Refunded $0.50.')
})

test('a cart of several lines becomes one order with every line and quantity', () => {
  const state = buildScenario('m10', context())
  const lines = [{ product: 'Tee', sku: 'SKU-1', qty: 2, price: '20.00' }, { product: 'Cap', sku: 'SKU-2', qty: 1, price: '9.99' }]
  const input = { channelId: ATLAS, methodId: 'card', flow: 'success' as const, amount: money(4999, 'USD'), customer: { name: 'A', email: 'a@x.com' } }
  const empty = createCheckoutSession(state, { ...input, lineItems: [] }, env())
  assert.equal(!empty.ok && empty.error.code, 'invalid_input')
  const session = createCheckoutSession(state, { ...input, lineItems: lines }, env())
  assert.ok(session.ok)
  const step = confirmCheckoutSession(state, session.ok ? session.value.id : '', env())
  assert.deepEqual(step.ok && step.value.createdOrder?.lineItems, lines)
  assert.equal(step.ok && step.value.createdOrder?.total, '49.99')
})

test('the merchant’s own PayPal redirects and records PayPal, with no Maropay fee or movement', () => {
  const state = buildScenario('m10', context())
  const session = createCheckoutSession(state, { channelId: ATLAS, methodId: 'paypal', flow: 'redirect', ...INPUT }, env())
  assert.ok(session.ok)
  assert.equal(session.ok && session.value.providerId, 'paypal')
  confirmCheckoutSession(state, session.ok ? session.value.id : '', env())
  const done = completeCheckoutAction(state, session.ok ? session.value.id : '', 'completed', env())
  const payment = done.ok ? done.value.payment! : null
  assert.equal(payment?.provider, 'paypal')
  assert.equal(payment?.status, 'captured')
  assert.deepEqual(payment?.fee, money(0, 'USD'))
  assert.equal(state.movements.filter((m) => m.paymentId === payment?.id).length, 0)
})

test('PayPal through Maropay redirects, then captures with the PayPal rate — once the merchant’s own PayPal is off', () => {
  const state = buildScenario('m10', context())
  assert.ok(setProviderStatus(state, ATLAS, 'paypal', 'inactive', env()).ok)
  assert.ok(setMethodEnabled(state, ATLAS, 'paypal', true, env()).ok)
  const { sessionId } = (() => {
    const s = createCheckoutSession(state, { channelId: ATLAS, methodId: 'paypal', flow: 'redirect', amount: money(4999, 'USD'), customer: { name: 'A', email: 'a@x.com' }, lineItems: [{ product: 'P', sku: 'S', qty: 1, price: '49.99' }] }, env())
    assert.ok(s.ok)
    return { sessionId: s.ok ? s.value.id : '' }
  })()
  assert.equal(confirmCheckoutSession(state, sessionId, env()).ok && state.sessions[0]!.state, 'redirected')
  const done = completeCheckoutAction(state, sessionId, 'completed', env())
  const payment = done.ok ? done.value.payment! : null
  assert.equal(payment?.status, 'captured')
  assert.equal(payment?.methodLabel, 'PayPal')
  assert.deepEqual(payment?.fee, applyRate(money(4999, 'USD'), state.methods.find((m) => m.id === 'paypal')!.rate))
})

// ── An approved trade buyer's checkout ──────────────────────────────────────

test('bank transfer at checkout: the adapter takes it only with the flag the page’s offer was made with', () => {
  // A store with no bank deposit of its own: Stripe only.
  const state = buildScenario('m01', context())
  const input = { channelId: ATLAS, methodId: 'bank_deposit', flow: 'manual' as const, ...INPUT }
  const refused = createCheckoutSession(state, input, env())
  assert.equal(!refused.ok && refused.error.code, 'method_unavailable', 'no other shopper can pay this way')
  assert.equal(!createCheckoutSession(state, { ...input, tradeBankTransfer: false }, env()).ok, true)
  // The page offers it with the flag, and the adapter resolves the same list with the same flag.
  const offered = storefrontOffer(state, ATLAS, INPUT.amount, { tradeBankTransfer: true }).methods.find((m) => m.id === 'bank_deposit')
  assert.ok(offered)
  const session = createCheckoutSession(state, { ...input, tradeBankTransfer: true }, env())
  assert.ok(session.ok)
  assert.equal(session.ok && session.value.providerId, offered.providerId)
  assert.equal(session.ok && session.value.methodLabel, offered.label)
  assert.equal(session.ok && session.value.methodLabel, 'Bank transfer')
  // Paid outside the store, like the merchant's own manual methods: the order is placed, the money recorded by hand.
  const step = confirmCheckoutSession(state, session.ok ? session.value.id : '', env())
  const payment = step.ok ? step.value.payment! : null
  assert.equal(payment?.provider, 'bank_deposit')
  assert.equal(payment?.status, 'processing')
  assert.equal(payment?.methodLabel, 'Bank transfer')
  assert.ok(step.ok && step.value.createdOrder, 'the order exists while the money is on its way')
  assert.ok(markManualPayment(state, payment!.id, 'received', 'trade-bank-1', env()).ok)
  assert.equal(payment!.status, 'captured')
  assert.equal(state.movements.filter((m) => m.paymentId === payment!.id).length, 0)
  assert.deepEqual(state.storeProviders, [], 'nothing was connected on the store')
  // Cards are untouched by the flag.
  assert.ok(createCheckoutSession(state, { ...input, methodId: 'card', flow: 'success', tradeBankTransfer: true }, env()).ok)
})

test('a trade order’s PO number and trade mark are kept on the session, and survive a rebuild from saved state', () => {
  const state = buildScenario('m10', context())
  const session = createCheckoutSession(state, { channelId: ATLAS, methodId: 'card', flow: 'success', ...INPUT, trade: true, poNumber: '  PO-48213 ' }, env())
  assert.ok(session.ok)
  assert.equal(session.ok && session.value.trade, true)
  assert.equal(session.ok && session.value.poNumber, 'PO-48213', 'trimmed')
  const step = confirmCheckoutSession(state, session.ok ? session.value.id : '', env())
  assert.ok(step.ok && step.value.createdOrder)
  // Commerce orders are rebuilt from the saved sessions after a reload: both must still be there.
  const reloaded = parseState(JSON.stringify(state), state.accountId, NOW)
  const rebuilt = reloaded?.sessions.find((s) => s.id === (session.ok ? session.value.id : ''))
  assert.ok(rebuilt?.order, 'the session still holds its order')
  assert.equal(rebuilt?.trade, true)
  assert.equal(rebuilt?.poNumber, 'PO-48213')
  // Every other order carries neither.
  const plain = createCheckoutSession(state, { channelId: ATLAS, methodId: 'card', flow: 'success', ...INPUT, poNumber: '   ' }, env())
  assert.equal(plain.ok && 'trade' in plain.value, false)
  assert.equal(plain.ok && 'poNumber' in plain.value, false, 'an empty PO number is not kept')
})


test('delivery the shopper paid for and what they asked of it reach the order; a free one is no shipping', () => {
  const state = buildScenario('m10', context())
  const session = createCheckoutSession(state, {
    channelId: ATLAS, methodId: 'card', flow: 'success', amount: money(6494, 'USD'),
    customer: { name: 'Ava Brown', email: 'ava@email.com' }, lineItems: [{ product: 'Tee', sku: 'SKU-1', qty: 1, price: '49.99' }],
    shipping: money(1495, 'USD'), shippingMethod: 'Express delivery', deliveryNote: ' Signature required on delivery. ', poNumber: 'PO-77',
  }, env())
  assert.ok(session.ok)
  const step = confirmCheckoutSession(state, session.ok ? session.value.id : '', env())
  const order = step.ok ? step.value.createdOrder : null
  assert.equal(order?.shipping, '14.95')
  assert.equal(order?.total, '64.94')
  assert.equal(session.ok && session.value.shippingMethod, 'Express delivery')
  assert.equal(session.ok && session.value.deliveryNote, 'Signature required on delivery.')
  assert.equal(session.ok && session.value.poNumber, 'PO-77')
  const free = createCheckoutSession(state, {
    channelId: ATLAS, methodId: 'card', flow: 'success', amount: money(4999, 'USD'),
    customer: { name: 'Ava Brown', email: 'ava@email.com' }, lineItems: [{ product: 'Tee', sku: 'SKU-1', qty: 1, price: '49.99' }], shipping: money(0, 'USD'),
  }, env())
  assert.ok(free.ok && !('shipping' in free.value))
})
