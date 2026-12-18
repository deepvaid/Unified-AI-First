// Merchandising › Search › Search preview: where each product ranks for a query, and why.
//
// Two kinds of store. A store with its own catalogue has a storefront search (src/storefront/search.ts):
// the preview keeps that search's order and explains it (`explainStorefront`), and its search score is
// the storefront's own relevance. Every other sales channel has no search engine here, so
// `rankProducts` stands in for one, the same way on every load: a search score from the fields the
// query is found in, a popularity score from the product's place in the store, clicks and purchases
// that follow from both, and the store's own search rules (a pin for the query puts its products
// first, a merchandising rule for it keeps, drops or lifts products, an enabled synonym widens the
// query, a blacklisted product is never listed). Clicks and purchases are sample figures in both.
// Words are read the way the storefront reads them ("locks" is "lock", "something for sleep" is
// "sleep"). Pure: no Vue.
import { meaningWords, relevance, synonymsFor, wordsOf } from '../storefront/search.ts'
import type { SearchRules } from '../storefront/search.ts'

export type Strength = 'Strong' | 'Medium' | 'Low'

/** The parts of a product a search and its rules read. Merchandising's `MerchProduct` satisfies it. */
export interface PreviewProduct {
  id: string
  title: string
  brand: string
  category: string
  tags: string[]
  popularity: number
  color?: string
  size?: string
  compareAt?: number
  /** What the storefront's search also reads of a product of the store's own catalogue. */
  subtitle?: string
  description?: string
}

/** A condition of a search merchandising rule, as Merchandising keeps it (`MerchCondition`). */
export interface PreviewCondition {
  id: string
  action: 'include' | 'exclude' | 'promote' | 'pin'
  /** -99 (bury) to 90 (boost), on a Promote condition. */
  weight?: number
  field: string
  values: string[]
}

/** A search merchandising rule (Search › Default merchandising), as Merchandising keeps it (`SearchRule`). */
export interface PreviewRule {
  id: string
  name: string
  terms: string[]
  conditions: PreviewCondition[]
  status: 'active' | 'inactive'
}

export interface FieldMatch {
  field: string
  matched: boolean
  weight: Strength
}

/** A rule's Promote or Pin condition that holds for the product. */
export interface AppliedRule {
  id: string
  name: string
  /** "Promote (+70)", "Promote (-40)" or "Pin". */
  type: string
  /** What the condition names: "Category: Helmets". */
  by: string
  /** What it adds to the final score. */
  lift: number
}

export interface RankedProduct<P extends PreviewProduct = PreviewProduct> {
  product: P
  rank: number
  /** Its position, when a pin for the query placed it. */
  pinnedTo?: number
  fields: FieldMatch[]
  /** The words the query was read as, when only a synonym of it found the product. */
  synonym?: string
  rules: AppliedRule[]
  clicks: number
  purchases: number
  searchScore: number
  popularityScore: number
  queryPopularityScore: number
  /** The total the list is ordered by. None on a store whose order is its storefront search's. */
  finalScore?: number
}

/** What a sales channel's search is set up with. */
export interface SearchSetup<P extends PreviewProduct = PreviewProduct> {
  products: P[]
  /** Synonyms, redirects, pins and blacklisted products, as the storefront's search reads them. */
  rules: SearchRules
  /** Search › Default merchandising › Merchandising rules. */
  merchRules: PreviewRule[]
}

/** What a store's own storefront search found for the query, in its order (`searchStore`). */
export interface StorefrontOrder {
  ids: string[]
  pinnedIds: string[]
  /** The words a synonym added to the query. */
  alsoSearched: string[]
}

interface Field {
  name: string
  weight: Strength
  /** What a match in it adds to the stand-in search score, and to the share of clicks a query brings. */
  points: number
  text: (product: PreviewProduct) => string
}

/** The fields the stand-in search reads, and the weight each is given. */
const FIELDS: Field[] = [
  { name: 'Title', weight: 'Strong', points: 50, text: (p) => p.title },
  { name: 'Category', weight: 'Medium', points: 20, text: (p) => p.category },
  { name: 'Tags', weight: 'Medium', points: 20, text: (p) => p.tags.join(' ') },
  { name: 'Brand', weight: 'Low', points: 10, text: (p) => p.brand },
]

