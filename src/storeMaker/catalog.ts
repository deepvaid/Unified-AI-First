// The catalog of a store being made: what it sells, in the merchant's words. Reads products,
// prices, stock and choices out of a message, puts photos on the right product, and works out
// one set to offer. A price or a count is only ever one the merchant wrote. Works without the
// AI, whose answers (aiAnswers.ts) are laid over what is read here. Pure.

import { exponentOf } from '../maropay/money.ts'
import { formatStorePrice } from '../storefront/price.ts'
import { colorsNamedIn } from './colors.ts'
import { shapeFor, type ArtShape } from './productArt.ts'
import type { ShopKind } from './looks.ts'

export interface ProductOption {
  /** "Size", "Glaze". */
  name: string
  values: string[]
}

export interface CatalogItem {
  id: string
  name: string
  /** A sentence or two. Empty until it has been written. */
  description: string
  /** In the brief's currency; null until the merchant has said. */
  price: number | null
  /** How many there are; null when the merchant does not count them. */
  stock: number | null
  option: ProductOption | null
  photoIds: string[]
  /** What is drawn while it has no photo. */
  art: ArtShape
  /** Da Vinci's own start from the first message: it gives way to the products the merchant names. */
  guess?: boolean
  /** A set: the products in it. */
  parts?: string[]
}

export const PRODUCT_NAME_MAX = 60
export const DESCRIPTION_MAX = 240
export const MAX_PRODUCTS = 12
export const MAX_PRICE = 1_000_000
export const MAX_STOCK = 1_000_000

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'SEK', 'AUD', 'CAD', 'INR'] as const
export type Currency = (typeof CURRENCIES)[number]

/** A price as the card shows it: "$28", "€14.50". */
export function priceText(price: number, currency: string): string {
  return formatStorePrice({ amount: Math.round(price * 10 ** exponentOf(currency)), currency }, 'en-US')
}

// ── Words ────────────────────────────────────────────────────────────────────

/** Things sold by the packet, or in pairs: "Dog Treats" stays plural where "Mugs" becomes "Mug". */
const PLURAL = /^(treats|cookies|sweets|candies|beans|snacks|socks|earrings|headphones|seeds|chips|nuts|spices|noodles|pickles|chocolates|gummies|biscuits|brownies|crackers|shoes|sneakers|boots|jeans|trousers|shorts|gloves|scissors|glasses|sunglasses|flowers|vitamins|supplements|leggings|tights|crisps|clothes|jewelry|goods|tools|games|stickers|cards|greens|matches|bites|strips|chews|sticks|salts|flakes|rolls)$/i

/** One of them: "mugs" → "mug", "candies" stays (sold by the packet), "boxes" → "box". */
export function singular(word: string): string {
  if (PLURAL.test(word) || !/s$/i.test(word) || /(ss|us|is|as|os)$/i.test(word)) return word
  if (/ies$/i.test(word) && word.length > 4) return word.replace(/ies$/i, 'y')
  if (/(ches|shes|xes|sses|zes)$/i.test(word)) return word.replace(/es$/i, '')
  if (/ves$/i.test(word) && /^(knives|shelves|loaves|scarves|leaves)$/i.test(word)) return word.replace(/ves$/i, word.toLowerCase() === 'knives' ? 'fe' : 'f')
  return word.replace(/s$/i, '')
}

/** What a word is compared by: lower case, one of them, no accents or marks. */
const stem = (word: string): string => {
  const plain = word.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')
  return plain.replace(/ies$/, 'y').replace(/(ch|sh|x|ss|z)es$/, '$1').replace(/([^s])s$/, '$1')
}
export const stems = (text: string): string[] => text.split(/[\s/_-]+/).map(stem).filter(Boolean)

const SMALL_WORDS = /^(and|of|for|with|in|on|the|a|an|to|by)$/i

