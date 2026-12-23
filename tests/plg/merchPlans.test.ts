// Selling Merchandising packages: their prices, what their cards say, which one suits a store, and a cart.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { includes, MERCH_SESSIONS } from '../../src/plg/merchandising.ts'
import {
  MERCH_PLANS, PACKAGE_LINES, PACKAGE_TIERS, packageCartParam, packageDef, packageLines, pausesOn, readPackageCart, suggestionReason, suggestPackage,
} from '../../src/plg/merchPlans.ts'
import { monthlyOn, planPrice } from '../../src/plg/price.ts'

const pin = { feature: 'search_pins', text: '2 search pins' } as const
const synonym = { feature: 'synonyms', text: '1 synonym' } as const
const campaign = { feature: 'collection_campaigns', text: '1 collection campaign' } as const
const visual = { feature: 'rec_visual', text: 'Visual recommendations engine' } as const
const newest = { feature: 'rec_newest', text: 'Newest products engine' } as const

test('packages cost what the price list says, by the month and by the year', () => {
  assert.deepEqual(MERCH_PLANS.map((plan) => monthlyOn(plan, 'monthly')), [49, 299, 799, 2499])
  assert.deepEqual(MERCH_PLANS.map((plan) => monthlyOn(plan, 'annual')), [49, 240, 640, 2000], 'Build has no yearly discount')
  assert.equal(planPrice(packageDef('essential'), 'annual'), 2880)
})

test('a card says a feature is in the package only when it is', () => {
  for (const tier of PACKAGE_TIERS) {
    for (const [i, { label, features }] of PACKAGE_LINES[tier].entries()) {
      assert.equal(new Set(features.map((key) => includes(tier, key))).size <= 1, true, `${tier}: “${label}” is all in or all out`)
      assert.equal(packageDef(tier).features[i]!.included, features.every((key) => includes(tier, key)))
    }
    const sessions = PACKAGE_LINES[tier][0]!.label.match(/^(\d+)(K|M) sessions/)!
    assert.equal(Number(sessions[1]) * (sessions[2] === 'K' ? 1_000 : 1_000_000), MERCH_SESSIONS[tier])
  }
})

test('the package suggested is the lowest that keeps what the store has', () => {
  assert.equal(suggestPackage({ used: [] }), null, 'nothing to go on')
  assert.equal(suggestPackage({ used: [newest] }), 'build', 'Basic is not sold')
  assert.equal(suggestPackage({ used: [synonym] }), 'build')
  assert.equal(suggestPackage({ used: [synonym, pin] }), 'essential')
  assert.equal(suggestPackage({ used: [pin, campaign] }), 'professional')
  assert.equal(suggestPackage({ used: [visual] }), 'enterprise')
  assert.equal(suggestPackage({ used: [synonym], want: 'search_preview' }), 'professional', 'and has what the merchant came for')
  assert.equal(suggestPackage({ used: [synonym], sessionsOver: true }), 'essential', 'and more sessions than ran out: Build has the trial’s own number')
})

test('the reason names only what a lower package would not give', () => {
  assert.equal(suggestionReason({ used: [synonym, pin, campaign] }), 'The lowest package that keeps your collection campaign.')
  assert.equal(suggestionReason({ used: [synonym], want: 'search_preview' }), 'The lowest package that includes Search preview.')
  assert.equal(suggestionReason({ used: [pin], sessionsOver: true }), 'The lowest package that keeps your 2 search pins and has more sessions than your trial used.')
  assert.equal(suggestionReason({ used: [newest] }), 'The lowest package that keeps everything you have set up.')
  assert.equal(suggestionReason({ used: [pin], want: 'search_pins' }), 'The lowest package that keeps your 2 search pins.', 'said once')
  assert.equal(suggestionReason({ used: [] }), '')
  assert.deepEqual(pausesOn('build', [synonym, pin, campaign]), [pin, campaign])
})

test('a cart of packages survives the address, and only what can be bought there comes back', () => {
  const cart = { 'birch-supply': 'essential', 'oak-co': 'build' } as const
  assert.deepEqual(readPackageCart(packageCartParam(cart), ['birch-supply', 'oak-co']), cart)
  assert.deepEqual(readPackageCart('birch-supply:essential,someone-else:build', ['birch-supply']), { 'birch-supply': 'essential' }, 'another account’s store')
  assert.deepEqual(readPackageCart('birch-supply:enterprise', ['birch-supply']), {}, 'arranged with sales')
  for (const junk of [undefined, '', 'birch-supply', 'birch-supply:gold', ':essential', ',,']) assert.deepEqual(readPackageCart(junk, ['birch-supply']), {})
  assert.deepEqual(packageLines(cart, 'annual', (id) => id.toUpperCase()).map((line) => [line.label, line.store, line.price]), [
    ['Merchandising — Essential', 'BIRCH-SUPPLY', 2880],
    ['Merchandising — Build', 'OAK-CO', 588],
  ])
})