/** The fields the storefront's search reads (`fit` in src/storefront/search.ts): the name counts most, the description least. */
const STOREFRONT_FIELDS: Field[] = [
  { name: 'Title', weight: 'Strong', points: 50, text: (p) => p.title },
  { name: 'Collections', weight: 'Medium', points: 25, text: (p) => p.tags.join(' ') },
  { name: 'Subtitle', weight: 'Medium', points: 15, text: (p) => p.subtitle ?? '' },
  { name: 'Description', weight: 'Low', points: 10, text: (p) => p.description ?? '' },
]

/** What a Pin condition adds to the final score: more than any Promote weight. */
const PIN_LIFT = 100

const clean = (text: string): string => text.trim().toLowerCase().replace(/\s+/g, ' ')
const round1 = (n: number): number => Math.round(n * 10) / 10

/** A steady number between 0 and 1 for a text. */
function steady(text: string): number {
  let hash = 7
  for (const letter of text) hash = (hash * 31 + letter.charCodeAt(0)) % 9973
  return hash / 9973
}

/** Any of the words begins a word of the text. */
const holdsAny = (text: string, words: string[]): boolean => {
  const read = wordsOf(text)
  return words.some((word) => read.some((candidate) => candidate.startsWith(word)))
}
/** Every one of the words begins a word of the text. */
const holdsAll = (text: string, words: string[]): boolean => {
  const read = wordsOf(text)
  return words.length > 0 && words.every((word) => read.some((candidate) => candidate.startsWith(word)))
}

const readFields = (fields: Field[], product: PreviewProduct, words: string[]): FieldMatch[] =>
  fields.map((f) => ({ field: f.name, weight: f.weight, matched: holdsAny(f.text(product), words) }))

const pointsOf = (fields: Field[], matches: FieldMatch[]): number =>
  fields.reduce((sum, f, i) => sum + (matches[i]!.matched ? f.points : 0), 0)

/** The values of a product a rule's condition is compared with. */
function fieldValues(product: PreviewProduct, field: string): string[] {
  switch (field) {
    case 'Brand': return [product.brand]
    case 'Category': return [product.category]
    case 'Tags': return product.tags
    case 'Color': return product.color ? [product.color] : []
    case 'Size': return product.size ? [product.size] : []
    case 'Discounted': return [product.compareAt ? 'Yes' : 'No']
    default: return []
  }
}
const meets = (product: PreviewProduct, condition: PreviewCondition): boolean =>
  fieldValues(product, condition.field).some((value) => condition.values.includes(value))

const liftOf = (condition: PreviewCondition): number => (condition.action === 'pin' ? PIN_LIFT : condition.weight ?? 0)
const typeOf = (condition: PreviewCondition): string => {
  if (condition.action === 'pin') return 'Pin'
  const weight = condition.weight ?? 0
  return `Promote (${weight > 0 ? '+' : ''}${weight})`
}

/**
 * The sample figures every row carries. A product's popularity is its place in the store; a query
 * brings a part of its clicks, more of them the better it matches (`points`, out of 100).
 */
function figures(product: PreviewProduct, top: number, searched: boolean, points: number) {
  const popularityScore = Math.round((product.popularity / top) * 100)
  const share = searched ? 0.2 + 0.6 * (points / 100) : 1
  const clicks = Math.round(popularityScore * (4 + 6 * steady(product.id)) * share)
  const purchases = Math.round(clicks * (0.04 + 0.08 * steady(`${product.id}/purchases`)))
  return { popularityScore, clicks, purchases, queryPopularityScore: round1((clicks + purchases * 5) / 10) }
}

export const strengthOf = (score: number): Strength => (score >= 50 ? 'Strong' : score >= 20 ? 'Medium' : 'Low')

/**
 * A sales channel's products for a query, best first, where no storefront search decides the order.
 * With no query every product is listed, by popularity.
 */
