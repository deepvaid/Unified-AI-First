// What Da Vinci says while it makes a store, and the answers it offers. All of its words for
// this flow are here, so they can be read in one go. Pure.

import type { Brand } from './brand.ts'
import { colorName, paletteFromPhotos } from './colors.ts'
import type { Question, StoreBrief } from './brief.ts'
import { FEEL_TEXT, KINDS, type Feel } from './looks.ts'

/** The buttons under a question. `text` is sent as the merchant's answer. */
export interface Answer {
  label: string
  text: string
  icon?: string
  /** Opens the photo picker instead of sending. */
  photos?: boolean
}

export const DECIDE = 'Decide for me'
const decide: Answer = { label: DECIDE, text: DECIDE, icon: 'wand-sparkles' }

/** The merchant leaves it to Da Vinci. */
export const leavesIt = (text: string): boolean =>
  /^\W*(?:(?:you |just )?(?:decide|choose|pick)(?: (?:one|it))?(?: for me)?|surprise me|up to you|your call|i don(?:'|’)?t (?:know|mind)|not sure|no idea|whatever(?: you like)?|anything|skip)\W*$/i.test(text)

/** The merchant is happy with what they see. */
export const approves = (text: string): boolean =>
  /^\W*(?:(?:yes|yep|yeah|ok(?:ay)?|sure|great|perfect|nice|lovely|good|cool|amazing|awesome|brilliant)\b[\s,.!]*)*(?:(?:i |we )?(?:love|like) (?:it|this|that)|looks? (?:good|great|perfect|lovely|right)|(?:that|this|it)(?:'|’)?s (?:it|the one|perfect|great|good)|keep it|let(?:'|’)?s (?:go|use it|keep it|do it|move on)|next|go ahead|happy with (?:it|this|that)|done|approved?|use (?:it|this)(?: look)?)?\W*$/i.test(text) && /\p{L}/u.test(text)

export const EXAMPLES: readonly { icon: string; text: string }[] = [
  { icon: 'coffee', text: 'Handmade mugs, bowls and vases from my small pottery studio' },
  { icon: 'flame', text: 'Small-batch hot sauce in three heats, for people who put it on everything' },
  { icon: 'paw-print', text: 'Natural dog treats for picky eaters' },
]

const known = (brief: StoreBrief) => brief.product || KINDS[brief.kind].goods

/** The question, asked. `first` is the reply to the idea itself, which it answers before it asks. */
export function ask(question: Question, brief: StoreBrief, first = false): string {
  const hello = !first ? '' : brief.name ? `${brief.name} it is. ` : brief.product ? `${brief.product.charAt(0).toUpperCase()}${brief.product.slice(1)}, good. ` : 'Happy to help. '
  switch (question) {
    case 'goods': return `${hello}What will your store sell?`
    case 'name': return `${hello}Does your shop have a name yet?`
    case 'audience': return `${hello}Who do you picture buying ${brief.product ? known(brief) : 'from you'}?`
    case 'look': return `${hello}How should it feel? If you have photos of your products, add them and I’ll take the colors from there.`
    case 'approve': return 'Are you happy with it, or shall we push it further?'
  }
}

/** What Da Vinci says back to an answer before it asks the next thing. `chose`: it was left to Da Vinci. */
export function heard(question: Question, brief: StoreBrief, chose: boolean): string {
  switch (question) {
    case 'goods': return brief.product ? `${brief.product.charAt(0).toUpperCase()}${brief.product.slice(1)}, good.` : ''
    case 'name': return chose ? `Then it’s ${brief.name}. You can change it whenever you like.` : `${brief.name}, got it.`
    case 'audience': return chose ? `I’ll picture this: ${brief.audience!.charAt(0).toLowerCase()}${brief.audience!.slice(1)}.` : 'Good, that helps.'
    default: return ''
  }
}

/** Asked again when the answer did not hold one. */
export const AGAIN: Readonly<Partial<Record<Question, string>>> = {
  goods: 'Tell me in a few words: “soy candles”, say, or “refurbished bikes”.',
  name: 'Just the name, as it would be on the sign. Or pick one of these.',
}

export function answers(question: Question, brief: StoreBrief): Answer[] {
  switch (question) {
    case 'goods': return []
    case 'name': return [...brief.ideas.names.slice(0, 3).map((name) => ({ label: name, text: name })), { label: 'Pick one for me', text: 'Pick one for me', icon: 'wand-sparkles' }]
    case 'audience': return [...brief.ideas.buyers.slice(0, 3).map((buyers) => ({ label: buyers, text: buyers })), decide]
    case 'look': return [
      { label: 'Add photos', text: '', icon: 'image-plus', photos: true },
      ...(Object.keys(FEEL_TEXT) as Feel[]).map((feel) => ({ label: FEEL_TEXT[feel].button, text: FEEL_TEXT[feel].button })),
      decide,
    ]
    case 'approve': return [
      { label: 'I love it', text: 'I love it', icon: 'check' },
      { label: 'Bolder', text: 'Make it bolder' },
      { label: 'Calmer', text: 'Make it calmer' },
      { label: 'Try another look', text: 'Try another look', icon: 'shuffle' },
    ]
  }
}

/** Asked under a changed brand: shorter than the first time, and not the same words each time. */
const CLOSER = ['Closer?', 'Is that it, or shall we keep going?', 'Better?'] as const
export const askAfterChange = (change: number): string => CLOSER[change % CLOSER.length]!

/** Why the brand looks as it does, in a sentence: said with the card when the AI has not written its own. */
export function reasonFor(brand: Brand, brief: StoreBrief): string {
  if (brand.source === 'photos') {
    const where = brief.photos.length === 1 ? 'photo' : 'photos'
    const main = colorName(brand.palette.main).toLowerCase()
    const pop = colorName(brand.palette.pop).toLowerCase()
    // Only what is in the photos is said to be from them.
    if (!paletteFromPhotos(brief.photoColors)?.whole) return `Here is ${brand.name}. The ${main} is from your ${where}, and I added the ${pop} to go with it.`
    return pop === main ? `Here is ${brand.name}. The colors are from your ${where}.` : `Here is ${brand.name}. The ${main} and the ${pop} are from your ${where}.`
  }
  if (brand.source === 'words') return `Here is ${brand.name}, in the colors you asked for.`
  // Another look: what is different about it is its colors.
  if (brief.turns.some((turn) => turn.brand)) return `Here it is in ${colorName(brand.palette.main).toLowerCase()}, with ${colorName(brand.palette.pop).toLowerCase()} beside it.`
  return `Here is ${brand.name}: ${brand.feel.charAt(0).toLowerCase()}${brand.feel.slice(1)}.`
}

export const NAME_NOTE = 'Check that the name is free before you print it on anything.'

/** Said when a message in the brand stage asks for something Da Vinci could not follow. */
export const NOT_FOLLOWED = 'I didn’t catch what to change. I can change the name, the colors, the lettering, the corners and the feel. Which one?'

/** The catalog stage is the next one to be built: until then this says so, rather than ask for products nothing would do anything with. */
export const BRAND_DONE = 'Your brand is saved. The next step, your catalog, is still being built. Until then you can keep changing the brand here.'

/** What Da Vinci is doing, while it does it. */
export const WORKING = {
  thinking: 'One moment',
  idea: 'Reading what you wrote',
  brand: 'Mixing the colors and choosing the lettering',
  change: 'Trying that on',
  photos: 'Looking at your photos',
} as const
