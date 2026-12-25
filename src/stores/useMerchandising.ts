import { defineStore } from 'pinia'
import { duplicateCampaign as copyCampaign, isExpired, type Campaign, type CampaignRule, type CampaignSpan } from '@/merchandising/campaigns'
import { computed, ref, type Ref } from 'vue'
import { parseDecimal } from '@/maropay/money'
import { browserStorage, keepPerChannel } from '@/stores/demoKeep'
import { promoCardItems } from '@/merchandising/promoCards'
import { useCommerceStore } from '@/stores/useCommerce'
import { usePlgStore } from '@/stores/usePlg'
import { atLimit, ENGINE_FEATURES, includes, isPaused, limitOf, MERCH_FEATURES, TRIAL_LIMITS, type MerchFeature, type MerchLimit, type MerchPlan } from '@/plg/merchandising'
import { listed } from '@/plg/plan'
import { sellsOnlyItsOwn } from '@/utils/ownCatalogue'
import type { InUse } from '@/plg/merchPlans'
import { demoChannelRecord, demoSnapshotOf, useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useRbacStore } from '@/stores/useRbac'
import { catalogFor, isAvailable, lowestPrice, storesWithOwnCatalogue } from '@/storefront/catalog'
import { DEMO_STORES, canApplyTheme, homeBlueprintOf } from '@/storefront/demoStores'
import { readInstalled, snapshotFor, type InstallChannel } from '@/storefront/demoStores/install'
import { formatStorePrice } from '@/storefront/price'
import { packShot } from '@/storefront/packShot'
import { canSearch } from '@/storefront/storeSearch'
import type { SearchableProduct, SearchRules } from '@/storefront/search'
import { roundForDisplay } from '@/subscriptions/plans'
import { CATALOGUE } from '@/business/catalogue'
import { productArt } from '@/business/productArt'
import { visitsBetween } from '@/business/traffic'
import { localDateKey } from '@/utils/localDate'
import { formatSyncTime, merchandisingStatus, syncsOf } from '@/utils/merchandisingChannels'
import { inSampleCollection } from '@/merchandising/sampleCollections'
import { collectionIssues, type CollectionIssue, type OnPlatform } from '@/merchandising/collectionHealth'
import { pinIssueOf, withVersion, type PinIssue, type PinVersion } from '@/merchandising/pinHealth'
import { SAMPLE_INCIDENTS, countHistory, lostNow, syncStateOf, type LostProduct, type SyncState } from '@/merchandising/syncHealth'
import { copiedFor, isAsStarted, withoutUntouched, withUntouched } from '@/merchandising/sampleRows'
import { optionKind } from '@/storefront/variants'
import type { PromoCardItem } from '@/merchandising/promoCards'
import { newContentSource, sampleContentSources, type ContentField, type ContentKind, type ContentSource } from '@/merchandising/contentSearch'
import { filterGroups, moveFilter, settingOf, type FilterSetting } from '@/merchandising/filters'
import { defaultColorGroups, productColors, type ColorGroup } from '@/merchandising/colorMapping'
import { passesFilters, productFieldValues, ruleFieldOptions } from '@/merchandising/ruleFields'
import { reportForSales, statedAmount, storeReport, type StoreReport } from '@/merchandising/reports'

/* ── Types ─────────────────────────────────────────────────────── */

export interface MerchStore {
  id: string
  domain: string
  platform: 'Shopify' | 'BigCommerce' | 'Magento'
  connected: 'active' | 'inactive'
  lastActivity: string
  productCount: number
  engineCount: number
}

export type SynonymType = 'one_way' | 'two_way'
export interface Synonym {
  id: string
  channelId: string
  status: 'active' | 'inactive'
  type: SynonymType
  queries: string[]
  leadsTo: string[]
  updatedAt: string
}

export interface PageRedirect {
  id: string
  channelId: string
  queries: string[]
  leadsTo: string
  updatedAt: string
}

export type CollectionFilterType = 'manual' | 'synced'
export type CollectionFilterOperator = 'equals' | 'contains'

export interface CollectionFilter {
  id: string
  field: string
  operator: CollectionFilterOperator
  value: string
}

export interface SmartCollection {
  id: string
  channelId: string
  name: string
  status: 'active' | 'inactive'
  filterType: CollectionFilterType
  updatedAt: string
  /** The collection it was duplicated from, whose products it holds. */
  copyOf?: string
  /** The products it holds, where they are listed one by one. */
  products?: string[]
  /** What the store's platform has for it, where that is not what is here. */
  onPlatform?: OnPlatform
  /** Findify collection-edit config (Shopify Filters / Activation / Filters & Sorting tabs). */
  useShopifyFilters?: boolean
  pageUrl?: string
  filters?: CollectionFilter[]
  sortBy?: string
}

/* Default Merchandising (pinning + merchandising rules) */

export interface MerchProduct {
  id: string
  channelId: string
  title: string
  image: string
  price: number
  compareAt?: number
  /** The prices as the product's own store writes them ("399 kr"). Absent: dollars. */
  priceLabel?: string
  compareAtLabel?: string
  qty: number
  /** Whether shoppers can buy it, where stock alone does not say (backorders, stock that is not tracked). Absent: by `qty`. */
  sellable?: boolean
  brand: string
  color: string
  size: string
  /** Every colour and size the product comes in, read from its variant options. Absent: `color` / `size`. */
  colors?: string[]
  sizes?: string[]
  category: string
  tags: string[]
  popularity: number
  createdAt: string
}

export interface PinningRule {
  id: string
  channelId: string
  collectionId: string
  pinnedProductIds: string[]
  updatedAt: string
  /** The pinned products' names as they were saved, for one that is deleted since. */
  names?: Record<string, string>
  /** Its last saves, newest first (src/merchandising/pinHealth.ts). */
  history?: PinVersion[]
}

export type MerchConditionAction = 'include' | 'exclude' | 'promote' | 'pin'

/** Findify condition-type labels ("include" surfaces as "Only include"). */
export const MERCH_CONDITION_ACTION_LABELS: Record<MerchConditionAction, string> = {
  promote: 'Promote',
  pin: 'Pin',
  include: 'Only include',
  exclude: 'Exclude',
}

export type MerchConditionApplyTo = 'both' | 'product' | 'variant'

export interface MerchCondition {
  id: string
  action: MerchConditionAction
  /** Findify "Apply to" scope; defaults to both. */
  applyTo?: MerchConditionApplyTo
  /** -99 (bury) … 90 (boost); only for action === 'promote' */
  weight?: number
  field: string
  values: string[]
}

export interface MerchRule {
  id: string
  channelId: string
  name: string
  active: boolean
  collectionIds: string[]
  /** Popularity boost multiplier: 0 disables, up to 100 (x) */
  popularityWeight: number
  conditions: MerchCondition[]
  updatedAt: string
}

export type EnginePage = 'home' | 'category' | 'product' | 'cart' | 'custom'
export type EngineType =
  | 'personalized'
  | 'popular_products'
  | 'newest_products'
  | 'visual_recommendations'
  | 'frequently_purchased_together'
  | 'recently_viewed'
  | 'viewed_together'
  | 'new_trending'

export interface RecommendationEngine {
  id: string
  channelId: string
  name: string
  page: EnginePage
  type: EngineType
  status: 'active' | 'inactive'
  updatedAt: string
  /** Product count range the widget renders (defaults 4–10) */
  minProducts?: number
  maxProducts?: number
  /** Fallback strategies when the engine lacks data for a shopper */
  fallbacks?: string[]
  /** Internal notes for the team */
  notes?: string
  /** Optional include/exclude filters applied to the widget's candidates */
  conditions?: MerchCondition[]
}

export interface FieldTransformation {
  id: string
  channelId: string
  name: string
  inputField: string
  outputField: string | null
  ruleType: 'field_manipulation' | 'value_transformation'
  translations: string[]
  status: 'active' | 'inactive'
  updatedAt: string
}

export type MerchPromoScope = 'search' | 'collections'

export interface SearchPin {
  id: string
  channelId: string
  query: string
  pinnedProductIds: string[]
  updatedAt: string
  names?: Record<string, string>
  history?: PinVersion[]
}

export interface SearchRule {
  id: string
  channelId: string
  name: string
  terms: string[]
  conditions: MerchCondition[]
  status: 'active' | 'inactive'
  updatedAt: string
}

export interface PromoCard {
  id: string
  channelId: string
  scope: MerchPromoScope
  title: string
  imageLabel: string
  /** Search terms (or collections) that trigger the card (Findify wizard step 2). */
  terms: string[]
  /** The campaign's cards (Findify's "Manage promo cards"). Absent on a campaign saved before cards: read it with promoCardItems(). */
  cards?: PromoCardItem[]
  status: 'active' | 'inactive'
  updatedAt: string
}

export type BlacklistLogic = 'exact' | 'contains'

export interface BlacklistTerm {
  id: string
  channelId: string
  logic: BlacklistLogic
  term: string
}

export interface BlacklistedProduct {
  id: string
  channelId: string
  productId: string
  active: boolean
}

export interface SyncInfo {
  channelId: string
  catalogCount: number
  lastFullSync: string
  lastDeltaSync: string
  feedStatus: 'healthy' | 'failed'
  state: SyncState
  /** The store's products: those in search and those that should be. */
  expected: number
}

/** A product that is not in search, and whether the merchant left it out on purpose. */
export interface MissingProduct extends LostProduct {
  product: MerchProduct
  leftOut: boolean
}

export interface MerchAnalytics {
  totalRevenue: number
  merchCloudRevenue: number
  merchCloudShare: number
  avgOrderValue: number
  totalRevenueTrend: number
  merchCloudRevenueTrend: number
  merchCloudShareTrend: number
  avgOrderValueTrend: number
  revenueTrend: Array<{ date: string; total: number; merchCloud: number }>
  contribution: Array<{ label: string; value: number }>
}

/** Per-module report data backing the merchandising analytics pages (src/merchandising/reports.ts). */
export type MerchModuleAnalytics = StoreReport

/* ── Sample data ──────────────────────────────────────────────── */

const DEFAULT_CHANNEL_ID = 'retest-sales-notification'
const FASHION_CHANNEL_ID = 'shopify-fashion'

/** Stamp a channel id onto seed rows authored without one. */
const withChannel = <T>(channelId: string, rows: Omit<T, 'channelId'>[]): T[] =>
  rows.map((row) => ({ ...row, channelId }) as T)

const stores: MerchStore[] = [
  {
    id: 'mydemostore',
    domain: 'MyDemostore.com',
    platform: 'Shopify',
    connected: 'active',
    lastActivity: 'May 19, 2026 at 4:22 PM',
    productCount: 4823,
    engineCount: 15,
  },
  {
    id: 'supersalesstore',
    domain: 'SuperSalesStore.com',
    platform: 'Shopify',
    connected: 'active',
    lastActivity: 'May 19, 2026 at 2:29 PM',
    productCount: 612,
    engineCount: 2,
  },
]

const synonyms: Synonym[] = withChannel<Synonym>(DEFAULT_CHANNEL_ID, [
  { id: 's1', status: 'active', type: 'two_way', queries: ['e-scooter', 'electric scooter', 'escooter'], leadsTo: [], updatedAt: 'May 19, 2026' },
  { id: 's2', status: 'active', type: 'two_way', queries: ['e-bike', 'ebike', 'electric bike'], leadsTo: [], updatedAt: 'May 18, 2026' },
  { id: 's3', status: 'active', type: 'two_way', queries: ['tyre', 'tire'], leadsTo: [], updatedAt: 'May 14, 2026' },
  { id: 's4', status: 'active', type: 'one_way', queries: ['flat'], leadsTo: ['puncture repair', 'inner tube'], updatedAt: 'May 12, 2026' },
  { id: 's5', status: 'active', type: 'one_way', queries: ['lid'], leadsTo: ['helmet'], updatedAt: 'May 10, 2026' },
  { id: 's6', status: 'active', type: 'one_way', queries: ['headlight'], leadsTo: ['front light'], updatedAt: 'May 8, 2026' },
  { id: 's7', status: 'active', type: 'two_way', queries: ['tail light', 'rear light'], leadsTo: [], updatedAt: 'May 7, 2026' },
  { id: 's8', status: 'active', type: 'one_way', queries: ['hi-vis'], leadsTo: ['reflective vest'], updatedAt: 'May 5, 2026' },
  { id: 's9', status: 'active', type: 'one_way', queries: ['power pack'], leadsTo: ['spare battery'], updatedAt: 'May 3, 2026' },
  { id: 's10', status: 'active', type: 'one_way', queries: ['service'], leadsTo: ['tune-up'], updatedAt: 'May 1, 2026' },
  { id: 's11', status: 'active', type: 'one_way', queries: ['phone holder'], leadsTo: ['phone mount'], updatedAt: 'Apr 28, 2026' },
  { id: 's12', status: 'active', type: 'one_way', queries: ['kids'], leadsTo: ['junior', 'kids helmet'], updatedAt: 'Apr 25, 2026' },
  { id: 's13', status: 'active', type: 'one_way', queries: ['chain lock'], leadsTo: ['folding lock', 'cable lock'], updatedAt: 'Apr 22, 2026' },
  { id: 's14', status: 'active', type: 'one_way', queries: ['protection'], leadsTo: ['helmet', 'knee pads', 'wrist guards'], updatedAt: 'Apr 19, 2026' },
  { id: 's15', status: 'inactive', type: 'two_way', queries: ['pannier', 'saddle bag'], leadsTo: [], updatedAt: 'Apr 15, 2026' },
  { id: 's16', status: 'active', type: 'one_way', queries: ['commuter'], leadsTo: ['folding scooter', 'step-through'], updatedAt: 'Apr 12, 2026' },
])

const pageRedirects: PageRedirect[] = withChannel<PageRedirect>(DEFAULT_CHANNEL_ID, [
  { id: 'r1', queries: ['warranty', 'guarantee'], leadsTo: 'https://atlas-outfitters.uat.maropost.store/pages/warranty', updatedAt: 'May 12, 2026' },
  { id: 'r2', queries: ['track order', 'where is my order'], leadsTo: 'https://atlas-outfitters.uat.maropost.store/pages/orders', updatedAt: 'May 8, 2026' },
  { id: 'r3', queries: ['help', 'customer service', 'why'], leadsTo: 'https://atlas-outfitters.uat.maropost.store/pages/faq', updatedAt: 'May 1, 2026' },
  { id: 'r4', queries: ['help', 'faq', 'return policy'], leadsTo: 'https://atlas-outfitters.uat.maropost.store/pages/faq', updatedAt: 'Apr 21, 2026' },
])

const collections: SmartCollection[] = withChannel<SmartCollection>(DEFAULT_CHANNEL_ID, [
  { id: 'c1', name: 'all', status: 'active', filterType: 'manual', updatedAt: 'Sep 15, 2025 at 5:39 PM' },
  { id: 'c2', name: 'collections/pinning-showcase', status: 'active', filterType: 'manual', updatedAt: 'Apr 18, 2025 at 3:48 PM' },
  { id: 'c3', name: 'collections/featured', status: 'active', filterType: 'manual', updatedAt: 'Apr 17, 2026 at 3:23 PM' },
  { id: 'c4', name: 'collections/electric-scooters', status: 'active', filterType: 'manual', updatedAt: 'Sep 16, 2024 at 3:56 PM' },
  { id: 'c5', name: 'collections/helmets', status: 'active', filterType: 'manual', updatedAt: 'May 19, 2026 at 2:29 PM' },
  { id: 'c6', name: 'collections/e-bikes', status: 'active', filterType: 'manual', updatedAt: 'May 19, 2026 at 2:29 PM' },
  { id: 'c7', name: 'collections/commuter', status: 'active', filterType: 'manual', updatedAt: 'Jul 24, 2024 at 2:46 PM' },
  { id: 'c8', name: 'collections/kids', status: 'active', filterType: 'manual', updatedAt: 'May 19, 2026 at 2:29 PM' },
  { id: 'c9', name: 'collections/accessories', status: 'active', filterType: 'manual', updatedAt: 'May 19, 2026 at 2:29 PM' },
  { id: 'c10', name: 'collections/new-arrivals', status: 'active', filterType: 'synced', updatedAt: 'Feb 7, 2024 at 7:04 PM' },
  { id: 'c11', name: 'collections/sale', status: 'active', filterType: 'synced', updatedAt: 'Aug 22, 2023 at 4:43 PM' },
  { id: 'c12', name: 'collections/safety-lights', status: 'active', filterType: 'synced', updatedAt: 'Jun 8, 2023 at 4:43 PM' },
  { id: 'c13', name: 'collections/parts-service', status: 'active', filterType: 'synced', updatedAt: 'Jun 8, 2023 at 4:43 PM' },
  { id: 'c14', name: 'collections/best-sellers', status: 'active', filterType: 'manual', updatedAt: 'Aug 22, 2025 at 7:14 PM' },
])

