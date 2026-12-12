import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  deliveryLines,
  everyText,
  ingredientItems,
  productRows,
  rowIcon,
  rowSummary,
  sentencesOf,
} from '../../src/storefront/productPage.ts'
import { VITAHEAL_CLAIM_BADGES, VITAHEAL_THEME_TEMPLATES, vitahealProducts } from '../../src/storefront/vitahealDemo.ts'

// The rows under the buy box drawn rich (the product-detail section's `rowStyle: 'Rich'`,
// Vitaheal since 2026-12-11): an icon and a line on what each row holds, and its body as
// steps, chips, lines with icons or the product's quality badges, all from the product's
// and the store's own words.

const products = vitahealProducts()
const byName = (name: string) => products.find((p) => p.name === name)!
const detail = VITAHEAL_THEME_TEMPLATES.product.find((s) => s.kind === 'product-detail')!
const rowsOf = (name: string, hasPlans = true) => productRows(detail.blocks, byName(name), { sizeGuide: false, hasPlans, badges: VITAHEAL_CLAIM_BADGES })

test('a closed row says what it holds in a few words', () => {
  const unwind = rowsOf('Unwind')
  const summary = (title: string) => rowSummary(unwind.find((r) => r.title === title)!)
  assert.equal(summary('Supplement facts'), '1 scoop (6 g) · 30 servings')
  assert.equal(summary('Other ingredients'), 'Natural raspberry flavor, Citric acid, Stevia leaf extract')
  assert.equal(summary('Quality and testing'), 'Vegan · Third-party tested · Made in Sweden · No added sugar')
  assert.equal(summary('How to use'), 'Stir one scoop into a cup (8 fl oz) of warm water about an hour before bed.')
  assert.equal(summary('Warnings'), 'Read before use')
  assert.equal(summary('FAQ'), '3 questions')
  assert.match(summary('Shipping and returns'), /^Orders placed before 2 pm ET/)
  // Nasal Strips has no facts panel: its "Product facts" row says its first two facts.
  assert.equal(rowSummary(rowsOf('Nasal Strips', false).find((r) => r.source === 'facts')!), '30 strips · One size, for adults')
})

test('each row has its icon; How subscriptions work has the plan’s repeat', () => {
  const unwind = rowsOf('Unwind')
  assert.deepEqual(unwind.map(rowIcon), ['file-text', 'clipboard-list', 'leaf', 'badge-check', 'clock', 'repeat', 'triangle-alert', 'circle-help', 'truck'])
  assert.equal(unwind.find((r) => r.title === 'How subscriptions work')!.plans, true)
  // On a product no plan offers, the row is left out, as before.
  assert.equal(rowsOf('Nasal Strips', false).some((r) => r.plans), false)
})

test('how to use reads as steps; a decimal or a bracket does not end one', () => {
  assert.deepEqual(sentencesOf('Stir one scoop into a cup (8 fl oz) of warm water about an hour before bed. One serving a day.'), [
    'Stir one scoop into a cup (8 fl oz) of warm water about an hour before bed.',
    'One serving a day.',
  ])
  assert.deepEqual(sentencesOf('Take 1.5 g daily. Store it dry.'), ['Take 1.5 g daily.', 'Store it dry.'])
  assert.deepEqual(sentencesOf('  '), [])
  // Every Vitaheal product's directions make one to four steps (the starter kit's four: the can, the refill, the scoop, once a day).
  for (const p of products.filter((x) => x.detail?.directions)) {
    const steps = sentencesOf(p.detail!.directions!)
    assert.ok(steps.length >= 1 && steps.length <= 4, `${p.name}: ${steps.length} steps`)
  }
  assert.equal(sentencesOf(byName('Unwind Starter Kit').detail!.directions!).length, 4)
})

test('other ingredients are chips, a comma inside brackets keeping its item whole; delivery lines get the truck or the return arrow', () => {
  assert.deepEqual(ingredientItems(['Vegetable capsule (hypromellose, cellulose), rice flour.']), ['Vegetable capsule (hypromellose, cellulose)', 'Rice flour'])
  assert.deepEqual(ingredientItems([]), [])
  assert.deepEqual(deliveryLines(['Orders leave the same day.', 'You can return unopened products within 14 days.', 'Refunds take 5 days.']).map((l) => l.icon), ['truck', 'rotate-ccw', 'rotate-ccw'])
})

test('a plan card says how often it delivers', () => {
  assert.equal(everyText(1, 'month'), 'Every month')
  assert.equal(everyText(3, 'month'), 'Every 3 months')
  assert.equal(everyText(2, 'week'), 'Every 2 weeks')
})

test('every claim badge says what it means, in the quality page’s words', () => {
  for (const badge of VITAHEAL_CLAIM_BADGES) assert.ok(badge.note && badge.note.length < 120, badge.id)
})
