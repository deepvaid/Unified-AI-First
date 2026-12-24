// Briefs at each point of the way, for the stories. Sample data only: made with the same rules
// as a real one, so a story can never show a brand the page could not make.

import { brandFor } from '@/storeMaker/brand'
import type { StoreBrief } from '@/storeMaker/brief'
import { readIdea } from '@/storeMaker/idea'
import { KINDS } from '@/storeMaker/looks'

export function sampleBrief(idea: string, over: Partial<StoreBrief> = {}): StoreBrief {
  const read = readIdea(idea)
  const { names, buyers } = KINDS[read.kind]
  return {
    id: 'sample', accountId: '2000290', createdAt: '2026-12-24T10:00:00Z', updatedAt: '2026-12-24T10:00:00Z', idea, ...read, wish: '',
    photos: [], photoColors: [], ideas: { names: [...names], buyers: [...buyers] }, asking: 'name', settled: [], brand: null, lookIndex: 0, done: [], turns: [], ...over,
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
