import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blankPromoItem, promoCardItems, promoFormError } from '../../src/merchandising/promoCards.ts'

test('a campaign saved before cards existed reads as one card from its image label', () => {
  assert.deepEqual(promoCardItems({ id: 'promo1', imageLabel: 'Summer sale hero' }), [
    { id: 'promo1-1', label: 'Summer sale hero', imageUrl: '', linkUrl: '', position: 1 },
  ])
  const cards = [{ id: 'a', label: 'A', imageUrl: 'https://x/a.jpg', linkUrl: '/a', position: 3 }]
  assert.equal(promoCardItems({ id: 'p', imageLabel: 'old', cards }), cards)
})

test('a campaign needs a title and cards that each describe their artwork', () => {
  const card = { ...blankPromoItem('c1', 1), label: 'Hero' }
  assert.equal(promoFormError({ title: ' ', cards: [card] }), 'Give the campaign a title')
  assert.equal(promoFormError({ title: 'Sale', cards: [] }), 'Add a promo card')
  assert.equal(promoFormError({ title: 'Sale', cards: [card, blankPromoItem('c2', 5)] }), 'Describe the artwork of every card')
  assert.equal(promoFormError({ title: 'Sale', cards: [{ ...card, position: 0 }] }), 'Positions start at 1')
  assert.equal(promoFormError({ title: 'Sale', cards: [card] }), null)
})