/* Default Merchandising sample data */

// The store's own catalogue (src/business/catalogue.ts): the products Merchandise Cloud pins, ranks
// and recommends are the ones the shop sells. They used to be forty dresses and bracelets.
const MERCH_COLORS = ['Black', 'White', 'Blue', 'Sand', 'Green', 'Red']
const MERCH_SIZES = ['XS', 'S', 'M', 'L', 'XL']

/** A sample row and the product it stands for in Commerce (its id is 1000 + its place in the catalogue): a product keeps both when it is renamed. */
const commerceIdOf = (sampleId: string): number => 999 + Number(sampleId.slice(1))
const merchProducts: MerchProduct[] = CATALOGUE.map((item, i) => {
  const discounted = i % 3 === 0
  return {
    id: `p${i + 1}`,
    channelId: DEFAULT_CHANNEL_ID,
    title: item.name,
    image: productArt(item),
    price: item.price,
    compareAt: discounted ? Math.round(item.price * 1.2) : undefined,
    qty: 1 + ((i * 7) % 40),
    brand: item.vendor,
    color: MERCH_COLORS[i % MERCH_COLORS.length]!,
    size: MERCH_SIZES[i % MERCH_SIZES.length]!,
    category: item.category,
    tags: i % 4 === 0 ? ['new'] : i % 5 === 0 ? ['sale'] : [],
    popularity: (i * 53) % 100,
    createdAt: new Date(Date.now() - i * 9 * 86400000).toISOString(),
  }
})

const pinningRules: PinningRule[] = withChannel<PinningRule>(DEFAULT_CHANNEL_ID, [
  { id: 'pin1', collectionId: 'c14', pinnedProductIds: ['p5', 'p4', 'p11', 'p32'], updatedAt: 'May 19, 2026' },
  { id: 'pin2', collectionId: 'c2', pinnedProductIds: ['p4', 'p5', 'p6', 'p8', 'p9', 'p10', 'p12', 'p15'], updatedAt: 'May 12, 2026' },
  { id: 'pin3', collectionId: 'c1', pinnedProductIds: ['p11', 'p13'], updatedAt: 'May 8, 2026' },
  { id: 'pin4', collectionId: 'c4', pinnedProductIds: ['p4', 'p5'], updatedAt: 'Apr 30, 2026' },
  { id: 'pin5', collectionId: 'c12', pinnedProductIds: ['p16', 'p17', 'p18', 'p19', 'p20'], updatedAt: 'Apr 22, 2026' },
  { id: 'pin6', collectionId: 'c6', pinnedProductIds: [], updatedAt: 'Apr 10, 2026' },
])

const merchRules: MerchRule[] = withChannel<MerchRule>(DEFAULT_CHANNEL_ID, [
  {
    id: 'mr1', name: 'Lights collection rules', active: true, collectionIds: ['c12'], popularityWeight: 1,
    conditions: [{ id: 'mc1', action: 'promote', weight: 90, field: 'Color', values: ['Black'] }],
    updatedAt: 'May 18, 2026',
  },
  {
    id: 'mr2', name: 'Promote new arrivals', active: true, collectionIds: ['c1', 'c14'], popularityWeight: 1,
    conditions: [{ id: 'mc2', action: 'promote', weight: 60, field: 'Tags', values: ['new'] }],
    updatedAt: 'May 14, 2026',
  },
  {
    id: 'mr3', name: 'Hide full-price items', active: false, collectionIds: ['c11'], popularityWeight: 0,
    conditions: [{ id: 'mc3', action: 'include', field: 'Discounted', values: ['Yes'] }],
    updatedAt: 'May 6, 2026',
  },
  {
    id: 'mr4', name: 'Bury oversized stock', active: true, collectionIds: ['c1'], popularityWeight: 50,
    conditions: [{ id: 'mc4', action: 'promote', weight: -70, field: 'Size', values: ['XL'] }],
    updatedAt: 'Apr 28, 2026',
  },
  {
    id: 'mr5', name: 'Helmet spotlight', active: true, collectionIds: ['c14', 'c2', 'c3', 'c5'], popularityWeight: 1,
    conditions: [
      { id: 'mc5', action: 'promote', weight: 40, field: 'Category', values: ['Helmets'] },
      { id: 'mc6', action: 'exclude', field: 'Brand', values: ['Gripwell'] },
    ],
    updatedAt: 'Apr 15, 2026',
  },
])

const recommendationEngines: RecommendationEngine[] = withChannel<RecommendationEngine>(DEFAULT_CHANNEL_ID, [
  { id: 'product-mc-rec-94', name: 'New and trending', page: 'product', type: 'new_trending', status: 'active', updatedAt: 'May 19, 2026 at 4:10 PM' },
  { id: 'home-mc-rec-93', name: 'Picked for you', page: 'product', type: 'personalized', status: 'active', updatedAt: 'May 19, 2026 at 4:22 PM' },
  { id: 'cart-mc-rec-92', name: 'Cart picks', page: 'cart', type: 'personalized', status: 'active', updatedAt: 'May 8, 2026 at 8:22 PM' },
  { id: 'product-mc-rec-91', name: 'Popular Products', page: 'product', type: 'popular_products', status: 'active', updatedAt: 'Apr 27, 2026 at 11:41 AM' },
  { id: 'product-mc-rec-90', name: 'Visual Recommendation — Color', page: 'product', type: 'visual_recommendations', status: 'active', updatedAt: 'Feb 24, 2026 at 9:05 PM' },
  { id: 'product-mc-rec-89', name: 'Size', page: 'product', type: 'visual_recommendations', status: 'active', updatedAt: 'Feb 3, 2026 at 2:36 AM' },
  { id: 'product-mc-rec-88', name: 'Bought together', page: 'product', type: 'frequently_purchased_together', status: 'active', updatedAt: 'May 14, 2026 at 9:55 PM' },
  { id: 'home-mc-rec-87', name: 'Hot sale', page: 'home', type: 'popular_products', status: 'active', updatedAt: 'Nov 24, 2025 at 12:25 PM' },
  { id: 'product-mc-rec-86', name: 'Viewed together', page: 'product', type: 'viewed_together', status: 'active', updatedAt: 'Oct 30, 2025 at 5:35 PM' },
  { id: 'product-mc-rec-85', name: 'Bought together — accessories', page: 'product', type: 'frequently_purchased_together', status: 'active', updatedAt: 'Oct 30, 2025 at 1:33 AM' },
  { id: 'product-mc-rec-84', name: 'Bought together — parts', page: 'product', type: 'frequently_purchased_together', status: 'active', updatedAt: 'Oct 30, 2025 at 1:33 AM' },
  { id: 'product-mc-rec-83', name: 'Recently viewed', page: 'product', type: 'recently_viewed', status: 'active', updatedAt: 'Aug 28, 2025 at 7:05 PM' },
  { id: 'product-mc-rec-82', name: 'Looks similar', page: 'product', type: 'visual_recommendations', status: 'active', updatedAt: 'Aug 25, 2025 at 6:18 PM' },
  { id: 'home-mc-rec-81', name: 'Home — personalized', page: 'home', type: 'personalized', status: 'active', updatedAt: 'Aug 28, 2025 at 6:46 PM' },
  { id: 'cart-mc-rec-80', name: 'Cart — bought together', page: 'cart', type: 'frequently_purchased_together', status: 'active', updatedAt: 'Jun 16, 2025 at 9:53 PM' },
])

const fieldTransformations: FieldTransformation[] = withChannel<FieldTransformation>(DEFAULT_CHANNEL_ID, [
  { id: 'ft1', name: 'Material names', inputField: 'Material', outputField: 'material_name', ruleType: 'field_manipulation', translations: ['EN', 'IT'], status: 'active', updatedAt: 'May 14, 2026' },
  { id: 'ft2', name: 'Color names', inputField: 'Color', outputField: null, ruleType: 'field_manipulation', translations: ['EN'], status: 'active', updatedAt: 'May 12, 2026' },
])

/* Fashion Boutique (Shopify) — compact differentiated seed set */

const fashionCollections: SmartCollection[] = withChannel<SmartCollection>(FASHION_CHANNEL_ID, [
  { id: 'fc1', name: 'collections/dresses', status: 'active', filterType: 'synced', updatedAt: 'May 18, 2026 at 6:12 PM' },
  { id: 'fc2', name: 'collections/outerwear', status: 'active', filterType: 'synced', updatedAt: 'May 15, 2026 at 2:40 PM' },
  { id: 'fc3', name: 'collections/new-season', status: 'active', filterType: 'manual', updatedAt: 'May 19, 2026 at 9:05 AM' },
  { id: 'fc4', name: 'collections/sale', status: 'active', filterType: 'synced', updatedAt: 'Apr 30, 2026 at 4:18 PM', onPlatform: { pageUrl: 'collections/winter-sale' } },
  { id: 'fc5', name: 'collections/office-edit', status: 'active', filterType: 'synced', updatedAt: 'May 18, 2026 at 6:12 PM', products: ['fp2', 'fp6', 'fp9'], onPlatform: { products: ['fp2', 'fp9', 'fp18', 'fp3'] } },
  { id: 'fc6', name: 'collections/made-of-linen', status: 'active', filterType: 'synced', updatedAt: 'May 18, 2026 at 6:12 PM', products: ['fp6'], onPlatform: { unsupported: 'metafield conditions' } },
  { id: 'fc7', name: 'collections/spring-preview', status: 'active', filterType: 'synced', updatedAt: 'May 18, 2026 at 6:12 PM', products: [] },
])

/** The fashion store's samples have no photographs either: a garment in the piece's own colour. */
const GARMENT_INKS: Record<string, string> = { Green: '#2f6b57', Black: '#2b2e33', Cream: '#d8c7a3', Gold: '#b98f5a', White: '#c9c4b8' }
const garment = (color: string): string => packShot({ name: '', shape: 'garment', ink: GARMENT_INKS[color] ?? '#4b5563', surface: '#f2f4f7', accent: GARMENT_INKS[color] ?? '#4b5563' })

const fashionProducts: MerchProduct[] = withChannel<MerchProduct>(FASHION_CHANNEL_ID, [
  { id: 'fp1', title: 'Wrap Midi Dress in Emerald', image: garment('Green'), price: 128, qty: 18, brand: 'Maison Rue', color: 'Green', size: 'M', category: "Women's Dresses", tags: ['new'], popularity: 88, createdAt: new Date(Date.now() - 4 * 86400000).toISOString() },
  { id: 'fp2', title: 'Double-Breasted Wool Blazer', image: garment('Black'), price: 245, compareAt: 320, qty: 9, brand: 'Atelier North', color: 'Black', size: 'S', category: 'Outerwear', tags: ['sale'], popularity: 74, createdAt: new Date(Date.now() - 21 * 86400000).toISOString() },
  { id: 'fp3', title: 'Pleated Satin Slip Skirt', image: garment('Cream'), price: 98, qty: 26, brand: 'Maison Rue', color: 'Cream', size: 'M', category: 'Skirts', tags: ['new'], popularity: 69, createdAt: new Date(Date.now() - 8 * 86400000).toISOString() },
  { id: 'fp4', title: 'Oversized Trench Coat in Camel', image: garment('Gold'), price: 320, qty: 6, brand: 'Atelier North', color: 'Gold', size: 'L', category: 'Outerwear', tags: [], popularity: 91, createdAt: new Date(Date.now() - 34 * 86400000).toISOString() },
  { id: 'fp5', title: 'Silk Camisole in Ivory', image: garment('White'), price: 75, compareAt: 95, qty: 31, brand: 'Velle', color: 'White', size: 'XS', category: 'Tops', tags: ['sale'], popularity: 57, createdAt: new Date(Date.now() - 15 * 86400000).toISOString() },
  { id: 'fp6', title: 'Wide-Leg Linen Trousers', image: garment('Cream'), price: 110, qty: 14, brand: 'Velle', color: 'Cream', size: 'M', category: 'Trousers', tags: ['new'], popularity: 63, createdAt: new Date(Date.now() - 2 * 86400000).toISOString() },
  { id: 'fp7', title: 'Cashmere Crew Sweater in Oat', image: garment('Cream'), price: 165, qty: 0, brand: 'Atelier North', color: 'Cream', size: 'M', category: 'Knitwear', tags: ['new'], popularity: 72, createdAt: new Date(Date.now() - 6 * 86400000).toISOString() },
  { id: 'fp8', title: 'Bias-Cut Slip Dress in Black', image: garment('Black'), price: 142, qty: 17, brand: 'Maison Rue', color: 'Black', size: 'S', category: "Women's Dresses", tags: [], popularity: 80, createdAt: new Date(Date.now() - 40 * 86400000).toISOString() },
  { id: 'fp9', title: 'Tailored Wool Trousers', image: garment('Black'), price: 135, compareAt: 168, qty: 12, brand: 'Atelier North', color: 'Black', size: 'M', category: 'Trousers', tags: ['sale'], popularity: 54, createdAt: new Date(Date.now() - 52 * 86400000).toISOString() },
  { id: 'fp10', title: 'Quilted Liner Jacket in Olive', image: garment('Green'), price: 189, qty: 15, brand: 'Atelier North', color: 'Green', size: 'M', category: 'Outerwear', tags: ['new'], popularity: 66, createdAt: new Date(Date.now() - 9 * 86400000).toISOString() },
  { id: 'fp11', title: 'Poplin Shirt Dress in White', image: garment('White'), price: 118, qty: 20, brand: 'Velle', color: 'White', size: 'L', category: "Women's Dresses", tags: ['new'], popularity: 77, createdAt: new Date(Date.now() - 5 * 86400000).toISOString() },
  { id: 'fp12', title: 'Ribbed Knit Cardigan', image: garment('Cream'), price: 92, compareAt: 115, qty: 28, brand: 'Velle', color: 'Cream', size: 'M', category: 'Knitwear', tags: ['sale'], popularity: 49, createdAt: new Date(Date.now() - 61 * 86400000).toISOString() },
  { id: 'fp13', title: 'Pleated Midi Skirt in Green', image: garment('Green'), price: 104, qty: 19, brand: 'Maison Rue', color: 'Green', size: 'S', category: 'Skirts', tags: [], popularity: 45, createdAt: new Date(Date.now() - 70 * 86400000).toISOString() },
  { id: 'fp14', title: 'Cropped Denim Jacket', image: garment('Black'), price: 125, qty: 24, brand: 'Velle', color: 'Black', size: 'M', category: 'Outerwear', tags: [], popularity: 61, createdAt: new Date(Date.now() - 33 * 86400000).toISOString() },
  { id: 'fp15', title: 'Ruffle Wrap Blouse', image: garment('White'), price: 84, qty: 33, brand: 'Maison Rue', color: 'White', size: 'S', category: 'Tops', tags: ['new'], popularity: 58, createdAt: new Date(Date.now() - 7 * 86400000).toISOString() },
  { id: 'fp16', title: 'Turtleneck Sweater Dress', image: garment('Cream'), price: 138, compareAt: 172, qty: 0, brand: 'Atelier North', color: 'Cream', size: 'M', category: "Women's Dresses", tags: ['sale'], popularity: 52, createdAt: new Date(Date.now() - 47 * 86400000).toISOString() },
  { id: 'fp17', title: 'Linen Vest in Sand', image: garment('Gold'), price: 88, qty: 16, brand: 'Velle', color: 'Gold', size: 'M', category: 'Tops', tags: [], popularity: 38, createdAt: new Date(Date.now() - 58 * 86400000).toISOString() },
  { id: 'fp18', title: 'High-Rise Straight Jeans', image: garment('Black'), price: 98, qty: 41, brand: 'Velle', color: 'Black', size: 'M', category: 'Trousers', tags: [], popularity: 83, createdAt: new Date(Date.now() - 90 * 86400000).toISOString() },
  { id: 'fp19', title: 'Satin Evening Gown in Emerald', image: garment('Green'), price: 295, qty: 7, brand: 'Maison Rue', color: 'Green', size: 'S', category: "Women's Dresses", tags: ['new'], popularity: 70, createdAt: new Date(Date.now() - 3 * 86400000).toISOString() },
  { id: 'fp20', title: 'Boucle Wool Coat', image: garment('Cream'), price: 340, qty: 8, brand: 'Atelier North', color: 'Cream', size: 'L', category: 'Outerwear', tags: [], popularity: 59, createdAt: new Date(Date.now() - 28 * 86400000).toISOString() },
  { id: 'fp21', title: 'Relaxed Cotton Tee', image: garment('White'), price: 38, qty: 64, brand: 'Velle', color: 'White', size: 'M', category: 'Tops', tags: [], popularity: 86, createdAt: new Date(Date.now() - 120 * 86400000).toISOString() },
  { id: 'fp22', title: 'Tiered Maxi Dress in Ochre', image: garment('Gold'), price: 148, qty: 13, brand: 'Maison Rue', color: 'Gold', size: 'M', category: "Women's Dresses", tags: [], popularity: 47, createdAt: new Date(Date.now() - 38 * 86400000).toISOString() },
  { id: 'fp23', title: 'Merino Polo Knit', image: garment('Green'), price: 96, compareAt: 120, qty: 21, brand: 'Atelier North', color: 'Green', size: 'M', category: 'Knitwear', tags: ['sale'], popularity: 43, createdAt: new Date(Date.now() - 65 * 86400000).toISOString() },
  { id: 'fp24', title: 'Belted Utility Jumpsuit', image: garment('Black'), price: 156, qty: 10, brand: 'Velle', color: 'Black', size: 'S', category: 'Trousers', tags: ['new'], popularity: 55, createdAt: new Date(Date.now() - 11 * 86400000).toISOString() },
])

