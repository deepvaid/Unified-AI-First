import { test } from 'node:test'
import assert from 'node:assert/strict'
import { METHOD_CATALOG } from '../../src/maropay/model.ts'
import { PROVIDER_SPECS } from '../../src/maropay/providers.ts'
import { MARKETPLACE_FEES, MARKETPLACE_FEE_OTHER, PAYMENT_RATES, marketplaceRate, paymentFee, paymentKindOf } from '../../src/profit/rates.ts'

test('the gateway rates are Maropay\'s own', () => {
  for (const [kind, id] of [['card', 'card'], ['paypal', 'paypal'], ['klarna', 'klarna'], ['afterpay', 'afterpay_clearpay'], ['affirm', 'affirm']] as const) {
    const maropay = METHOD_CATALOG.find((method) => method.id === id)!.rate
    assert.equal(PAYMENT_RATES[kind].percent, maropay.percentBps / 10_000)
    assert.equal(PAYMENT_RATES[kind].fixed, maropay.fixedMinor / 100)
    assert.equal(PAYMENT_RATES[kind].label, maropay.label)
  }
  const zip = PROVIDER_SPECS.zip.methods[0]!.rate!
  assert.deepEqual(PAYMENT_RATES.zip, { percent: zip.percentBps / 10_000, fixed: zip.fixedMinor / 100, label: zip.label })
})

test('how an order says it was paid decides its fee', () => {
  const kinds: Array<[string, string]> = [
    ['Visa •••• 4242', 'card'], ['Mastercard •••• 8888', 'card'], ['Amex •••• 1234', 'card'], ['Shop Pay', 'card'], ['Apple Pay', 'card'],
    ['PayPal', 'paypal'], ['Klarna', 'klarna'], ['Afterpay', 'afterpay'], ['Affirm', 'affirm'], ['Zip', 'zip'], ['Zip Pay', 'zip'],
    ['Card', 'card'], ['Tap to Pay', 'card'], ['Split', 'card'], ['Cash', 'none'], ['Gift card', 'none'],
  ]
  for (const [method, kind] of kinds) assert.equal(paymentKindOf(method), kind, method)
})

test('a fee is a share of what was charged plus a fixed part; cash and marketplaces have none', () => {
  assert.ok(Math.abs(paymentFee('card', 200) - 6.1) < 1e-9)
  assert.ok(Math.abs(paymentFee('paypal', 200) - 7.47) < 1e-9)
  assert.ok(Math.abs(paymentFee('klarna', 200) - 12.28) < 1e-9)
  assert.ok(Math.abs(paymentFee('affirm', 200) - 11.98) < 1e-9)
  assert.equal(paymentFee('none', 200), 0)
  assert.equal(paymentFee('marketplace', 200), 0)
  assert.equal(paymentFee('card', 0), 0)
})

test('each marketplace keeps its own share of a sale', () => {
  assert.deepEqual(MARKETPLACE_FEES, { Amazon: 0.15, eBay: 0.13, 'Instagram Shop': 0.05 })
  assert.equal(marketplaceRate('eBay'), 0.13)
  assert.equal(marketplaceRate('Walmart'), MARKETPLACE_FEE_OTHER)
})
