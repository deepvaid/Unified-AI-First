import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatMoney } from '../../src/maropay/money.ts'
import {
  DEFAULT_CHECKOUT, SEARCH_FROM_CHOICES, checkoutLookVars, cloneCheckout, cssImage, deliveryMethods, deliveryNote,
  deliveryPriceText, finishedColour, freshCheckout, hasChanges, inOrder, isCheckoutImage, isKeptCheckout, moved, nextStep, readCheckout,
  readKeptCheckout, shownExpress, shownMethods, stepOfError, stepOfPart, stepsOf, switched, wholeColour,
} from '../../src/storefront/checkoutSettings.ts'
import { sectionDefaults } from '../../src/storefront/themeSections.ts'

test('a store nobody has set keeps the checkout it always had', () => {
  const settings = DEFAULT_CHECKOUT
  assert.equal(settings.layout, 'one-step')
  assert.equal(settings.customer.newsletter.visible, true)
  assert.equal(settings.customer.newsletter.label, 'Email me news and offers')
  assert.equal(settings.customer.company.visible, false)
  assert.equal(settings.options.signature.visible, false)
  assert.equal(settings.options.purchaseOrder.visible, false)
  assert.equal(settings.options.instructions.visible, false)
  assert.equal(settings.payment.terms, 'off')
  assert.equal(settings.delivery.freeLabel.text, 'Free')
  assert.equal(settings.customer.savedAddresses.searchFrom, 6)
  assert.deepEqual(Object.values(checkoutLookVars(settings.look)), [], 'the theme’s look, untouched')
})

test('what was kept is read back whole: missing parts, wrong kinds and unknown choices take the default', () => {
  const read = readCheckout({
    layout: 'three-step',
    look: { pageColor: '#F4F1EA', linkColor: 'red', headingFont: 'Comic Sans', primary: { fill: '#112233' } },
    header: { logoPosition: 'sideways', logoAlignment: 'center' },
    customer: { newsletter: { visible: 'yes' }, savedAddresses: { searchFrom: 7 } },
    options: { order: ['instructions', 'nope', 'instructions', 'signature'] },
  })
  assert.equal(read.layout, 'three-step')
  assert.equal(read.look.pageColor, '#F4F1EA')
  assert.equal(read.look.linkColor, '', 'only #rrggbb colours')
  assert.equal(read.look.headingFont, '', 'only fonts the app loads')
  assert.deepEqual(read.look.primary, { fill: '#112233', border: '', text: '' })
  assert.equal(read.header.logoPosition, 'banner')
  assert.equal(read.header.logoAlignment, 'center')
  assert.equal(read.customer.newsletter.visible, true)
  assert.equal(read.customer.savedAddresses.searchFrom, 6, 'only the choices offered')
  assert.deepEqual(read.options.order, ['instructions', 'signature', 'purchase-order'])
  assert.deepEqual(readCheckout(null), DEFAULT_CHECKOUT)
  assert.deepEqual(readCheckout('nonsense'), DEFAULT_CHECKOUT)
  for (const n of SEARCH_FROM_CHOICES) assert.equal(readCheckout({ customer: { savedAddresses: { searchFrom: n } } }).customer.savedAddresses.searchFrom, n)
})

test('only pictures uploaded here or the app’s own are drawn, and never a script', () => {
  assert.ok(isCheckoutImage('data:image/png;base64,iVBORw0KGgo='))
  assert.ok(isCheckoutImage('/storefront/vitaheal/logo.png'))
  assert.ok(!isCheckoutImage('javascript:alert(1)'))
  assert.ok(!isCheckoutImage('https://example.com/a.png'))
  assert.ok(!isCheckoutImage('data:text/html;base64,PHNjcmlwdD4='))
  assert.equal(cssImage('/storefront/a.png'), 'url("/storefront/a.png")')
  assert.equal(cssImage('x") ; background: red'), '')
  assert.equal(readCheckout({ header: { logoImage: 'javascript:alert(1)' } }).header.logoImage, '')
})

test('the browser’s copy holds what shoppers get and the draft; a draft that differs has changes to publish', () => {
  const kept = freshCheckout()
  assert.ok(isKeptCheckout(kept))
  assert.ok(!isKeptCheckout({ draft: {} }))
  assert.ok(!hasChanges(kept))
  kept.draft.layout = 'three-step'
  assert.ok(hasChanges(kept))
  const read = readKeptCheckout(JSON.parse(JSON.stringify(kept)))
  assert.equal(read.draft.layout, 'three-step')
  assert.equal(read.published.layout, 'one-step')
  assert.equal(read.publishedAt, null)
  const copy = cloneCheckout(kept.draft)
  copy.layout = 'one-step'
  assert.equal(kept.draft.layout, 'three-step', 'a copy is its own')
})

