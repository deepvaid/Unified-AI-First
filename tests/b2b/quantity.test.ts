// Prices by quantity and pack sizes (src/b2b/quantity.ts): which quantities can be ordered, what one costs at each, what a
// shopper is told, and what the form keeps.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { ItemPricing, ItemTerms, Offer } from '../../src/b2b/quantity.ts'
import {
  areItems, blankItem, breaksOf, cheaperFrom, fits, formOf, hasQuantityTerms, isIdle, isSound, itemFor, itemOf, itemProblems, nextFit, nextQty, percentUnder, previousFit, previousQty,
  priceAt, qtyProblem, ruleBrief, ruleText, soldIn, startOf, stepNote, wholePacks,
} from '../../src/b2b/quantity.ts'

const item = (changes: Partial<ItemPricing> = {}): ItemPricing => ({ ...blankItem(1), ...changes })
const offer = (title: string, changes: Partial<Offer> = {}): Offer => ({ title, pct: 25, ...changes })
const terms = (...offers: Offer[]): ItemTerms => ({ usual: '100.00', currency: 'USD', offers })
const STEPS = [{ from: 1, price: '85.00' }, { from: 10, price: '82.00' }, { from: 25, price: '78.00' }]

test('a quantity fits when it is the smallest order and whole packs more, up to the largest', () => {
  const rule = { min: 12, pack: 6, max: 30 }
  assert.deepEqual([6, 12, 13, 18, 30, 36].map((qty) => fits(rule, qty)), [false, true, false, true, true, false])
  assert.deepEqual([nextFit(rule, 1), nextFit(rule, 12), nextFit(rule, 13), nextFit(rule, 30)], [12, 18, 18, null])
  assert.deepEqual([previousFit(rule, 12), previousFit(rule, 13), previousFit(rule, 18), previousFit(rule, 99)], [null, 12, 12, 30])
  assert.equal(previousFit({ min: 12, pack: 12, max: 40 }, 99), 36, 'the largest that is whole packs')
})

test('the three numbers are said as the quantities they make', () => {
  assert.equal(ruleText({ min: 1, pack: 1 }), 'Any quantity')
  assert.equal(ruleText({ min: 12, pack: 12 }), '12, 24, 36 and so on')
  assert.equal(ruleText({ min: 12, pack: 12, max: 250 }), '12, 24, 36 and so on, up to 240')
  assert.equal(ruleText({ min: 12, pack: 12, max: 36 }), '12, 24 or 36')
  assert.equal(ruleText({ min: 6, pack: 6, max: 6 }), 'Only 6')
  assert.deepEqual([ruleBrief({ min: 12, pack: 12 }), ruleBrief({ min: 24, pack: 12, max: 96 }), ruleBrief({ min: 5, pack: 1 }), ruleBrief({ min: 1, pack: 1 })], ['Packs of 12', 'Packs of 12, at least 24, at most 96', 'At least 5', ''])
})

test('the highest step the quantity reaches gives the price; without one, the percentage does', () => {
  const t = terms(offer('Wholesale', { item: item({ steps: STEPS }) }))
  assert.deepEqual([1, 9, 10, 12, 25, 90].map((qty) => priceAt(t, qty)!.price), ['85.00', '85.00', '82.00', '82.00', '78.00', '78.00'])
  assert.equal(priceAt(t, 12)!.from, 10)
  const later = terms(offer('Wholesale', { item: item({ steps: STEPS.slice(1) }) }))
  assert.deepEqual([priceAt(later, 9)!.price, priceAt(later, 9)!.from], ['75.00', undefined])
  assert.equal(priceAt(later, 10)!.price, '82.00', 'a step may be dearer')
})

test('each list is worked out by itself, and the lowest price wins', () => {
  const t = terms(offer('Group', { pct: 20 }), offer('Contract', { pct: 10, forCustomer: true, item: item({ steps: [{ from: 10, price: '70.00' }] }) }))
  assert.deepEqual([priceAt(t, 9)!.offer.title, priceAt(t, 10)!.offer.title], ['Group', 'Contract'])
  const even = terms(offer('Group'), offer('Contract', { forCustomer: true }), offer('Second', { forCustomer: true }))
  assert.equal(priceAt(even, 1)!.offer.title, 'Contract')
})

test('a list that does not sell the quantity is out; when all are, it is refused, never sold at the usual price', () => {
  const packs = offer('Packs', { pct: 40, item: item({ min: 12, pack: 12 }) })
  const t = terms(packs, offer('Any', { pct: 10 }))
  assert.deepEqual([priceAt(t, 5)!.offer.title, priceAt(t, 12)!.offer.title, startOf(t), nextQty(t, 1)], ['Any', 'Packs', 1, 2])
  const only = terms(packs)
  assert.equal(priceAt(only, 5), null)
  assert.deepEqual([startOf(only), nextQty(only, 12), previousQty(only, 24), previousQty(only, 12)], [12, 24, 12, null])
})

