// Which product a request names, and which of the shop's products that is. The words come first: a reader (price.ts,
// inStore.ts, stock.ts, draftOrder.ts) hands over what stands where a product is named, and it has to fit the
// catalogue word for word. A word that is in no product's name is never passed over: "the red Glide 350" is not the
// Glide 350. Pure — see tests/davinci/goods.test.ts.

import { COUNTS } from './words.ts'

/** `among`: what was listed with the question this answers, as the caller keys it. */
export type ProductNamed =
  /**
   * `every`: "every size of the rug", where its sizes have prices of their own. `own`: said in a request of its own while
   * something was listed, so it is one of those only when it fits one.
   */
  | { by: 'name'; name: string; every?: true; among?: string[]; own?: true }
  /** "It", "this product": the one just shown, or the one whose page is open. `nth`: "the second one" of a list. */
  | { by: 'shown'; nth?: number; among?: string[] }
  /** "All helmets", "everything": more than one at a time. */
  | { by: 'many'; said: string; among?: string[] }
  /** "No", to "Did you mean …?": another one, which is asked. */
  | { by: 'other' }

const NTH: Record<string, number> = { first: 1, '1st': 1, second: 2, '2nd': 2, third: 3, '3rd': 3, fourth: 4, '4th': 4, last: -1 }
const SHOWN = /^(?:it|this|that|them|these|those|(?:this|that|the|the same) (?:product|item|one)|its)$/i
/** "A product", "something": one is meant, and not said which. */
const NOT_SAID = /^(?:(?:a|an|any|one|some|my|the|another) )?(?:products?|items?|things?|something|one|stuff|units?|pieces?|stock|inventory|prices?)?$/i
const MANY = /^(?:all|everything|every (?:single )?(?:product|item|thing|price)\b|each\b|both\b|any\b)|^(?:my |our |the )?(?:whole|entire|full) (?:catalog(?:ue)?|store|shop|range|collection)\b|\b(?:products|items|prices|collection|category)$/i
const EVERY = /^(?:all|every|each)(?: of)?(?: the)? ?(?:sizes?|colou?rs?|variants?|formats?|versions?|flavou?rs?|options?|packs?)(?: of)?(?: the| my| our)? /i

/** What a product is called in a request, from the words that stand where it is named. Null when none is said. */
export function productSaid(phrase: string): ProductNamed | null {
  const t = phrase.trim().replace(/^[,:\s]+|[,:\s]+$/g, '')
  const nth = /^the (first|1st|second|2nd|third|3rd|fourth|4th|last) (?:one|product|item)$/i.exec(t)?.[1]
  if (nth) return { by: 'shown', nth: NTH[nth.toLowerCase()]! }
  if (SHOWN.test(t)) return { by: 'shown' }
  if (NOT_SAID.test(t)) return null
  if (EVERY.test(t)) return { by: 'name', name: named(t.replace(EVERY, '')), every: true }
  if (MANY.test(t)) return { by: 'many', said: t }
  return { by: 'name', name: named(t) }
}

