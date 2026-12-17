// What a store's Merchandising shows (docs/current-app/specs/merchandising-unified.md): its products
// and collections, read once from the target app's demo store (the same stores Sales Channels lists),
// a few pinning and merchandising rules, and the Overview's 30 days. Kept here for the visit: saving
// in the replica never changes the target's stores. Live's own store is empty, so the figures and
// rules are sample data; the revenue is the store's on Dashboard › Commerce, day for day.
import { reactive } from 'vue'
import { useRoute } from 'vue-router'
import { useCommerceStore } from '@/stores/useCommerce'
import type { MerchProduct } from '@/stores/useMerchandising'
import { catalogFor, lowestPrice } from '@/storefront/catalog'
import { commerceDays } from '../../accounts/dashboard/commerceData'
import { cents, dateAgo, dollars } from '../../accounts/dashboard/data'
import { cur } from '../../../paths'
import { isoDate } from '../../../kit/seed'
import { WEB_STORES, storeDomain, webStore, type WebStore } from '../../../kit/stores'

export interface MerchCollection {
  id: string
  name: string
  productIds: string[]
}

export interface PinRule {
  id: string
  collectionId: string
  /** Pinned product ids, in the order they are pinned. */
  pinned: string[]
}

/** Live's condition actions and the strengths of a Promote. */
export const CONDITION_ACTIONS = ['Include', 'Exclude', 'Promote'] as const
export type ConditionAction = (typeof CONDITION_ACTIONS)[number]
export const PROMOTE_LEVELS = ['Bury', 'Lower', 'Higher', 'Boost'] as const
export type PromoteLevel = (typeof PROMOTE_LEVELS)[number]
/** The product fields the sample products carry (live's come from the store's own product data). */
export const CONDITION_FIELDS = ['Brand', 'Category', 'Collection'] as const
export type ConditionField = (typeof CONDITION_FIELDS)[number]

export interface Condition {
  id: string
  action: ConditionAction
  level: PromoteLevel
  field: ConditionField | ''
  values: string[]
}

export interface MerchRule {
  id: string
  name: string
  active: boolean
  collectionIds: string[]
  /** The Popularity Weight slider's stop: 0, 0.5x, 1x, 50x, 100x. */
  weight: number
  conditions: Condition[]
}

/** Search › Default Merchandising: a pinning rule is for a search query (an empty one reads "Empty query"). */
export interface SearchPinRule {
  id: string
  query: string
  pinned: string[]
}

/** Search › Default Merchandising: a merchandising rule applies to search queries, not collections. */
export type SearchMerchRule = Omit<MerchRule, 'collectionIds'> & { queries: string[] }

export interface StoreMerch {
  products: MerchProduct[]
  collections: MerchCollection[]
  pinning: PinRule[]
  rules: MerchRule[]
  searchPinning: SearchPinRule[]
  searchRules: SearchMerchRule[]
}

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
let made = 0
export const newId = (kind: string) => `${kind}-new-${++made}`
export const blankCondition = (): Condition => ({ id: newId('condition'), action: 'Promote', level: 'Higher', field: '', values: [] })

const held = new Map<string, StoreMerch>()