export function rankProducts<P extends PreviewProduct>(setup: SearchSetup<P>, typed: string): RankedProduct<P>[] {
  const query = clean(typed)
  const phrase = query ? meaningWords(query) : []
  const meant = phrase.join(' ')
  // A pin and a rule are for what the query means: "something for sleep" gets those of "sleep".
  const sameSearch = (term: string): boolean => meaningWords(term).join(' ') === meant

  const products = setup.products.filter((p) => !setup.rules.hiddenProductIds.includes(p.id))
  const top = Math.max(1, ...products.map((p) => p.popularity))
  const pins = (setup.rules.pins.find((pin) => sameSearch(pin.query))?.pinnedProductIds ?? []).filter((id) => products.some((p) => p.id === id))
  const alsoSearched = synonymsFor(query, setup.rules.synonyms)
  const conditions = setup.merchRules
    .filter((rule) => rule.status === 'active' && rule.terms.some(sameSearch))
    .flatMap((rule) => rule.conditions.filter((c) => c.field && c.values.length).map((condition) => ({ rule, condition })))

  const scored = products.flatMap((product) => {
    const everywhere = FIELDS.map((f) => f.text(product)).join(' ')
    let fields = readFields(FIELDS, product, phrase)
    let found = !query || holdsAll(everywhere, phrase)
    let synonym: string | undefined
    if (!found) {
      synonym = alsoSearched.find((term) => holdsAll(everywhere, wordsOf(term)))
      if (synonym) {
        fields = readFields(FIELDS, product, wordsOf(synonym))
        found = true
      }
    }
    const pinnedAt = pins.indexOf(product.id)
    const kept = conditions.every(({ condition }) => (condition.action === 'include' ? meets(product, condition) : condition.action === 'exclude' ? !meets(product, condition) : true))
    // A pinned product is placed whatever the query finds or a rule drops.
    if (pinnedAt < 0 && !(found && kept)) return []

    const rules: AppliedRule[] = conditions
      .filter(({ condition }) => (condition.action === 'promote' || condition.action === 'pin') && meets(product, condition))
      .map(({ rule, condition }) => ({ id: condition.id, name: rule.name, type: typeOf(condition), by: `${condition.field}: ${condition.values.join(', ')}`, lift: liftOf(condition) }))

    const points = pointsOf(FIELDS, fields)
    // What the shopper typed outweighs what a synonym added.
    const searchScore = Math.round(points * (synonym ? 0.6 : 1))
    const sample = figures(product, top, !!query, points)
    const finalScore = round1(searchScore + sample.popularityScore + sample.queryPopularityScore + rules.reduce((sum, rule) => sum + rule.lift, 0))
    return [{ product, pinnedAt, fields, synonym, rules, searchScore, ...sample, finalScore }]
  })

  const order = (row: (typeof scored)[number]): number => (row.pinnedAt < 0 ? pins.length : row.pinnedAt)
  return scored
    .sort((a, b) => order(a) - order(b) || b.finalScore - a.finalScore || b.product.popularity - a.product.popularity)
    .map(({ pinnedAt, ...row }, index) => ({ ...row, rank: index + 1, ...(pinnedAt < 0 ? {} : { pinnedTo: index + 1 }) }))
}

/**
 * The products a store's own storefront search found, in the order it found them, each with why it
 * is there: the fields the storefront read the query in, the storefront's relevance as its search
 * score, and its popularity (the store's own order, which settles a tie). There is no final score:
 * the storefront orders by the search score, then by the store's order. `products` are all the
 * store's products.
 */
export function explainStorefront<P extends PreviewProduct>(products: P[], typed: string, found: StorefrontOrder): RankedProduct<P>[] {
  const query = clean(typed)
  const phrase = query ? meaningWords(query) : []
  const top = Math.max(1, ...products.map((p) => p.popularity))

  return found.ids.flatMap((id) => products.find((p) => p.id === id) ?? []).map((product, index) => {
    const searchable = { id: Number(product.id), name: product.title, price: '', collections: product.tags, detail: { subtitle: product.subtitle, description: product.description } }
    let fields = readFields(STOREFRONT_FIELDS, product, phrase)
    let synonym: string | undefined
    if (query && relevance(query, [], searchable) === 0) {
      synonym = found.alsoSearched.find((term) => relevance('', [term], searchable) > 0)
      if (synonym) fields = readFields(STOREFRONT_FIELDS, product, wordsOf(synonym))
    }
    return {
      product,
      rank: index + 1,
      ...(found.pinnedIds.includes(product.id) ? { pinnedTo: index + 1 } : {}),
      fields,
      synonym,
      rules: [],
      searchScore: round1(relevance(query, found.alsoSearched, searchable)),
      ...figures(product, top, !!query, pointsOf(STOREFRONT_FIELDS, fields)),
    }
  })
}

/** Why a product is where it is. */
export function reasonFor(row: RankedProduct): string {
  if (row.pinnedTo) return 'because it has been manually pinned by a pinning rule. Pinned products are given priority placement for this query.'
  if (row.rules.reduce((sum, rule) => sum + rule.lift, 0) > 0) {
    return `because it has a ${strengthOf(row.searchScore).toLowerCase()} query match and ${strengthOf(row.popularityScore).toLowerCase()} popularity, and is actively boosted by merchandising rules.`
  }
  return 'because of its query match and popularity.'
}