/** The name without what stands around it: "the product “Glide 350”" is Glide 350. */
const named = (t: string): string => t.replace(/^(?:(?:the|a|an|my|our|your|this|that|product|item|sku|called|named|new)\b ?)+(?=\S)/i, '').replace(/ (?:products?|items?|units?)$/i, '').replace(/["“”]/g, '').replace(/'s?$/, '').trim() || t

/** What of a product a request can name. */
export interface Sellable {
  id: number
  name: string
  sku: string
  /** The stores that sell it, by name: "Vitaheal (demo)". */
  stores: readonly string[]
  variants: ReadonlyArray<{ id: number; title: string; sku: string }>
}
/** A product that fits, and which of its sizes and colors; without `variants`, all of it. */
export interface Fit { id: number; variants?: number[] }

const plain = (text: string): string => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/['’]/g, '')
/** The words of a name, and each one that is written with a hyphen or a slash as one word too: "e", "bike" and "ebike". */
function wordsIn(text: string): Set<string> {
  const words = new Set<string>()
  for (const piece of plain(text).split(/[^\p{L}\p{N}+/.-]+/u)) {
    const parts = piece.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
    for (const part of parts) words.add(part)
    if (parts.length > 1) words.add(parts.join(''))
  }
  return words
}
const inOrder = (text: string): string[] => plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean)
const whole = (text: string): string => inOrder(text).join(' ')
/** "Helmets" is said of a helmet, "boot" of boots. */
const same = (a: string, b: string): boolean => a === b || (COUNTS[a] !== undefined && a !== 'a' && String(COUNTS[a]) === b) || (a.length > 2 && b.length > 2 && (a === `${b}s` || b === `${a}s` || a === `${b}es` || b === `${a}es`))
const has = (words: Set<string>, word: string): boolean => words.has(word) || [...words].some((other) => same(word, other))
/** Said beside a name, and no part of one: "the black one in size M". */
const SMALL = /^(?:the|a|an|my|our|of|in|for|with|and|on|x|by|size|sizes|color|colour|colors|colours|flavor|flavour|one|ones|version|variant|sku|store|shop|from|at|coloured|colored)$/
const SIZES: Record<string, string> = { small: 's', medium: 'm', large: 'l', xsmall: 'xs', xlarge: 'xl' }
const sized = (text: string): string => text.replace(/\bextra[- ]?small\b/gi, 'xs').replace(/\bextra[- ]?large\b/gi, 'xl')

/**
 * The products a name fits: every word of it is in the product's name, its SKU, its store's name, or the name of one
 * of its sizes or colors. A name said in full is that product, whatever else has those words in it.
 */
export function productsCalled(said: string, list: readonly Sellable[]): Fit[] {
  const key = whole(said)
  if (!key) return []
  const bySku = list.flatMap((product): Fit[] => {
    // A size's own SKU is that size, though the product goes by the SKU of its first one.
    const variants = product.variants.filter((variant) => variant.sku && whole(variant.sku) === key).map(({ id }) => id)
    if (variants.length) return [{ id: product.id, ...(product.variants.length > 1 ? { variants } : {}) }]
    return whole(product.sku) === key ? [{ id: product.id }] : []
  })
  if (bySku.length) return bySku
  const exact = list.filter((product) => whole(product.name) === key)
  if (exact.length) return exact.map(({ id }) => ({ id }))

  const words = inOrder(sized(said))
  return list.flatMap((product): Fit[] => {
    const own = ownWords(product)
    const stores = wordsIn(product.stores.join(' ').replace(/\(demo\)/gi, ''))
    // One word of the product itself at least: "the black one" names none.
    if (!words.some((word) => !SMALL.test(word) && has(own, word))) return []
    const left = words.filter((word) => !has(own, word) && !stores.has(word) && !SMALL.test(word))
    if (!left.length) return [{ id: product.id }]
    const variants = variantsCalled(left, product.variants)
    return variants.length ? [{ id: product.id, ...(variants.length < product.variants.length ? { variants } : {}) }] : []
  })
}

/** The words of a product's name and of its SKU. A piece that only one of its sizes or colors has in its SKU ("XS", "8") is not the product's. */
function ownWords({ name, sku, variants }: Sellable): Set<string> {
  const all = variants.length > 1 ? variants.map((variant) => new Set(inOrder(variant.sku))) : []
  return wordsIn(`${name} ${inOrder(sku).filter((piece) => all.every((pieces) => pieces.has(piece))).join(' ')}`)
}

/** What of a name that fits nothing is not in the name of the product it comes closest to. */
export function notInName(said: string, near: Sellable): string[] {
  const own = ownWords(near)
  const stores = wordsIn(near.stores.join(' '))
  return inOrder(sized(said)).filter((word) => !has(own, word) && !stores.has(word) && !SMALL.test(word) && !near.variants.some(({ title }) => has(wordsIn(title), word)))
}
/** Said of a change, and in no product's name: "five brass bells from Bondi", "the Glide 350 up by". A phrase that holds one was read wrong. */
const NO_NAME = /^(?:to|off|up|down|per|each|apiece|only|until|till|but|not|no|if|when|than|plus|minus|every|both|them|their|again|back|another|extra|more|less|because|since|now|today|tomorrow|please|x\d+|\d+x|half|dozen|couple|hundred|thousand)$/
export function isMisread(said: string, near: Sellable): boolean {
  const t = plain(said)
  const strange = notInName(said, near)
  // A number in front of the name counts it. One that is part of it ("the Glide 360") is a slip.
  const [first] = inOrder(said)
  return /[$€£%@]/.test(t) || / (?:from|to|for|by|at) \S/.test(t) || strange.some((word) => NO_NAME.test(word)) || (!!first && strange.includes(first) && (/^\d+$/.test(first) || COUNTS[first] !== undefined))
}

/** The sizes and colors that have every one of these words. */
export function variantsCalled(words: readonly string[], variants: Sellable['variants']): number[] {
  const wanted = words.flatMap((word) => inOrder(sized(word))).filter((word) => !SMALL.test(word))
  if (!wanted.length || variants.length < 2) return []
  return variants.filter(({ title }) => {
    const own = wordsIn(title)
    return wanted.every((word) => has(own, word) || (SIZES[word] !== undefined && own.has(SIZES[word]!)))
  }).map(({ id }) => id)
}

/** Of what was just listed, what an answer means: the ones with every word of it ("the sand one", "size L"), or the one in that place ("2", "first"). */
export function pickedFrom<T extends { name: string }>(said: string, listed: readonly T[]): T[] {
  const exact = listed.filter(({ name }) => whole(name) === whole(said))
  if (exact.length) return exact
  const place = /^(?:the )?(?:(?:number|no\.?|option|#) ?)?(\d|first|1st|second|2nd|third|3rd|fourth|4th|last)(?: one)?$/i.exec(said.trim())?.[1]?.toLowerCase()
  if (place) {
    // "8", of sizes 7 to 11, is a size.
    const called = listed.filter(({ name }) => name.toLowerCase().split(/\s+/).includes(place))
    if (called.length === 1) return called
    const nth = NTH[place] ?? Number(place)
    const shown = listed.slice(0, 4)
    const one = nth < 0 ? shown[shown.length - 1] : shown[nth - 1]
    return one ? [one] : []
  }
  const words = inOrder(sized(said)).filter((word) => !SMALL.test(word))
  if (!words.length) return []
  return listed.filter(({ name }) => {
    const own = wordsIn(name)
    return words.every((word) => has(own, word) || (SIZES[word] !== undefined && own.has(SIZES[word]!)))
  })
}

/** The words of a name that were said: "brass bells", of the Village Brass Handlebar Bell. */
export function sharedWords(name: string, said: string): string[] {
  const words = wordsIn(said)
  return inOrder(name).filter((word) => (word.length > 2 || /\d/.test(word)) && !SMALL.test(word) && has(words, word))
}

/** The products that share most words with a name that fits none: "did you mean". */
export function closest(said: string, list: readonly Sellable[], most = 3): number[] {
  const words = inOrder(said).filter((word) => !SMALL.test(word) && word.length > 1)
  const scored = list.map((product) => ({ id: product.id, score: words.filter((word) => has(wordsIn(product.name), word)).length })).filter(({ score }) => score > 0)
  const best = Math.max(0, ...scored.map(({ score }) => score))
  const top = scored.filter(({ score }) => score === best)
  // One word in common with half the catalogue ("scooter") suggests nothing.
  return top.length > most ? [] : top.map(({ id }) => id)
}
