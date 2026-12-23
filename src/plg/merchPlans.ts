/**
 * Selling Merchandising packages: the four on the plans page, which one suits what a store has set
 * up, and the packages in a cart. What each package includes is src/plg/merchandising.ts.
 * Pure (types only from the store), so node:test runs it (tests/plg/merchPlans.test.ts).
 */
import type { BillingCycle, PlanDef, PlanTier } from '../stores/usePlg.ts'
import { includes, MERCH_FEATURES, MERCH_PLAN_NAMES, MERCH_SESSIONS, type MerchFeature, type MerchPlan } from './merchandising.ts'
import { listed } from './plan.ts'
import { planPrice } from './price.ts'

/** The packages a merchant can buy, lowest first. Basic comes with every Commerce store and is not sold. */
export const PACKAGE_TIERS: readonly PlanTier[] = ['build', 'essential', 'professional', 'enterprise']

/** Packages that show their price and are bought through sales. */
export const SALES_LED: readonly PlanTier[] = ['enterprise']

/** One line of a package's card, and the features it stands for (none for a line that is not one). */
interface PackageLine {
  label: string
  features: MerchFeature[]
}
const line = (label: string, ...features: MerchFeature[]): PackageLine => ({ label, features })

/** A card has room for a handful of the package's features. The last line of the first two is what it leaves out. */
export const PACKAGE_LINES: Record<PlanTier, PackageLine[]> = {
  build: [
    line('50K sessions a month'),
    line('Synonyms, page redirects and blacklisting', 'synonyms', 'redirects', 'blocklisting'),
    line('Popular and trending recommendations', 'rec_popular', 'rec_trending'),
    line('Search and recommendation reports', 'report_searches', 'report_recommendations'),
    line('Pinning, rules and promo cards', 'search_pins', 'search_rules', 'collection_pins', 'collection_rules', 'search_promos', 'collection_promos'),
  ],
  essential: [
    line('250K sessions a month'),
    line('Everything in Build'),
    line('Pinning, rules and promo cards', 'search_pins', 'search_rules', 'collection_pins', 'collection_rules', 'search_promos', 'collection_promos'),
    line('Personalized search and collections', 'personalized_search', 'personalized_collections'),
    line('Collection campaigns and Search preview', 'collection_campaigns', 'search_preview'),
  ],
  professional: [
    line('1M sessions a month'),
    line('Everything in Essential'),
    line('Collection campaigns and Search preview', 'collection_campaigns', 'search_preview'),
    line('Bought together recommendations', 'rec_bought_together'),
    line('Real-time sync and API access', 'realtime_sync', 'api_access'),
  ],
  enterprise: [
    line('5M sessions a month'),
    line('Everything in Professional'),
    line('Visual and personalized recommendations', 'rec_visual', 'rec_personalized'),
    line('Staging store', 'staging_store'),
  ],
}

const card = (tier: PlanTier, monthly: number, annualMonthly: number, badge: string): PlanDef => ({
  tier,
  name: MERCH_PLAN_NAMES[tier],
  monthly,
  annualMonthly,
  badge,
  features: PACKAGE_LINES[tier].map(({ label, features }) => ({ label, included: features.every((key) => includes(tier, key)) })),
})

export const MERCH_PLANS: readonly PlanDef[] = [
  card('build', 49, 49, 'Start here'),
  card('essential', 299, 240, 'Grow faster'),
  card('professional', 799, 640, 'Most popular'),
  card('enterprise', 2499, 2000, 'For scaling'),
]

export const packageDef = (tier: PlanTier): PlanDef => MERCH_PLANS.find((plan) => plan.tier === tier)!

// ── The package that suits a store ─────────────────────────────────────

/** Something a store has made or switched on, in words: "2 search pins". */
export interface InUse {
  feature: MerchFeature
  text: string
}

export interface PackageNeeds {
  used: readonly InUse[]
  /** The locked or full feature the merchant came from. */
  want?: MerchFeature
  /** The trial's sessions are used up. */
  sessionsOver?: boolean
}

/** What a store has, after "your": "2 search pins and collection campaign". */
export const yours = (used: readonly InUse[]): string => listed(used.map(({ text }) => text.replace(/^1 /, '')))

/** What stops working, and is kept, on a plan that leaves it out. */
export const pausesOn = (plan: MerchPlan, used: readonly InUse[]): InUse[] => used.filter(({ feature }) => !includes(plan, feature))

/**
 * The lowest package that keeps everything the store has, has the feature the merchant came for,
 * and has more sessions than a trial that ran out. Null when the Basic every store has does that already.
 */
export function suggestPackage({ used, want, sessionsOver }: PackageNeeds): PlanTier | null {
  if (!pausesOn('basic', used).length && (!want || includes('basic', want)) && !sessionsOver) return null
  return PACKAGE_TIERS.find((tier) =>
    !pausesOn(tier, used).length
    && (!want || includes(tier, want))
    && (!sessionsOver || MERCH_SESSIONS[tier] > MERCH_SESSIONS.trial)) ?? null
}

/** Why that one, naming only what a lower package would not give. */
export function suggestionReason({ used, want, sessionsOver }: PackageNeeds): string {
  const tier = suggestPackage({ used, want, sessionsOver })
  if (!tier) return ''
  const below: MerchPlan = PACKAGE_TIERS[PACKAGE_TIERS.indexOf(tier) - 1] ?? 'basic'
  const kept = pausesOn(below, used)
  const parts = [
    ...(kept.length ? [`keeps your ${yours(kept)}`] : []),
    ...(want && !includes(below, want) && !kept.some(({ feature }) => feature === want) ? [`includes ${MERCH_FEATURES[want].label}`] : []),
    ...(sessionsOver && MERCH_SESSIONS[below] <= MERCH_SESSIONS.trial ? ['has more sessions than your trial used'] : []),
  ]
  return `The lowest package that ${listed(parts)}.`
}

// ── Packages in a cart ─────────────────────────────────────────────────

/** The package being bought for each store, by its sales channel. */
export type PackageCart = Record<string, PlanTier>

/** The cart as the plans page hands it to checkout: `merchandising=<channel>:<tier>,…`. */
export const packageCartParam = (cart: PackageCart): string => Object.entries(cart).map(([id, tier]) => `${id}:${tier}`).join(',')

/** Reads it back: only the account's own stores, and only packages that can be bought here. */
export function readPackageCart(param: string | undefined, storeIds: readonly string[]): PackageCart {
  const cart: PackageCart = {}
  for (const entry of (param ?? '').split(',')) {
    const at = entry.lastIndexOf(':')
    const id = entry.slice(0, at)
    const tier = PACKAGE_TIERS.find((t) => t === entry.slice(at + 1))
    if (tier && !SALES_LED.includes(tier) && storeIds.includes(id)) cart[id] = tier
  }
  return cart
}

/** One line of the order per store. */
export const packageLines = (cart: PackageCart, cycle: BillingCycle, storeName: (id: string) => string) =>
  Object.entries(cart).map(([channelId, tier]) => ({
    channelId,
    tier,
    label: `Merchandising — ${MERCH_PLAN_NAMES[tier]}`,
    store: storeName(channelId),
    price: planPrice(packageDef(tier), cycle),
  }))