test('methods show in the merchant’s order, a new one after them, and none switched off', () => {
  assert.deepEqual(inOrder(['card', 'paypal', 'afterpay'], ['afterpay', 'gone', 'card']), ['afterpay', 'card', 'paypal'])
  const methods = [{ id: 'card' }, { id: 'paypal' }, { id: 'afterpay' }]
  assert.deepEqual(shownMethods(methods, { order: ['paypal'], off: ['afterpay'] }).map((m) => m.id), ['paypal', 'card'])
  assert.deepEqual(shownMethods(methods, { order: [], off: [] }).map((m) => m.id), ['card', 'paypal', 'afterpay'])
  assert.deepEqual(moved(['a', 'b', 'c'], [], 'b', -1), ['b', 'a', 'c'])
  assert.deepEqual(moved(['a', 'b', 'c'], [], 'a', -1), ['a', 'b', 'c'], 'the first stays first')
  assert.deepEqual(moved(['a', 'b', 'c'], ['c'], 'c', 1), ['a', 'c', 'b'], 'from the saved order')
  assert.deepEqual(switched([], 'card', false), ['card'])
  assert.deepEqual(switched(['card'], 'card', false), ['card'])
  assert.deepEqual(switched(['card', 'zip'], 'card', true), ['zip'])
})

test('delivery methods: standard and collect are free, express costs, in the order the merchant sorts them', () => {
  const all = { express: true, pickup: true }
  const low = deliveryMethods('USD', all, 'low-to-high')
  assert.deepEqual(low.map((m) => m.id), ['standard', 'pickup', 'express'])
  assert.equal(formatMoney(low[2]!.price), '$14.95')
  assert.deepEqual(deliveryMethods('USD', all, 'high-to-low').map((m) => m.id), ['express', 'standard', 'pickup'])
  assert.deepEqual(deliveryMethods('USD', all, 'none').map((m) => m.id), ['standard', 'express', 'pickup'])
  assert.deepEqual(deliveryMethods('USD', { express: true, pickup: false }, 'low-to-high').map((m) => m.id), ['standard', 'express'], 'no counter, no collect')
  assert.equal(deliveryMethods('SEK', { express: true, pickup: false }, 'none')[1]!.price.amount, 14900)
})

test('a store that promises free delivery on every order has no paid method, so sorting keeps its order', () => {
  const free = { express: false, pickup: false }
  assert.deepEqual(deliveryMethods('USD', free, 'high-to-low').map((m) => m.id), ['standard'])
  assert.deepEqual(deliveryMethods('USD', { express: false, pickup: true }, 'high-to-low').map((m) => m.id), ['standard', 'pickup'])
})

test('a free method says the merchant’s label when it is on, and its amount when it is off', () => {
  const free = deliveryMethods('USD', { express: true, pickup: false }, 'none')[0]!.price
  const paid = deliveryMethods('USD', { express: true, pickup: false }, 'none')[1]!.price
  assert.equal(deliveryPriceText(free, { visible: true, text: 'FREE' }, formatMoney), 'FREE')
  assert.equal(deliveryPriceText(free, { visible: false, text: 'FREE' }, formatMoney), '$0.00')
  assert.equal(deliveryPriceText(free, { visible: true, text: '  ' }, formatMoney), '$0.00')
  assert.equal(deliveryPriceText(paid, { visible: true, text: 'FREE' }, formatMoney), '$14.95')
})

test('the order carries the signature choice and the instructions, only where the store asks for them', () => {
  const settings = cloneCheckout(DEFAULT_CHECKOUT)
  assert.equal(deliveryNote(settings, true, 'Back door'), '')
  settings.options.signature.visible = true
  settings.options.instructions.visible = true
  assert.equal(deliveryNote(settings, true, ' Back door '), 'Signature required on delivery.\nDelivery instructions: Back door')
  assert.equal(deliveryNote(settings, false, ''), 'No signature needed: leave it at the door.')
})