const fashionSynonyms: Synonym[] = withChannel<Synonym>(FASHION_CHANNEL_ID, [
  { id: 'fs1', status: 'active', type: 'one_way', queries: ['gown'], leadsTo: ['dress'], updatedAt: 'May 17, 2026' },
  { id: 'fs2', status: 'active', type: 'two_way', queries: ['blazer', 'suit jacket'], leadsTo: [], updatedAt: 'May 9, 2026' },
])

const fashionPageRedirects: PageRedirect[] = withChannel<PageRedirect>(FASHION_CHANNEL_ID, [
  { id: 'fr1', queries: ['size guide', 'sizing', 'fit'], leadsTo: 'https://fashionboutique.com/pages/size-guide', updatedAt: 'May 11, 2026' },
])

const fashionRecommendationEngines: RecommendationEngine[] = withChannel<RecommendationEngine>(FASHION_CHANNEL_ID, [
  { id: 'home-mc-rec-120', name: 'New season picks', page: 'home', type: 'newest_products', status: 'active', updatedAt: 'May 18, 2026 at 3:45 PM' },
  { id: 'product-mc-rec-121', name: 'Complete the look', page: 'product', type: 'frequently_purchased_together', status: 'active', updatedAt: 'May 12, 2026 at 10:20 AM' },
])

const fashionPinningRules: PinningRule[] = withChannel<PinningRule>(FASHION_CHANNEL_ID, [
  { id: 'fpin1', collectionId: 'fc3', pinnedProductIds: ['fp1', 'fp0', 'fp7', 'fp3', 'fp5'], names: { fp0: 'Velvet Party Dress in Plum' }, updatedAt: 'May 16, 2026' },
])

const fashionMerchRules: MerchRule[] = withChannel<MerchRule>(FASHION_CHANNEL_ID, [
  {
    id: 'fmr1', name: 'Push new season stock', active: true, collectionIds: ['fc3'], popularityWeight: 1,
    conditions: [{ id: 'fmc1', action: 'promote', weight: 80, field: 'Tags', values: ['new'] }],
    updatedAt: 'May 15, 2026',
  },
])

const fashionFieldTransformations: FieldTransformation[] = withChannel<FieldTransformation>(FASHION_CHANNEL_ID, [
  { id: 'fft1', name: 'Fabric mapping', inputField: 'Material', outputField: 'fabric', ruleType: 'field_manipulation', translations: ['EN', 'FR'], status: 'active', updatedAt: 'May 10, 2026' },
  { id: 'fft2', name: 'Size normalization', inputField: 'Size', outputField: null, ruleType: 'value_transformation', translations: ['EN'], status: 'inactive', updatedAt: 'Apr 28, 2026' },
])

/* New entity seeds (search pins, promos, blacklists, sync) */

const searchPins: SearchPin[] = [
  { id: 'sp1', channelId: DEFAULT_CHANNEL_ID, query: 'helmet', pinnedProductIds: ['p11', 'p13'], updatedAt: 'May 16, 2026' },
  { id: 'sp2', channelId: DEFAULT_CHANNEL_ID, query: 'lock', pinnedProductIds: ['p30', 'p31'], updatedAt: 'May 13, 2026' },
  { id: 'sp3', channelId: DEFAULT_CHANNEL_ID, query: 'lights', pinnedProductIds: ['p18', 'p16'], updatedAt: 'May 4, 2026' },
  { id: 'sp4', channelId: FASHION_CHANNEL_ID, query: 'dress', pinnedProductIds: ['fp1', 'fp16', 'fp3'], updatedAt: 'May 17, 2026' },
  { id: 'sp5', channelId: FASHION_CHANNEL_ID, query: 'blazer', pinnedProductIds: ['fp2'], updatedAt: 'May 8, 2026' },
]

const searchRules: SearchRule[] = [
  {
    id: 'srl1', channelId: DEFAULT_CHANNEL_ID, name: 'Boost helmets on safety searches', terms: ['helmet', 'safety'],
    conditions: [{ id: 'srlc1', action: 'promote', weight: 70, field: 'Category', values: ['Helmets'] }],
    status: 'active', updatedAt: 'May 15, 2026',
  },
  {
    id: 'srl2', channelId: DEFAULT_CHANNEL_ID, name: 'Hide Gripwell on sale queries', terms: ['sale', 'clearance'],
    conditions: [{ id: 'srlc2', action: 'exclude', field: 'Brand', values: ['Gripwell'] }],
    status: 'inactive', updatedAt: 'May 2, 2026',
  },
  {
    id: 'srl3', channelId: FASHION_CHANNEL_ID, name: 'Promote new season on dress searches', terms: ['dress', 'gown'],
    conditions: [{ id: 'srlc3', action: 'promote', weight: 60, field: 'Tags', values: ['new'] }],
    status: 'active', updatedAt: 'May 16, 2026',
  },
]

const promoCards: PromoCard[] = [
  { id: 'promo1', channelId: DEFAULT_CHANNEL_ID, scope: 'search', title: 'Summer sale — up to 40% off', imageLabel: 'Summer sale hero', terms: ['sale', 'summer'], status: 'active', updatedAt: 'May 14, 2026' },
  { id: 'promo2', channelId: DEFAULT_CHANNEL_ID, scope: 'collections', title: 'New e-bike range', imageLabel: 'E-bike street shot', terms: ['collections/new-arrivals'], status: 'inactive', updatedAt: 'Apr 29, 2026' },
  { id: 'promo3', channelId: FASHION_CHANNEL_ID, scope: 'search', title: 'New season edit', imageLabel: 'Runway lookbook card', terms: ['new', 'dress'], status: 'active', updatedAt: 'May 18, 2026' },
  { id: 'promo4', channelId: FASHION_CHANNEL_ID, scope: 'collections', title: 'Outerwear event — 20% off', imageLabel: 'Trench coat street style', terms: ['collections/outerwear'], status: 'active', updatedAt: 'May 6, 2026' },
]

const blacklistTerms: BlacklistTerm[] = [
  { id: 'bt1', channelId: DEFAULT_CHANNEL_ID, logic: 'exact', term: 'cheap' },
  { id: 'bt2', channelId: DEFAULT_CHANNEL_ID, logic: 'contains', term: 'counterfeit' },
  { id: 'bt3', channelId: FASHION_CHANNEL_ID, logic: 'contains', term: 'replica' },
]

const blacklistedProducts: BlacklistedProduct[] = [
  { id: 'bp1', channelId: DEFAULT_CHANNEL_ID, productId: 'p23', active: true },
  { id: 'bp2', channelId: DEFAULT_CHANNEL_ID, productId: 'p31', active: false },
]

function buildAnalytics(
  scale = 1,
  shareShift = 0,
  trends: [number, number, number, number] = [18.4, 23.7, 4.5, 5.2],
): MerchAnalytics {
  const days = 30
  const today = new Date()
  const trend: MerchAnalytics['revenueTrend'] = []
  let total = 0
  let merchCloud = 0
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    // Realistic curve with weekly seasonality
    const base = 14000 + Math.sin(i / 3) * 2200 + (i % 7 === 0 ? 3500 : 0)
    const dayTotal = Math.round((base + (i * 110)) * scale)
    const dayMerchCloud = Math.round(dayTotal * (0.42 + shareShift + Math.sin(i / 5) * 0.05))
    total += dayTotal
    merchCloud += dayMerchCloud
    trend.push({
      date: d.toISOString().slice(0, 10),
      total: dayTotal,
      merchCloud: dayMerchCloud,
    })
  }
  const share = Math.round((merchCloud / total) * 1000) / 10
  const aov = Math.round((total / Math.round(2480 * scale)) * 100) / 100
  return {
    totalRevenue: total,
    merchCloudRevenue: merchCloud,
    merchCloudShare: share,
    avgOrderValue: aov,
    totalRevenueTrend: trends[0],
    merchCloudRevenueTrend: trends[1],
    merchCloudShareTrend: trends[2],
    avgOrderValueTrend: trends[3],
    revenueTrend: trend,
    contribution: [
      { label: 'MerchCloud-driven', value: merchCloud },
      { label: 'Other channels', value: total - merchCloud },
    ],
  }
}

const analyticsByChannel: Record<string, MerchAnalytics> = {
  [FASHION_CHANNEL_ID]: buildAnalytics(0.4, 0.09, [11.2, 15.8, 2.1, 3.4]),
}

/** A written report's search rows with what each query brought: its searches that ended in an order, at the store's average order. */
const withQueryRevenue = (report: Omit<MerchModuleAnalytics, 'searchReport'> & { searchReport: { queries: Array<Omit<MerchModuleAnalytics['searchReport']['queries'][number], 'revenue'>>; noResultQueries: MerchModuleAnalytics['searchReport']['noResultQueries'] } }): MerchModuleAnalytics => ({
  ...report,
  searchReport: {
    ...report.searchReport,
    queries: report.searchReport.queries.map((query) => ({ ...query, revenue: Math.round((query.count * (query.conversion / 100) * report.snapshot.avgOrderValue) / 100) * 100 })),
  },
})

const moduleAnalyticsByChannel: Record<string, MerchModuleAnalytics> = {
  [DEFAULT_CHANNEL_ID]: withQueryRevenue({
    snapshot: { revenue: 486200, mcRevenue: 214900, avgOrderValue: 196.05, productsSold: 6470, visits: 88400, uniqueVisitors: 61200 },
    searchReport: {
      queries: [
        { term: 'electric scooter', count: 4210, ctr: 38.2, conversion: 4.6 },
        { term: 'helmet', count: 2980, ctr: 41.5, conversion: 5.1 },
        { term: 'e-bike', count: 2140, ctr: 35.8, conversion: 3.9 },
        { term: 'lock', count: 1620, ctr: 29.4, conversion: 2.8 },
        { term: 'charger', count: 1480, ctr: 33.1, conversion: 3.4 },
        { term: 'lights', count: 990, ctr: 27.6, conversion: 2.2 },
      ],
      noResultQueries: [
        { term: 'hoverboard', count: 312 },
        { term: 'skateboard', count: 204 },
        { term: 'child seat', count: 158 },
        { term: 'trailer', count: 96 },
      ],
    },
    collectionsReport: {
      rows: [
        { collection: 'collections/best-sellers', views: 18400, revenue: 92300, conversion: 4.2 },
        { collection: 'collections/electric-scooters', views: 14100, revenue: 78600, conversion: 4.8 },
        { collection: 'collections/sale', views: 12800, revenue: 54200, conversion: 5.6 },
        { collection: 'collections/e-bikes', views: 9600, revenue: 41800, conversion: 3.1 },
        { collection: 'collections/helmets', views: 7200, revenue: 36500, conversion: 3.7 },
      ],
    },
    recommendationsReport: {
      rows: [
        { engine: 'Popular Products', impressions: 64200, clicks: 5140, revenue: 48200 },
        { engine: 'New and trending', impressions: 41800, clicks: 3020, revenue: 29600 },
        { engine: 'Hot sale', impressions: 28700, clicks: 2410, revenue: 21900 },
        { engine: 'Cart — bought together', impressions: 19300, clicks: 1780, revenue: 17400 },
      ],
    },
  }),
  [FASHION_CHANNEL_ID]: withQueryRevenue({
    snapshot: { revenue: 168400, mcRevenue: 89700, avgOrderValue: 241.3, productsSold: 1580, visits: 32600, uniqueVisitors: 24100 },
    searchReport: {
      queries: [
        { term: 'dress', count: 1860, ctr: 44.7, conversion: 6.2 },
        { term: 'blazer', count: 1240, ctr: 39.3, conversion: 4.9 },
        { term: 'trench coat', count: 880, ctr: 42.1, conversion: 5.4 },
        { term: 'silk', count: 640, ctr: 31.8, conversion: 3.6 },
        { term: 'linen trousers', count: 410, ctr: 36.5, conversion: 4.1 },
        { term: 'skirt', count: 380, ctr: 28.9, conversion: 2.9 },
      ],
      noResultQueries: [
        { term: 'menswear', count: 186 },
        { term: 'bridal', count: 122 },
        { term: 'petite', count: 84 },
        { term: 'shoes', count: 61 },
      ],
    },
    collectionsReport: {
      rows: [
        { collection: 'collections/dresses', views: 9200, revenue: 46800, conversion: 5.8 },
        { collection: 'collections/new-season', views: 7400, revenue: 38200, conversion: 5.1 },
        { collection: 'collections/outerwear', views: 5100, revenue: 33700, conversion: 4.4 },
        { collection: 'collections/sale', views: 3800, revenue: 15900, conversion: 6.3 },
        { collection: 'collections/tops', views: 2600, revenue: 9800, conversion: 2.7 },
      ],
    },
    recommendationsReport: {
      rows: [
        { engine: 'New season picks', impressions: 21400, clicks: 2260, revenue: 19800 },
        { engine: 'Complete the look', impressions: 16800, clicks: 1930, revenue: 17200 },
        { engine: 'Popular products', impressions: 9400, clicks: 720, revenue: 6400 },
        { engine: 'Recently viewed', impressions: 6100, clicks: 480, revenue: 3900 },
      ],
    },
  }),
}

/** A demo store's rows by list name, as saved in the browser. */
type KeptRows = Record<string, unknown[]>

function isRowLists(value: unknown): value is KeptRows {
  return !!value && typeof value === 'object' && Object.values(value).every(Array.isArray)
}

/** Saved rows are read back only when every row is that store's. */
function isKeptRows(channelId: string, value: unknown): value is KeptRows {
  return isRowLists(value) && Object.values(value).every((list) =>
    list.every((row) => (row as { channelId?: unknown } | null)?.channelId === channelId))
}

/* ── Store ────────────────────────────────────────────────────── */

/* — Collection Campaigns (rules in src/merchandising/campaigns.ts) — */

/** A campaign's rule: a pinning rule also holds its pinned products. */
export interface CollectionCampaignRule extends CampaignRule {
  pinnedProductIds?: string[]
}

export interface CollectionCampaign extends Campaign<CollectionCampaignRule> {
  channelId: string
}

