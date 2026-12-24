/**
 * Merchandising Cloud packages: what each one includes, and what a free trial may make.
 * Pure (types only from the store), so node:test runs it (tests/plg/merchandising.test.ts).
 *
 * A package belongs to a store, not to the account: two stores can be on different ones. Every
 * Commerce store has Basic; Build and up are bought for a store. Each package includes what the
 * one before it does, so a feature is one entry: the first package that has it, and whether the
 * trial does. This is the one place that knows; pages ask `includes` and `limitOf`.
 */
import type { PlanTier, PlgAccountState } from '../stores/usePlg.ts'
import { cloudsOnTrial } from './plan.ts'

export type MerchTier = 'basic' | PlanTier
/** What a store runs on: a package, or the account's free trial. */
export type MerchPlan = 'trial' | MerchTier

const LADDER: readonly MerchTier[] = ['basic', 'build', 'essential', 'professional', 'enterprise']

export const MERCH_PLAN_NAMES: Record<MerchPlan, string> = {
  trial: 'Free trial',
  basic: 'Basic',
  build: 'Build',
  essential: 'Essential',
  professional: 'Professional',
  enterprise: 'Enterprise',
}

export type MerchFeatureGroup = 'Core' | 'Search' | 'Collections' | 'Recommendations' | 'Analytics' | 'Catalogue and data' | 'Account'

interface MerchFeatureDef {
  group: MerchFeatureGroup
  /** Its name, as a locked page is headed. */
  label: string
  from: MerchTier
  trial: boolean
}

const feature = (group: MerchFeatureGroup, label: string, from: MerchTier, trial: boolean): MerchFeatureDef => ({ group, label, from, trial })

export const MERCH_FEATURES = {
  ai_search: feature('Core', 'AI search and ranking', 'basic', true),
  data_preview: feature('Core', 'Product data preview', 'basic', true),
  ai_collections: feature('Core', 'AI collection ranking', 'basic', true),

  synonyms: feature('Search', 'Synonyms', 'build', true),
  redirects: feature('Search', 'Page redirects', 'build', true),
  zero_results: feature('Search', 'Zero results management', 'build', true),
  blocklisting: feature('Search', 'Product blacklisting', 'build', true),
  language_search: feature('Search', 'Autocomplete, spelling tolerance, SKU and variant search', 'build', true),
  search_pins: feature('Search', 'Search pinning', 'essential', true),
  search_rules: feature('Search', 'Search merchandising rules', 'essential', true),
  search_promos: feature('Search', 'Search promo cards', 'essential', true),
  personalized_search: feature('Search', 'Personalized search', 'essential', false),
  search_preview: feature('Search', 'Search preview', 'professional', true),

  collection_pins: feature('Collections', 'Collection pinning', 'essential', true),
  collection_rules: feature('Collections', 'Collection merchandising rules', 'essential', true),
  collection_promos: feature('Collections', 'Collection promo cards', 'essential', true),
  personalized_collections: feature('Collections', 'Personalized collection ranking', 'essential', false),
  collection_campaigns: feature('Collections', 'Collection campaigns', 'professional', true),

  rec_newest: feature('Recommendations', 'Newest products', 'basic', true),
  rec_popular: feature('Recommendations', 'Popular products', 'build', true),
  rec_trending: feature('Recommendations', 'Trending products', 'build', true),
  rec_recent: feature('Recommendations', 'Recently viewed', 'essential', true),
  rec_viewed_together: feature('Recommendations', 'Customers also viewed', 'essential', true),
  rec_bought_together: feature('Recommendations', 'Bought together', 'professional', false),
  rec_ultimately_bought: feature('Recommendations', 'Customers ultimately bought', 'professional', false),
  rec_visual: feature('Recommendations', 'Visual recommendations', 'enterprise', true),
  rec_personalized: feature('Recommendations', 'Personalized recommendations', 'enterprise', false),

  report_overview: feature('Analytics', 'Business overview', 'build', false),
  report_searches: feature('Analytics', 'Top searches', 'build', false),
  report_zero_results: feature('Analytics', 'Top zero-result searches', 'build', false),
  report_partial_matches: feature('Analytics', 'Top partial matches', 'build', false),
  report_search_filters: feature('Analytics', 'Search filter analytics', 'build', false),
  report_collection_filters: feature('Analytics', 'Collection filter analytics', 'build', false),
  report_recommendations: feature('Analytics', 'Recommendation performance', 'build', false),
  report_collections: feature('Analytics', 'Collection performance', 'essential', false),

  field_priority: feature('Catalogue and data', 'Field priority', 'basic', true),
  filters: feature('Catalogue and data', 'Filters', 'basic', true),
  colour_mapping: feature('Catalogue and data', 'Colour mapping', 'essential', true),
  translation: feature('Catalogue and data', 'Translation', 'essential', true),
  trend_scoring: feature('Catalogue and data', 'Trend scoring', 'essential', true),
  realtime_sync: feature('Catalogue and data', 'Real-time sync', 'professional', false),
  markets: feature('Catalogue and data', 'Shopify Markets', 'professional', false),

  ip_blocking: feature('Account', 'IP blocking', 'essential', true),
  api_access: feature('Account', 'API access', 'professional', false),
  staging_store: feature('Account', 'Staging store', 'enterprise', false),
} as const satisfies Record<string, MerchFeatureDef>

