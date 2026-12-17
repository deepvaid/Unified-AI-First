// A store's Smart Collections as Merchandising › Collections lists them
// (docs/current-app/specs/merchandising-unified.md, "Collections"): the store's own collections
// (merch.ts) with what the list and the editor add to each, its status, filters type, last update,
// page URL, query, sort, notes and conditions. Kept per store for the visit, as the store's rules
// are; saving never changes the target app's stores. Sample data: live's store has no collections.
import { reactive } from 'vue'
import type { MerchProduct } from '@/stores/useMerchandising'
import { ago } from '../../../../../../kit/seed'
import type { WebStore } from '../../../../../../kit/stores'
import { CONDITION_FIELDS, newId, sortProducts, type ConditionField, type ProductSort, type StoreMerch } from '../../../merch'

/** Live's actions for a collection's condition. */
export const COLLECTION_ACTIONS = ['Include', 'Exclude'] as const
export type CollectionAction = (typeof COLLECTION_ACTIONS)[number]

export interface CollectionCondition {
  id: string
  action: CollectionAction
  field: ConditionField | ''
  values: string[]
}

/** Live's "Sort Products" choices. */
export const COLLECTION_SORTS = ['Popularity', 'Price: Low to high', 'Price: High to low', "What's new"] as const
export type CollectionSort = (typeof COLLECTION_SORTS)[number]
const SORT_OF: Record<CollectionSort, ProductSort> = {
  Popularity: 'popularity',
  'Price: Low to high': 'price_asc',
  'Price: High to low': 'price_desc',
  "What's new": 'newest',
}

export interface SmartCollection {
  id: string
  name: string
  active: boolean
  filtersType: 'Manual' | 'Synced'
  updated: Date
  /** The storefront page the collection is for: "collections/sleep". */
  url: string
  query: string
  sort: CollectionSort
  notes: string
  showFilterGroups: boolean
  conditions: CollectionCondition[]
}

/** What the editor edits: everything the preview is worked out from. */
export type CollectionDraft = Pick<SmartCollection, 'query' | 'sort' | 'conditions'>

export const blankCondition = (): CollectionCondition => ({ id: newId('condition'), action: 'Include', field: '', values: [] })

/** A collection is named after its page: "collections/summer-sale" reads "Summer Sale". */
export const nameOf = (url: string) =>
  (url.split('/').filter(Boolean).pop() ?? '').split(/[-_\s]+/).filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')

const NOTES = ['', 'Check stock before the next campaign.', '', 'Reviewed with the buying team.']
const held = new Map<string, { rows: SmartCollection[] }>()

/** The store's collections for the visit. Each starts as its own products: "Include · Collection · <name>". */
export function useStoreCollections(store: WebStore, merch: StoreMerch): { rows: SmartCollection[] } {
  const known = held.get(store.key)
  if (known) return known
  const state = reactive({
    rows: merch.collections.map((collection, i): SmartCollection => ({
      id: collection.id,
      name: collection.name,
      active: i % 4 !== 3,
      filtersType: i % 3 === 1 ? 'Synced' : 'Manual',
      updated: ago(i * 3 + (store.number % 3), i * 47 + 95),
      url: `collections/${collection.id}`,
      query: '',
      sort: 'Popularity',
      notes: NOTES[i % NOTES.length]!,
      showFilterGroups: i % 2 === 0,
      conditions: [{ id: `condition-${collection.id}`, action: 'Include', field: 'Collection', values: [collection.name] }],
    })),
  })
  held.set(store.key, state)
  return state
}

/** What a product holds in a condition's field. */
export function valuesOf(product: MerchProduct, field: CollectionCondition['field']): string[] {
  if (field === 'Brand') return [product.brand]
  if (field === 'Category') return [product.category]
  return field === 'Collection' ? product.tags : []
}

/** The products a collection holds: what the query finds, as the conditions leave it, in its sort. */
export function collectionProducts(merch: StoreMerch, draft: CollectionDraft): MerchProduct[] {
  const text = draft.query.trim().toLowerCase()
  const ready = draft.conditions.filter((c) => c.field && c.values.length)
  const matches = (p: MerchProduct, c: CollectionCondition) => valuesOf(p, c.field).some((v) => c.values.includes(v))
  const found = merch.products.filter((p) =>
    (!text || [p.title, p.brand, p.category, ...p.tags].some((word) => word.toLowerCase().includes(text)))
    && ready.every((c) => (c.action === 'Include' ? matches(p, c) : !matches(p, c))),
  )
  return sortProducts(found, SORT_OF[draft.sort])
}

/** The preview's filters: each field with the values the listed products hold in it. */
export const filterGroups = (products: MerchProduct[]) =>
  CONDITION_FIELDS.map((field) => ({
    field,
    values: [...new Set(products.flatMap((p) => valuesOf(p, field)))].filter(Boolean).sort((a, b) => a.localeCompare(b)),
  }))