/** A day as the campaign rules compare it: "2026-12-17", in the browser's own time zone. */
export function isoDay(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** This minute as the campaign rules compare it: "2026-12-17T09:30", in the browser's own time zone. */
export function isoMinute(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${isoDay(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Sample campaigns, dated around today so every status is on the list whenever the page is opened. */
function seedCampaigns(channelId: string): CollectionCampaign[] {
  const day = (offset: number) => { const d = new Date(); d.setDate(d.getDate() + offset); return isoDay(d) }
  const rule = (id: string, kind: CampaignRule['kind'], name: string, collectionIds: string[], from: number, to: number, pinnedProductIds?: string[]): CollectionCampaignRule =>
    ({ id, kind, name, collectionIds, start: day(from), end: day(to), active: true, ...(pinnedProductIds ? { pinnedProductIds } : {}) })
  const campaign = (id: string, name: string, enabled: boolean, from: number, to: number, rules: CollectionCampaignRule[] = []): CollectionCampaign =>
    ({ id, channelId, name, enabled, start: day(from), end: day(to), rules })
  return [
    campaign('camp1', 'Holiday gifting', true, -16, 9, [
      rule('camp1-r1', 'pinning', 'Best sellers', ['c14'], -16, -5, ['p5', 'p4', 'p11']),
      rule('camp1-r2', 'pinning', 'Best sellers', ['c14'], -4, 9, ['p11', 'p32', 'p5', 'p4']),
      rule('camp1-r3', 'merchandising', 'Promote gift sets', ['c14', 'c3'], -16, 9),
      rule('camp1-r4', 'promo', 'Free gift wrapping', ['c14'], -10, 9),
    ]),
    campaign('camp2', 'New Year clearance', true, 11, 24, [
      rule('camp2-r1', 'pinning', 'Sale', ['c11'], 11, 24, ['p6', 'p10']),
      rule('camp2-r2', 'merchandising', 'Bury full-price items', ['c11', 'c1'], 11, 24),
    ]),
    campaign('camp3', 'Spring launch', true, 40, 70),
    campaign('camp4', 'Loyalty week', false, -2, 12, [rule('camp4-r1', 'promo', 'Members save 15%', ['c1', 'c4'], -2, 12)]),
    campaign('camp5', 'Black Friday', false, -32, -18, [
      rule('camp5-r1', 'pinning', 'Sale', ['c11'], -32, -18, ['p4', 'p7', 'p6']),
      rule('camp5-r2', 'merchandising', 'Boost doorbusters', ['c11'], -32, -18),
    ]),
    campaign('camp6', 'Back to school', false, -130, -100, [rule('camp6-r1', 'pinning', 'New arrivals', ['c10'], -130, -100, ['p5', 'p13'])]),
    campaign('camp7', 'Summer sale', false, -190, -170, [rule('camp7-r1', 'merchandising', 'Promote summer range', ['c4'], -190, -170)]),
  ]
}

/** A store's sessions, and what they were counted over: "trial", or the month as "2026-12". */
interface KeptSessions {
  period: string
  used: number
}
const isKeptSessions = (value: unknown): value is KeptSessions => {
  const kept = value as Partial<KeptSessions> | null
  return typeof kept === 'object' && kept !== null && typeof kept.period === 'string' && typeof kept.used === 'number' && kept.used >= 0
}

export const useMerchandisingStore = defineStore('merchandising', () => {
  const merchStores = ref<MerchStore[]>(stores)
  const activeStoreId = ref<string>(stores[0]!.id)

  /* — Channel scoping — */

  const activeChannelId = ref('')

  /** The time the sync pages go by: read again whenever one is opened, so that they agree. */
  const syncClock = ref(Date.now())
  const readSync = (): void => { syncClock.value = Date.now() }

  /** The stores whose lists are in place (attachStore, keepStore): each only once. */
  const attached = ref(new Set<string>())

  function setActiveChannel(channelId: string) {
    keepStore(channelId)
    activeChannelId.value = channelId
  }

  /** Channel stamped onto newly created rows. */
  const seedChannelId = () => activeChannelId.value || DEFAULT_CHANNEL_ID

  const commerce = useCommerceStore()
  const salesChannelsStore = useSalesChannelsStore()

  /**
   * A store with products of its own (Vitaheal (demo)) has its own merchandising
   * too: its lists hold only what was made for it, and its products are its
   * Commerce products. The others share the sample data below.
   */
  const ownData = computed(() => storesWithOwnCatalogue(commerce.products).includes(activeChannelId.value))

  /**
   * Its shoppers use a storefront of this app, which reads synonyms, redirects, search pins, blacklisted
   * products and the product-page engine (src/storefront/search.ts) and none of the other settings.
   */
  const ownShop = computed(() => ownData.value
    || canSearch(salesChannelsStore.channels.find((c) => c.id === activeChannelId.value), commerce.products))

  /**
   * A channel with nothing written for it stands on the sample store's rows: not a store that has or
   * will have its own catalogue (one that can take a theme), and not the two sample stores themselves.
   */
  function borrows(channelId: string): boolean {
    if (channelId === DEFAULT_CHANNEL_ID || channelId === FASHION_CHANNEL_ID) return false
    const channel = salesChannelsStore.channels.find((c) => c.id === channelId)
    return !!channel && !sellsOnlyItsOwn(channel) && !storesWithOwnCatalogue(commerce.products).includes(channelId)
  }
  /** The rows a channel's lists hold: its own, and the sample store's on a channel that borrows them. */
  function rowsFor<T extends { channelId: string }>(rows: T[], channelId: string): T[] {
    // Until its Merchandising is opened: it then has a copy of its own (keepStore).
    const borrowed = borrows(channelId) && !attached.value.has(channelId)
    return rows.filter((row) => row.channelId === channelId || (borrowed && row.channelId === DEFAULT_CHANNEL_ID))
  }

  /**
   * Channel-filtered view: the rows made for the channel. A channel that borrows is shown the
   * sample store's rows with its own on top, so a row made there adds to the list. (It was shown
   * every store's rows, a demo store's engines beside the scooter shop's, until its first row hid
   * them all; and the fashion store was lent the scooter shop's campaigns, with ids for names.)
   */
  function channelView<T extends { channelId: string }>(rows: Ref<T[]>) {
    return computed(() => {
      const id = activeChannelId.value
      if (!id) return rows.value
      return rowsFor(rows.value, id)
    })
  }

  /** A store's Commerce products as Merchandising lists them, in the store's order and with its prices. */
  function catalogueProducts(channelId: string): MerchProduct[] {
    const store = salesChannelsStore.channels.find((c) => c.id === channelId)?.webStore
    const label = (decimal: string): string | undefined => {
      const amount = parseDecimal(decimal, store?.currency ?? 'USD')
      return amount ? formatStorePrice(roundForDisplay(amount), store?.locale) : undefined
    }
    return catalogFor(commerce.products, channelId, sellsOnlyItsOwn(salesChannelsStore.channels.find((c) => c.id === channelId))).map((product, index, all) => {
      const price = lowestPrice(product)
      const compareAt = Number.parseFloat(product.compareAtPrice) > Number.parseFloat(price) ? product.compareAtPrice : ''
      return {
        id: String(product.id),
        channelId,
        title: product.name,
        image: product.imageUrls?.[0] ?? '',
        price: Number.parseFloat(price) || 0,
        priceLabel: label(price),
        ...(compareAt ? { compareAt: Number.parseFloat(compareAt), compareAtLabel: label(compareAt) } : {}),
        qty: product.inventory,
        sellable: isAvailable(product),
        brand: product.vendor,
        color: '',
        size: '',
        colors: optionValuesOfKind(product.detail?.options, 'color'),
        sizes: optionValuesOfKind(product.detail?.options, 'size'),
        category: product.collections[0] ?? product.category,
        tags: [...product.collections],
        // The store's own order stands for popularity, and a later product has a higher number.
        popularity: all.length - index,
        createdAt: String(product.id).padStart(10, '0'),
      }
    })
  }

  /** The values of a product's colour (or size) options, for the Filters and Colour mapping pages. */
  function optionValuesOfKind(options: { name: string; values: string[]; display?: 'buttons' | 'swatches'; swatches?: Record<string, string> }[] | undefined, kind: 'color' | 'size'): string[] {
    return (options ?? []).filter((option) => optionKind(option) === kind).flatMap((option) => option.values)
  }

  /* — Internal state (all channels) — */

  const allSynonyms = ref<Synonym[]>([...synonyms, ...fashionSynonyms])
  const allRedirects = ref<PageRedirect[]>([...pageRedirects, ...fashionPageRedirects])
  const allCollections = ref<SmartCollection[]>([...collections, ...fashionCollections])
  const allMerchProducts = ref<MerchProduct[]>([...merchProducts, ...fashionProducts])
  const allPinningRules = ref<PinningRule[]>([...pinningRules, ...fashionPinningRules].map((r) => ({ ...r, pinnedProductIds: [...r.pinnedProductIds] })))
  const allMerchRules = ref<MerchRule[]>([...merchRules, ...fashionMerchRules].map((r) => ({ ...r, collectionIds: [...r.collectionIds], conditions: r.conditions.map((c) => ({ ...c, values: [...c.values] })) })))
  const allEngines = ref<RecommendationEngine[]>([...recommendationEngines, ...fashionRecommendationEngines])
  const allFields = ref<FieldTransformation[]>([...fieldTransformations, ...fashionFieldTransformations])
  const allSearchPins = ref<SearchPin[]>(searchPins.map((p) => ({ ...p, pinnedProductIds: [...p.pinnedProductIds] })))
  const allSearchRules = ref<SearchRule[]>(searchRules.map((r) => ({ ...r, terms: [...r.terms], conditions: r.conditions.map((c) => ({ ...c, values: [...c.values] })) })))
  const allPromoCards = ref<PromoCard[]>([...promoCards])
  const allContentSources = ref<ContentSource[]>(sampleContentSources(DEFAULT_CHANNEL_ID))
  const allBlacklistTerms = ref<BlacklistTerm[]>([...blacklistTerms])
  const allBlacklistedProducts = ref<BlacklistedProduct[]>([...blacklistedProducts])
  const allCampaigns = ref<CollectionCampaign[]>(seedCampaigns(DEFAULT_CHANNEL_ID))
  const allFilterSettings = ref<FilterSetting[]>([])
  const allColorGroups = ref<ColorGroup[]>([])
  /** Products the merchant leaves out of search on purpose, by their id. */
  const allLeftOut = ref<{ id: string; channelId: string }[]>([])
  /** The stores that have saved their colour groups, so that one with none left is not given the suggested ones again. */
  const colorGroupsSaved = ref<{ channelId: string }[]>([])

  /* — What the store's package includes (rules in src/plg/merchandising.ts) — */

  /** Sessions a store has had, by channel: counted by its storefront, a visit at a time (`countSession`). A trial's are one count over its 14 days, a package's start again each month. */
  const sessionsByChannel = ref<Record<string, KeptSessions>>({})
  const sessionPeriod = (channelId: string): string => (planFor(channelId) === 'trial' ? 'trial' : localDateKey(new Date()).slice(0, 7))
  const sessionsUsed = (channelId: string): number => {
    const kept = sessionsByChannel.value[channelId]
    return kept?.period === sessionPeriod(channelId) ? kept.used : 0
  }

  function planFor(channelId: string): MerchPlan {
    const accountId = salesChannelsStore.channels.find((c) => c.id === channelId)?.accountId
    return accountId ? usePlgStore().merchPlanFor(accountId, channelId) : 'enterprise'
  }

  /** The shop runs on basic search: a trial store whose sessions are used up. */
  const pausedFor = (channelId: string): boolean => isPaused(planFor(channelId), sessionsUsed(channelId))
  /** Whether shoppers get the feature on the store now. */
  const serves = (channelId: string, key: MerchFeature): boolean => includes(planFor(channelId), key) && !pausedFor(channelId)

  /** A visit to the store. Only the stores of an account someone signed up for are counted: the demo stores' reports are made up. */
  function countSession(channelId: string): void {
    const accountId = salesChannelsStore.channels.find((c) => c.id === channelId)?.accountId
    if (!accountId || !usePlgStore().signedUp(accountId)) return
    setSessions(channelId, sessionsUsed(channelId) + 1)
  }
  /** The store used up its trial's sessions, asked after the trial too: a package with more of them suits it. */
  const trialRanOut = (channelId: string): boolean => {
    const kept = sessionsByChannel.value[channelId]
    return kept?.period === 'trial' && isPaused('trial', kept.used)
  }
  function setSessions(channelId: string, used: number): void {
    sessionsByChannel.value = { ...sessionsByChannel.value, [channelId]: { period: sessionPeriod(channelId), used } }
  }

  /** A promo campaign holds one card or several: the limit is on the cards. */
  const cardsIn = (rows: PromoCard[]): number => rows.reduce((sum, row) => sum + promoCardItems(row).length, 0)

  /** How many of a thing the store has made. A campaign's own rules and an engine's type are counted by `campaignRoom` and `engineRoom`. */
  function madeOf(key: MerchLimit, channelId = seedChannelId()): number {
    const mine = <T extends { channelId: string }>(rows: Ref<T[]>) => rows.value.filter((row) => row.channelId === channelId)
    switch (key) {
      case 'search_pins': return mine(allSearchPins).length
      case 'search_rules': return mine(allSearchRules).length
      case 'search_promos': return cardsIn(mine(allPromoCards).filter((card) => card.scope === 'search'))
      case 'collection_promos': return cardsIn(mine(allPromoCards).filter((card) => card.scope === 'collections'))
      case 'synonyms': return mine(allSynonyms).length
      case 'redirects': return mine(allRedirects).length
      case 'blocked_products': return mine(allBlacklistedProducts).filter((row) => row.active).length
      case 'collection_pins': return mine(allPinningRules).length
      case 'collection_rules': return mine(allMerchRules).length
      case 'campaigns': return mine(allCampaigns).length
      case 'engines': return mine(allEngines).length
      default: return 0
    }
  }

  /** What a store has of the features its package leaves out, in words: "3 synonyms", or undefined for none. */
  function keptOf(keys: MerchFeature[], channelId: string): string | undefined {
    const parts = (Object.keys(TRIAL_LIMITS) as MerchLimit[])
      .filter((limit) => keys.includes(TRIAL_LIMITS[limit].feature) && limit !== 'engines')
      .map((limit) => ({ count: madeOf(limit, channelId), ...TRIAL_LIMITS[limit] }))
      .filter((made) => made.count > 0)
      .map((made) => `${made.count} ${made.count === 1 ? made.one : made.many}`)
    return parts.length ? listed(parts) : undefined
  }

  /** Everything the store has made that a package decides, engines included: what a suggestion goes by and a lower package pauses. */
  function inUseOf(channelId: string): InUse[] {
    const made = (Object.keys(TRIAL_LIMITS) as MerchLimit[])
      .filter((key) => key !== 'engines')
      .map((key) => ({ count: madeOf(key, channelId), ...TRIAL_LIMITS[key] }))
      .filter(({ count }) => count > 0)
      .map(({ count, one, many, feature }) => ({ feature, text: `${count} ${count === 1 ? one : many}` }))
    const types = new Set(allEngines.value.filter((engine) => engine.channelId === channelId).map((engine) => ENGINE_FEATURES[engine.type]))
    return [...made, ...[...types].map((feature) => ({ feature, text: `${MERCH_FEATURES[feature].label} engine` }))]
  }

  /** Whether the store's plan has room for one more. Every way to add one asks here, so a copy or an upload cannot pass a limit. */
  const roomFor = (key: MerchLimit, channelId = seedChannelId()): boolean => !atLimit(planFor(channelId), key, madeOf(key, channelId))

  /** Whether a promo campaign can hold `count` cards: the store's other campaigns take the rest of the limit. */
  function promoRoom(scope: MerchPromoScope, count: number, exceptId?: string): boolean {
    const max = limitOf(planFor(seedChannelId()), scope === 'search' ? 'search_promos' : 'collection_promos')
    const others = cardsIn(allPromoCards.value.filter((row) => row.channelId === seedChannelId() && row.scope === scope && row.id !== exceptId))
    return max === -1 || others + count <= max
  }

  /** How many more the store may add: Infinity on a package. */
  const roomLeft = (key: MerchLimit, channelId = seedChannelId()): number => {
    const max = limitOf(planFor(channelId), key)
    return max === -1 ? Infinity : Math.max(0, max - madeOf(key, channelId))
  }

  /** Whether the store can have (another) engine of the type: the plan has it, and it is not at the trial's one of each. */
  function engineRoom(type: EngineType, exceptId?: string, channelId = seedChannelId()): 'locked' | 'full' | null {
    if (!includes(planFor(channelId), ENGINE_FEATURES[type])) return 'locked'
    const same = allEngines.value.filter((e) => e.channelId === channelId && e.type === type && e.id !== exceptId).length
    return atLimit(planFor(channelId), 'engines', same) ? 'full' : null
  }

  /** Whether a campaign can take one more rule of the kind: pinning and merchandising rules share a limit. */
  function campaignRoom(campaign: CollectionCampaign, kind: CollectionCampaignRule['kind'], exceptId?: string): boolean {
    const others = campaign.rules.filter((rule) => rule.id !== exceptId && (rule.kind === 'promo') === (kind === 'promo')).length
    return !atLimit(planFor(campaign.channelId), kind === 'promo' ? 'campaign_promos' : 'campaign_rules', others)
  }

  /* — Channel-scoped views (names kept stable for consumers) — */

  const synonymList = channelView(allSynonyms)
  const redirectList = channelView(allRedirects)
  const savedCollectionList = channelView(allCollections)
  /**
   * A store's smart collections. On a store with its own catalogue they are the collections that
   * catalogue has, which Merchandise Cloud syncs, and then the ones made here; a synced one is kept
   * as a row once it is changed (collectionRow). They were only the ones made here, so a demo store
   * had none and a merchandising or pinning rule could not be saved on it.
   */
  const collectionList = computed<SmartCollection[]>(() => {
    const saved = savedCollectionList.value
    if (!ownData.value) return saved
    const channelId = activeChannelId.value
    // Last updated the day the store last synced (the same day in every time zone).
    const at = salesChannelsStore.channels.find((c) => c.id === channelId)?.merchandising?.lastSyncAt
    const updatedAt = at ? new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : ''
    const synced: SmartCollection[] = [...new Set(merchProductList.value.flatMap((p) => p.tags))].map((name) => {
      const id = catalogueCollectionId(channelId, name)
      return saved.find((row) => row.id === id) ?? { id, channelId, name, status: 'active', filterType: 'synced', updatedAt }
    })
    return [...saved.filter((row) => !isCatalogueCollection(row.id)), ...synced]
  })

  /** The row to change: a synced collection is kept the first time it is changed. */
  function collectionRow(id: string): SmartCollection | undefined {
    const row = allCollections.value.find((c) => c.id === id)
    if (row) return row
    const synced = collectionList.value.find((c) => c.id === id)
    if (!synced) return undefined
    allCollections.value.push({ ...synced })
    return allCollections.value[allCollections.value.length - 1]
  }

  /**
   * The products a collection shows. A collection of the store's own catalogue holds the products
   * in it, a sample store's the ones its name says; one made here stands for the whole catalogue.
   */
  function collectionProducts(collectionId: string, products: MerchProduct[] = merchProductList.value): MerchProduct[] {
    const row = collectionList.value.find((c) => c.id === collectionId)
    if (row?.products) return products.filter((p) => row.products!.includes(p.id))
    if (row?.copyOf && row.copyOf !== collectionId) return collectionProducts(row.copyOf, products)
    const name = isCatalogueCollection(collectionId) ? row?.name : undefined
    if (name) return products.filter((p) => p.tags.includes(name))
    return inSampleCollection(collectionId, products) ?? products
  }

  /** The address a collection is shown at. */
  const collectionUrl = (row: SmartCollection): string => row.pageUrl?.trim() || row.name

  /** What needs a look on a collection of the active store (src/merchandising/collectionHealth.ts). */
  function issuesOf(row: SmartCollection): CollectionIssue[] {
    if (countIn(row) === null) return []
    // What the merchant left out on purpose is not missing.
    const waiting = missingProducts.value.filter(({ leftOut }) => !leftOut).map(({ product }) => product)
    const shown = collectionProducts(row.id)
    return collectionIssues({
      status: row.status,
      // Its Shopify rules turned off, it is looked after here.
      filterType: row.useShopifyFilters === false ? 'manual' : row.filterType,
      pageUrl: collectionUrl(row),
      held: [...shown, ...collectionProducts(row.id, waiting)].map((p) => p.id),
      shown: shown.map((p) => p.id),
      onPlatform: row.onPlatform,
    })
  }

  /**
   * The press that puts an issue right, and the way back: only what the press set, and only where it
   * is still so. One answered on another page changes nothing here.
   */
  function settleIssue(collectionId: string, issue: CollectionIssue): () => void {
    const row = collectionRow(collectionId)
    const set: Partial<SmartCollection> | null = !row ? null
      : issue.kind === 'unsupported' ? { products: collectionProducts(collectionId).map((p) => p.id), filterType: 'manual', useShopifyFilters: false }
        : issue.kind === 'moved' ? { pageUrl: issue.to }
          : issue.kind === 'differs' ? { products: [...row.onPlatform!.products!] }
            : issue.kind === 'empty' ? { status: 'inactive' }
              : null
    if (!row || !set) return () => {}
    const changed = Object.keys(set) as (keyof SmartCollection)[]
    const before = JSON.parse(JSON.stringify(Object.fromEntries([...changed, 'updatedAt'].map((key) => [key, row[key as keyof SmartCollection]])))) as Partial<SmartCollection>
    Object.assign(row, set, { updatedAt: todayLabel() })
    return () => {
      const now = allCollections.value.find((c) => c.id === collectionId)
      if (!now || changed.some((key) => JSON.stringify(now[key]) !== JSON.stringify(set[key]))) return
      for (const key of [...changed, 'updatedAt'] as const) {
        if (before[key] === undefined) delete now[key]
        else Object.assign(now, { [key]: before[key] })
      }
    }
  }

  /** How many products a collection shows; null for one made here, whose conditions Merchandising does not work out yet. */
  function countIn(row: SmartCollection): number | null {
    const known = row.products || row.copyOf || isCatalogueCollection(row.id) || inSampleCollection(row.id, [])
    return known ? collectionProducts(row.id).length : null
  }

  /** A product by its id: its name, and whether the store still has it, in search or not. */
  function merchProduct(id: string): { title: string; there: boolean } | undefined {
    const listed = merchProductList.value.find((p) => p.id === id)
    if (listed) return { title: listed.title, there: true }
    const sample = allMerchProducts.value.find((p) => p.id === id)
    if (sample?.channelId === FASHION_CHANNEL_ID) return { title: sample.title, there: true }
    // The others sell Commerce products: one that is not published is still there.
    const own = commerce.products.find((p) => p.id === (sample ? commerceIdOf(id) : Number(id)))
    const title = own?.name ?? sample?.title
    return title ? { title, there: !!own } : undefined
  }
  /**
   * The products a store's Merchandising holds: the published ones its shop sells. On the shared
   * catalogue a product keeps its sample row (its photo, colour and size), and the fashion store its
   * own samples. (The unpublished one used to be counted: 40 products here, 39 synced.)
   */
  function productsOf(channelId: string): MerchProduct[] {
    if (channelId === FASHION_CHANNEL_ID) {
      const lost = new Set(lostOf(channelId).map(({ productId }) => productId))
      return allMerchProducts.value.filter((p) => p.channelId === FASHION_CHANNEL_ID && !lost.has(p.id))
    }
    const listed = catalogueProducts(channelId)
    if (storesWithOwnCatalogue(commerce.products).includes(channelId)) return listed
    const samples = new Map(merchProducts.map((p) => [String(commerceIdOf(p.id)), p]))
    return listed.map((product) => {
      const sample = samples.get(product.id)
      // Its name and stock are the shop's: a sample row's number is made up.
      return sample ? { ...sample, title: product.title, qty: product.qty, sellable: product.sellable } : product
    })
  }
  const merchProductList = computed(() => (activeChannelId.value ? productsOf(activeChannelId.value) : allMerchProducts.value))
  const pinningRuleList = channelView(allPinningRules)
  const merchRuleList = channelView(allMerchRules)
  const engineList = channelView(allEngines)
  const fieldList = channelView(allFields)
  const searchPinList = channelView(allSearchPins)
  const searchRuleList = channelView(allSearchRules)
  const promoCardList = channelView(allPromoCards)
  const contentSourceList = channelView(allContentSources)
  const blacklistTermList = channelView(allBlacklistTerms)
  const blacklistedProductList = channelView(allBlacklistedProducts)
  const campaignList = channelView(allCampaigns)

  /** Collections a promo card can show in: the smart collections, and a store's own Commerce collections. */
  const collectionNames = computed(() => [...new Set([
    ...collectionList.value.map((c) => c.name),
    ...(ownData.value ? merchProductList.value.flatMap((p) => p.tags) : []),
  ])])

  // Filters and colour groups are the store's own: never borrowed from another channel.
  const ownRows = <T extends { channelId: string }>(rows: Ref<T[]>) => rows.value.filter((row) => row.channelId === seedChannelId())
  const filterGroupList = computed(() => filterGroups(merchProductList.value, ownRows(allFilterSettings)))
  const productColorList = computed(() => productColors(merchProductList.value))
  /** The fields a rule or a recommendation filter can test, with the values this store's products have. */
  const ruleFields = computed(() => ruleFieldOptions(merchProductList.value))
  /** The store's colour groups; until it has saved any, the groups its colour names suggest. */
  const colorGroupList = computed(() => {
    const saved = ownRows(allColorGroups)
    return saved.length > 0 || ownRows(colorGroupsSaved).length > 0 ? saved : defaultColorGroups(productColorList.value, seedChannelId())
  })

  const analytics = computed<MerchAnalytics>(() =>
    !activeChannelId.value || activeChannelId.value === DEFAULT_CHANNEL_ID
      ? ownChannelTrend.value
      : analyticsByChannel[activeChannelId.value] ?? ownChannelTrend.value,
  )

  // The store's own channel reports what the store sold: its revenue, average order and products sold
  // are added up from the last 30 days of its orders (useCommerce), so they are the figures the
  // channel's page and the dashboards show. Merchandising Cloud's part of it keeps the share it had,
  // and the search, collection and recommendation rows add up to most of that part (reportForSales).
  // (The snapshot was a typed-in $486,200.)
  const ownChannelAnalytics = computed<MerchModuleAnalytics>(() => {
    const written = moduleAnalyticsByChannel[DEFAULT_CHANNEL_ID]!
    const now = new Date()
    const from = localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29))
    const orders = commerce.orders.filter((order) => order.channelId === DEFAULT_CHANNEL_ID && order.date >= from)
    const revenue = orders.reduce((sum, order) => sum + parseFloat(order.total), 0)
    return reportForSales(written, {
      // The same rounded totals the dashboard's cards show.
      revenue: ownChannelTrend.value.totalRevenue,
      mcRevenue: ownChannelTrend.value.merchCloudRevenue,
      avgOrderValue: orders.length ? Math.round((revenue / orders.length) * 100) / 100 : 0,
      productsSold: orders.reduce((sum, order) => sum + order.lineItems.reduce((n, line) => n + line.qty, 0), 0),
      visits: visitsBetween(0, 30),
      uniqueVisitors: Math.round(visitsBetween(0, 30) * (written.snapshot.uniqueVisitors / written.snapshot.visits)),
    })
  })

  /**
   * The same store's 30 days as the dashboard's Merchandising cards read them: a point a day, and each
   * figure's change on the 30 days before, all from its orders. (They were a sine curve around $14,000
   * a day with typed-in changes of +18.4% and +23.7%.)
   */
  const ownChannelTrend = computed<MerchAnalytics>(() => {
    const written = moduleAnalyticsByChannel[DEFAULT_CHANNEL_ID]!.snapshot
    const mcShareOn = (daysAgo: number) => written.mcRevenue / written.revenue + Math.sin(daysAgo / 5) * 0.03 - daysAgo * 0.0006
    const now = new Date()
    const dayKey = (daysAgo: number) => localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo))
    const byDay = new Map<string, { revenue: number; orders: number }>()
    for (const order of commerce.orders) {
      if (order.channelId !== DEFAULT_CHANNEL_ID) continue
      const day = byDay.get(order.date) ?? { revenue: 0, orders: 0 }
      day.revenue += parseFloat(order.total)
      day.orders += 1
      byDay.set(order.date, day)
    }
    const span = (from: number) => {
      let revenue = 0, orders = 0, merchCloud = 0
      const points: MerchAnalytics['revenueTrend'] = []
      for (let daysAgo = from + 29; daysAgo >= from; daysAgo--) {
        const day = byDay.get(dayKey(daysAgo)) ?? { revenue: 0, orders: 0 }
        const driven = day.revenue * mcShareOn(daysAgo)
        revenue += day.revenue
        orders += day.orders
        merchCloud += driven
        points.push({ date: dayKey(daysAgo), total: Math.round(day.revenue), merchCloud: Math.round(driven) })
      }
      return { revenue, orders, merchCloud, points }
    }
    const last = span(0)
    const before = span(30)
    const change = (current: number, was: number) => (was ? Math.round(((current - was) / was) * 1000) / 10 : 0)
    const share = (period: typeof last) => (period.revenue ? (period.merchCloud / period.revenue) * 100 : 0)
    const average = (period: typeof last) => (period.orders ? period.revenue / period.orders : 0)
    return {
      totalRevenue: Math.round(last.revenue),
      merchCloudRevenue: Math.round(last.merchCloud),
      merchCloudShare: Math.round(share(last) * 10) / 10,
      avgOrderValue: Math.round(average(last) * 100) / 100,
      totalRevenueTrend: change(last.revenue, before.revenue),
      merchCloudRevenueTrend: change(last.merchCloud, before.merchCloud),
      merchCloudShareTrend: Math.round((share(last) - share(before)) * 10) / 10,
      avgOrderValueTrend: change(average(last), average(before)),
      revenueTrend: last.points,
      contribution: [
        { label: 'MerchCloud-driven', value: Math.round(last.merchCloud) },
        { label: 'Other channels', value: Math.round(last.revenue - last.merchCloud) },
      ],
    }
  })

  /**
   * A demo store's report, worked out from the revenue its own page states and what it sold in those
   * 30 days: the products, engines and redirects it started with (src/merchandising/reports.ts). They
   * are over, so a theme applied since, or a product added, does not change them. A store made from a
   * theme has sold nothing, so it has none.
   */
  function demoStoreReport(channelId: string): MerchModuleAnalytics | null {
    const blueprint = homeBlueprintOf(channelId)
    if (!blueprint) return null
    const { products, merchandising } = snapshotFor(blueprint.homeChannel, blueprint.id, localDateKey(new Date()))
    return storeReport({
      seed: channelId,
      revenue: statedAmount(blueprint.admin.revenue),
      // The store's own order: its best sellers first.
      products: catalogFor(products, channelId, true).map((product) => ({
        title: product.name,
        price: Number.parseFloat(lowestPrice(product)) || 0,
        category: product.collections[0] ?? product.category,
        tags: product.collections,
      })),
      engines: merchandising.engines.filter((engine) => engine.status === 'active').map((engine) => engine.name),
      redirected: merchandising.redirects.flatMap((redirect) => redirect.queries),
    })
  }

  /** A channel's report, or null for a store that has none (a draft, a store still being set up). */
  function reportFor(channelId: string): MerchModuleAnalytics | null {
    if (channelId === DEFAULT_CHANNEL_ID) return ownChannelAnalytics.value
    const written = moduleAnalyticsByChannel[channelId]
    return written ? reportForSales(written, written.snapshot) : demoStoreReport(channelId)
  }

  const moduleAnalytics = computed<MerchModuleAnalytics>(() => reportFor(activeChannelId.value) ?? ownChannelAnalytics.value)
  /** A store with nothing sold has no report: it is never shown another store's numbers. */
  const noReport = computed(() => !!activeChannelId.value && reportFor(activeChannelId.value) === null)

  /** The active store's sync, as every Merchandising page states it (src/merchandising/syncHealth.ts). */
  const syncInfo = computed<SyncInfo>(() => {
    const channel = salesChannelsStore.channels.find((c) => c.id === activeChannelId.value)
    const { last, full } = channel ? syncsOf(channel, syncClock.value) : {}
    const when = (at?: string) => (at ? formatSyncTime(at) : 'Not synced yet')
    return {
      channelId: activeChannelId.value,
      // The products indexed are the ones Data preview lists.
      catalogCount: merchProductList.value.length,
      lastFullSync: when(full),
      lastDeltaSync: when(last),
      feedStatus: channel && merchandisingStatus(channel) === 'sync_issue' ? 'failed' : 'healthy',
      state: syncStateFor(activeChannelId.value),
      expected: merchProductList.value.length + missingFor(activeChannelId.value).filter(({ leftOut }) => !leftOut).length,
    }
  })

  // ── Products that did not make it into search ─────────────────────────
  /** What a store's last broken sync still keeps out of search. */
  function lostOf(channelId: string): LostProduct[] {
    const incident = SAMPLE_INCIDENTS[channelId]
    if (!incident) return []
    const lost = new Set(lostNow(incident, salesChannelsStore.syncedHere(channelId)))
    // One the merchant left out stays out, whatever a sync could bring back.
    return incident.lost.filter((row) => lost.has(row) || allLeftOut.value.some(({ id, channelId: store }) => store === channelId && id === row.productId))
  }

  /** The same with each product, and whether the merchant left it out. */
  function missingFor(channelId: string): MissingProduct[] {
    const leftOut = new Set(allLeftOut.value.filter((row) => row.channelId === channelId).map((row) => row.id))
    return lostOf(channelId).flatMap((lost) => {
      const product = allMerchProducts.value.find((p) => p.id === lost.productId)
      return product ? [{ ...lost, product, leftOut: leftOut.has(product.id) }] : []
    })
  }
  const missingProducts = computed<MissingProduct[]>(() => missingFor(activeChannelId.value))

  /** A product the merchant does not want in search is no longer counted as missing. */
  function setLeftOut(channelId: string, productId: string, leftOut: boolean): void {
    const others = allLeftOut.value.filter((row) => row.channelId !== channelId || row.id !== productId)
    allLeftOut.value = leftOut ? [...others, { id: productId, channelId }] : others
  }

  /** How a store's sync is doing: what the store list, the banner and the sync pages say. */
  function syncStateFor(channelId: string): SyncState {
    const channel = salesChannelsStore.channels.find((c) => c.id === channelId)
    if (!channel) return 'healthy'
    const missing = missingFor(channelId).filter(({ leftOut }) => !leftOut).length
    const indexed = missing ? productsOf(channelId).length : 1
    return syncStateOf({ works: merchandisingStatus(channel) !== 'sync_issue', last: syncsOf(channel, syncClock.value).last, indexed, expected: indexed + missing }, syncClock.value)
  }

  /** The active store's products in search over the last 14 days; null when the number never moved. */
  const syncHistory = computed(() => {
    const lostThen = SAMPLE_INCIDENTS[activeChannelId.value]?.lost.length
    const indexed = merchProductList.value.length
    return lostThen ? countHistory({ total: indexed + missingProducts.value.length, lostThen, indexed }, syncClock.value) : null
  })

  /** Syncs a store now, or connects it again when its syncs fail: how many products came back, and how many still need work. */
  function syncNow(channelId: string): { back: number; left: number; leftOut: number } {
    const before = missingFor(channelId).length
    const accountId = salesChannelsStore.channels.find((c) => c.id === channelId)?.accountId
    if (accountId) salesChannelsStore.connectMerchandising(accountId, channelId)
    readSync()
    const left = missingFor(channelId)
    const leftOut = left.filter((row) => row.leftOut).length
    return { back: before - left.length, left: left.length - leftOut, leftOut }
  }

  // ── What a connected store's storefront reads ─────────────────────────
  /** The store's search rules, for its search page and the Search preview (src/storefront/search.ts). */
  function searchRulesFor(channelId: string): SearchRules {
    // The shop knows a product of the shared catalogue by its Commerce id, not by its sample row's.
    const samples = new Set(merchProducts.map((p) => p.id))
    const shopId = (id: string): string => (samples.has(id) ? String(commerceIdOf(id)) : id)
    // A pin on a product that is sold out waits until there is stock again.
    const inStock = (id: string): boolean => !commerce.products.some((p) => String(p.id) === id && !isAvailable(p))
    // What the package leaves out is kept and not served: the shop falls back to its own order.
    const served = <T>(key: MerchFeature, rows: T[]): T[] => (serves(channelId, key) ? rows : [])
    return {
      synonyms: served('synonyms', rowsFor(allSynonyms.value, channelId)),
      redirects: served('redirects', rowsFor(allRedirects.value, channelId)),
      pins: served('search_pins', rowsFor(allSearchPins.value, channelId)).map((pin) => ({ ...pin, pinnedProductIds: pin.pinnedProductIds.map(shopId).filter(inStock) })),
      hiddenProductIds: served('blocklisting', rowsFor(allBlacklistedProducts.value, channelId)).filter((row) => row.active).map((row) => shopId(row.productId)),
    }
  }

  /** The engine that fills the row under a product: the store's first active one for product pages that its package includes. */
  function productEngineFor(channelId: string): RecommendationEngine | undefined {
    return rowsFor(allEngines.value, channelId).find((engine) => engine.page === 'product' && engine.status === 'active' && serves(channelId, ENGINE_FEATURES[engine.type]))
  }

  /** Which of a store's products an engine's filters let through, for `recommendFor`. */
  function engineAllows(channelId: string, engine: Pick<RecommendationEngine, 'conditions'>): (product: Pick<SearchableProduct, 'name'>) => boolean {
    const conditions = engine.conditions ?? []
    if (!conditions.length) return () => true
    const names = new Set(productsOf(channelId).filter((p) => passesFilters(p, conditions)).map((p) => p.title))
    return (product) => names.has(product.name)
  }

  // ── The demo stores' rows, kept in the browser ───────────────────────
  // Everything made for a demo store (Vitaheal (demo)) in this workspace survives
  // a reload and reaches the storefront tab, like the rest of that store's data.
  // Each store has its own slot; Vitaheal's is still mp.vitaheal-demo.merchandising.v1.
  function demoRows<T extends { channelId: string }>(rows: Ref<T[]>) {
    return {
      read: (channelId: string): T[] => rows.value.filter((row) => row.channelId === channelId),
      put: (channelId: string, mine: unknown[]): void => {
        rows.value = [...rows.value.filter((row) => row.channelId !== channelId), ...(mine as T[])]
      },
    }
  }
  const demoLists = {
    synonyms: demoRows(allSynonyms),
    redirects: demoRows(allRedirects),
    searchPins: demoRows(allSearchPins),
    engines: demoRows(allEngines),
    collections: demoRows(allCollections),
    pinningRules: demoRows(allPinningRules),
    merchRules: demoRows(allMerchRules),
    fields: demoRows(allFields),
    searchRules: demoRows(allSearchRules),
    promoCards: demoRows(allPromoCards),
    contentSources: demoRows(allContentSources),
    blacklistTerms: demoRows(allBlacklistTerms),
    blacklistedProducts: demoRows(allBlacklistedProducts),
    filterSettings: demoRows(allFilterSettings),
    colorGroups: demoRows(allColorGroups),
    leftOut: demoRows(allLeftOut),
    colorGroupsSaved: demoRows(colorGroupsSaved),
    campaigns: demoRows(allCampaigns),
  }

  /** The sample stores' lists as they start. Their campaigns are dated from today, so what nobody changed is not kept (src/merchandising/sampleRows.ts). */
  const readRows = (channelId: string): KeptRows => Object.fromEntries(Object.entries(demoLists).map(([name, list]) => [name, list.read(channelId)]))
  const sampleRows = new Map([DEFAULT_CHANNEL_ID, FASHION_CHANNEL_ID].map((id) => [id, JSON.stringify(readRows(id))]))
  const startOf = (channelId: string): KeptRows | undefined => {
    const sample = sampleRows.get(channelId)
    return sample ? JSON.parse(sample) as KeptRows : undefined
  }
  function changedRows(channelId: string): KeptRows {
    const rows = readRows(channelId)
    const start = startOf(channelId)
    if (!start) return rows
    return Object.fromEntries(Object.entries(rows).filter(([name, list]) => !isAsStarted(list, start[name])).map(([name, list]) => [name, withoutUntouched(list, start[name])]))
  }

  /** What a store's lists start from: a sample store's own, else the search rules and engines of the theme it runs now (none for a blank store). */
  function seededRows(channel: InstallChannel | undefined): KeptRows {
    const start = channel && startOf(channel.id)
    if (start) return start
    const seed = channel && readInstalled(channel.id, browserStorage())?.ownRules ? undefined : demoSnapshotOf(channel)?.merchandising
    return { synonyms: seed?.synonyms ?? [], redirects: seed?.redirects ?? [], searchPins: seed?.searchPins ?? [], engines: seed?.engines ?? [] }
  }

  /** Whether the store has any search rule, engine, collection rule or campaign of its own. */
  const hasRows = (channelId: string): boolean => Object.values(demoLists).some((list) => (list.read(channelId) as unknown[]).length > 0)

  /** Puts a store's lists in place: the saved ones, else (list by list) its seed. */
  function putRows(channelId: string, saved: KeptRows | null, seed: () => KeptRows): void {
    let seeded: KeptRows | undefined
    const start = startOf(channelId)
    for (const [name, list] of Object.entries(demoLists)) {
      const mine = saved?.[name]
      list.put(channelId, mine ? withUntouched(mine, start?.[name]) : (seeded ??= seed())[name] ?? [])
    }
  }

  const keptRows = keepPerChannel('merchandising', 1, isRowLists, {
    read: changedRows,
    take: (channelId, saved) => putRows(channelId, isKeptRows(channelId, saved) ? saved : null, () => seededRows(demoChannelRecord(channelId))),
  })
  const keptSessions = keepPerChannel('merch-sessions', 2, isKeptSessions, {
    read: (channelId) => sessionsByChannel.value[channelId] ?? { period: '', used: 0 },
    take: (channelId, saved) => { sessionsByChannel.value = { ...sessionsByChannel.value, [channelId]: saved ?? { period: '', used: 0 } } },
  })

  /** Seeds a store's lists as the theme it runs now has them, then keeps them: what this browser saved is read, never cleared. */
  function attachStore(channel: InstallChannel): void {
    if (attached.value.has(channel.id)) return
    attached.value = new Set(attached.value).add(channel.id)
    putRows(channel.id, null, () => seededRows(channel))
    keptRows.attach(channel.id)
    keptSessions.attach(channel.id)
  }
  // The seeded demo stores and the two sample ones, whose storefronts read these lists too (pure: no other store is read for them while this one sets up).
  for (const channel of DEMO_STORES.map((blueprint) => blueprint.homeChannel)) attachStore(channel)
  for (const id of sampleRows.keys()) attachStore({ id, name: '' })

  /**
   * Any other store has lists of its own from the moment its Merchandising is opened. One that stood on
   * Atlas Outfitters' rows starts from a copy of the sample, so a change made there is not made on Atlas.
   * They are kept for a store that is still there after a reload.
   */
  function keepStore(channelId: string): void {
    if (attached.value.has(channelId)) return
    const channel = demoChannelRecord(channelId)
    if (channel?.type !== 'web_store') return
    if (borrows(channelId)) sampleRows.set(channelId, JSON.stringify(copiedFor(channelId, startOf(DEFAULT_CHANNEL_ID)!)))
    if (salesChannelsStore.isSeededStore(channelId) || salesChannelsStore.isCreatedStore(channelId)) return attachStore(channel)
    attached.value = new Set(attached.value).add(channelId)
    putRows(channelId, null, () => seededRows(channel))
  }

  /**
   * Brings a store that can take a theme in with what this browser saved for it,
   * as the app starts (a store made from a theme; src/stores/useDemoStores.ts).
   * Nothing saved is cleared. Does nothing a second time, or for a store that
   * cannot take a theme.
   */
  function attachDemo(channelId: string): void {
    const channel = demoChannelRecord(channelId)
    if (channel && canApplyTheme(channel)) attachStore(channel)
  }

  /**
   * Puts a store's merchandising back as the theme it runs now seeds it, on restore
   * and when a theme is applied (src/stores/useDemoStores.ts). Other stores' rows
   * stay. Does nothing for a store that cannot take a theme.
   */
  function reseedDemo(channelId: string): void {
    const channel = demoChannelRecord(channelId)
    if (!channel || !canApplyTheme(channel)) return
    keptRows.clear(channelId)
    putRows(channelId, null, () => seededRows(channel))
    keptRows.attach(channelId)
    keptRows.adopt(channelId)
    attached.value = new Set(attached.value).add(channelId)
  }

  // When a sales channel is active (channel-scoped workspace), activeStore
  // mirrors that channel so view subtitles show the right domain/platform.
  const activeStore = computed<MerchStore>(() => {
    const base = merchStores.value.find((s) => s.id === activeStoreId.value) ?? merchStores.value[0]!
    if (!activeChannelId.value) return base
    const channel = salesChannelsStore.channels.find((c) => c.id === activeChannelId.value)
    if (!channel?.webStore?.domain) return base
    return {
      ...base,
      id: channel.id,
      domain: channel.webStore.domain,
      platform: channel.provider === 'shopify' ? 'Shopify' : base.platform,
    }
  })

  function setActiveStore(id: string) {
    if (merchStores.value.some((s) => s.id === id)) {
      activeStoreId.value = id
    }
  }

  function toggleSynonymStatus(id: string) {
    const row = allSynonyms.value.find((s) => s.id === id)
    if (row) row.status = row.status === 'active' ? 'inactive' : 'active'
  }

  function bulkSetSynonymStatus(ids: string[], status: 'active' | 'inactive') {
    allSynonyms.value.forEach((row) => {
      if (ids.includes(row.id)) row.status = status
    })
  }

  function deleteSynonyms(ids: string[]) {
    allSynonyms.value = allSynonyms.value.filter((row) => !ids.includes(row.id))
  }

  function saveSynonym(id: string, payload: { type: SynonymType; queries: string[]; leadsTo: string[] }) {
    const row = allSynonyms.value.find((s) => s.id === id)
    if (!row) return
    row.type = payload.type
    row.queries = [...payload.queries]
    row.leadsTo = [...payload.leadsTo]
    row.updatedAt = todayLabel()
  }

  // Each create answers with the new row, or with nothing when the store's plan has no room for it.
  function createSynonym(payload: { type: SynonymType; queries: string[]; leadsTo: string[] }): Synonym | undefined {
    if (!roomFor('synonyms')) return undefined
    const row: Synonym = { id: `s${Date.now()}-${allSynonyms.value.length}`, channelId: seedChannelId(), status: 'active', type: payload.type, queries: [...payload.queries], leadsTo: [...payload.leadsTo], updatedAt: todayLabel() }
    allSynonyms.value.unshift(row)
    return row
  }

  function duplicateSynonym(id: string): Synonym | undefined {
    const source = allSynonyms.value.find((s) => s.id === id)
    if (!source || !roomFor('synonyms', source.channelId)) return undefined
    const copy: Synonym = {
      id: `s${Date.now()}`,
      channelId: source.channelId,
      status: source.status,
      type: source.type,
      queries: [...source.queries],
      leadsTo: [...source.leadsTo],
      updatedAt: todayLabel(),
    }
    allSynonyms.value.unshift(copy)
    return copy
  }

  function toggleCollectionStatus(id: string) {
    const row = collectionRow(id)
    if (row) row.status = row.status === 'active' ? 'inactive' : 'active'
  }

  function createCollection(payload: { name: string; filterType: CollectionFilterType }): SmartCollection {
    const collection: SmartCollection = {
      id: `c${Date.now()}`,
      channelId: seedChannelId(),
      name: payload.name,
      status: 'active',
      filterType: payload.filterType,
      updatedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    }
    allCollections.value.unshift(collection)
    return collection
  }

  /** Findify collection-edit config: Shopify Filters / Activation / Filters & Sorting. */
  function saveCollectionConfig(
    id: string,
    payload: { useShopifyFilters: boolean; pageUrl: string; filters: CollectionFilter[]; sortBy: string },
  ) {
    const row = collectionRow(id)
    if (!row) return
    row.useShopifyFilters = payload.useShopifyFilters
    row.pageUrl = payload.pageUrl
    row.filters = payload.filters.map((f) => ({ ...f }))
    row.sortBy = payload.sortBy
    row.updatedAt = todayLabel()
  }

  function duplicateCollection(id: string): SmartCollection | undefined {
    const source = collectionList.value.find((c) => c.id === id) ?? allCollections.value.find((c) => c.id === id)
    if (!source) return undefined
    const copy: SmartCollection = {
      ...source,
      id: `c${Date.now()}`,
      // A copy of a synced collection is the merchant's own.
      filterType: isCatalogueCollection(source.id) ? 'manual' : source.filterType,
      name: `Copy of ${source.name}`,
      updatedAt: todayLabel(),
      copyOf: source.copyOf ?? source.id,
      onPlatform: undefined,
      filters: source.filters ? source.filters.map((f) => ({ ...f })) : undefined,
    }
    allCollections.value.unshift(copy)
    return copy
  }

  /** A collection's name where a rule, a pin or a campaign shows it. */
  function collectionName(id: string): string {
    return collectionList.value.find((c) => c.id === id)?.name ?? 'Deleted collection'
  }

  /** The collections to choose from, with any that was `chosen` and has been deleted since: a field shows its name, not its id. */
  function collectionChoices(chosen: string[] = []): { title: string; value: string }[] {
    const gone = chosen.filter((id) => id && !collectionList.value.some((c) => c.id === id))
    return [...collectionList.value.map((c) => ({ title: c.name, value: c.id })), ...gone.map((id) => ({ title: collectionName(id), value: id }))]
  }

  /** What still uses a collection, in words: said before it is deleted. */
  function collectionUses(id: string): string[] {
    const name = collectionName(id)
    const pins = pinningRuleList.value.filter((rule) => rule.collectionId === id)
    const rules = merchRuleList.value.filter((rule) => rule.collectionIds.includes(id))
    const promos = promoCardList.value.filter((card) => card.scope === 'collections' && card.terms.includes(name))
    const campaigns = campaignList.value.filter((campaign) => !isExpired(campaign, isoMinute()) && campaign.rules.some((rule) => rule.collectionIds.includes(id)))
    const quoted = (names: string[]) => names.map((n) => `“${n}”`).join(', ')
    return [
      ...(pins.length ? ['Its pinned products are no longer shown first.'] : []),
      ...(rules.length ? [`${rules.length === 1 ? 'Merchandising rule' : 'Merchandising rules'} ${quoted(rules.map((r) => r.name))} no longer ${rules.length === 1 ? 'applies' : 'apply'} to it.`] : []),
      ...(promos.length ? [`${promos.length === 1 ? 'Promo card' : 'Promo cards'} ${quoted(promos.map((c) => c.title))} no longer ${promos.length === 1 ? 'shows' : 'show'} in it.`] : []),
      ...(campaigns.length ? [`${campaigns.length === 1 ? 'Campaign' : 'Campaigns'} ${quoted(campaigns.map((c) => c.name))} ${campaigns.length === 1 ? 'has' : 'have'} rules on it that will no longer run.`] : []),
    ]
  }

  function deleteCollection(id: string) {
    allCollections.value = allCollections.value.filter((c) => c.id !== id)
  }

  function toggleEngineStatus(id: string) {
    const row = allEngines.value.find((e) => e.id === id)
    if (row) row.status = row.status === 'active' ? 'inactive' : 'active'
  }

  /* — Recommendation engines — */

  function getEngine(id: string) {
    return allEngines.value.find((e) => e.id === id)
  }

  function createEngine(payload: {
    name: string; page: EnginePage; type: EngineType
    minProducts: number; maxProducts: number
    fallbacks: string[]; notes: string
    conditions: MerchCondition[]
  }): RecommendationEngine | undefined {
    if (engineRoom(payload.type)) return undefined
    const engine: RecommendationEngine = {
      id: `${payload.page}-mc-rec-${Date.now() % 100000}`,
      channelId: seedChannelId(),
      name: payload.name,
      page: payload.page,
      type: payload.type,
      status: 'active',
      minProducts: payload.minProducts,
      maxProducts: payload.maxProducts,
      fallbacks: [...payload.fallbacks],
      notes: payload.notes,
      conditions: payload.conditions.map((c) => ({ ...c, values: [...c.values] })),
      updatedAt: `${todayLabel()} at ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`,
    }
    allEngines.value.unshift(engine)
    return engine
  }

  function saveEngine(payload: Omit<RecommendationEngine, 'updatedAt' | 'status' | 'channelId'>) {
    const engine = allEngines.value.find((e) => e.id === payload.id)
    if (!engine) return
    // Another type is another engine, as far as a limit goes.
    if (payload.type !== engine.type && engineRoom(payload.type, engine.id, engine.channelId)) return
    engine.name = payload.name
    engine.page = payload.page
    engine.type = payload.type
    engine.minProducts = payload.minProducts
    engine.maxProducts = payload.maxProducts
    engine.fallbacks = [...(payload.fallbacks ?? [])]
    engine.notes = payload.notes
    engine.conditions = (payload.conditions ?? []).map((c) => ({ ...c, values: [...c.values] }))
    engine.updatedAt = `${todayLabel()} at ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
  }

  function duplicateEngine(id: string): RecommendationEngine | undefined {
    const source = allEngines.value.find((e) => e.id === id)
    if (!source) return undefined
    const copy = createEngine({
      name: `${source.name} copy`,
      page: source.page,
      type: source.type,
      minProducts: source.minProducts ?? 4,
      maxProducts: source.maxProducts ?? 10,
      fallbacks: [...(source.fallbacks ?? [])],
      notes: source.notes ?? '',
      conditions: (source.conditions ?? []).map((c) => ({ ...c, values: [...c.values] })),
    })
    if (copy) copy.channelId = source.channelId
    return copy
  }

  function deleteEngine(id: string) {
    allEngines.value = allEngines.value.filter((e) => e.id !== id)
  }

  function toggleFieldStatus(id: string) {
    const row = allFields.value.find((f) => f.id === id)
    if (row) row.status = row.status === 'active' ? 'inactive' : 'active'
  }

  /* — Field transformations — */

  function createField(payload: {
    name: string
    inputField: string
    outputField: string | null
    ruleType: FieldTransformation['ruleType']
    translations: string[]
  }): FieldTransformation {
    const field: FieldTransformation = {
      id: `ft${Date.now()}`,
      channelId: seedChannelId(),
      name: payload.name,
      inputField: payload.inputField,
      outputField: payload.outputField,
      ruleType: payload.ruleType,
      translations: [...payload.translations],
      status: 'active',
      updatedAt: todayLabel(),
    }
    allFields.value.unshift(field)
    return field
  }

  function saveField(id: string, payload: {
    name: string
    inputField: string
    outputField: string | null
    ruleType: FieldTransformation['ruleType']
    translations: string[]
  }) {
    const field = allFields.value.find((f) => f.id === id)
    if (!field) return
    field.name = payload.name
    field.inputField = payload.inputField
    field.outputField = payload.outputField
    field.ruleType = payload.ruleType
    field.translations = [...payload.translations]
    field.updatedAt = todayLabel()
  }

  function duplicateField(id: string): FieldTransformation | undefined {
    const source = allFields.value.find((f) => f.id === id)
    if (!source) return undefined
    const copy = createField({
      name: `${source.name} copy`,
      inputField: source.inputField,
      outputField: source.outputField,
      ruleType: source.ruleType,
      translations: [...source.translations],
    })
    copy.channelId = source.channelId
    return copy
  }

  function deleteField(id: string) {
    allFields.value = allFields.value.filter((f) => f.id !== id)
  }

  function deleteRedirect(id: string) {
    allRedirects.value = allRedirects.value.filter((r) => r.id !== id)
  }

  function saveRedirect(id: string, payload: { queries: string[]; leadsTo: string }) {
    const row = allRedirects.value.find((r) => r.id === id)
    if (!row) return
    row.queries = [...payload.queries]
    row.leadsTo = payload.leadsTo
    row.updatedAt = todayLabel()
  }

  function duplicateRedirect(id: string): PageRedirect | undefined {
    const source = allRedirects.value.find((r) => r.id === id)
    if (!source || !roomFor('redirects', source.channelId)) return undefined
    const copy: PageRedirect = {
      id: `r${Date.now()}`,
      channelId: source.channelId,
      queries: [...source.queries],
      leadsTo: source.leadsTo,
      updatedAt: todayLabel(),
    }
    allRedirects.value.unshift(copy)
    return copy
  }

  /* — Default Merchandising: pinning rules — */

  const todayLabel = () =>
    new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  function getPinningRule(id: string) {
    return allPinningRules.value.find((r) => r.id === id)
  }

  function createPinningRule(collectionId: string): PinningRule | undefined {
    if (!roomFor('collection_pins')) return undefined
    const rule: PinningRule = { id: `pin${Date.now()}`, channelId: seedChannelId(), collectionId, pinnedProductIds: [], updatedAt: todayLabel() }
    allPinningRules.value.unshift(rule)
    return rule
  }

  function savePinningRule(id: string, payload: { collectionId: string; pinnedProductIds: string[] }) {
    const rule = allPinningRules.value.find((r) => r.id === id)
    if (!rule) return
    rule.collectionId = payload.collectionId
    savePins(rule, payload.pinnedProductIds)
  }

  /** What a pinned product is called, also when the store no longer has it. */
  function pinName(id: string, rule?: { names?: Record<string, string> } | null): string | undefined {
    const product = merchProduct(id)
    // One that is gone keeps the name it had in the rule: it may have been renamed before.
    return product?.there ? product.title : rule?.names?.[id] ?? product?.title
  }
  /** Puts a rule's pins in place, with their names, and keeps what they were. */
  function savePins(rule: { pinnedProductIds: string[]; updatedAt: string; names?: Record<string, string>; history?: PinVersion[] }, pinned: string[]): void {
    const before = { at: rule.updatedAt, pinnedProductIds: [...rule.pinnedProductIds] }
    const at = `${formatSyncTime(new Date().toISOString())}`
    // A save that leaves the pins as they are (another query) is no version of them.
    if (before.pinnedProductIds.join() !== pinned.join()) rule.history = withVersion(rule.history, before, { at, by: useRbacStore().currentUser?.name, pinnedProductIds: [...pinned] })
    // The names of every product it held lately, so that one deleted later still has one.
    const names = [...new Set([...pinned, ...(rule.history ?? []).flatMap((version) => version.pinnedProductIds)])].map((id) => [id, pinName(id, rule)] as const)
    rule.names = Object.fromEntries(names.filter((entry): entry is readonly [string, string] => !!entry[1]))
    rule.pinnedProductIds = [...pinned]
    rule.updatedAt = todayLabel()
  }

  const isSellable = (product: MerchProduct): boolean => product.sellable ?? product.qty > 0

  /** What is wrong with a pin; `holds` are the ids its collection holds, absent for a search, which can pin any product. */
  function pinIssue(id: string, holds?: ReadonlySet<string>): PinIssue | null {
    const listed = merchProductList.value.find((p) => p.id === id)
    return pinIssueOf({
      product: merchProduct(id)?.there ? { sellable: !listed || isSellable(listed) } : undefined,
      inSearch: !!listed,
      blacklisted: !holds && blacklistedProductList.value.some((row) => row.active && row.productId === id),
      belongs: !holds || holds.has(id),
    })
  }
  /** The ids a collection holds, those missing from search among them. */
  const idsHeldBy = (collectionId: string): Set<string> =>
    new Set([...collectionProducts(collectionId), ...collectionProducts(collectionId, missingProducts.value.map(({ product }) => product))].map((p) => p.id))
  const pinsToCheck = (rule: PinningRule): number => {
    const holds = idsHeldBy(rule.collectionId)
    return rule.pinnedProductIds.filter((id) => pinIssue(id, holds)).length
  }
  const searchPinsToCheck = (pin: SearchPin): number => pin.pinnedProductIds.filter((id) => pinIssue(id)).length

  function deletePinningRule(id: string) {
    allPinningRules.value = allPinningRules.value.filter((r) => r.id !== id)
  }

  /* — Collection Campaigns — */

  function getCampaign(id: string) {
    return allCampaigns.value.find((c) => c.id === id)
  }

  function createCampaign(payload: { name: string } & CampaignSpan): CollectionCampaign | undefined {
    if (!roomFor('campaigns')) return undefined
    const { name, ...span } = payload
    const campaign: CollectionCampaign = { id: `camp${Date.now()}`, channelId: seedChannelId(), name: name.trim(), enabled: true, ...span, rules: [] }
    allCampaigns.value.unshift(campaign)
    return campaign
  }

  function saveCampaign(id: string, payload: { name: string } & CampaignSpan) {
    const campaign = getCampaign(id)
    if (campaign) Object.assign(campaign, { ...payload, name: payload.name.trim() })
  }

  function toggleCampaign(id: string) {
    const campaign = getCampaign(id)
    if (campaign) campaign.enabled = !campaign.enabled
  }

  function duplicateCampaign(id: string): CollectionCampaign | undefined {
    const source = getCampaign(id)
    if (!source || !roomFor('campaigns', source.channelId)) return undefined
    const copy: CollectionCampaign = { ...copyCampaign(source, `camp${Date.now()}`, allCampaigns.value.map((c) => c.name)), channelId: source.channelId }
    allCampaigns.value.splice(allCampaigns.value.indexOf(source) + 1, 0, copy)
    return copy
  }

  function deleteCampaign(id: string) {
    allCampaigns.value = allCampaigns.value.filter((c) => c.id !== id)
  }

  /** Adds the rule, or replaces the one with its id. */
  function saveCampaignRule(campaignId: string, rule: CollectionCampaignRule) {
    const campaign = getCampaign(campaignId)
    if (!campaign || !campaignRoom(campaign, rule.kind, rule.id)) return
    const at = campaign.rules.findIndex((r) => r.id === rule.id)
    if (at === -1) campaign.rules.push(rule)
    else campaign.rules.splice(at, 1, rule)
  }

  function deleteCampaignRule(campaignId: string, ruleId: string) {
    const campaign = getCampaign(campaignId)
    if (campaign) campaign.rules = campaign.rules.filter((r) => r.id !== ruleId)
  }

  /* — Default Merchandising: merchandising rules — */

  function getMerchRule(id: string) {
    return allMerchRules.value.find((r) => r.id === id)
  }

  function createMerchRule(): MerchRule | undefined {
    if (!roomFor('collection_rules')) return undefined
    const rule: MerchRule = {
      id: `mr${Date.now()}`, channelId: seedChannelId(), name: '', active: true, collectionIds: [],
      popularityWeight: 1, conditions: [], updatedAt: todayLabel(),
    }
    allMerchRules.value.unshift(rule)
    return rule
  }

  function saveMerchRule(payload: Omit<MerchRule, 'channelId'>) {
    const idx = allMerchRules.value.findIndex((r) => r.id === payload.id)
    if (idx === -1) return
    allMerchRules.value[idx] = {
      ...payload,
      channelId: allMerchRules.value[idx]!.channelId,
      collectionIds: [...payload.collectionIds],
      conditions: payload.conditions.map((c) => ({ ...c, values: [...c.values] })),
      updatedAt: todayLabel(),
    }
  }

  function deleteMerchRule(id: string) {
    allMerchRules.value = allMerchRules.value.filter((r) => r.id !== id)
  }

  function toggleMerchRuleActive(id: string) {
    const rule = allMerchRules.value.find((r) => r.id === id)
    if (rule) rule.active = !rule.active
  }

  function createRedirect(payload: { queries: string[]; leadsTo: string }): PageRedirect | undefined {
    if (!roomFor('redirects')) return undefined
    const redirect: PageRedirect = {
      id: `r${Date.now()}`,
      channelId: seedChannelId(),
      queries: payload.queries,
      leadsTo: payload.leadsTo,
      updatedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    }
    allRedirects.value.unshift(redirect)
    return redirect
  }

  /* — Search pins — */

  function getSearchPin(id: string) {
    return allSearchPins.value.find((p) => p.id === id)
  }

  function createSearchPin(payload: { query: string; pinnedProductIds: string[] }): SearchPin | undefined {
    if (!roomFor('search_pins')) return undefined
    const pin: SearchPin = {
      id: `sp${Date.now()}`,
      channelId: seedChannelId(),
      query: payload.query,
      pinnedProductIds: [],
      updatedAt: todayLabel(),
    }
    savePins(pin, payload.pinnedProductIds)
    allSearchPins.value.unshift(pin)
    return pin
  }

  function saveSearchPin(id: string, payload: { query: string; pinnedProductIds: string[] }) {
    const pin = allSearchPins.value.find((p) => p.id === id)
    if (!pin) return
    pin.query = payload.query
    savePins(pin, payload.pinnedProductIds)
  }

  function deleteSearchPin(id: string) {
    allSearchPins.value = allSearchPins.value.filter((p) => p.id !== id)
  }

  /* — Search merchandising rules — */

  function createSearchRule(payload: { name: string; terms: string[]; conditions: MerchCondition[] }): SearchRule | undefined {
    if (!roomFor('search_rules')) return undefined
    const rule: SearchRule = {
      id: `srl${Date.now()}`,
      channelId: seedChannelId(),
      name: payload.name,
      terms: [...payload.terms],
      conditions: payload.conditions.map((c) => ({ ...c, values: [...c.values] })),
      status: 'active',
      updatedAt: todayLabel(),
    }
    allSearchRules.value.unshift(rule)
    return rule
  }

  function saveSearchRule(id: string, payload: { name: string; terms: string[]; conditions: MerchCondition[] }) {
    const rule = allSearchRules.value.find((r) => r.id === id)
    if (!rule) return
    rule.name = payload.name
    rule.terms = [...payload.terms]
    rule.conditions = payload.conditions.map((c) => ({ ...c, values: [...c.values] }))
    rule.updatedAt = todayLabel()
  }

  function deleteSearchRule(id: string) {
    allSearchRules.value = allSearchRules.value.filter((r) => r.id !== id)
  }

  function toggleSearchRuleStatus(id: string) {
    const row = allSearchRules.value.find((r) => r.id === id)
    if (row) row.status = row.status === 'active' ? 'inactive' : 'active'
  }

  /* — Promo cards — */

  function togglePromoCard(id: string) {
    const row = allPromoCards.value.find((c) => c.id === id)
    if (row) row.status = row.status === 'active' ? 'inactive' : 'active'
  }

  function createPromoCard(payload: { scope: MerchPromoScope; title: string; terms: string[]; cards: PromoCardItem[] }): PromoCard | undefined {
    if (!promoRoom(payload.scope, Math.max(1, payload.cards.length))) return undefined
    const card: PromoCard = {
      id: `promo${Date.now()}`,
      channelId: seedChannelId(),
      scope: payload.scope,
      title: payload.title,
      imageLabel: payload.cards[0]?.label ?? '',
      terms: [...payload.terms],
      cards: payload.cards.map((c) => ({ ...c })),
      status: 'active',
      updatedAt: todayLabel(),
    }
    allPromoCards.value.unshift(card)
    return card
  }

  /** False when the cards are more than the store may have: nothing is saved. Fewer than before always is. */
  function savePromoCard(id: string, payload: { title: string; terms: string[]; cards: PromoCardItem[] }): boolean {
    const row = allPromoCards.value.find((c) => c.id === id)
    if (!row) return false
    if (payload.cards.length > promoCardItems(row).length && !promoRoom(row.scope, payload.cards.length, id)) return false
    row.title = payload.title
    row.terms = [...payload.terms]
    row.cards = payload.cards.map((c) => ({ ...c }))
    row.imageLabel = payload.cards[0]?.label ?? row.imageLabel
    row.updatedAt = todayLabel()
    return true
  }

  /* — Filters — */

  /** Keeps every filter's setting at its place in `order`, so a move or a change sticks. */
  function keepFilters(order: string[], patch: (setting: FilterSetting) => FilterSetting = (s) => s) {
    const channelId = seedChannelId()
    const settings = filterGroupList.value.map((group) => patch({ ...settingOf(group, channelId), position: order.indexOf(group.id) }))
    allFilterSettings.value = [...allFilterSettings.value.filter((s) => s.channelId !== channelId), ...settings]
  }
  const filterOrder = () => filterGroupList.value.map((g) => g.id)

  function saveFilter(id: string, patch: Pick<FilterSetting, 'label' | 'display' | 'searchable' | 'enabled'>) {
    keepFilters(filterOrder(), (s) => (s.id === id ? { ...s, ...patch } : s))
  }

  function toggleFilter(id: string) {
    keepFilters(filterOrder(), (s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
  }

  function moveFilterBy(id: string, by: -1 | 1) {
    keepFilters(moveFilter(filterOrder(), id, by))
  }

  function createFilter(payload: { tagPrefix: string; internalName: string; label: string }) {
    keepFilters(filterOrder())
    allFilterSettings.value.push({
      id: `tag-${payload.internalName}`, channelId: seedChannelId(), source: 'tag-prefix',
      internalName: payload.internalName, label: payload.label, tagPrefix: payload.tagPrefix,
      enabled: true, position: filterGroupList.value.length, display: 'checkbox', searchable: false,
    })
  }

  function deleteFilter(id: string) {
    allFilterSettings.value = allFilterSettings.value.filter((s) => !(s.channelId === seedChannelId() && s.id === id))
  }

  /* — Colour mapping — */

  /** Saves the groups as they are shown, the suggested ones included, then changes them. */
  function keepColorGroups(change: (groups: ColorGroup[]) => ColorGroup[]) {
    const channelId = seedChannelId()
    allColorGroups.value = [...allColorGroups.value.filter((g) => g.channelId !== channelId), ...change(colorGroupList.value.map((g) => ({ ...g, colors: [...g.colors] })))]
    if (!ownRows(colorGroupsSaved).length) colorGroupsSaved.value = [...colorGroupsSaved.value, { channelId }]
  }

  /** Puts a group in place; its colours leave any other group. */
  function saveColorGroup(group: Omit<ColorGroup, 'channelId'>) {
    const saved: ColorGroup = { ...group, channelId: seedChannelId(), colors: [...group.colors] }
    keepColorGroups((groups) => {
      const others = groups
        .filter((g) => g.id !== saved.id)
        .map((g) => ({ ...g, colors: g.colors.filter((c) => !saved.colors.some((s) => s.toLowerCase() === c.toLowerCase())) }))
      const at = groups.findIndex((g) => g.id === saved.id)
      return at < 0 ? [...others, saved] : [...others.slice(0, at), saved, ...others.slice(at)]
    })
  }

  function deleteColorGroup(id: string) {
    keepColorGroups((groups) => groups.filter((g) => g.id !== id))
  }

  function deletePromoCard(id: string) {
    allPromoCards.value = allPromoCards.value.filter((c) => c.id !== id)
  }

  /* — Content search (rules in src/merchandising/contentSearch.ts) — */

  function createContentSource(payload: { kind: ContentKind; fields: ContentField[] }): ContentSource {
    const syncedAt = `${todayLabel()} at ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
    const source = newContentSource(`content${Date.now()}`, seedChannelId(), payload.kind, payload.fields, syncedAt)
    allContentSources.value.push(source)
    return source
  }

  function saveContentFields(id: string, fields: ContentField[]) {
    const row = allContentSources.value.find((s) => s.id === id)
    if (row) row.fields = fields.map((field) => ({ ...field }))
  }

  function toggleContentSource(id: string) {
    const row = allContentSources.value.find((s) => s.id === id)
    if (row) row.enabled = !row.enabled
  }

  function deleteContentSource(id: string) {
    allContentSources.value = allContentSources.value.filter((s) => s.id !== id)
  }

  /* — Search blacklists — */

  function createBlacklistTerm(payload: { logic: BlacklistLogic; term: string }): BlacklistTerm {
    const term: BlacklistTerm = {
      id: `bt${Date.now()}`,
      channelId: seedChannelId(),
      logic: payload.logic,
      term: payload.term,
    }
    allBlacklistTerms.value.unshift(term)
    return term
  }

  function deleteBlacklistTerm(id: string) {
    allBlacklistTerms.value = allBlacklistTerms.value.filter((t) => t.id !== id)
  }

  function toggleBlacklistedProduct(id: string) {
    const row = allBlacklistedProducts.value.find((p) => p.id === id)
    // Only products hidden now count, so switching one back on needs room like adding one.
    if (row && (row.active || roomFor('blocked_products', row.channelId))) row.active = !row.active
  }

  function addBlacklistedProduct(productId: string): BlacklistedProduct | undefined {
    if (!roomFor('blocked_products')) return undefined
    const row: BlacklistedProduct = {
      id: `bp${Date.now()}`,
      channelId: seedChannelId(),
      productId,
      active: true,
    }
    allBlacklistedProducts.value.unshift(row)
    return row
  }

  return {
    // state
    merchStores,
    activeStoreId,
    activeChannelId,
    ownData,
    ownShop,
    createSynonym,
    planFor,
    pausedFor,
    sessionsUsed,
    countSession,
    setSessions,
    madeOf,
    keptOf,
    trialRanOut,
    hasRows,
    inUseOf,
    serves,
    promoRoom,
    roomFor,
    roomLeft,
    engineRoom,
    campaignRoom,
    searchRulesFor,
    productEngineFor,
    engineAllows,
    attachDemo,
    reseedDemo,
    // channel-scoped list views
    synonymList,
    redirectList,
    collectionList,
    collectionProducts,
    merchProductList,
    ruleFields,
    pinningRuleList,
    merchRuleList,
    engineList,
    fieldList,
    searchPinList,
    campaignList,
    getCampaign,
    createCampaign,
    saveCampaign,
    toggleCampaign,
    duplicateCampaign,
    deleteCampaign,
    saveCampaignRule,
    deleteCampaignRule,
    searchRuleList,
    promoCardList,
    contentSourceList,
    collectionNames,
    filterGroupList,
    productColorList,
    colorGroupList,
    blacklistTermList,
    blacklistedProductList,
    analytics,
    moduleAnalytics,
    noReport,
    reportFor,
    ownStoreReport: ownChannelAnalytics,
    syncInfo,
    readSync,
    syncStateFor,
    syncNow,
    syncHistory,
    missingFor,
    missingProducts,
    productsOf,
    pinName,
    setLeftOut,
    issuesOf,
    settleIssue,
    countIn,
    collectionUrl,
    merchProduct,
    isSellable,
    pinIssue,
    idsHeldBy,
    pinsToCheck,
    searchPinsToCheck,
    // computed
    activeStore,
    // actions
    setActiveStore,
    setActiveChannel,
    toggleSynonymStatus,
    bulkSetSynonymStatus,
    deleteSynonyms,
    saveSynonym,
    duplicateSynonym,
    toggleCollectionStatus,
    saveCollectionConfig,
    createCollection,
    duplicateCollection,
    deleteCollection,
    collectionName,
    collectionChoices,
    collectionUses,
    toggleEngineStatus,
    getEngine,
    createEngine,
    saveEngine,
    duplicateEngine,
    deleteEngine,
    toggleFieldStatus,
    createField,
    saveField,
    duplicateField,
    deleteField,
    deleteRedirect,
    createRedirect,
    saveRedirect,
    duplicateRedirect,
    getPinningRule,
    createPinningRule,
    savePinningRule,
    deletePinningRule,
    getMerchRule,
    createMerchRule,
    saveMerchRule,
    deleteMerchRule,
    toggleMerchRuleActive,
    getSearchPin,
    createSearchPin,
    saveSearchPin,
    deleteSearchPin,
    createSearchRule,
    saveSearchRule,
    deleteSearchRule,
    toggleSearchRuleStatus,
    togglePromoCard,
    createPromoCard,
    savePromoCard,
    saveFilter,
    toggleFilter,
    moveFilterBy,
    createFilter,
    deleteFilter,
    saveColorGroup,
    deleteColorGroup,
    deletePromoCard,
    createContentSource,
    saveContentFields,
    toggleContentSource,
    deleteContentSource,
    createBlacklistTerm,
    deleteBlacklistTerm,
    toggleBlacklistedProduct,
    addBlacklistedProduct,
  }
})

