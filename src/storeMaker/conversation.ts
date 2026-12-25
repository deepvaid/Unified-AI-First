// What Da Vinci says while it makes a store, and the answers it offers. All of its words for
// this flow are here, so they can be read in one go. Pure.

import type { Brand } from './brand.ts'
import { colorName, paletteFromPhotos } from './colors.ts'
import { hasDraft, type BriefPhoto, type CatalogQuestion, type Question, type StoreBrief } from './brief.ts'
import { catalogCount, isMany, listed, priceText, withArticle, withoutPhoto, withoutPrice, type CatalogItem } from './catalog.ts'
import { featureAnswers } from './featureReplies.ts'
import { FEEL_TEXT, KINDS, type Feel } from './looks.ts'
import { SAMPLE_IDEA, SAMPLE_PHOTOS, SAMPLE_REPLIES, isSampleIdea } from './sample.ts'

/** The buttons under a question. `text` is sent as the merchant's answer. */
export interface Answer {
  label: string
  text: string
  icon?: string
  /** Opens the photo picker instead of sending. */
  photos?: boolean
  /** Does this instead of sending: opens the list to check before the store opens, publishes the draft, or takes the last change back. */
  act?: 'launch' | 'publish' | 'undo'
}
const UNDO: Answer = { label: 'Undo', text: '', icon: 'undo-2', act: 'undo' }

export const DECIDE = 'Decide for me'
const ADD_PHOTOS: Answer = { label: 'Add photos', text: '', icon: 'image-plus', photos: true }
const decide: Answer = { label: DECIDE, text: DECIDE, icon: 'wand-sparkles' }

