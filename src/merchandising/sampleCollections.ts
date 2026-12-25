// What the sample stores' collections hold (src/stores/useMerchandising.ts names them): Atlas Outfitters'
// over the shop's catalogue, Fashion Boutique's over its own pieces. Pure — tests/merchandising/storeApp.test.ts.
import { CATALOGUE } from '../business/catalogue.ts'

export interface CollectionProduct {
  id: string
  title: string
  category: string
  tags: string[]
  compareAt?: number
}

/** The best sellers: the 8 that sell most often, and the 8 that bring in most. By id, which a product keeps when it is renamed. */
const topBy = (score: (item: (typeof CATALOGUE)[number]) => number): string[] =>
  [...CATALOGUE].sort((a, b) => score(b) - score(a)).slice(0, 8).map((item) => `p${CATALOGUE.indexOf(item) + 1}`)
const BEST_SELLERS = new Set([...topBy((item) => item.demand), ...topBy((item) => item.demand * item.price)])

const inCategory = (...names: string[]) => (p: CollectionProduct) => names.includes(p.category)
const titled = (words: RegExp) => (p: CollectionProduct) => words.test(p.title)
const tagged = (tag: string) => (p: CollectionProduct) => p.tags.includes(tag)
const onSale = (p: CollectionProduct) => !!p.compareAt || p.tags.includes('sale')
const RIDES = ['Electric Scooters', 'E-Bikes']

const HOLDS: Record<string, (p: CollectionProduct) => boolean> = {
  c1: () => true,
  c2: inCategory(...RIDES, 'Helmets'),
  c3: inCategory(...RIDES),
  c4: inCategory('Electric Scooters'),
  c5: inCategory('Helmets'),
  c6: inCategory('E-Bikes'),
  c7: titled(/commut|city|metro|glide|urban/i),
  c8: titled(/kids|junior/i),
  c9: inCategory('Accessories'),
  c10: tagged('new'),
  c11: onSale,
  c12: inCategory('Safety & Lights'),
  c13: inCategory('Parts & Service'),
  c14: (p) => BEST_SELLERS.has(p.id),
  fc1: titled(/dress/i),
  fc2: inCategory('Outerwear'),
  fc3: tagged('new'),
  fc4: onSale,
}

/** A store that starts from another's sample rows has copies of them, "c5@its-id": the id of the row it is a copy of. */
export const sampleId = (id: string): string => id.split('@')[0]!

/** The products of a sample collection; null for a collection that is not one of the samples. */
export function inSampleCollection<T extends CollectionProduct>(collectionId: string, products: T[]): T[] | null {
  const holds = HOLDS[sampleId(collectionId)]
  return holds ? products.filter(holds) : null
}