/* ── Helpers for badge labels ─────────────────────────────────── */

export const ENGINE_TYPE_LABELS: Record<EngineType, string> = {
  personalized: 'Personalized',
  popular_products: 'Popular Products',
  newest_products: 'Newest Products',
  visual_recommendations: 'Visual Recommendations',
  frequently_purchased_together: 'Frequently Purchased Together',
  recently_viewed: 'Recently Viewed',
  viewed_together: 'Viewed Together',
  new_trending: 'Trending Products',
}

export const ENGINE_PAGE_LABELS: Record<EnginePage, string> = {
  home: 'Home',
  category: 'Category',
  product: 'Product',
  cart: 'Cart',
  custom: 'Custom',
}

export const ENGINE_PAGE_DESCRIPTIONS: Record<EnginePage, string> = {
  home: 'The front page of your online store.',
  category: 'Category or category listing pages of your store (PLP).',
  product: 'The product page with product details.',
  cart: 'The shopping cart page of your online store.',
  custom: 'Any non-specific page of your online store.',
}

export const ENGINE_PAGE_ICONS: Record<EnginePage, string> = {
  home: 'house',
  category: 'layout-grid',
  product: 'package',
  cart: 'shopping-cart',
  custom: 'file-text',
}

export const SYNONYM_TYPE_LABELS: Record<SynonymType, string> = {
  one_way: 'One way',
  two_way: 'Two way',
}

