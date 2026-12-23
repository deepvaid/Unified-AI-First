// What the checkout builder warns about: no way to pay shows, and text that is hard to read.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_CHECKOUT, cloneCheckout, lookWarnings, noMethodShows } from '../../src/storefront/checkoutSettings.ts'
import type { CheckoutSettings } from '../../src/storefront/checkoutSettings.ts'

test('no payment method shows once the merchant switched every one off, not on a store with none', () => {
  const methods = [{ id: 'card' }, { id: 'afterpay' }]
  assert.equal(noMethodShows(methods, { order: [], off: ['card'] }), false)
  assert.equal(noMethodShows(methods, { order: [], off: ['card', 'afterpay', 'gone'] }), true)
  assert.equal(noMethodShows([], { order: [], off: [] }), false)
})

test('the look is read against the theme’s own colours where the merchant left them', () => {
  const theme = { '--sf-bg': '#ffffff', '--sf-text': '#1a1a1a', '--sf-button-bg': '#1a1a1a', '--sf-button-ink': '#ffffff' }
  const look = (change: Partial<CheckoutSettings['look']>) => lookWarnings({ ...cloneCheckout(DEFAULT_CHECKOUT).look, ...change }, theme)
  assert.deepEqual(Object.values(look({})).filter(Boolean), [], 'nothing set, nothing said')
  assert.equal(look({ pageColor: '#111111' }).page, 'The theme’s text is hard to read on it (1.1:1). Aim for 4.5:1.')
  assert.equal(look({ pageColor: '#111111', bodyColor: '#f5f5f5' }).page, null)
  assert.match(look({ bodyColor: '#f5f5f5' }).body!, /^Text is hard to read on the page \(1\.1:1\)/)
  assert.match(look({ linkColor: '#eeeeee' }).link!, /^A link/)
  assert.match(look({ headingColor: '#222222', pageColor: '#111111', bodyColor: '#ffffff' }).heading!, /^A heading/)
  assert.match(look({ primary: { fill: '#fafafa', border: '', text: '' } }).primary!, /^The button’s text/)
  assert.equal(look({ primary: { fill: '#003366', border: '', text: '' } }).primary, null)
  assert.match(look({ secondary: { fill: '#222222', border: '', text: '' } }).secondary!, /^The button’s text/)
  assert.equal(lookWarnings({ ...cloneCheckout(DEFAULT_CHECKOUT).look, primary: { fill: '', border: '', text: '#f0f0f0' } }, { ...theme, '--sf-button-bg': 'transparent' }).primary?.startsWith('The button’s text'), true, 'an outlined button is read on the page')
})