export function useStoreMerch(store: WebStore): StoreMerch {
  const known = held.get(store.key)
  if (known) return known

  const catalogue = catalogFor(useCommerceStore().products, store.channelId, true)
  const products: MerchProduct[] = catalogue.map((product, index, all) => {
    const price = Number.parseFloat(lowestPrice(product)) || 0
    const compareAt = Number.parseFloat(product.compareAtPrice)
    return {
      id: String(product.id),
      channelId: store.channelId,
      title: product.name,
      image: product.imageUrls?.[0] ?? '',
      price,
      priceLabel: cents(price),
      ...(compareAt > price ? { compareAt, compareAtLabel: cents(compareAt) } : {}),
      qty: product.inventory,
      brand: product.vendor,
      color: '',
      size: '',
      category: product.category,
      tags: [...product.collections],
      // The store's own order stands for popularity.
      popularity: all.length - index,
      createdAt: String(product.id).padStart(10, '0'),
    }
  })
  const names = [...new Set(products.flatMap((p) => p.tags))]
  const collections = names.map((name) => ({ id: slug(name), name, productIds: products.filter((p) => p.tags.includes(name)).map((p) => p.id) }))

  const [first, second, third] = collections
  const brand = products[0]?.brand
  const pinning: PinRule[] = [first, second].flatMap((c, i) => (c ? [{ id: `pin-${c.id}`, collectionId: c.id, pinned: c.productIds.slice(0, 3 - i) }] : []))
  const rules: MerchRule[] = []
  if (first && brand) {
    rules.push({ id: 'rule-1', name: `Promote ${brand} in ${first.name}`, active: true, collectionIds: [first.id], weight: 2, conditions: [{ id: 'c-1', action: 'Promote', level: 'Higher', field: 'Brand', values: [brand] }] })
  }
  const side = third ?? second
  const category = products.find((p) => side?.productIds.includes(p.id))?.category
  if (side && category) {
    rules.push({ id: 'rule-2', name: `Only ${category} in ${side.name}`, active: false, collectionIds: [side.id], weight: 2, conditions: [{ id: 'c-2', action: 'Include', level: 'Higher', field: 'Category', values: [category] }] })
  }

  // Search: shoppers type what a collection or a category is called, so those are the sample queries.
  const word = (text: string | undefined) => (text ?? '').toLowerCase()
  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))]
  const searchPinning: SearchPinRule[] = collections.slice(0, 4).map((c, i) => ({
    id: `search-pin-${i + 1}`,
    query: word(c.name),
    pinned: c.productIds.slice(0, 3 - (i % 2)),
  }))
  const searchRules: SearchMerchRule[] = []
  if (brand && categories[0]) {
    searchRules.push({ id: 'search-rule-1', name: `Promote ${brand} for "${word(categories[0])}"`, active: true, queries: [word(categories[0])], weight: 2, conditions: [{ id: 'sc-1', action: 'Promote', level: 'Boost', field: 'Brand', values: [brand] }] })
  }
  if (categories[1]) {
    searchRules.push({ id: 'search-rule-2', name: `Only ${categories[1]} for "${word(categories[1])}"`, active: false, queries: [word(categories[1])], weight: 2, conditions: [{ id: 'sc-2', action: 'Include', level: 'Higher', field: 'Category', values: [categories[1]] }] })
  }

  const merch = reactive<StoreMerch>({ products, collections, pinning, rules, searchPinning, searchRules })
  held.set(store.key, merch)
  return merch
}

export const collectionName = (merch: StoreMerch, id: string) => merch.collections.find((c) => c.id === id)?.name ?? id
export const productsOf = (merch: StoreMerch, collectionId: string): MerchProduct[] => {
  const ids = merch.collections.find((c) => c.id === collectionId)?.productIds ?? []
  return merch.products.filter((p) => ids.includes(p.id))
}

/** Default Merchandising is one page for two things a rule applies to: a collection, or a search query. */
export type RuleScope = 'collections' | 'search'

/** What a search query finds: products whose title, category or brand holds it; every product for an empty query. */
export const productsFor = (merch: StoreMerch, query: string): MerchProduct[] => {
  const text = query.trim().toLowerCase()
  return text ? merch.products.filter((p) => [p.title, p.category, p.brand].some((value) => value.toLowerCase().includes(text))) : merch.products
}

/** What a product holds in a condition's field. */
function valuesOf(product: MerchProduct, field: Condition['field']): string[] {
  if (field === 'Brand') return [product.brand]
  if (field === 'Category') return [product.category]
  return field === 'Collection' ? product.tags : []
}

/** The values a condition can name for a field: what the store's products hold in it. */
export const fieldValues = (merch: StoreMerch, field: Condition['field']): string[] =>
  [...new Set(merch.products.flatMap((p) => valuesOf(p, field)))].filter(Boolean).sort((a, b) => a.localeCompare(b))

