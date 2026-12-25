// The rehearsed shop: Oddfire, a made-up pottery studio with photos of its own. It goes through the
// same conversation, rules and store as any other idea. Only the words Da Vinci would ask the AI for
// are written here, so it reads well every time and works with the AI off. The first example on the
// page starts it; anything typed that is not exactly that sentence is an ordinary idea.
//
// The photos are free ones from Unsplash (public/storefront/oddfire/CREDITS.md). Pure.

import type { BriefPhoto, Question } from './brief.ts'

export const SAMPLE_IDEA = 'Oddfire is a pottery studio. We make mugs, bowls and vases for people who like color on the table. Bold and playful look.'

const DIR = '/storefront/oddfire'
/** The colours were read off the photos with the page's own reader (src/utils/photoColors.ts). */
export const SAMPLE_PHOTOS: readonly BriefPhoto[] = [
  { id: 'oddfire-mug-1', name: 'mug-1.jpg', url: `${DIR}/mug-1.jpg`, colors: ['#522b0c', '#714f44', '#f6b070'] },
  { id: 'oddfire-mug-2', name: 'mug-2.jpg', url: `${DIR}/mug-2.jpg`, colors: ['#ed9356', '#554b2a', '#896c4f'] },
  { id: 'oddfire-bowl-1', name: 'bowl-1.jpg', url: `${DIR}/bowl-1.jpg`, colors: ['#ac706d', '#d5aaa7', '#964a2e', '#dba455'] },
  { id: 'oddfire-bowl-2', name: 'bowl-2.jpg', url: `${DIR}/bowl-2.jpg`, colors: ['#8a4e31', '#b3a88e'] },
  { id: 'oddfire-vase-1', name: 'vase-1.jpg', url: `${DIR}/vase-1.jpg`, colors: ['#aa5431', '#d4946d', '#762b16'] },
  { id: 'oddfire-vase-2', name: 'vase-2.jpg', url: `${DIR}/vase-2.jpg`, colors: ['#71251b', '#8eb2ca', '#c7b24c', '#ab4c38'] },
]
export const SAMPLE_HERO = `${DIR}/hero.jpg`

/** The mug and the bowl in one picture, for the set Da Vinci offers. */
export const SAMPLE_SET = `${DIR}/set.jpg`
export const samplePair = (urls: readonly string[]): string | null => (urls.join() === `${DIR}/mug-1.jpg,${DIR}/bowl-1.jpg` ? SAMPLE_SET : null)

export const isSampleIdea = (idea: string): boolean => idea.trim() === SAMPLE_IDEA

/** What the shop's owner would answer: offered as buttons, since the numbers are theirs to give and not Da Vinci's. */
export const SAMPLE_REPLIES: Partial<Record<Question, string>> = {
  prices: 'Mugs are $28 and come in sunset, meadow and ocean, bowls are $34 and vases $62',
  stock: '40 mugs, 20 bowls and 12 vases',
}

const BRAND = {
  tagline: 'Color, straight from the kiln',
  voice: 'Warm and a little cheeky. Short sentences, no pottery jargon.',
  says: 'Loud mugs for quiet mornings.',
  avoids: 'Museum words, and calling anything timeless.',
}

const WORDS: Readonly<Record<string, string>> = {
  mug: 'Your first coffee deserves a view. The glaze runs like hills at the end of the day, a little different on every mug.',
  bowl: 'For noodles, for fruit, for the keys by the door. It gets along with all of them.',
  vase: 'Good company on an empty shelf, and better with one tall branch in it.',
}

interface Asked { change?: unknown; avoid?: unknown; products?: unknown }

/** The written answer to what the AI would be asked, in the AI's own form; null where only the AI can answer (a change in free words). */
export function sampleAnswer(task: string, input: object): unknown {
  const { change, avoid, products } = input as Asked
  if (task === 'idea') return {}
  if (task === 'brand') return change || avoid ? null : BRAND
  if (task !== 'catalog' || !Array.isArray(products)) return null
  const items = products as { id: string; name: string; description: string }[]
  if (items.every((item) => item.description)) return null
  return {
    products: items.filter((item) => !item.description).map((item) => ({
      id: item.id, name: item.name, price: 0, stock: 0, remove: false,
      description: WORDS[Object.keys(WORDS).find((word) => item.name.toLowerCase().includes(word)) ?? ''] ?? '',
    })),
  }
}