export type MerchFeature = keyof typeof MERCH_FEATURES

/** Whether a store on `plan` has the feature. */
export function includes(plan: MerchPlan, key: MerchFeature): boolean {
  const { from, trial } = MERCH_FEATURES[key]
  return plan === 'trial' ? trial : LADDER.indexOf(plan) >= LADDER.indexOf(from)
}

/** The first package that has the feature: what a locked page names. */
export const firstWith = (key: MerchFeature): MerchTier => MERCH_FEATURES[key].from

// ── Sessions ───────────────────────────────────────────────────────────

/** Sessions a store may have in a month; in the trial, over its 14 days. */
export const MERCH_SESSIONS: Record<MerchPlan, number> = {
  trial: 50_000,
  basic: 50_000,
  build: 50_000,
  essential: 250_000,
  professional: 1_000_000,
  enterprise: 5_000_000,
}

/** `near` from 80% of the allowance, `over` once it is used up. */
export type SessionState = 'ok' | 'near' | 'over'

export function sessionState(plan: MerchPlan, used: number): SessionState {
  const allowed = MERCH_SESSIONS[plan]
  if (used >= allowed) return 'over'
  return used >= allowed * 0.8 ? 'near' : 'ok'
}

/**
 * A trial whose sessions are used up runs on basic search until the merchant upgrades: shoppers
 * still search and buy, and the store's own rules and recommendations pause. A paid store goes on.
 */
export const isPaused = (plan: MerchPlan, used: number): boolean => plan === 'trial' && sessionState(plan, used) === 'over'

// ── What a trial may make ──────────────────────────────────────────────

export interface MerchLimitDef {
  max: number
  feature: MerchFeature
  /** "search pin", "search pins". */
  one: string
  many: string
}

const limit = (max: number, featureKey: MerchFeature, one: string, many = `${one}s`): MerchLimitDef => ({ max, feature: featureKey, one, many })

/** Only the trial counts what a merchant makes: a package has a feature without a number on it. */
export const TRIAL_LIMITS = {
  search_pins: limit(10, 'search_pins', 'search pin'),
  search_rules: limit(10, 'search_rules', 'search rule'),
  search_promos: limit(5, 'search_promos', 'search promo card'),
  synonyms: limit(10, 'synonyms', 'synonym'),
  redirects: limit(10, 'redirects', 'page redirect'),
  blocked_products: limit(10, 'blocklisting', 'blacklisted product'),
  collection_pins: limit(10, 'collection_pins', 'collection pinning rule'),
  collection_rules: limit(10, 'collection_rules', 'collection merchandising rule'),
  collection_promos: limit(5, 'collection_promos', 'collection promo card'),
  campaigns: limit(1, 'collection_campaigns', 'collection campaign'),
  /** In one campaign: its pinning and merchandising rules together. */
  campaign_rules: limit(5, 'collection_campaigns', 'pinning or merchandising rule in a campaign', 'pinning and merchandising rules in a campaign'),
  campaign_promos: limit(2, 'collection_campaigns', 'promo card in a campaign', 'promo cards in a campaign'),
  /** Of each recommendation type. */
  engines: limit(1, 'rec_newest', 'recommendation engine of each type', 'recommendation engines of each type'),
} as const satisfies Record<string, MerchLimitDef>