/** A product's name as it stands on its card: "small oak desk lamps" → "Small Oak Desk Lamp". */
export function productName(words: string): string {
  const list = words.replace(/[<>{}[\]\\"“”]/g, '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean)
  // The thing itself is the last word before "with", "of", "for"…
  const end = list.findIndex((word, index) => index > 0 && SMALL_WORDS.test(word))
  const head = end > 0 ? end - 1 : list.length - 1
  return list.map((word, index) => {
    const one = index === head ? singular(word) : word
    // "T-shirt" and "iPhone" keep their own capitals.
    if (index > 0 && SMALL_WORDS.test(one)) return one.toLowerCase()
    return /[A-Z]/.test(one) && !/^[A-Z]+$/.test(one) ? one : one.charAt(0).toUpperCase() + one.slice(1)
  }).join(' ').slice(0, PRODUCT_NAME_MAX).trim()
}

/** Said of everything a shop sells, so no part of a product's name. */
const GENERIC = /^(handmade|hand-made|handcrafted|homemade|small-batch|small|batch|natural|minimalist|minimal|modern|simple|beautiful|unique|quality|premium|fresh|funny|lovely|nice|great|original|own|various|different|other|some)$/i

/** The products in a few words of goods: "handmade mugs, bowls and vases" → Mug, Bowl, Vase. */
export function splitGoods(goods: string): string[] {
  const parts = goods.split(/,|\band\b|\/|&/).map((part) => part.trim().split(/\s+/).filter(Boolean)).filter((part) => part.length)
  if (!parts.length) return []
  const lead = parts[0]!.slice(0, -1).filter((word) => !GENERIC.test(word))
  const names = parts.map((part, index) => {
    const own = part.filter((word, at) => at === part.length - 1 || !GENERIC.test(word))
    // "silver rings and necklaces": the silver is meant for both.
    return productName((index > 0 && own.length === 1 && parts.length > 1 ? [...lead, ...own] : own).join(' '))
  })
  return [...new Set(names)].filter(Boolean).slice(0, MAX_PRODUCTS)
}

/** Da Vinci's start: a product for each thing the first message named. */
export function startCatalog(goods: string, kind: ShopKind, id: (n: number) => string): CatalogItem[] {
  return splitGoods(goods).map((name, index) => ({ id: id(index), name, description: '', price: null, stock: null, option: null, photoIds: [], art: shapeFor(name, kind), guess: true }))
}

// ── Reading a message ────────────────────────────────────────────────────────

const SIGNS: Readonly<Record<string, Currency>> = { $: 'USD', us$: 'USD', a$: 'AUD', au$: 'AUD', ca$: 'CAD', c$: 'CAD', '€': 'EUR', '£': 'GBP', '₹': 'INR' }
const CODES: readonly [RegExp, Currency][] = [
  [/^(aud|australian dollars?)$/, 'AUD'], [/^(cad|canadian dollars?)$/, 'CAD'], [/^(usd|dollars?|bucks)$/, 'USD'], [/^(€|eur|euros?)$/, 'EUR'],
  [/^(£|gbp|pounds?|quid)$/, 'GBP'], [/^(kr|sek|kronor)$/, 'SEK'], [/^(₹|inr|rupees?|rs)$/, 'INR'],
]
const NUMBER = String.raw`\d{1,7}(?:\.\d{1,2})?`
const MONEY = new RegExp(String.raw`(?:(us\$|au?\$|ca?\$|[$€£₹])\s?(${NUMBER})(?!\d)(?:\s?(usd|aud|cad)\b)?|(?<![\d.])(${NUMBER})\s?(€|£|₹|(?:kr|sek|usd|eur|gbp|aud|cad|inr|rs|dollars?|euros?|pounds?|quid|kronor|bucks|rupees?)\b))`, 'i')

export function moneyIn(text: string): { price: number; currency: Currency; at: number; length: number } | null {
  const match = MONEY.exec(text)
  if (!match) return null
  const price = Number(match[2] ?? match[4])
  const code = (match[3] ?? match[5] ?? '').toLowerCase()
  const currency = CODES.find(([word]) => word.test(code))?.[1] ?? SIGNS[(match[1] ?? '$').toLowerCase()] ?? 'USD'
  return price > 0 && price < MAX_PRICE ? { price, currency, at: match.index, length: match[0].length } : null
}

const TENS: Readonly<Record<string, number>> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }
const COUNTS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const ONES = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

/** "Twenty-four", "a hundred" and "two dozen" as numbers. The small ones alone stay words: "the lavender one", "two flavors". */
export function withDigits(text: string): string {
  const times = (word: string | undefined) => (word ? ONES.indexOf(word.toLowerCase()) + 1 || 1 : 1)
  return text
    .replace(/\bhalf a dozen\b/gi, '6')
    .replace(new RegExp(`\\b(${Object.keys(TENS).join('|')})(?:[- ](${ONES.join('|')}))?\\b`, 'gi'), (_all, ten: string, one?: string) => String(TENS[ten.toLowerCase()]! + (one ? times(one) : 0)))
    .replace(new RegExp(`\\b(?:(${ONES.join('|')}|a)\\s+)?(hundred|dozen)\\b`, 'gi'), (_all, count: string | undefined, unit: string) => String(times(count === 'a' ? undefined : count) * (unit.toLowerCase() === 'dozen' ? 12 : 100)))
}

/** Every number a message holds, so a price or a count can be traced back to the merchant. */
export function numbersIn(text: string): number[] {
  return [...withDigits(text).replace(/(\d),(\d{3})\b/g, '$1$2').replace(/(\d),(\d{1,2})\b/g, '$1.$2').matchAll(/\d+(?:\.\d+)?/g)].map((match) => Number(match[0]))
}

const FILLER = /^(maybe|roughly|probably|perhaps|mean|guess|say|like|here|hi|hey|hello|thanks|thank|go|got|so|we|i|we've|we’ve|i've|i’ve|also|sell|selling|have|has|got|make|making|offer|add|adding|include|the|a|an|our|my|some|new|and|then|there|there's|there’s|it|it's|it’s|its|that|that's|that’s|this|they|they're|they’re|one|ones|for|at|is|are|cost|costs|costing|goes|go|each|every|everything|per|piece|apiece|about|around|only|just|in|stock|left|of|them|these|those|please|can|could|you|want|to|would|like|price|priced|prices|should|be|put|set|change|raise|lower|drop|make|both|all|product|products|called|named|plus|with|currently|right|now|so|far|from|on|sold|sells|yes|ok|okay|well|same|actually|instead|not|by|up|down|another|more)$/i

/** The thing a clause is about: its words without the ones around them. */
function nounOf(clause: string): string {
  // "Chicken strips that go for nine fifty": the thing comes before what is said of it.
  const thing = clause.replace(/^(.*?\p{L}{3,}.*?)\s+(?:that|which|who|going for|go(?:es)? for|sells? for|sold for)\b.*$/iu, '$1')
  let words = thing.replace(/[^\p{L}\p{N}\s'’&/-]/gu, ' ').split(/\s+/).filter(Boolean)
  while (words.length && FILLER.test(words[0]!)) words = words.slice(1)
  while (words.length && FILLER.test(words[words.length - 1]!)) words = words.slice(0, -1)
  return words.join(' ')
}

/** The product a few words mean, when they mean one: all of the words are in its name, or its name is in them. */
export function findProduct(items: readonly CatalogItem[], words: string): CatalogItem | undefined {
  const said = stems(words).filter((word) => !SMALL_WORDS.test(word))
  if (!said.length) return undefined
  const scored = items.map((item) => {
    const own = stems(item.name)
    const shared = said.filter((word) => own.includes(word)).length
    const whole = shared === own.length || shared === said.length
    // "The set" is the one set there is.
    const set = !!item.parts && said.some((word) => word === 'set' || word === 'bundle')
    return { item, score: set ? 3 : whole ? shared / Math.max(own.length, said.length) : 0 }
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score)
  // "The candle" with a small and a large one is neither.
  return scored.length && scored[0]!.score !== scored[1]?.score ? scored[0]!.item : undefined
}

/** Words of someone talking, not of a product: "I have no idea yet", "what is the weather like". */
const TALK = /\b(i|you|me|what|which|why|how|when|where|who|idea|ideas|know|think|sure|maybe|later|yet|help|question|love|hate|nothing|anything|something|none|no|not|please|thanks|weather|do|does|did|will|hmm+|hm|um+|uh|well|wow|cool|oh)\b/i

/** Someone changing a price, not naming a product: "bump the bowl up to 36", "make mugs $30". */
const CHANGING = /\b(?:to|up|down|bump|raise|lower|make|set|put|change|lift|drop|keep|price|sell)\b/i

/** Words about how the shop looks: no product, unless they come with a price ("lighter, $5"). */
const LOOKS_TALK = /\b(colou?rs|bold(?:er)?|calm(?:er)?|darker|lighter|brighter|warmer|cooler|brand|logo|fonts?|look|looks)\b/i
/** Shops where a colour's name is a taste: "lime" is not a lime-green tablet. */
const TASTES: readonly ShopKind[] = ['drinks', 'food', 'sweets', 'coffee', 'beauty', 'candles']

const SIZES = /^(?:xxs|xs|s|m|l|xl|xxl|small|medium|large|extra large|mini|regular|big|one size|\d+\s?(?:ml|cl|l|oz|g|kg|lb|cm|in))$/i
const HEATS = /^(?:mild|medium|hot|extra hot|very hot)$/i
const OPTION_NAMES: Partial<Record<ShopKind, string>> = { ceramics: 'Glaze', candles: 'Scent', drinks: 'Flavor', food: 'Flavor', sweets: 'Flavor', coffee: 'Roast', beauty: 'Scent', pets: 'Flavor' }

export function optionNamed(values: readonly string[], kind: ShopKind): string {
  if (values.some((value) => /^(?:mild|hot|extra hot|very hot)$/i.test(value)) && values.every((value) => HEATS.test(value))) return 'Heat'
  if (values.every((value) => SIZES.test(value))) return 'Size'
  if (OPTION_NAMES[kind]) return OPTION_NAMES[kind]!
  return values.every((value) => colorsNamedIn(value).length) ? 'Color' : 'Style'
}

const VALUE = String.raw`[\p{L}\d][\p{L}\d'’-]*(?: (?!(?:for|at|and|or|in|with|each|from|is|are|costs?)\b)[\p{L}\d'’-]+)?`
const CHOICES = new RegExp(String.raw`\b(?:comes? in|available in|in)\s+(?:(?:two|three|four|five|six|\d)\s+\p{L}+\s*(?:[:,(–—-]|\bcalled\b)\s*)?((?:${VALUE})(?:\s*,\s*(?:${VALUE}))*\s*,?\s+(?:and|or)\s+(?:${VALUE}))\)?`, 'iu')

/** "in sand, sky and moss": the choices a clause gives, and the clause without them. */
function choicesIn(text: string, kind: ShopKind): { option: ProductOption; at: number; length: number } | null {
  const match = CHOICES.exec(text)
  if (!match) return null
  const values = match[1]!.split(/,|\s+(?:and|or)\s+/i).map((value) => value.trim()).filter(Boolean)
  // "in stock and 20 bowls" is no list of choices.
  if (values.length < 2 || values.length > 8 || values.some((value) => /^(stock|store|shop|total|all)\b/i.test(value) || (/^\d+$/.test(value.split(' ')[0]!) && !SIZES.test(value)))) return null
  const named = values.map((value) => (SIZES.test(value) && value.length <= 3 ? value.toUpperCase() : value.charAt(0).toUpperCase() + value.slice(1)))
  return { option: { name: optionNamed(values, kind), values: [...new Set(named)] }, at: match.index, length: match[0].length }
}

export interface ReadContext {
  kind: ShopKind
  /** What Da Vinci asked last: it says what a bare number is. */
  asking: 'products' | 'prices' | 'stock' | 'other'
  id: (n: number) => string
}

/** Someone thinking aloud ("so we have these… I mean… and then there is"): the AI follows it better than the rules do. */
export const thinkingAloud = (text: string): boolean =>
  text.split(/\s+/).length > 14 && /\b(i mean|i guess|i think|so we|so there|then there(?:'|’)?s?|let(?:'|’)?s say|kind of|sort of|basically|actually|you know|or so|maybe)\b/i.test(text)

export interface CatalogReading {
  items: CatalogItem[]
  currency: Currency | null
  /** What was understood, for Da Vinci to say back. */
  added: string[]
  removed: string[]
  priced: string[]
  counted: string[]
  renamed: string[]
}

/** True when the message said something about the catalog. */
export const understood = (reading: CatalogReading): boolean =>
  !!(reading.added.length || reading.removed.length || reading.priced.length || reading.counted.length || reading.renamed.length)

const ADDS = /^\W*also\b|\b(add|adding|also (?:sell|have|make)|another|one more|new product|we (?:also )?sell)\b/i
export const REMOVES = /\b(remove|delete|drop|take out|take off|get rid of|no more|without|leave out|scrap|forget)\b/i
/** "$12 a bottle", "$14 for 10 tabs": how much a price buys, not a product. */
const UNIT = /\b(?:(?:a|an|per|for (?:a|one))\s+(?:pack|packet|tube|box|bag|bottle|jar|piece|can|tin|bar|loaf|bunch|pair|kilo|kg|pound|lb|unit|item)|(?:for|per)\s+\d+\s*\p{L}+|\d+[- ]?(?:pack|tabs|pieces|pcs))\b/giu
const ALL = /\b(each|every ?thing|all(?: of them)?|both|apiece|every one|they(?:'|’)?re|they are)\b/i

/** Reads what a message says about the products. Every price and count in the result was in it. */
export function readCatalog(message: string, items: readonly CatalogItem[], context: ReadContext): CatalogReading {
  let list = items.map((item) => ({ ...item }))
  const result: CatalogReading = { items: list, currency: null, added: [], removed: [], priced: [], counted: [], renamed: [] }
  let text = withDigits(message).replace(/(\d),(\d{3})\b/g, '$1$2').replace(/(\d),(\d{2})(?=\s?(?:€|kr|eur|sek|$|\s))/gi, '$1.$2').replace(/[^\S\n]+/g, ' ').trim()

  // Asked how many: "six armchairs, ten nightstands".
  if (context.asking === 'stock') text = text.replace(/(^|[,;.]\s*|\band\s+)(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b(?!\s+(?:of|more)\b)/gi, (_all, before: string, word: string) => `${before}${COUNTS.indexOf(word.toLowerCase()) + 1}`)
  // Asked for prices: "mugs 28 bowls 34 vases 62", with nothing between them.
  if (context.asking === 'prices' && !moneyIn(text) && /^(?:\s*(?!and\b)[\p{L}'’ -]*\p{L}\s+\d+(?:\.\d+)?){2,}\s*[.!]?$/u.test(text)) text = text.replace(/(\d)\s+(?=\p{L})/gu, '$1, ')

  // "Call the mug Morning Mug", "rename the bowl to Soup Bowl".
  const rename = /\b(?:call|rename|name|change the name of)\s+(?:the\s+|my\s+)?(.+?)\s+(?:to|as|the|a|)\s*["“']?([A-Z][^"”.,;!?]*|["“'][^"”']+)["”']?(?=[.,;!?]|$)/.exec(text)
  if (rename) {
    const item = findProduct(list, rename[1]!)
    const name = productNameAsTyped(rename[2]!)
    if (item && name && name !== item.name) {
      item.name = name
      item.guess = false
      result.renamed.push(name)
      text = text.replace(rename[0], ' ')
    }
  }

  /** Choices are lists with commas of their own: they are lifted out before the message is cut at its commas. */
  const options: ProductOption[] = []
  for (let found = choicesIn(text, context.kind); found; found = choicesIn(text, context.kind)) {
    options.push(found.option)
    text = `${text.slice(0, found.at)}⟦${options.length - 1}⟧${text.slice(found.at + found.length)}`
  }

  const removing = REMOVES.test(text) && !moneyIn(text)
  const adding = ADDS.test(text)
  // "We have 80 lime and 50 cherry": the second number is a count as the first is.
  const counting = /\b(?:have|(?:we|i)(?:'|’)ve got|got|in stock|made)\b/i.test(text)
  const clauses = text.split(/\n|;|,|[.!?](?=\s|$)|\s+(?:and|plus|but|then)\s+/i)
    // "Mugs & bowls" are two products when both are known; "Lavender & Sage Candle" is one.
    .flatMap((clause) => (clause.includes(' & ') && clause.split(' & ').every((part) => findProduct(list, nounOf(part))) ? clause.split(' & ') : [clause]))
    .map((clause) => clause.trim()).filter(Boolean)
  const inThisMessage: CatalogItem[] = []
  /** A product may be named without a price only when that is what was asked, or while the list is all Da Vinci's own guess. */
  const naming = context.asking === 'products' || (list.length > 0 && list.every((item) => item.guess))
  const question = /\?\s*$/.test(text)
  /** Products named without a price yet: "mugs, bowls and vases at $28 each" prices all three. */
  let waiting: CatalogItem[] = []
  /** Da Vinci's own products the merchant said more about: theirs now, and the rest of the start stays. */
  const madeTheirs: string[] = []
  /** "$14 each", said before the products it is for. */
  let forAll: number | null = null
  /** "Small $18, large $32" of soy candles: a small one is a Small Soy Candle. */
  const range = list.length === 1 && list[0]!.guess ? list[0]!.name : ''
  const nameFor = (noun: string) => (range && (SIZES.test(noun) || HEATS.test(noun) || (!TASTES.includes(context.kind) && colorsNamedIn(noun).some((color) => color.name.toLowerCase() === noun.toLowerCase()))) ? productName(`${noun} ${range}`.replace(/\b(\w+) \1\b/i, '$1')) : productName(noun))
  const missing = (): CatalogItem[] => list.filter((item) => !item.parts && (context.asking === 'stock' ? item.stock === null : item.price === null))

  const setPrice = (item: CatalogItem, price: number) => {
    item.price = price
    item.guess = false
    if (!result.priced.includes(item.id)) result.priced.push(item.id)
  }
  const setStock = (item: CatalogItem, stock: number) => {
    item.stock = stock
    item.guess = false
    if (!result.counted.includes(item.id)) result.counted.push(item.id)
  }

  for (const raw of clauses) {
    let clause = raw
    const option = /⟦(\d+)⟧/.exec(clause)
    if (option) clause = clause.replace(option[0], ' ')

    const money = moneyIn(clause)
    if (money) {
      result.currency = money.currency
      clause = `${clause.slice(0, money.at)} ${clause.slice(money.at + money.length)}`.replace(UNIT, ' ')
    }
    let price = money?.price ?? null
    let stock: number | null = null
    const counted = /(?:^|\s)(\d{1,6})\s*(?:x\s|(?:pieces|pcs|units|items)?\s*(?:in stock|left|available|on hand|of each|of them|pieces|pcs|units)\b)/i.exec(clause) ?? /\b(?:have|got|made|stock(?: is|:)?|holding)\s+(?:about\s+|around\s+|only\s+)?(\d{1,6})\b/i.exec(clause)
    if (counted) {
      stock = Number(counted[1])
      clause = clause.replace(counted[1]!, ' ')
    }

    const everyone = ALL.test(clause)
    const bare = /(?:^|\s)(\d{1,7}(?:\.\d{1,2})?)(?=\s|$)/.exec(clause)
    if (bare && price === null && stock === null) {
      const number = Number(bare[1])
      const rest = nounOf(clause.replace(bare[1]!, ' '))
      const known = rest ? findProduct(list, rest) : undefined
      // "Mugs 28" after "what does each cost?" is a price; "40 mugs" is a count.
      const first = /^\s*\d/.test(clause)
      // "The armchair is 480": a price, and a product Da Vinci had not thought of.
      const lastly = naming && !first && /\d\s*[.!]?\s*$/.test(clause)
      if (context.asking === 'prices' && !counting && (known || !rest || lastly)) price = number
      // Asked for products: "the chair is 480 and the nightstand 190" says what they cost too.
      else if (context.asking === 'products' && !counting && lastly && /\b(?:is|are|at|costs?)\s+\d/i.test(text)) price = number
      // "Bump the salmon one up to 12", "mugs are 30".
      else if (known && context.asking !== 'stock' && !counting && !first && /\b(?:to|at|is|are|costs?|be|now)\s+\d/i.test(clause)) price = number
      else if (Number.isInteger(number) && (context.asking === 'stock' ? known || !rest : (known || counting) && first)) stock = number
      if (price !== null || stock !== null) clause = clause.replace(bare[1]!, ' ')
    }

    const noun = nounOf(clause)
    // "The set is $50": the one there is. ("Set the mug to $30" is about the mug.)
    let item = noun ? findProduct(list, noun) : /\b(?:the|that|this)\s+(?:set|bundle)\b/i.test(clause) ? list.find((each) => each.parts) : undefined

    if (removing) {
      if (item) {
        const gone = item
        list = list.filter((each) => each !== gone && !each.parts?.includes(gone.id))
        result.removed.push(gone.name)
      }
      continue
    }

    const named = !!noun && noun.split(' ').length <= 6 && /\p{L}{2}/u.test(noun) && !TALK.test(noun) && (price !== null || !LOOKS_TALK.test(noun))
    if (!item && named && (price !== null || adding || (naming && !question) || option) && list.filter((each) => !each.guess).length < MAX_PRODUCTS) {
      item = { id: context.id(list.length + inThisMessage.length), name: nameFor(noun), description: '', price: null, stock: null, option: null, photoIds: [], art: shapeFor(noun, context.kind) }
      list.push(item)
      result.added.push(item.id)
    }

    if (item) {
      // Da Vinci's own start says "Lamp"; "table lamps are $120" says which, in the merchant's words.
      if (item.guess && named && noun.split(' ').length > item.name.split(' ').length && !CHANGING.test(raw) && !noun.split(' ').some((word) => SMALL_WORDS.test(word))) {
        Object.assign(item, { name: nameFor(noun), art: shapeFor(noun, context.kind) })
        madeTheirs.push(item.id)
      }
      item.guess = false
      inThisMessage.push(item)
      if (option) {
        item.option = options[Number(option[1])]!
        if (!result.added.includes(item.id) && price === null && stock === null) result.renamed.push(item.name)
      }
      if (price !== null) {
        setPrice(item, price)
        if (everyone) waiting.forEach((each) => setPrice(each, price!))
        waiting = []
      } else if (item.price === null) waiting.push(item)
      if (stock !== null) setStock(item, stock)
      continue
    }

    // No product in the clause: "$14 each", "28, 34 and 62", "40 in stock".
    if (price !== null) {
      if (everyone && !waiting.length && !inThisMessage.length) {
        forAll = price
        continue
      }
      const targets = waiting.length ? (everyone ? waiting : waiting.slice(-1))
          : inThisMessage.length ? inThisMessage.slice(-1) : missing().slice(0, 1)
      targets.forEach((each) => setPrice(each, price!))
      if (waiting.length) waiting = waiting.filter((each) => !targets.includes(each))
    }
    if (stock !== null) {
      const targets = everyone || /\bof each\b/i.test(raw) ? list.filter((each) => !each.parts) : inThisMessage.length ? inThisMessage.slice(-1) : missing().slice(0, 1)
      targets.forEach((each) => setStock(each, stock!))
    }
    if (option && !noun) {
      const target = inThisMessage[inThisMessage.length - 1] ?? (list.filter((each) => !each.parts).length === 1 ? list.find((each) => !each.parts) : undefined)
      if (target) {
        target.option = options[Number(option[1])]!
        result.renamed.push(target.name)
      }
    }
  }

  if (forAll !== null) (result.added.length ? list.filter((item) => result.added.includes(item.id) && item.price === null) : list.filter((item) => !item.parts)).forEach((item) => setPrice(item, forAll!))
  // Da Vinci's own start gives way to the products the merchant names instead, and is theirs once they add to it.
  if (adding || removing) list.forEach((item) => { item.guess = false })
  else if (result.added.length) list = list.filter((item) => !item.guess)
  result.added.unshift(...madeTheirs)
  result.items = list
  return result
}

/** A name the merchant typed out: kept as they wrote it. */
export function productNameAsTyped(raw: string): string {
  const name = raw.replace(/[<>{}[\]\\"“”]/g, '').replace(/^['‘’]|['‘’]$/g, '').replace(/\s+/g, ' ').trim()
  return name ? (name.charAt(0).toUpperCase() + name.slice(1)).slice(0, PRODUCT_NAME_MAX) : ''
}

// ── Photos ───────────────────────────────────────────────────────────────────

/**
 * Puts new photos on products: by the file's name ("cherry.jpg"), by the product the message
 * names ("here are the bowls"), and then, with `inOrder`, one to each product still without.
 * Returns the ones it could not place, which stay with the brief for the merchant to put.
 */
export function placePhotos(items: readonly CatalogItem[], photos: readonly { id: string; name: string }[], text = '', inOrder = true): { items: CatalogItem[]; placed: number; left: number } {
  const list = items.map((item) => ({ ...item, photoIds: [...item.photoIds] }))
  const single = list.filter((item) => !item.parts)
  const meant = text ? single.filter((item) => stems(item.name).every((word) => stems(text).includes(word))) : []
  let placed = 0
  const left: string[] = []
  for (const photo of photos) {
    if (list.some((item) => item.photoIds.includes(photo.id))) continue
    const named = findProduct(single, photo.name.replace(/\.[a-z]+$/i, '').replace(/\d+/g, ' ')) ?? (meant.length === 1 ? meant[0] : undefined)
    if (named) {
      named.photoIds.push(photo.id)
      placed++
    } else left.push(photo.id)
  }
  if (inOrder) {
    for (const item of single.filter((each) => !each.photoIds.length)) {
      const id = left.shift()
      if (!id) break
      item.photoIds.push(id)
      placed++
    }
    // One product, several photos: they are all of it.
    if (single.length === 1) for (let id = left.shift(); id; id = left.shift()) {
      single[0]!.photoIds.push(id)
      placed++
    }
  }
  return { items: list, placed, left: left.length }
}

// ── A set ────────────────────────────────────────────────────────────────────

/** Taken off a set, against its parts bought one by one. An offer to the merchant, who can name another price. */
const SET_SAVING = 0.1

export interface SetIdea {
  name: string
  parts: string[]
  /** What the parts cost one by one. */
  apart: number
  price: number
}

/** A set of two worth offering: the two that cost the least together, so the first step up is a small one. Null when there are not two with a price. */
export function suggestSet(items: readonly CatalogItem[], wanted: readonly CatalogItem[] = []): SetIdea | null {
  const priced = items.filter((item) => !item.parts && item.price !== null)
  const pair = wanted.filter((item) => priced.includes(item)).length >= 2 ? wanted.filter((item) => priced.includes(item)).slice(0, 4) : [...priced].sort((a, b) => a.price! - b.price!).slice(0, 2).sort((a, b) => items.indexOf(a) - items.indexOf(b))
  if (pair.length < 2) return null
  const apart = pair.reduce((sum, item) => sum + item.price!, 0)
  const off = apart * (1 - SET_SAVING)
  // A round price for round prices, and always a saving.
  const price = pair.every((item) => Number.isInteger(item.price)) && apart >= 10 ? Math.floor(off) : Math.round(off * 100) / 100
  // "Small and Large Soy Candle Set": the words they end in alike are said once.
  const words = pair.map((item) => item.name.split(' '))
  let alike = 0
  while (words.every((each) => each.length > alike + 1 && each[each.length - 1 - alike] === words[0]![words[0]!.length - 1 - alike])) alike++
  const names = words.map((each, index) => (index < words.length - 1 ? each.slice(0, each.length - alike) : each).join(' '))
  return { name: productNameAsTyped(`${listed(names)} Set`), parts: pair.map((item) => item.id), apart, price }
}

export function setItem(idea: SetIdea, id: string): CatalogItem {
  return { id, name: idea.name, description: '', price: idea.price, stock: null, option: null, photoIds: [], art: 'set', parts: idea.parts }
}

/** "Everything in one: a mug and a bowl." What a set says about itself, true whatever is in it. */
export function describeSet(item: CatalogItem, items: readonly CatalogItem[]): string {
  const names = (item.parts ?? []).map((id) => items.find((each) => each.id === id)?.name.toLowerCase()).filter((name): name is string => !!name)
  return names.length ? `${listed(names.map(withArticle))}, together.`.replace(/^./, (first) => first.toUpperCase()) : ''
}

/** What a product says about itself when nothing better has been written: only what is known. */
export function describePlainly(item: CatalogItem, shop: string): string {
  const choices = item.option ? ` Comes in ${listed(item.option.values.map((value) => (/^[A-Z]{1,3}$/.test(value) ? value : value.toLowerCase())))}.` : ''
  return `${item.name} from ${shop}.${choices}`
}

// ── Words for lists ──────────────────────────────────────────────────────────

export const withArticle = (name: string): string =>
  PLURAL.test(name.split(' ').pop()!) || (/s$/.test(name) && !/ss$/.test(name)) || /\b(sauce|soda|coffee|tea|honey|soap|bread|jewelry|granola|water|lemonade|clothing|bedding|oil)$/i.test(name) ? name : `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`

/** "Matches are in", "the mug is out": whether a name is of one thing or of several. */
export const isMany = (name: string): boolean => PLURAL.test(name.split(' ').pop()!) || (/s$/i.test(name) && singular(name) !== name)

/** "a mug, a bowl and a vase". */
export const listed = (names: readonly string[]): string => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] ?? '')

/** "3 products and a set". */
export function catalogCount(items: readonly CatalogItem[]): string {
  const sets = items.filter((item) => item.parts).length
  const products = items.length - sets
  return [products ? `${products} ${products === 1 ? 'product' : 'products'}` : '', sets ? (sets === 1 ? 'a set' : `${sets} sets`) : ''].filter(Boolean).join(' and ')
}

export const withoutPrice = (items: readonly CatalogItem[]): CatalogItem[] => items.filter((item) => item.price === null)
export const withoutPhoto = (items: readonly CatalogItem[]): CatalogItem[] => items.filter((item) => !item.parts && !item.photoIds.length)