test('what cannot be bought says what can', () => {
  const t = terms(offer('Packs', { item: item({ min: 12, pack: 12, max: 48 }) }))
  assert.deepEqual([5, 12, 13, 60, 2.5].map((qty) => qtyProblem(t, qty)), ['The smallest order is 12.', '', 'Sold in packs of 12: order 12 or 24.', 'The largest order is 48.', 'Enter a whole number.'])
  const two = terms(offer('A', { item: item({ min: 10, pack: 10 }) }), offer('B', { item: item({ min: 12, pack: 12 }) }))
  assert.equal(qtyProblem(two, 13), 'Not sold in that number: order 12 or 20.')
  assert.deepEqual([soldIn(t), soldIn(two), soldIn(terms(offer('Plain'), ...t.offers))], ['Packs of 12, at most 48', 'At least 10', ''])
})

test('the rows a shopper reads start at quantities that can be ordered, one for each price', () => {
  const t = terms(offer('Wholesale', { item: item({ min: 12, pack: 12, steps: [{ from: 25, price: '70.00' }, { from: 48, price: '60.00' }, { from: 60, price: '60.00' }] }) }))
  assert.deepEqual(breaksOf(t), [{ from: 12, price: '75.00' }, { from: 36, price: '70.00' }, { from: 48, price: '60.00' }])
  assert.deepEqual([cheaperFrom(t, 12), cheaperFrom(t, 48)], [{ from: 36, price: '70.00' }, null])
  assert.deepEqual(breaksOf(terms(offer('Plain'))), [{ from: 1, price: '75.00' }])
  assert.deepEqual([hasQuantityTerms(t), hasQuantityTerms(terms(offer('Plain'))), hasQuantityTerms(undefined)], [true, false, false])
})

test('a variant’s own prices come before its product’s', () => {
  const items = [item({ min: 6 }), item({ variantId: 11, min: 2 })]
  assert.deepEqual([itemFor(items, 1, 11)!.min, itemFor(items, 1, 12)!.min, itemFor(items, 1)!.min, itemFor(items, 2), itemFor(undefined, 1)], [2, 6, 6, undefined, undefined])
})

test('the form says what is wrong, and keeps the steps in order', () => {
  const form = { steps: [{ from: 48, price: '36.5' }, { from: '12', price: '41' }, { from: '', price: '' }], min: '12', pack: 12, max: '' }
  assert.ok(isSound(itemProblems(form)))
  assert.deepEqual(itemOf({ productId: 1 }, form), { productId: 1, steps: [{ from: 12, price: '41.00' }, { from: 48, price: '36.50' }], min: 12, pack: 12 })
  assert.deepEqual(formOf(itemOf({ productId: 1 }, form)).max, '')
  const wrong = itemProblems({ steps: [{ from: 12, price: '41' }, { from: 12, price: '-3' }, { from: 1.5, price: '' }], min: 12, pack: 0, max: 6 })
  assert.equal(isSound(wrong), false)
  assert.deepEqual(wrong.steps.map(({ from }) => from), ['', 'This quantity has a price already', 'Enter a whole number, 1 or more'])
  assert.deepEqual([wrong.steps[1]!.price, wrong.max], ['Enter a price, like 41.00', 'Not less than the smallest order, 12'])
  assert.deepEqual([isIdle(blankItem(1)), isIdle(item({ pack: 6 }))], [true, false])
})

test('what will not do as somebody may think is said, and never stops a save', () => {
  const rule = { min: 12, pack: 12, max: 48 }
  assert.equal(stepNote({ from: 25, price: '40' }, rule, '41'), 'First reached at 36')
  assert.equal(stepNote({ from: 60, price: '40' }, rule, '41'), 'Never reached: the largest order is 48')
  assert.equal(stepNote({ from: 24, price: '45' }, rule, '41'), 'Dearer than for fewer')
  assert.equal(stepNote({ from: 1, price: '45' }, rule, undefined), '', 'from one means from the smallest order')
  assert.deepEqual([wholePacks({ min: 10, pack: 6 }), wholePacks({ min: 12, pack: 6 }), wholePacks({ min: 1, pack: 1 })], [12, null, null])
  assert.deepEqual([percentUnder('75.00', '100.00'), percentUnder('110', '100')], [25, -10])
})

test('what the browser kept is checked', () => {
  assert.equal(areItems(JSON.parse(JSON.stringify([item({ steps: STEPS, max: 50, variantId: 3 })]))), true)
  for (const bad of [null, [item({ min: 0 })], [item({ max: 0 })], [item({ min: 5, max: 2 })], [item({ steps: [{ from: 1, price: 'x' }] })]]) assert.equal(areItems(bad), false, JSON.stringify(bad))
})
