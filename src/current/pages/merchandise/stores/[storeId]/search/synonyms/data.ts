// A store's search synonyms (docs/current-app/specs/merchandising-unified.md › Synonyms). Live's
// store has none, so each store starts with a dozen sample rows made from its own product words:
// what shoppers also call its categories and collections, and a mistyped brand. Kept for the visit,
// as the store's rules are (merch.ts): saving here changes nothing outside the replica.
import { reactive } from 'vue'
import type { StoreMerch } from '../../../merch'

export const SYNONYM_TYPES = ['Two way', 'One way'] as const
export type SynonymType = (typeof SYNONYM_TYPES)[number]

export interface Synonym {
  id: string
  enabled: boolean
  type: SynonymType
  /** Two way: words that mean the same. One way: the words that lead to `leadsTo`. */
  queries: string[]
  /** One way only: what the queries are read as. */
  leadsTo: string[]
}

/** What shoppers also call the categories and collections of the demo stores. */
const ALSO_CALLED: Record<string, string[]> = {
  // Supplements
  'beauty & health': ['supplements', 'vitamins', 'wellness'],
  sleep: ['insomnia', 'melatonin', 'night'],
  sport: ['workout', 'training', 'gym'],
  longevity: ['healthy aging', 'anti-aging'],
  hydrate: ['hydration', 'electrolytes'],
  immunity: ['immune support', 'cold and flu'],
  energy: ['fatigue', 'tiredness'],
  'gut health': ['digestion', 'probiotics'],
  'daily wellness': ['multivitamin', 'everyday'],
  capsules: ['pills', 'tablets'],
  powders: ['powder', 'drink mix'],
  gummies: ['gummy', 'chews'],
  subscription: ['subscribe', 'auto ship', 'refill'],
  'subscribe and save': ['subscription', 'auto ship'],
  bundles: ['kits', 'sets'],
  // Clothing and outdoor
  apparel: ['clothing', 'clothes', 'fashion'],
  outerwear: ['jackets', 'coats'],
  knitwear: ['sweaters', 'jumpers', 'cardigans'],
  jackets: ['coats', 'shells', 'parka'],
  pants: ['trousers', 'leggings'],
  'packs & accessories': ['backpacks', 'gear'],
  'fleece & layers': ['midlayers', 'thermals'],
  footwear: ['shoes', 'boots'],
  women: ['womens', 'ladies'],
  men: ['mens', 'guys'],
  // Auto parts
  automotive: ['car parts', 'auto parts', 'spares'],
  brakes: ['brake pads', 'rotors', 'discs'],
  filters: ['air filter', 'oil filter'],
  'oil & fluids': ['motor oil', 'coolant'],
  batteries: ['car battery', 'starter battery'],
  wipers: ['wiper blades', 'windshield wipers'],
  ignition: ['spark plugs', 'coils'],
  lighting: ['bulbs', 'headlights', 'lamps'],
  // Home
  'home & living': ['furniture', 'homeware', 'interiors'],
  'living room': ['lounge', 'family room'],
  'lighting & decor': ['lamps', 'home accents'],
  bedroom: ['sleeping', 'nightstand'],
  dining: ['dining room', 'kitchen'],
  office: ['study', 'workspace'],
  outdoor: ['garden', 'patio'],
  // Candy
  confectionery: ['candy', 'sweets'],
  'pick and mix': ['bulk candy', 'loose candy'],
  bags: ['bagged candy', 'pouches'],
  licorice: ['liquorice', 'lakrits'],
  foam: ['marshmallow', 'foam candy'],
  sour: ['tangy', 'sour candy'],
  chocolate: ['cocoa', 'choc'],
  'sugar-free': ['no sugar', 'sugarless'],
  vegan: ['plant-based', 'no animal products'],
  'gelatin-free': ['no gelatin', 'gelatine free'],
  'palm-oil-free': ['no palm oil', 'palm free'],
  // Any store
  accessories: ['extras', 'add-ons'],
  sale: ['discount', 'clearance', 'outlet'],
  deals: ['offers', 'discount'],
  'best sellers': ['popular', 'top rated'],
  bestsellers: ['popular', 'top rated'],
  'new in': ['latest', 'just in'],
  'new arrivals': ['latest', 'just in'],
}

const lower = (text: string) => text.trim().toLowerCase()
/** A name as a hurried shopper types it: its two middle letters the wrong way round. */
function mistyped(name: string): string {
  const at = Math.floor(name.length / 2) - 1
  return name.slice(0, at) + name.charAt(at + 1) + name.charAt(at) + name.slice(at + 2)
}

type Draft = Pick<Synonym, 'type' | 'queries' | 'leadsTo'>

function sampleSynonyms(merch: StoreMerch): Synonym[] {
  const unique = (words: string[]) => [...new Set(words.filter(Boolean).map(lower))]
  const words = unique([...merch.products.map((p) => p.category), ...merch.products.flatMap((p) => p.tags)])
  // A word gives a pair that means the same, then the rest of what shoppers call it leading to it.
  const called = words.flatMap((word): Draft[] => {
    const [first, ...rest] = ALSO_CALLED[word] ?? []
    if (!first) return []
    return [{ type: 'Two way', queries: [word, first], leadsTo: [] }, ...(rest.length ? [{ type: 'One way' as const, queries: rest, leadsTo: [word] }] : [])]
  })
  const brands = unique(merch.products.map((p) => p.brand)).filter((brand) => brand.length > 3).slice(0, 2)
  const typos: Draft[] = brands.map((brand) => ({ type: 'One way', queries: [mistyped(brand)], leadsTo: [brand] }))
  return [...called.slice(0, 12 - typos.length), ...typos].map((row, i) => ({ id: `synonym-${i + 1}`, enabled: i % 5 !== 3, ...row }))
}

const held = new Map<string, { rows: Synonym[] }>()

/** The store's synonyms, for the visit. */
export function useStoreSynonyms(storeKey: string, merch: StoreMerch): { rows: Synonym[] } {
  const known = held.get(storeKey)
  if (known) return known
  const synonyms = reactive({ rows: sampleSynonyms(merch) })
  held.set(storeKey, synonyms)
  return synonyms
}

let made = 0
export const newSynonymId = () => `synonym-new-${++made}`

/** What is wrong with a synonym as typed, in live's words; nothing when it can be saved. */
export function synonymErrors(draft: { type: string | null; queries: string[]; leadsTo: string[] }) {
  return {
    type: draft.type ? '' : 'Type is required!',
    queries: draft.type === 'Two way' ? (draft.queries.length < 2 ? 'At least 2 queries are required!' : '') : draft.queries.length < 1 ? 'At least 1 query word is required' : '',
    leadsTo: draft.type === 'One way' && draft.leadsTo.length < 1 ? 'At least 1 lead word is required!' : '',
  }
}

/** The words a search for the query is also read as: what an enabled synonym holding it says. */
export function synonymsOf(rows: Synonym[], typed: string): string[] {
  const query = lower(typed)
  if (!query) return []
  return rows
    .filter((row) => row.enabled && row.queries.some((word) => lower(word) === query))
    .flatMap((row) => (row.type === 'One way' ? row.leadsTo : row.queries.filter((word) => lower(word) !== query)))
    .map(lower)
}