const LIFT: Record<PromoteLevel, number> = { Bury: -2, Lower: -1, Higher: 1, Boost: 2 }

/** Products as a rule leaves them: Include and Exclude decide which, Promote the order. */
export function rankProducts(products: MerchProduct[], conditions: Condition[]): MerchProduct[] {
  const ready = conditions.filter((c) => c.field && c.values.length)
  const matches = (p: MerchProduct, c: Condition) => valuesOf(p, c.field).some((v) => c.values.includes(v))
  const lift = (p: MerchProduct) => ready.filter((c) => c.action === 'Promote' && matches(p, c)).reduce((sum, c) => sum + LIFT[c.level], 0)
  return products
    .filter((p) => ready.every((c) => (c.action === 'Include' ? matches(p, c) : c.action === 'Exclude' ? !matches(p, c) : true)))
    .sort((a, b) => lift(b) - lift(a) || b.popularity - a.popularity)
}

/** A collection's products as a rule leaves them. */
export const previewProducts = (merch: StoreMerch, collectionId: string, conditions: Condition[]): MerchProduct[] =>
  rankProducts(productsOf(merch, collectionId), conditions)

/** Live's sort choices for a list of products. */
export const PRODUCT_SORTS = [
  { value: 'popularity', title: 'Sort by Popularity' },
  { value: 'newest', title: 'Newest (Created)' },
  { value: 'oldest', title: 'Oldest (Created)' },
  { value: 'title_asc', title: 'Title from A to Z' },
  { value: 'title_desc', title: 'Title from Z to A' },
  { value: 'price_desc', title: 'Price High to Low' },
  { value: 'price_asc', title: 'Price Low to High' },
] as const
export type ProductSort = (typeof PRODUCT_SORTS)[number]['value']

export function sortProducts(products: MerchProduct[], sort: ProductSort): MerchProduct[] {
  const rows = [...products]
  if (sort === 'newest') return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  if (sort === 'oldest') return rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  if (sort === 'title_asc') return rows.sort((a, b) => a.title.localeCompare(b.title))
  if (sort === 'title_desc') return rows.sort((a, b) => b.title.localeCompare(a.title))
  if (sort === 'price_desc') return rows.sort((a, b) => b.price - a.price)
  if (sort === 'price_asc') return rows.sort((a, b) => a.price - b.price)
  return rows.sort((a, b) => b.popularity - a.popularity)
}

// ─── The store selection (the Figma's list) ────────────────────────