/** The merchant leaves it to Da Vinci. */
export const leavesIt = (text: string): boolean =>
  /^\W*(?:(?:you |just )?(?:decide|choose|pick)(?: (?:one|it))?(?: for me)?|surprise me|up to you|your call|i don(?:'|’)?t (?:know|mind)|not sure|no idea|whatever(?: you like)?|anything|skip)\W*$/i.test(text)

/** The merchant is happy with what they see. */
export const approves = (text: string): boolean =>
  /^\W*(?:(?:yes|yep|yeah|ok(?:ay)?|sure|great|perfect|nice|lovely|good|cool|amazing|awesome|brilliant)\b[\s,.!]*)*(?:(?:i |we )?(?:love|like) (?:it|this|that)|looks? (?:good|great|perfect|lovely|right)|(?:that|this|it)(?:'|’)?s (?:it|the one|perfect|great|good)|keep it|let(?:'|’)?s (?:go|use it|keep it|do it|move on)|next|go ahead|happy with (?:it|this|that)|done|approved?|use (?:it|this)(?: look)?)?\W*$/i.test(text) && /\p{L}/u.test(text)

/** Ideas to start from. The first comes with photos of its own (sample.ts), so the whole way can be seen in a minute. */
export const EXAMPLES: readonly { icon: string; text: string; label?: string; photos?: readonly BriefPhoto[] }[] = [
  { icon: 'coffee', text: SAMPLE_IDEA, label: 'A pottery studio with its own photos', photos: SAMPLE_PHOTOS },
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
    case 'launch':
    case 'change': return ''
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
  if (brief.adding) return featureAnswers(brief.adding, isSampleIdea(brief.idea))
  const reply = isSampleIdea(brief.idea) && SAMPLE_REPLIES[question]
  // The rehearsed shop's owner has the numbers at hand; anyone else types their own.
  if (reply && !brief.settled.includes(question)) return [{ label: reply, text: reply }, ...plainAnswers(question, brief)]
  return plainAnswers(question, brief)
}

function plainAnswers(question: Question, brief: StoreBrief): Answer[] {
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
    case 'launch': return [{ label: 'Launch', text: '', icon: 'rocket', act: 'launch' }, ...(brief.changes.length ? [UNDO] : []), { label: 'Change something', text: 'I’d like to change something' }]
    case 'change': return hasDraft(brief) ? [
      { label: 'Publish', text: '', icon: 'upload', act: 'publish' }, UNDO,
      // The form of a booking page that is new: what its shop asks for next.
      ...(brief.features.booking?.phone === 'optional' && !brief.live?.features.booking ? [{ label: 'Make the phone number required', text: 'Make the phone number required' }] : []),
    ] : [
      { label: 'Add a feature', text: 'Add a feature', icon: 'blocks' }, { label: 'Change the headline', text: 'Change the headline', icon: 'type' },
      { label: 'Try another look', text: 'Try another look', icon: 'shuffle' }, { label: 'Add a part to the page', text: 'Add a part to the page', icon: 'plus' },
    ]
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

/** "Same as my company", "use our business name": the name is one Da Vinci knows, not these words. */
export const sameAsCompany = (text: string): boolean => /\b(?:my|our|the) (?:company|business|firm|account)\b/i.test(text) || /^\W*(?:the )?same(?: name| one| as before| as i signed up with)?\W*$/i.test(text)

export const NAME_NOTE = 'Check that the name is free before you print it on anything.'

/** Said when a message in the brand stage asks for something Da Vinci could not follow. */
export const NOT_FOLLOWED = 'I didn’t catch what to change. I can change the name, the colors, the lettering, the corners and the feel. Which one?'

/** Said when the catalog did not follow a message either. */
export const CATALOG_NOT_FOLLOWED = 'I didn’t catch that. You can tell me a price (“mugs are $28”), a count, a new product, or what to take out. You can also press a product to change it.'

/** What is being done while the store is built, in the order it is done. */
export const buildingSteps = (brief: StoreBrief): string[] => [
  'Setting the page in your colors and lettering',
  `Putting ${catalogCount(brief.catalog)} on the shelves`,
  'Writing the About page, terms and privacy',
  'Setting up the bag and the checkout',
]

/** The store, shown for the first time. */
export function storeReady(brief: StoreBrief): string {
  const split = brief.catalog.filter((item) => item.option && item.stock !== null && item.price !== null)
  // Nobody told me how the stock divides, so the merchant should hear what I did with it.
  const shared = split.length ? ` I shared the stock of ${theNames(split)} evenly over ${split.length === 1 ? `its ${split[0]!.option!.values.length} choices` : 'their choices'}.` : ''
  return `Here is ${brief.brand!.name}, as shoppers will see it. Look around: the links and the bag work.${shared} It isn’t open yet: when you’re happy with it, press Launch.`
}

/** The browser has no room for the store. */
export const NO_ROOM = 'I can’t keep your store: this browser has no room left. Take a photo out, or delete a store you started earlier, and then tell me to try again.'

/** Another store took the plan's last place while this one was being talked about. */
export const NO_STORE_LEFT = 'Your brand and your products are ready, but your plan has no web store left for them. Choose a plan with more stores, or delete the one you have, and then tell me to try again.'

/** Said in Da Vinci's chat, when a new store is asked for and the plan has no room for one. */
export const NO_STORE_TO_MAKE = 'Your plan has no web store left for a new one. The store you have is there to change by talking to me, and a plan with more stores lets me make another.'

/** The store was deleted from Sales channels while its brief stayed. */
export const STORE_GONE = 'The store we made was deleted. Your brand and your products are still here: shall I make it again?'

/** After a change, while the store is not open. */
export const STORE_FOLLOWS = 'Your store shows the change.'
/** After a change to an open store: the first since it was last published, and the ones after. */
export const DRAFT_FIRST = 'You see it in the store. Shoppers will when you press Publish.'
export const DRAFT_MORE = 'That’s in your draft too.'

export const storeOpened = (name: string, domain: string): string => `${name} is open, at ${domain}. Well done. Orders and payments are on its page in Maropost. Whenever you want something different, tell me here: I show you first, and shoppers see it when you publish.`

export const published = (count: number): string => (count > 1 ? `Published, ${count === 2 ? 'both' : `all ${count}`} changes. Shoppers see them now.` : 'Published. Shoppers see it now.')
export const NOTHING_TO_PUBLISH = 'There is nothing new to publish: shoppers see the store as you do.'
export const undone = (asked: string): string => `Undone: ${asked}.`
export const undoneAll = (count: number): string => (count === 1 ? 'The change is undone.' : `${count === 2 ? 'Both' : `All ${count}`} changes are undone.`)
export const NOTHING_TO_UNDO = 'There is nothing to undo.'
/** How a change is spoken of later: in the merchant's own words, cut short. */
export const quoted = (text: string): string => `“${text.length > 60 ? `${text.slice(0, 57).trimEnd()}…` : text.replace(/[.!]+$/, '')}”`

export const ONLY_PRODUCT = 'That would leave nothing to sell. Tell me what to sell instead, and I’ll swap them.'
export const SAME_CURRENCY = 'The prices stay in the currency the store opened with: orders have been taken in it.'
export const anotherTheme = (name: string): string => `Your store runs the ${name} theme now, and I only know my way around the one I made. Change it in the theme editor, or restore the original store from its Settings, and we can go on here.`
export const RESTORED = 'The store was put back as it was when it opened, so I’m working from that again.'
/** They have to come from real people. */
export const NO_REVIEWS = 'I don’t write reviews: they should come from people who bought something. When you have some, add them in the theme editor.'
export const cannot = (what: string | null): string => what
  ? `I can’t build ${what} yet. What I can build is a page to book a time, subscribe and save, and accounts for businesses. I can also change the look, the words, the products and the parts of the page.`
  : 'I didn’t catch that. I can change the colors and lettering, any words on the page, prices and products, and add, move or take out parts. I can also let people book, subscribe, or open a business account.'
/** What a store has already, on its own page in Maropost: said instead of "I can't". */
const ELSEWHERE: readonly [RegExp, string][] = [
  [/\b(?:chat ?bot|live chat|chat window|(?:ai |shopping |store )assistant)\b/i, 'The store has a chatbot, switched off for now. You set it up and switch it on under Chatbot, on the store’s page in Maropost.'],
  [/\b(?:discount codes?|promo(?:tion)?(?: codes?)?|coupons?|voucher codes?)\b/i, 'Discount codes are made under Campaigns, on the store’s page in Maropost. The checkout takes them.'],
]
export const foundElsewhere = (text: string): string | undefined => ELSEWHERE.find(([words]) => words.test(text))?.[1]

/** Asks for the words that go in a place on the page, saying what is there now. */
export const askWords = (label: string, now: string): string => `What should the ${label} say?${now ? ` It says “${now}” now.` : ''}`
export const ASK_PART = 'What should it be about? A few words from you are enough. I can also add questions with answers, a row of promises, or a sign-up.'
export const CHANGE_WHAT = 'Of course. Tell me what: a color, the lettering, a price, a product, the words at the top, a part to add, move or take out, or something new, such as letting people book. You can also press a product in your brief.'

/** "Undo", "go back", "put it back": the last change. */
export const wantsUndo = (text: string): boolean => /^\W*(?:(?:please|ok(?:ay)?|no|actually|hmm+)[\s,.]+)*(?:undo|revert|take (?:that|it) back|put (?:that|it) back(?: (?:how|as) it was)?|go back|change it back|never ?mind(?: that)?|i (?:liked|preferred) (?:it|the (?:old|last|other) one)(?: better| more)?(?: before)?)\b/i.test(text)
export const wantsUndoAll = (text: string): boolean => /\b(?:undo|discard|revert|drop|forget|throw away)\b.{0,20}\b(?:all|everything|(?:the )?(?:draft|changes))\b/i.test(text)
export const wantsPublish = (text: string): boolean => /\b(?:publish|make (?:it|them|this) live|go live|put (?:it|them|this) live|show (?:it|them|this) to shoppers)\b/i.test(text)

export const wantsLaunch = (text: string): boolean => /\b(launch|go live|open (?:it|the (?:store|shop)|my (?:store|shop)|up)|publish)\b/i.test(text)
export const HOW_TO_LAUNCH = 'Press Launch, above the store. You’ll see a short list to check first.'

/** The merchant would rather not say now. */
export const notNow = (text: string): boolean =>
  leavesIt(text) || /\b(later|not (?:yet|now|sure)|skip|don(?:'|’)?t (?:know|count|track|have any)|no idea|keep the drawings?|unlimited|made to order|no photos?)\b/i.test(text)

/** Said outright, where a plain "yes" would mean something else. */
export const saysAllDone = (text: string): boolean => /\b(that(?:'|’)?s (?:all|everything)|all done|nothing else)\b/i.test(text)

export const isEverything = (text: string): boolean => approves(text) || /\b(that(?:'|’)?s (?:all|everything|it)|all done|nothing else|no more|try again|make it again)\b/i.test(text)

/** What Da Vinci is doing, while it does it. */
export const WORKING = {
  thinking: 'One moment',
  idea: 'Reading what you wrote',
  brand: 'Mixing the colors and choosing the lettering',
  change: 'Trying that on',
  photos: 'Looking at your photos',
  catalog: 'Setting out your products',
  store: 'Building your store',
  page: 'Working on the page',
} as const
