// What Da Vinci says while it makes a store, and the answers it offers. All of its words for
// this flow are here, so they can be read in one go. Pure.

import type { Brand } from './brand.ts'
import { colorName, paletteFromPhotos } from './colors.ts'
import type { CatalogQuestion, Question, StoreBrief } from './brief.ts'
import { catalogCount, isMany, listed, priceText, withArticle, withoutPhoto, withoutPrice, type CatalogItem } from './catalog.ts'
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
const ADD_PHOTOS: Answer = { label: 'Add photos', text: '', icon: 'image-plus', photos: true }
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
    default: return askCatalog(question, brief)
  }
}

/** "the mug, the bowl and the vase". */
const theNames = (items: readonly CatalogItem[]): string => listed(items.map((item) => `the ${item.name.toLowerCase()}`))

function askCatalog(question: CatalogQuestion, brief: StoreBrief): string {
  const products = brief.catalog.filter((item) => !item.parts)
  switch (question) {
    case 'products': return products.length === 1 && products[0]!.guess
      ? `Which ones do you sell, and what does each cost? “Small ${priceText(18, brief.currency)}, large ${priceText(32, brief.currency)}” is enough.`
      : 'What do you sell, and what does each cost?'
    case 'prices': {
      const missing = withoutPrice(products)
      if (missing.length === products.length && products.length > 1) return 'What does each one cost?'
      return missing.length === 1 && !isMany(missing[0]!.name) ? `What does ${theNames(missing)} cost?` : `What do ${theNames(missing)} cost?`
    }
    case 'stock': {
      const missing = products.filter((item) => item.stock === null)
      if (missing.length < products.length) return `And how many of ${theNames(missing)}?`
      return products.length === 1 ? 'How many do you have?' : 'How many of each do you have?'
    }
    case 'photos': {
      const missing = withoutPhoto(brief.catalog)
      return missing.length === products.length
        ? 'Do you have photos? I drew these in your colors, and they can stay until you do.'
        : `${capitalized(theNames(missing))} ${missing.length === 1 && !isMany(missing[0]!.name) ? 'has' : 'have'} no photo yet. Add ${missing.length === 1 ? 'one' : 'some'}, or keep the ${missing.length === 1 ? 'drawing' : 'drawings'}?`
    }
    case 'set': {
      const { offer } = brief
      if (!offer) return ''
      const parts = offer.parts.map((id) => products.find((item) => item.id === id)).filter((item): item is CatalogItem => !!item)
      return `One idea: sell ${theNames(parts)} together for ${priceText(offer.price, brief.currency)} instead of ${priceText(offer.apart, brief.currency)}. Shall I add that set?`
    }
    case 'catalog': return `That makes ${catalogCount(brief.catalog)}. Is that everything?`
  }
}

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** Said when the brand is approved: the products Da Vinci read from the first message, as a start. */
export function openCatalog(brief: StoreBrief): string {
  const names = brief.catalog.map((item) => withArticle(item.name.toLowerCase()))
  const start = names.length ? ` I’ve started with ${names.length === 1 ? names[0] : `${NUMBER_WORDS[names.length] ?? names.length}: ${listed(names)}`}.` : ''
  return `Your brand is saved. Now your catalog.${start}`
}
const NUMBER_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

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
  prices: 'Just the numbers will do, in the order you see them.',
  stock: 'A number for each will do, in the order you see them.',
}

export function answers(question: Question, brief: StoreBrief): Answer[] {
  switch (question) {
    case 'goods': return []
    case 'name': return [...brief.ideas.names.slice(0, 3).map((name) => ({ label: name, text: name })), { label: 'Pick one for me', text: 'Pick one for me', icon: 'wand-sparkles' }]
    case 'audience': return [...brief.ideas.buyers.slice(0, 3).map((buyers) => ({ label: buyers, text: buyers })), decide]
    case 'look': return [
      ADD_PHOTOS,
      ...(Object.keys(FEEL_TEXT) as Feel[]).map((feel) => ({ label: FEEL_TEXT[feel].button, text: FEEL_TEXT[feel].button })),
      decide,
    ]
    case 'approve': return [
      { label: 'I love it', text: 'I love it', icon: 'check' },
      { label: 'Bolder', text: 'Make it bolder' },
      { label: 'Calmer', text: 'Make it calmer' },
      { label: 'Try another look', text: 'Try another look', icon: 'shuffle' },
    ]
    case 'products': return [ADD_PHOTOS]
    case 'prices': return [{ label: 'I’ll set prices later', text: 'I’ll set prices later' }]
    case 'stock': return [{ label: 'Don’t count stock', text: 'Don’t count stock' }]
    case 'photos': return [ADD_PHOTOS, { label: 'Keep the drawings', text: 'Keep the drawings', icon: 'palette' }]
    case 'set': return [{ label: 'Add the set', text: 'Add the set', icon: 'check' }, { label: 'No set', text: 'No set, thanks' }]
    case 'catalog': return [{ label: 'That’s everything', text: 'That’s everything', icon: 'check' }, { label: 'Add another product', text: 'Add another product', icon: 'plus' }]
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

/** Said when the catalog did not follow a message either. */
export const CATALOG_NOT_FOLLOWED = 'I didn’t catch that. You can tell me a price (“mugs are $28”), a count, a new product, or what to take out. You can also press a product to change it.'

/** The store stage is the next one to be built: until then this says so. */
export const CATALOG_DONE = 'Your catalog is saved. The last part, the store itself, is still being built. Until then you can keep changing the brand and the products here.'

/** The merchant would rather not say now. */
export const notNow = (text: string): boolean =>
  leavesIt(text) || /\b(later|not (?:yet|now|sure)|skip|don(?:'|’)?t (?:know|count|track|have any)|no idea|keep the drawings?|unlimited|made to order|no photos?)\b/i.test(text)

/** Said outright, where a plain "yes" would mean something else. */
export const saysAllDone = (text: string): boolean => /\b(that(?:'|’)?s (?:all|everything)|all done|nothing else)\b/i.test(text)

export const isEverything = (text: string): boolean => approves(text) || /\b(that(?:'|’)?s (?:all|everything|it)|all done|nothing else|no more)\b/i.test(text)

/** What Da Vinci is doing, while it does it. */
export const WORKING = {
  thinking: 'One moment',
  idea: 'Reading what you wrote',
  brand: 'Mixing the colors and choosing the lettering',
  change: 'Trying that on',
  photos: 'Looking at your photos',
  catalog: 'Setting out your products',
} as const