export const host = (store: WebStore) => storeDomain(store).replace(/^https?:\/\//, '')

/** The store as the selection lists it. Every web store here is connected and in sync. */
export const storeRow = (store: WebStore) => ({
  number: store.number,
  name: store.title,
  platform: 'Maropost Web Store',
  domain: host(store),
  merchandise: 'Connected',
  health: 'Healthy',
  lastActivity: isoDate(dateAgo(store.number % 3)),
})

// ─── Overview ──────────────────────────────────────────────────────

const DAYS = 30
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const monDY = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
const count = (n: number) => Math.round(n).toLocaleString('en-US')
/** A steady number between 0 and 1 for a day of a store. */
const wave = (i: number, k: number) => 0.5 + 0.5 * Math.sin(i * 12.9898 + k * 78.233)
const SOURCES: [name: string, base: number, spread: number][] = [
  ['Search', 0.13, 0.05],
  ['Autocomplete', 0.05, 0.03],
  ['Recommendations', 0.06, 0.04],
  ['Smart Collections', 0.09, 0.05],
]

/** The Overview's figures: the last 30 days, oldest first. */
export function overviewOf(store: WebStore) {
  const days = [...commerceDays(store.key).slice(0, DAYS)].reverse()
  const labels = days.map((d) => { const date = dateAgo(d.daysAgo); return `${MONTHS[date.getMonth()]} ${date.getDate()}` })
  const revenue = days.map((d) => Math.round((d.gross - d.discounts - d.refunds) * 100) / 100)
  const orders = days.map((d) => d.completed + d.inTransit + d.pending + d.canceled)
  // A visit in thirty or so ends in an order; four visits in five are a browser's first that day.
  const rate = 0.024 + 0.008 * wave(store.number, 1)
  const visits = orders.map((n, i) => Math.round((n / rate) * (0.9 + 0.2 * wave(i, store.number))))
  const visitors = visits.map((n, i) => Math.round(n * (0.76 + 0.06 * wave(i, store.number + 7))))
  const sum = (list: number[]) => list.reduce((total, n) => total + n, 0)
  const series = (name: string, unit: 'count' | 'currency', data: number[]) => ({ kind: 'series' as const, unit, labels, series: [{ name, data }] })

  const total = sum(revenue)
  const sources = SOURCES.map(([name, base, spread], i) => ({ name, share: base + spread * wave(store.number, i + 3) }))
  const cloudShare = sum(sources.map((s) => s.share))
  const cloud = total * cloudShare
  const pct = (share: number) => `${Math.round(share * 100)}%`
  const rows = [{ name: 'Non-Merchandising Cloud', share: 1 - cloudShare }, ...sources].map((s) => ({ label: s.name, value: Math.round(total * s.share), formattedValue: `${pct(s.share)} · ${dollars(total * s.share)}` }))

  const allOrders = sum(orders)
  const units = Math.round(allOrders * 1.8)
  const part = (share: number, whole: number) => Math.round(whole * Math.min(1, share))
  return {
    range: `${monDY(dateAgo(DAYS - 1))} - ${monDY(dateAgo(0))}`,
    visits: { total: count(sum(visits)), chart: series('Visits', 'count', visits) },
    visitors: { total: count(sum(visitors)), chart: series('Unique Visitors', 'count', visitors) },
    revenue: { total: cents(total), chart: series('Revenue', 'currency', revenue) },
    distribution: {
      kind: 'donut' as const,
      variant: 'ring' as const,
      segments: rows,
      centerValue: pct(cloudShare),
      centerCaption: 'Merchandising Cloud',
    },
    total: cents(total),
    cloud: cents(cloud),
    impact: [
      { key: 'revenue', name: 'Revenue', share: cloudShare, text: `${cents(cloud)} / ${cents(total)}`, hint: 'Shows the share of your total store revenue from products shoppers found through Merchandising Cloud.' },
      { key: 'orders', name: 'Orders', share: cloudShare + 0.04, text: `${count(part(cloudShare + 0.04, allOrders))} / ${count(allOrders)}`, hint: 'Shows the share of your total orders that included at least one product shoppers found through Merchandising Cloud.' },
      { key: 'units', name: 'Products Sold', share: cloudShare + 0.02, text: `${count(part(cloudShare + 0.02, units))} / ${count(units)}`, hint: 'Shows the share of all units sold that shoppers found through Merchandising Cloud. Each unit counts, even when several are the same product.' },
    ],
  }
}

// ─── A page of a store's Merchandising ─────────────────────────────

/**
 * What every page beside the Merchandising rail starts from: the store its address names, what that
 * store holds, its addresses and its trail. The shell (shell/MerchShell.vue) draws a page only for a
 * store that exists and starts it afresh for another store, so nothing here waits.
 */
export function useMerchPage() {
  const route = useRoute()
  const store = webStore(route.params.storeId) ?? WEB_STORES[0]!
  const stores = cur(`/merchandise/${String(route.params.accountId)}/stores`)
  const at = (path: string) => `${stores}/${store.number}/${path}`
  /** Live's trail: "Merchandising › Smart Collections › Default Merchandising". A level with an address is a link. */
  const trail = (...levels: (string | [title: string, to: string])[]) => [
    { title: 'Merchandising', to: stores },
    ...levels.map((level) => (typeof level === 'string' ? { title: level } : { title: level[0], to: level[1] })),
  ]
  return {
    route, store, merch: useStoreMerch(store), stores, at, trail,
    rulesAt: at('smart-collections/default-merchandising'),
    searchRulesAt: at('search/default-merchandising'),
  }
}
