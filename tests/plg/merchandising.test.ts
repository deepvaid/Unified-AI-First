// What each Merchandising package includes and what a free trial may make, read against the packaging
// sheet row by row: B Basic, b Build, E Essential, P Professional, X Enterprise, T the free trial.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  atLimit, firstWith, includes, isPaused, limitOf, limitSentence, MERCH_FEATURES, MERCH_SESSIONS, merchPlanOf, sessionState, TRIAL_LIMITS,
  type MerchFeature, type MerchPlan,
} from '../../src/plg/merchandising.ts'
import type { PlgAccountState } from '../../src/stores/usePlg.ts'

const PLANS: Record<string, MerchPlan> = { B: 'basic', b: 'build', E: 'essential', P: 'professional', X: 'enterprise', T: 'trial' }

/** The sheet: the packages (and the trial) that have a tick on the row. */
const SHEET: Record<MerchFeature, string> = {
  ai_search: 'BbEPXT', data_preview: 'BbEPXT', ai_collections: 'BbEPXT',
  synonyms: 'bEPXT', redirects: 'bEPXT', zero_results: 'bEPXT', blocklisting: 'bEPXT', language_search: 'bEPXT',
  search_pins: 'EPXT', search_rules: 'EPXT', search_promos: 'EPXT', personalized_search: 'EPX', search_preview: 'PXT',
  collection_pins: 'EPXT', collection_rules: 'EPXT', collection_promos: 'EPXT', personalized_collections: 'EPX', collection_campaigns: 'PXT',
  rec_newest: 'BbEPXT', rec_popular: 'bEPXT', rec_trending: 'bEPXT', rec_recent: 'EPXT', rec_viewed_together: 'EPXT',
  rec_bought_together: 'PX', rec_ultimately_bought: 'PX', rec_visual: 'XT', rec_personalized: 'X',
  report_overview: 'bEPX', report_searches: 'bEPX', report_zero_results: 'bEPX', report_partial_matches: 'bEPX', report_search_filters: 'bEPX',
  report_collection_filters: 'bEPX', report_recommendations: 'bEPX', report_collections: 'EPX',
  field_priority: 'BbEPXT', filters: 'BbEPXT', colour_mapping: 'EPXT', translation: 'EPXT', trend_scoring: 'EPXT', realtime_sync: 'PX', markets: 'PX',
  ip_blocking: 'EPXT', api_access: 'PX', staging_store: 'X',
}

test('every feature is in the packages the sheet ticks, and in no other', () => {
  assert.deepEqual(Object.keys(SHEET).sort(), Object.keys(MERCH_FEATURES).sort())
  for (const [key, ticks] of Object.entries(SHEET) as [MerchFeature, string][]) {
    for (const [letter, plan] of Object.entries(PLANS)) assert.equal(includes(plan, key), ticks.includes(letter), `${key} on ${plan}`)
  }
})

test('a locked feature names the first package that has it', () => {
  assert.equal(firstWith('synonyms'), 'build')
  assert.equal(firstWith('search_preview'), 'professional')
  assert.equal(firstWith('rec_visual'), 'enterprise')
})

test('only the trial has numbers on what a merchant makes', () => {
  const max = Object.fromEntries(Object.entries(TRIAL_LIMITS).map(([key, value]) => [key, value.max]))
  assert.deepEqual(max, {
    search_pins: 10, search_rules: 10, search_promos: 5, synonyms: 10, redirects: 10, blocked_products: 10,
    collection_pins: 10, collection_rules: 10, collection_promos: 5, campaigns: 1, campaign_rules: 5, campaign_promos: 2, engines: 1,
  })
  assert.equal(limitOf('trial', 'synonyms'), 10)
  assert.equal(limitOf('build', 'synonyms'), -1)
  assert.equal(atLimit('trial', 'search_pins', 9), false)
  assert.equal(atLimit('trial', 'search_pins', 10), true)
  assert.equal(atLimit('professional', 'search_pins', 5000), false)
  for (const limit of Object.values(TRIAL_LIMITS)) assert.ok(includes('trial', limit.feature), 'a limit is on something the trial has')
  assert.equal(limitSentence('campaigns'), 'Your free trial includes 1 collection campaign.')
  assert.equal(limitSentence('search_pins'), 'Your free trial includes 10 search pins.')
})

test('sessions warn from 80% and only a trial pauses once they are used up', () => {
  assert.deepEqual(MERCH_SESSIONS, { trial: 50_000, basic: 50_000, build: 50_000, essential: 250_000, professional: 1_000_000, enterprise: 5_000_000 })
  assert.equal(sessionState('trial', 39_999), 'ok')
  assert.equal(sessionState('trial', 40_000), 'near')
  assert.equal(sessionState('trial', 50_000), 'over')
  assert.equal(isPaused('trial', 49_999), false)
  assert.equal(isPaused('trial', 50_000), true)
  assert.equal(isPaused('essential', 900_000), false)
})

test('a store runs its own package, else the trial while it lasts, else Basic; an account that never signed up has everything', () => {
  const now = Date.parse('2026-12-23T12:00:00Z')
  const state = (over: Partial<PlgAccountState>) => ({ mode: 'trial', status: 'trialing', trialEndsAt: '2027-01-02T12:00:00Z', tiers: {}, ...over }) as PlgAccountState
  const bought = { shop: { tier: 'professional' as const, cycle: 'monthly' as const, startedAt: '2026-12-20T00:00:00Z' } }
  assert.equal(merchPlanOf(state({}), true, 'shop', now), 'trial')
  assert.equal(merchPlanOf(state({ trialEndsAt: '2026-12-23T11:59:00Z' }), true, 'shop', now), 'basic')
  assert.equal(merchPlanOf(state({ mode: 'paid', status: 'active', tiers: { commerce: 'build' } }), true, 'shop', now), 'basic')
  assert.equal(merchPlanOf(state({ mode: 'paid', status: 'active', merchandising: bought }), true, 'shop', now), 'professional')
  assert.equal(merchPlanOf(state({ mode: 'paid', status: 'active', tiers: { commerce: 'build' }, merchandising: bought }), true, 'second-shop', now), 'basic')
  assert.equal(merchPlanOf(state({ mode: 'paid', status: 'active', tiers: { marketing: 'essential' } }), true, 'shop', now), 'trial', 'another cloud bought early: Commerce is still on trial')
  assert.equal(merchPlanOf(state({}), false, 'shop', now), 'enterprise')
})
