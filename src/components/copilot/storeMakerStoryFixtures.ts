// Briefs at each point of the way, for the stories. Sample data only: made with the same rules
// as a real one, so a story can never show a brand the page could not make.

import { brandFor } from '@/storeMaker/brand'
import { NO_STORE_YET, type BriefPhoto, type StoreBrief } from '@/storeMaker/brief'
import { describePlainly, describeSet, readCatalog, setItem, startCatalog, suggestSet } from '@/storeMaker/catalog'
import { readIdea } from '@/storeMaker/idea'
import { KINDS } from '@/storeMaker/looks'

export function sampleBrief(idea: string, over: Partial<StoreBrief> = {}): StoreBrief {
  const read = readIdea(idea)
  const { names, buyers } = KINDS[read.kind]
  return {
    id: 'sample', accountId: '2000290', createdAt: '2026-12-24T10:00:00Z', updatedAt: '2026-12-24T10:00:00Z', idea, ...read, wish: '',
    photos: [], photoColors: [], ideas: { names: [...names], buyers: [...buyers] }, asking: 'name', settled: [], brand: null, lookIndex: 0, catalog: [], currency: 'USD', offer: null, ...NO_STORE_YET, done: [], turns: [], ...over,
  }
}

/** The pottery studio with its brand made. */
export function sampleBranded(over: Partial<StoreBrief> = {}): StoreBrief {
  const brief = sampleBrief('Handmade mugs, bowls and vases from my small pottery studio', { name: 'Softkiln', audience: 'People who like a home with handmade things in it', ...over })
  return { ...brief, brand: brandFor(brief), asking: 'approve' }
}

export const SAMPLE_IDEAS = {
  pottery: 'Softkiln is a pottery studio. We make handmade mugs, bowls and vases for people who like handmade things',
  soda: 'Loud Water: sparkling drinks for friends who host too often. Bold and playful look.',
  rings: 'We sell silver rings and necklaces, quiet and premium look. Called Quiet Stone',
  plants: 'Windowsill sells houseplants for city people with one good window. Calm, natural look.',
} as const

/** The pottery studio with its catalog read from a message, as the page would read it. */
export function sampleCataloged(message = 'Mugs are $28 and come in sand, sky and moss, bowls $34 and vases $62. We have 40 mugs, 20 bowls and 12 vases', over: Partial<StoreBrief> = {}): StoreBrief {
  const brief = sampleBranded({ done: ['brand'] })
  let next = 0
  const id = () => `p${next++}`
  const { items } = readCatalog(message, startCatalog(brief.product, brief.kind, id), { kind: brief.kind, asking: 'prices', id })
  return { ...brief, asking: 'catalog', settled: ['products', 'prices', 'stock', 'photos'], catalog: items.map((item) => ({ ...item, description: describePlainly(item, brief.brand!.name) })), ...over }
}

/** The same, with the set Da Vinci offers taken up. */
export function sampleWithSet(): StoreBrief {
  const brief = sampleCataloged()
  const set = setItem(suggestSet(brief.catalog)!, 'set')
  return { ...brief, catalog: [...brief.catalog, { ...set, description: describeSet(set, brief.catalog) }] }
}

/** Two photos to choose from: the demo stores' own, so a story needs no file. */
export const SAMPLE_PHOTOS: BriefPhoto[] = ['haven-nightstand-1', 'arlo-chair-1'].map((name) => ({ id: name, name: `${name}.jpg`, url: `/storefront/lumos/${name}.jpg`, colors: [] }))
