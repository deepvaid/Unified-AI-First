// A store's recommendation engines as Merchandising › Recommendation Engines lists them
// (docs/current-app/specs/merchandising-unified.md, "Recommendation Engines"): live's page types
// and recommendation types in live's words, and eight sample engines per store, kept for the visit.
// Fictional names; saving never changes the target app's stores.
import { reactive } from 'vue'
import { ago } from '../../../../../../kit/seed'
import type { WebStore } from '../../../../../../kit/stores'
import { newId, type ConditionField } from '../../../merch'

/** Live's "Select Page Type" cards. `page` is what the list's Page column says for it. */
export const PAGE_TYPES = [
  { key: 'home', title: 'Home Page', description: 'The front page of your online store.', icon: 'house', page: 'Home' },
  { key: 'product', title: 'Product Page', description: 'The product page with product details.', icon: 'package', page: 'Product' },
  { key: 'cart', title: 'Shopping Cart Page', description: 'The shopping cart page of your online store.', icon: 'shopping-cart', page: 'Cart' },
  { key: 'collection', title: 'Collection Page', description: 'The category page of your online store.', icon: 'layout-grid', page: 'Category' },
  { key: 'search', title: 'Search Results', description: 'The search result page (SERP) displays products that match the user’s search query.', icon: 'search', page: 'Custom' },
  { key: 'landing', title: 'Landing Page', description: 'A landing page that is not the front page, product or category.', icon: 'panel-top', page: 'Custom' },
  { key: 'thank-you', title: 'Thank You Page', description: 'The page where shoppers are directed after purchase.', icon: 'party-popper', page: 'Custom' },
  { key: 'not-found', title: '404 Page', description: 'Displayed when a user tries to access a non-existent or unavailable page.', icon: 'file-warning', page: 'Custom' },
  { key: 'custom', title: 'Custom Page', description: 'The non-specific page of your online store.', icon: 'file-text', page: 'Custom' },
] as const
export type PageKey = (typeof PAGE_TYPES)[number]['key']

/** Live's "Select Recommendation Type" cards. `type` is what the list's Type column says for it. */
export const RECOMMENDATION_TYPES = [
  { key: 'popular', title: 'Popular products', description: "Inspire customers by showcasing what's popular in your store.", icon: 'flame', type: 'Popular products', beta: false },
  { key: 'trending', title: 'Trending Products', description: 'This recommendation highlights items gaining momentum in your store by analyzing changes in customer engagement over time.', icon: 'trending-up', type: 'New trending', beta: false },
  { key: 'newest', title: 'Newest products', description: "Show customers what's fresh in your store, by showcasing your latest stocked products.", icon: 'sparkles', type: 'Newest products', beta: false },
  { key: 'recent', title: 'You recently viewed...', description: 'Remind customers of the products they have recently browsed.', icon: 'history', type: 'Recently viewed', beta: false },
  { key: 'personalized', title: 'Personalized recommendations', description: 'Show recommended products based on purchase history and behavior.', icon: 'user-round', type: 'Personalized', beta: false },
  { key: 'together', title: 'Frequently purchased together', description: 'Increase average order value by helping customers discover accessories and products that go well together.', icon: 'shopping-basket', type: 'Frequently purchased together', beta: false },
  { key: 'viewed', title: 'Customers who viewed this also viewed...', description: 'Upsell and cross-sell by showing customers what other people have viewed, when looking at this product.', icon: 'eye', type: 'Viewed together', beta: false },
  { key: 'bought', title: 'Customers who viewed this ultimately bought..', description: 'Help customers make a decision, by showing them what customers ended up buying after looking at this product.', icon: 'shopping-bag', type: 'Ultimately bought together', beta: false },
  { key: 'visual', title: 'Visual Recommendations', description: 'Show customers visually similar products by analyzing visual characteristics.', icon: 'scan-eye', type: 'Visual recommendations', beta: true },
] as const
export type TypeKey = (typeof RECOMMENDATION_TYPES)[number]['key']

/** Live's "Select Fallback Behaviour" choices. */
export const FALLBACK_BEHAVIOURS = [
  { title: 'Fill with Fallback', description: 'If not enough primary products, fill remaining slots with fallback items.' },
  { title: 'Replace with Fallback', description: 'If primary is insufficient, replace it fully with fallback items.' },
] as const
export type FallbackBehaviour = (typeof FALLBACK_BEHAVIOURS)[number]['title']
/** A fallback is an engine of one of these types. */
export const FALLBACK_TYPES: TypeKey[] = ['newest', 'popular']

/** Live's actions for an engine's filter. */
export const FILTER_ACTIONS = ['Include', 'Exclude', 'Bury', 'Boost', 'Pin'] as const
export type FilterAction = (typeof FILTER_ACTIONS)[number]

export interface EngineFilter {
  id: string
  action: FilterAction
  field: ConditionField | ''
  values: string[]
}

export interface Engine {
  /** The Recommendation ID, and the engine's name in its address. */
  id: string
  name: string
  active: boolean
  page: PageKey
  type: TypeKey
  updated: Date
  /** Number of products displayed: the fewest and the most. */
  min: number | null
  max: number | null
  notes: string
  fallbackBehaviour: FallbackBehaviour | null
  /** The engines that stand in for this one, in order. */
  fallbacks: string[]
  filters: EngineFilter[]
}

export const pageOf = (key: PageKey) => PAGE_TYPES.find((page) => page.key === key)!.page
export const typeOf = (key: TypeKey) => RECOMMENDATION_TYPES.find((type) => type.key === key)!.type
export const blankFilter = (): EngineFilter => ({ id: newId('filter'), action: 'Include', field: '', values: [] })
export const newEngineId = () => newId('rec')

const SEED: [name: string, page: PageKey, type: TypeKey, active: boolean][] = [
  ['Popular right now', 'home', 'popular', true],
  ['New arrivals', 'home', 'newest', true],
  ['You may also like', 'product', 'viewed', true],
  ['Complete the set', 'product', 'together', true],
  ['Before you check out', 'cart', 'bought', true],
  ['Trending in this category', 'collection', 'trending', false],
  ['Picked for you', 'landing', 'personalized', true],
  ['Pick up where you left off', 'custom', 'recent', false],
]

const held = new Map<string, { rows: Engine[] }>()

/** The store's engines for the visit. */
export function useStoreEngines(store: WebStore): { rows: Engine[] } {
  const known = held.get(store.key)
  if (known) return known
  const state = reactive({
    rows: SEED.map(([name, page, type, active], i): Engine => ({
      id: `${page}-rec-${i + 1}`,
      name,
      active,
      page,
      type,
      updated: ago(i * 4 + (store.number % 4), i * 53 + 80),
      min: 4,
      max: i % 2 ? 8 : 12,
      notes: i === 2 ? 'Shown under the product description.' : '',
      // The engines that need a shopper's history fall back on what is popular.
      fallbackBehaviour: FALLBACK_TYPES.includes(type) ? null : 'Fill with Fallback',
      fallbacks: FALLBACK_TYPES.includes(type) ? [] : ['home-rec-1'],
      filters: [],
    })),
  })
  held.set(store.key, state)
  return state
}