export type MerchLimit = keyof typeof TRIAL_LIMITS

/** How many of a thing a store on `plan` may have: -1 for no limit. */
export const limitOf = (plan: MerchPlan, key: MerchLimit): number => (plan === 'trial' ? TRIAL_LIMITS[key].max : -1)

export const atLimit = (plan: MerchPlan, key: MerchLimit, used: number): boolean => {
  const max = limitOf(plan, key)
  return max !== -1 && used >= max
}

/** "Your free trial includes 10 search pins." */
export function limitSentence(key: MerchLimit): string {
  const { max, one, many } = TRIAL_LIMITS[key]
  return `Your free trial includes ${max} ${max === 1 ? one : many}.`
}

// ── Recommendation types and pages ─────────────────────────────────────

/** The feature each recommendation type is (`EngineType` in src/stores/useMerchandising.ts). */
export const ENGINE_FEATURES = {
  newest_products: 'rec_newest',
  popular_products: 'rec_popular',
  new_trending: 'rec_trending',
  recently_viewed: 'rec_recent',
  viewed_together: 'rec_viewed_together',
  frequently_purchased_together: 'rec_bought_together',
  visual_recommendations: 'rec_visual',
  personalized: 'rec_personalized',
} as const satisfies Record<string, MerchFeature>

/** The feature a Merchandising page is, by its route. A page left out is in every package. */
export const PAGE_FEATURES: Partial<Record<string, MerchFeature>> = {
  MerchandisingChannelSearchPreview: 'search_preview',
  MerchandisingChannelSearchDefaults: 'search_pins',
  MerchandisingChannelSearchPinEdit: 'search_pins',
  MerchandisingChannelSearchPromos: 'search_promos',
  MerchandisingChannelBlacklisting: 'blocklisting',
  MerchandisingChannelSynonyms: 'synonyms',
  MerchandisingChannelRedirects: 'redirects',
  MerchandisingChannelDefaults: 'collection_pins',
  MerchandisingChannelPinning: 'collection_pins',
  MerchandisingChannelRuleEdit: 'collection_rules',
  MerchandisingChannelCollectionPromos: 'collection_promos',
  MerchandisingChannelCampaigns: 'collection_campaigns',
  MerchandisingChannelCampaignEdit: 'collection_campaigns',
  MerchandisingChannelColorMapping: 'colour_mapping',
}

/** Default merchandising is one page for three things: its name in the menu, and all it would keep. */
export const DEFAULTS_PAGES: Partial<Record<string, MerchFeature[]>> = {
  MerchandisingChannelSearchDefaults: ['search_pins', 'search_rules', 'search_promos'],
  MerchandisingChannelDefaults: ['collection_pins', 'collection_rules', 'collection_promos'],
}

/** The feature a report on the Overview page is, by its tab. */
export const REPORT_FEATURES = {
  snapshot: 'report_overview',
  search: 'report_searches',
  collections: 'report_collections',
  recommendations: 'report_recommendations',
} as const satisfies Record<string, MerchFeature>

// ── Which plan a store is on ───────────────────────────────────────────

/**
 * What a store runs on: the package bought for it; else the trial while it lasts; else Basic,
 * which every Commerce store has. An account that came with the prototype never signed up
 * for anything, so its stores have everything.
 */
export function merchPlanOf(state: PlgAccountState | undefined, signedUp: boolean, channelId: string, now = Date.now()): MerchPlan {
  const bought = state?.merchandising?.[channelId]?.tier
  if (bought) return bought
  if (!signedUp || !state) return 'enterprise'
  // The trial is Commerce's: it goes on when another cloud was bought early, and ends with the trial or a Commerce plan.
  return cloudsOnTrial(state, signedUp, now).includes('commerce') ? 'trial' : 'basic'
}