export const COLLECTION_FILTER_LABELS: Record<CollectionFilterType, string> = {
  manual: 'Manual',
  synced: 'Synced',
}

/* ── Default Merchandising helpers ────────────────────────────── */

/** The id of a collection of the store's own catalogue, as Merchandise Cloud syncs it. */
const catalogueCollectionId = (channelId: string, name: string): string => `synced:${channelId}:${name}`

/** A collection of the store's own catalogue: it is there while the store has it, so it is switched off, not deleted. */
export function isCatalogueCollection(id: string): boolean {
  return id.startsWith('synced:')
}

export const MERCH_SORT_OPTIONS = [
  { title: 'Sort by popularity', value: 'popularity' },
  { title: 'Newest (created)', value: 'newest' },
  { title: 'Oldest (created)', value: 'oldest' },
  { title: 'Title A to Z', value: 'title_asc' },
  { title: 'Title Z to A', value: 'title_desc' },
  { title: 'Price high to low', value: 'price_desc' },
  { title: 'Price low to high', value: 'price_asc' },
] as const

export type MerchSortKey = (typeof MERCH_SORT_OPTIONS)[number]['value']

export function sortMerchProducts(products: MerchProduct[], sort: MerchSortKey): MerchProduct[] {
  const rows = [...products]
  switch (sort) {
    case 'newest': return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    case 'oldest': return rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    case 'title_asc': return rows.sort((a, b) => a.title.localeCompare(b.title))
    case 'title_desc': return rows.sort((a, b) => b.title.localeCompare(a.title))
    case 'price_desc': return rows.sort((a, b) => b.price - a.price)
    case 'price_asc': return rows.sort((a, b) => a.price - b.price)
    default: return rows.sort((a, b) => b.popularity - a.popularity)
  }
}