test('three steps: each part and each error belongs to its step; the header, look and summary to all', () => {
  assert.deepEqual(stepsOf('three-step'), ['customer', 'delivery', 'payment'])
  assert.deepEqual(stepsOf('one-step'), ['payment'])
  assert.equal(nextStep('customer'), 'delivery')
  assert.equal(nextStep('payment'), null)
  assert.equal(stepOfPart('newsletter'), 'customer')
  assert.equal(stepOfPart('express:apple_pay'), 'customer')
  assert.equal(stepOfPart('signature'), 'delivery')
  assert.equal(stepOfPart('payment:card'), 'payment')
  assert.equal(stepOfPart('summary'), null)
  assert.equal(stepOfPart('header'), null)
  assert.equal(stepOfError('shipTo'), 'customer')
  assert.equal(stepOfError('company'), 'customer')
  assert.equal(stepOfError('instructions'), 'delivery')
  assert.equal(stepOfError('card.number'), 'payment')
  assert.equal(stepOfError('terms'), 'payment')
})

test('the look sets only what the merchant chose, fonts quoted for CSS', () => {
  const look = cloneCheckout(DEFAULT_CHECKOUT).look
  look.headingFont = 'Source Serif 4'
  look.primary.fill = '#0B5FFF'
  look.pageImage = '/storefront/a.jpg'
  assert.deepEqual(checkoutLookVars(look), {
    '--sf-co-page-image': 'url("/storefront/a.jpg")',
    '--sf-heading-font': '"Source Serif 4"',
    '--sf-button-bg': '#0B5FFF',
  })
})

test('express buttons show in the merchant’s order, and not at all while express would skip something the checkout insists on', () => {
  const methods = [{ id: 'apple_pay' }, { id: 'google_pay' }]
  const settings = cloneCheckout(DEFAULT_CHECKOUT)
  const ids = () => shownExpress(methods, settings).map((m) => m.id)
  assert.deepEqual(ids(), ['apple_pay', 'google_pay'])
  settings.express.order = ['google_pay', 'apple_pay']
  settings.options.instructions = { visible: true, required: false, help: '' }
  assert.deepEqual(ids(), ['google_pay', 'apple_pay'], 'optional instructions stop nothing')
  settings.options.instructions.required = true
  assert.deepEqual(ids(), [])
  settings.options.instructions.visible = false
  assert.deepEqual(ids().length, 2, 'instructions the checkout never asks for stop nothing')
  settings.payment.terms = 'required'
  assert.deepEqual(ids(), [])
  settings.payment.terms = 'off'
  settings.express.visible = false
  assert.deepEqual(ids(), [])
})

test('an express payment never says the shopper needs no signature: they were not asked', () => {
  const settings = cloneCheckout(DEFAULT_CHECKOUT)
  settings.options.signature.visible = true
  assert.equal(deliveryNote(settings, false, '', true), '')
  assert.equal(deliveryNote(settings, true, '', true), 'Signature required on delivery.')
})

test('standard delivery takes the time the store’s pages promise, else 3–5 business days', () => {
  const offer = { express: false, pickup: false }
  assert.equal(deliveryMethods('USD', offer, 'none')[0]!.time, '3–5 business days')
  assert.equal(deliveryMethods('USD', { ...offer, standardTime: '3–7 business days' }, 'none')[0]!.time, '3–7 business days')
})

test('a colour typed one key at a time counts when its sixth digit is in, never at the third', () => {
  const typed = (text: string) => [...text].map((_, i) => wholeColour(text.slice(0, i + 1)))
  assert.deepEqual(typed('#1f4e8c'), [null, null, null, null, null, null, '#1F4E8C'])
  assert.deepEqual(typed('f4f1ec'), [null, null, null, null, null, '#F4F1EC'], 'without the #')
  assert.equal(wholeColour(' #1f4e8c '), '#1F4E8C', 'pasted with spaces around it')
})

test('a short colour is written out once the merchant is done with it', () => {
  assert.equal(finishedColour('#1a2'), '#11AA22')
  assert.equal(finishedColour('fed'), '#FFEEDD')
  assert.equal(finishedColour('1f4e8c'), '#1F4E8C')
  for (const text of ['', '#12', '#12345', '#1f4e8c0', 'blue']) assert.equal(finishedColour(text), null, text)
})

test('the announcement a theme starts with promises what the checkout does: standard delivery is free on any order', () => {
  const standard = deliveryMethods('USD', { express: true, pickup: false }, 'none').find((m) => m.id === 'standard')!
  assert.equal(standard.price.amount, 0)
  assert.equal(sectionDefaults['announcement-bar']!.text, 'Free shipping on every order')
})
