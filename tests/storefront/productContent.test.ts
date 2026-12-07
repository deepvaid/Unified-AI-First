// How a product's stars, reviews and claim badges read (src/storefront/productContent.ts):
// the stars to the nearest half, what a screen reader hears for them, a review's day
// as a US store writes it, which of the store's badges a product page and a product
// card show, and what a kit holds and saves. On Vitaheal's own seed.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fromDecimal, toDecimal } from '../../src/maropay/money.ts'
import {
  CARD_CLAIM_BADGES, cardClaimBadges, claimBadgesFor, kitContentsLine, kitPartLabel, kitSaving, ratingLabel, ratingStars,
  reviewCountText, reviewDateLabel,
} from '../../src/storefront/productContent.ts'
import { VITAHEAL_CLAIM_BADGES, vitahealProducts } from '../../src/storefront/vitahealDemo.ts'

const products = vitahealProducts()
const byName = (name: string) => {
  const product = products.find((p) => p.name === name)
  assert.ok(product, name)
  return product
}

test('stars fill to the nearest half: 4.7 is four and a half, 4.8 is five', () => {
  assert.deepEqual(ratingStars(4.7), ['full', 'full', 'full', 'full', 'half'])
  assert.deepEqual(ratingStars(4.8), ['full', 'full', 'full', 'full', 'full'])
  assert.deepEqual(ratingStars(4.2), ['full', 'full', 'full', 'full', 'empty'])
  assert.deepEqual(ratingStars(3), ['full', 'full', 'full', 'empty', 'empty'])
  assert.deepEqual(ratingStars(0), ['empty', 'empty', 'empty', 'empty', 'empty'])
  assert.deepEqual(ratingStars(7), ratingStars(5), 'never more than five')
})

test('the stars say their rating in words, with the number of reviews when there is one', () => {
  assert.equal(ratingLabel(4.7, 312), '4.7 out of 5 stars, 312 reviews')
  assert.equal(ratingLabel(4, 1), '4 out of 5 stars, 1 review')
  assert.equal(ratingLabel(5), '5 out of 5 stars', 'one review’s own stars have no count')
  assert.equal(reviewCountText(1204), '1,204 reviews')
})

test('a review is dated as a US store writes it', () => {
  assert.equal(reviewDateLabel('2026-11-09'), 'Nov 9, 2026')
  assert.equal(reviewDateLabel('2026-10-27'), 'Oct 27, 2026')
})

test('every Vitaheal product’s stars say its own average and count', () => {
  for (const product of products) {
    assert.ok(product.rating, product.name)
    assert.match(ratingLabel(product.rating.average, product.rating.count), /^\d\.\d out of 5 stars, \d+ reviews$/, product.name)
  }
  assert.equal(ratingLabel(byName('Unwind').rating!.average, byName('Unwind').rating!.count), '4.7 out of 5 stars, 312 reviews')
})

test('a product’s badges come in the store’s order; an id the store does not list is left out', () => {
  assert.deepEqual(claimBadgesFor(VITAHEAL_CLAIM_BADGES, ['no-added-sugar', 'vegan']).map((b) => b.id), ['vegan', 'no-added-sugar'])
  assert.deepEqual(claimBadgesFor(VITAHEAL_CLAIM_BADGES, ['organic', 'vegan']).map((b) => b.id), ['vegan'])
  assert.deepEqual(claimBadgesFor(VITAHEAL_CLAIM_BADGES, undefined), [])
  assert.deepEqual(claimBadgesFor(undefined, ['vegan']), [], 'a store without badges shows none')
})

test('a card shows a product’s first two badges, the page all of them, each linking to its part of the quality page', () => {
  assert.equal(CARD_CLAIM_BADGES, 2)
  const unwind = byName('Unwind').detail!.claimBadges
  assert.deepEqual(claimBadgesFor(VITAHEAL_CLAIM_BADGES, unwind).map((b) => b.label), ['Vegan', 'Third-party tested', 'Made in Sweden', 'No added sugar'])
  assert.deepEqual(cardClaimBadges(VITAHEAL_CLAIM_BADGES, unwind).map((b) => b.label), ['Vegan', 'Third-party tested'])
  // Collagen+ is bovine collagen: its card leads with the badges it has.
  assert.deepEqual(cardClaimBadges(VITAHEAL_CLAIM_BADGES, byName('Collagen+').detail!.claimBadges).map((b) => b.id), ['third-party-tested', 'made-in-sweden'])
  assert.deepEqual(cardClaimBadges(VITAHEAL_CLAIM_BADGES, byName('Nasal Strips').detail!.claimBadges).map((b) => b.id), ['made-in-sweden'])
  for (const product of products) {
    for (const badge of cardClaimBadges(VITAHEAL_CLAIM_BADGES, product.detail!.claimBadges)) assert.equal(badge.href, `/page/quality#${badge.id}`, product.name)
  }
})

// ── Kits ─────────────────────────────────────────────────────────────────────
// No Vitaheal product is a kit yet (the starter kit comes with the subscription
// work), so these parts are made up from its prices.

const usd = (value: string) => fromDecimal(value, 'USD')
const UNWIND = { name: 'Unwind', qty: 1, price: '39.99' }
const FOCUS = { name: 'Clear Focus', qty: 2, price: '42.99' }

test('a kit names its parts, with how many of each, and a card past three parts says how many more', () => {
  assert.equal(kitPartLabel(UNWIND), 'Unwind')
  assert.equal(kitPartLabel(FOCUS), '2 × Clear Focus')
  assert.equal(kitContentsLine([UNWIND]), 'Includes Unwind')
  assert.equal(kitContentsLine([UNWIND, FOCUS]), 'Includes Unwind and 2 × Clear Focus')
  assert.equal(kitContentsLine([UNWIND, FOCUS, { name: 'Electrolytes', qty: 1, price: '27.99' }]), 'Includes Unwind, 2 × Clear Focus and Electrolytes')
  const five = ['A', 'B', 'C', 'D', 'E'].map((name) => ({ name, qty: 1, price: '1.00' }))
  assert.equal(kitContentsLine(five), 'Includes A, B, C and 2 more')
  assert.equal(kitContentsLine([]), '')
})

test('a kit saves what its parts cost one by one, less its price; nothing when it costs as much, or a part has no price', () => {
  // 39.99 + 2 × 42.99 = 125.97, less 109.99.
  assert.equal(toDecimal(kitSaving([UNWIND, FOCUS], usd('109.99'))!), '15.98')
  assert.equal(kitSaving([UNWIND, FOCUS], usd('125.97')), null, 'the parts cost the same')
  assert.equal(kitSaving([UNWIND, FOCUS], usd('130.00')), null, 'the kit costs more')
  assert.equal(kitSaving([UNWIND, { ...FOCUS, price: '' }], usd('50.00')), null, 'a part without a price')
  assert.equal(kitSaving([], usd('50.00')), null)
})