/** Picker copy + icons for the engine type gallery (copy mirrors the Findify wizard cards). */
export const ENGINE_TYPE_DESCRIPTIONS: Record<EngineType, string> = {
  personalized: 'Show recommended products based on purchase history and behavior.',
  popular_products: 'Inspire customers by showcasing what’s popular in your store.',
  newest_products: 'Show customers what’s fresh, from your latest stocked products.',
  visual_recommendations: 'Visually similar products, matched on imagery.',
  frequently_purchased_together: 'Products often bought in the same order.',
  recently_viewed: 'Remind customers of the products they have recently browsed.',
  viewed_together: 'Products browsed in the same sessions.',
  new_trending: 'Highlights items gaining momentum by analyzing engagement over time.',
}

export const ENGINE_TYPE_ICONS: Record<EngineType, string> = {
  personalized: 'sparkles',
  popular_products: 'trending-up',
  newest_products: 'package-plus',
  visual_recommendations: 'image',
  frequently_purchased_together: 'shopping-basket',
  recently_viewed: 'history',
  viewed_together: 'eye',
  new_trending: 'flame',
}

/** Which recommendation types are offered per page placement (context-dependent types need a product). */
export function engineTypesForPage(page: EnginePage): EngineType[] {
  const base: EngineType[] = ['popular_products', 'recently_viewed', 'newest_products', 'personalized', 'new_trending']
  if (page === 'product') return [...base, 'frequently_purchased_together', 'visual_recommendations', 'viewed_together']
  if (page === 'cart') return [...base, 'frequently_purchased_together']
  return base
}

