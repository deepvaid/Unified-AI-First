// How Search Preview ranks a store's products for a query
// (docs/current-app/specs/merchandising-unified.md › Search Preview). Live's ranking is the search
// engine's; this stands in for it, the same way on every load: a search score from the fields the
// query is found in, a popularity score from the product's place in the store, clicks and purchases
// that follow from both, and what the store's own search rules do (Search › Default Merchandising:
// a pinning rule for the query puts its products first, a merchandising rule for it keeps, drops or
// lifts products). Pure: no Vue.
import type { MerchProduct } from '@/stores/useMerchandising'
import type { Condition, PromoteLevel, SearchMerchRule, SearchPinRule } from '../../../merch'

export type Strength = 'Strong' | 'Medium' | 'Low'

/** The fields a search reads, the weight each is given and what a match in it adds to the search score. */
const FIELDS: { name: string; weight: Strength; points: number; text: (product: MerchProduct) => string }[] = [
  { name: 'Title', weight: 'Strong', points: 50, text: (p) => p.title },
  { name: 'Category', weight: 'Medium', points: 20, text: (p) => p.category },
  { name: 'Tags', weight: 'Medium', points: 20, text: (p) => p.tags.join(' ') },
  { name: 'Brand', weight: 'Low', points: 10, text: (p) => p.brand },
]

/** What a Promote condition adds to the final score. */
const LIFT: Record<PromoteLevel, number> = { Bury: -50, Lower: -25, Higher: 25, Boost: 50 }

export interface FieldMatch {
  field: string
  matched: boolean
  weight: Strength
}

/** A merchandising rule's Promote condition that holds for the product. */
export interface AppliedRule {
  id: string
  name: string
  level: PromoteLevel
  /** What the condition names: "Brand: Northfold". */
  by: string
  lift: number
}

export interface RankedProduct {
  product: MerchProduct
  rank: number
  /** Its position in the query's pinning rule, when it has one. */
  pinnedTo?: number
  fields: FieldMatch[]
  /** The word the query was read as, when only a synonym of it found the product. */
  synonym?: string
  rules: AppliedRule[]
  clicks: number
  purchases: number
  searchScore: number
  popularityScore: number
  queryPopularityScore: number
  finalScore: number
}

/** What a store's search is set up with: the first three are a store's own (merch.ts). */
export interface SearchSetup {
  products: MerchProduct[]
  searchPinning: SearchPinRule[]
  searchRules: SearchMerchRule[]
}

const lower = (text: string) => text.trim().toLowerCase()
const round1 = (n: number) => Math.round(n * 10) / 10
/** A steady number between 0 and 1 for a text. */
function steady(text: string): number {
  let hash = 7
  for (const letter of text) hash = (hash * 31 + letter.charCodeAt(0)) % 9973
  return hash / 9973
}
/** Every word of the term is somewhere in the text. */
const holds = (text: string, term: string) => !!term && term.split(/\s+/).every((word) => text.toLowerCase().includes(word))
const meets = (product: MerchProduct, condition: Condition) => {
  const values = condition.field === 'Brand' ? [product.brand] : condition.field === 'Category' ? [product.category] : condition.field === 'Collection' ? product.tags : []
  return values.some((value) => condition.values.includes(value))
}

export const strengthOf = (score: number): Strength => (score >= 50 ? 'Strong' : score >= 20 ? 'Medium' : 'Low')

/**
 * The store's products for a query, best first. `synonyms` are the words the query is also read as
 * (Search › Synonyms). With no query every product is listed, by popularity.
 */
export function rankProducts(setup: SearchSetup, typed: string, synonyms: string[] = []): RankedProduct[] {
  const query = lower(typed)
  const top = Math.max(1, ...setup.products.map((p) => p.popularity))
  const pins = setup.searchPinning.find((rule) => lower(rule.query) === query)?.pinned ?? []
  const rules = setup.searchRules.filter((rule) => rule.active && rule.queries.some((q) => lower(q) === query))
  const conditions = rules.flatMap((rule) => rule.conditions.filter((c) => c.field && c.values.length).map((condition) => ({ rule, condition })))

  const scored = setup.products.flatMap((product) => {
    const read = (term: string): FieldMatch[] => FIELDS.map((f) => ({ field: f.name, weight: f.weight, matched: holds(f.text(product), term) }))
    let fields = read(query)
    let synonym: string | undefined
    if (query && !fields.some((f) => f.matched)) {
      synonym = synonyms.find((word) => read(lower(word)).some((f) => f.matched))
      if (synonym) fields = read(lower(synonym))
    }
    const pinnedAt = pins.indexOf(product.id)
    const found = !query || fields.some((f) => f.matched)
    const kept = conditions.every(({ condition }) => (condition.action === 'Include' ? meets(product, condition) : condition.action === 'Exclude' ? !meets(product, condition) : true))
    // A pinned product is placed whatever the query finds or a rule drops.
    if (pinnedAt < 0 && !(found && kept)) return []

    const applied: AppliedRule[] = conditions
      .filter(({ condition }) => condition.action === 'Promote' && meets(product, condition))
      .map(({ rule, condition }) => ({ id: condition.id, name: rule.name, level: condition.level, by: `${condition.field}: ${condition.values.join(', ')}`, lift: LIFT[condition.level] }))

    const searchScore = FIELDS.reduce((sum, f, i) => sum + (fields[i]!.matched ? f.points : 0), 0)
    const popularityScore = Math.round((product.popularity / top) * 100)
    // A query brings a part of a product's clicks: more of them the better it matches.
    const share = query ? 0.2 + 0.6 * (searchScore / 100) : 1
    const clicks = Math.round(popularityScore * (4 + 6 * steady(product.id)) * share)
    const purchases = Math.round(clicks * (0.04 + 0.08 * steady(`${product.id}/purchases`)))
    const queryPopularityScore = round1((clicks + purchases * 5) / 10)
    const finalScore = round1(searchScore + popularityScore + queryPopularityScore + applied.reduce((sum, rule) => sum + rule.lift, 0))
    return [{ product, pinnedAt, fields, synonym, rules: applied, clicks, purchases, searchScore, popularityScore, queryPopularityScore, finalScore }]
  })

  const order = (row: (typeof scored)[number]) => (row.pinnedAt < 0 ? pins.length : row.pinnedAt)
  return scored
    .sort((a, b) => order(a) - order(b) || b.finalScore - a.finalScore || b.product.popularity - a.product.popularity)
    .map(({ pinnedAt, ...row }, index) => ({ ...row, rank: index + 1, ...(pinnedAt < 0 ? {} : { pinnedTo: index + 1 }) }))
}

/** Why a product is where it is, in live's words. */
export function reasonFor(row: RankedProduct): string {
  if (row.pinnedTo) return 'because it has been manually pinned by a pinning rule. Pinned products are given priority placement for this query.'
  if (row.rules.reduce((sum, rule) => sum + rule.lift, 0) > 0) {
    return `because it has a ${strengthOf(row.searchScore).toLowerCase()} query match and ${strengthOf(row.popularityScore).toLowerCase()} popularity, and is actively boosted by merchandising rules.`
  }
  return 'because of its query match and popularity'
}