export const ENGINE_FALLBACK_OPTIONS = ['Popular products', 'Newest products', 'Random products']

/** Type-appropriate mock ordering + include/exclude filters for engine previews. */
export function engineRecommendationPreview(
  engine: Pick<RecommendationEngine, 'type' | 'conditions' | 'maxProducts'>,
  products: MerchProduct[],
): MerchProduct[] {
  let rows = products.filter((p) => passesFilters(p, engine.conditions ?? []))
  switch (engine.type) {
    case 'newest_products':
      rows = [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      break
    case 'recently_viewed':
      rows = [...rows].sort((a, b) => b.id.localeCompare(a.id))
      break
    case 'visual_recommendations':
    case 'viewed_together':
    case 'frequently_purchased_together':
      rows = [...rows].sort((a, b) => a.category.localeCompare(b.category) || b.popularity - a.popularity)
      break
    default:
      // popular, personalized, trending — popularity-driven mock ranking
      rows = [...rows].sort((a, b) => b.popularity - a.popularity)
  }
  return rows.slice(0, engine.maxProducts ?? 10)
}

/** Apply include/exclude filters + promote weights so the rule preview reflects the rule. */
export function applyRuleToProducts(
  rule: Pick<MerchRule, 'conditions' | 'popularityWeight'>,
  products: MerchProduct[],
): MerchProduct[] {
  const rows = products.filter((p) =>
    rule.conditions.every((c) => {
      if (c.action === 'promote') return true
      const matches = c.values.length === 0 || c.values.some((v) => productFieldValues(p, c.field).includes(v))
      return c.action === 'include' ? matches : !matches
    }),
  )
  const score = (p: MerchProduct) => {
    let s = p.popularity * rule.popularityWeight
    for (const c of rule.conditions) {
      if (c.action !== 'promote') continue
      if (c.values.some((v) => productFieldValues(p, c.field).includes(v))) s += (c.weight ?? 0) * 100
    }
    return s
  }
  return rows.sort((a, b) => score(b) - score(a))
}
