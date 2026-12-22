/**
 * A candy wholesaler's answers (the confectionery profile): what a product's label says
 * about its allergens, ingredients, dietary needs, nutrition, case pack and shelf life,
 * read from its own specification rows; the store's minimum trade order and how to open
 * a business account, from the store's trade settings (`AssistantContext.trade`); and, on a
 * store that shows prices to approved trade buyers only, that prices are theirs alone.
 * Every allergen answer ends by sending the shopper to the label on the case. Nothing here
 * names a price: a question about one is left to the rest of the assistant while the
 * shopper sees prices.
 *
 * Pure, with relative `.ts` imports only, so `npm run test:chatbot` runs it in Node.
 */

import type { ConfectioneryKnowledge } from './assistantProfiles.ts'
import type { AssistantContext, AssistantProduct, AssistantReply, AssistantState } from './storeAssistant.ts'
import { bestEntry, keywords } from './previewResponder.ts'

export interface CandyTurn {
  replies: AssistantReply[]
  /** The product the answer was about, so a follow-up ("And its ingredients?") needs no name. */
  productId?: number
}

// ── What a message asks ──────────────────────────────────────────────────────

const MINIMUM = /\b(minimum|min\.? order|smallest order|order minimum|least (i|we|you) (can|must|need to|have to) (order|spend|buy)|how much (do|must|should) (i|we) (need to |have to )?(order|spend|buy))\b/
const TRADE_ACCOUNT = /\b(business accounts?|trade accounts?|wholesale accounts?|open (an|a) account|apply\w*|applications?|become a (stockist|retailer|reseller|customer)|stock your (candy|products)|buy wholesale|set up an account)\b/
/** Within a question about a business account: where an application stands. */
const STATUS = /\b(status|approved|heard back|hear back|waiting|pending|decision|still open)\b/
const PRICE = /\b(prices?|pricing|cost\w*|how much (is|are|does|do|for)|price list|cheap\w*|expensive)\b/

const ALLERGENS = /\b(allerg\w*|nuts?|peanuts?|hazelnuts?|almonds?|tree ?nuts?|milk|dairy|lactose|gluten|wheat|soy|soya|eggs?|sesame|fish|shellfish)\b/
const DIETARY = /\b(vegan|vegetarian|plant[- ]based|gelatine?|pork|beef|palm( oil)?)\b/
const INGREDIENTS = /\b(ingredients?|what('?s| is) in(side)? (it|them|this|that|the|these|those)|made (of|from|with)|colou?rs?|colou?rings?|additives?|e-?numbers?|flavou?rings?)\b/
const NUTRITION = /\b(nutrition\w*|calories|kcal|kj|energy|how much sugar|sugar content|carbs?|carbohydrates?|protein|fat|salt content)\b/
const CASE_PACK = /\b(case ?packs?|how many (bags|tubs|units|pieces|cases)|in (a|the|each) case|per case|pack sizes?|pallets?|net weight|weigh\w*|how (big|heavy|large)|single (bags?|tubs?|units?)|by the bag|individual bags?)\b/
const SHELF_LIFE = /\b(shelf[- ]?life|best[- ]before|expir\w*|use[- ]by|how long (does|do|will|can|would) (it|they|this|these|that|those|the \w+) (last|keep|stay)|keep (for|fresh)|how (should|do|can) (i|we) store|storage|stor(e|ed|ing) (it|them))\b/
const ARTICLE = /\b(article (number|no\.?)|art\.? ?no|gtin|ean|barcodes?|upc|sku)\b/

/** Narrowing a candy sold in both formats to the one asked about. */
const TUB = /\b(tubs?|pick[- ]?(and|n|&)[- ]?mix|loose|kg)\b/
const BAG = /\b(bags?|bagged)\b/

type Fact = 'allergens' | 'dietary' | 'ingredients' | 'nutrition' | 'casePack' | 'shelfLife' | 'article'

/** The facts a question asks for, in the order the answer gives them. Ingredients include the allergens. */
function factsAsked(text: string): Fact[] {
  const asked: Fact[] = []
  const ingredients = INGREDIENTS.test(text)
  if (ALLERGENS.test(text) && !ingredients) asked.push('allergens')
  if (DIETARY.test(text)) asked.push('dietary')
  if (ingredients) asked.push('ingredients')
  if (NUTRITION.test(text)) asked.push('nutrition')
  if (CASE_PACK.test(text)) asked.push('casePack')
  if (SHELF_LIFE.test(text)) asked.push('shelfLife')
  if (ARTICLE.test(text)) asked.push('article')
  return asked
}

// ── Which product ────────────────────────────────────────────────────────────

/** Words a candy's name shares with many others ("sour", "milk"): one of them alone names no candy. */
const GENERIC = new Set(['sour', 'licorice', 'foam', 'chocolate', 'milk', 'gummy', 'gummi', 'fruit', 'sugar', 'free', 'mix', 'vegan', 'sweet', 'salty', 'candy'])

/** The candy a product is, whatever it is packed in: "Sour Raspberry Hearts, 2.5 kg tub" is Sour Raspberry Hearts. */
export function candyName(product: Pick<AssistantProduct, 'name'>): string {
  return product.name.split(',')[0]!.trim()
}

/**
 * The products a message names: those of the candy whose name it says best, by two words
 * or by one only that candy's name has ("toffee"); a tub or a case of bags when it says
 * which. Empty when it names none.
 */
function namedProducts(text: string, products: readonly AssistantProduct[]): AssistantProduct[] {
  const said = new Set(keywords(text))
  const scored = products.map((product) => {
    const words = keywords(candyName(product)).filter((w, i, all) => all.indexOf(w) === i)
    const hits = words.filter((w) => said.has(w))
    return { product, score: hits.length, distinct: hits.some((w) => !GENERIC.has(w)) }
  })
  const best = Math.max(0, ...scored.map((s) => s.score))
  const named = scored.filter((s) => s.score === best && (best >= 2 || (best === 1 && s.distinct))).map((s) => s.product)
  if (!named.length) return []
  const tubs = named.filter((p) => p.collections.includes('Pick and mix'))
  const bags = named.filter((p) => p.collections.includes('Bags'))
  if (TUB.test(text) && tubs.length) return tubs
  if (BAG.test(text) && bags.length) return bags
  return named
}

/**
 * The message without the name of the candy it names, so "milk chocolate" in a name is not a
 * question about milk: each run of the name's words, each word once, that is two words long or
 * holds a word only that name has. A lone common word ("milk" in "Does the toffee contain milk?")
 * stays, as part of the question.
 */
function withoutNames(text: string, named: readonly AssistantProduct[]): string {
  const name = new Set(named.flatMap((p) => candyName(p).toLowerCase().match(/[a-z]+/g) ?? []))
  const tokens = text.split(/([a-z]+)/)
  const runs: number[][] = []
  let run: number[] = []
  const close = () => {
    if (run.length) runs.push(run)
    run = []
  }
  tokens.forEach((token, i) => {
    if (!/^[a-z]+$/.test(token)) {
      // Spaces and hyphens join a name's words ("sugar-free fruit drops"); anything else ends the run.
      if (/[^\s-]/.test(token)) close()
      return
    }
    if (!name.has(token) || run.some((j) => tokens[j] === token)) close()
    if (name.has(token)) run.push(i)
  })
  close()
  for (const words of runs) {
    if (words.length >= 2 || words.some((i) => !GENERIC.has(tokens[i]!.replace(/(ing|es|s)$/, '')))) for (const i of words) tokens[i] = ' '
  }
  return tokens.join('')
}

// ── Reading a product's label ────────────────────────────────────────────────

/** A specification row's value, by its label ("Allergens"); empty when the product has none. */
function row(product: AssistantProduct, label: string): string {
  return product.specs?.find((spec) => spec.label.toLowerCase() === label.toLowerCase())?.value.trim() ?? ''
}

const sentence = (text: string): string => (/[.!?]$/.test(text) ? text : `${text}.`)

const lower = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1)

/**
 * "Contains milk and soy. May contain hazelnuts." from the two rows ("Milk and soy",
 * "Hazelnuts"); "None of the major food allergens" is said as such, and "Nothing else" adds nothing.
 */
function allergenLine(product: AssistantProduct): string {
  const contains = row(product, 'Allergens')
  const may = row(product, 'May contain')
  return [
    contains && `Contains ${sentence(lower(contains))}`,
    may && !/^nothing/i.test(may) ? `May contain ${sentence(lower(may))}` : '',
  ].filter(Boolean).join(' ')
}

/** One candy's answer to one fact, or '' when its label does not say. */
function factLine(fact: Fact, product: AssistantProduct, text: string): string {
  const candy = candyName(product)
  switch (fact) {
    case 'allergens': {
      const line = allergenLine(product)
      return line ? `${candy}: ${line}` : ''
    }
    case 'ingredients': {
      const ingredients = row(product, 'Ingredients')
      return ingredients ? `Ingredients of ${candy}: ${sentence(ingredients)} ${allergenLine(product)}`.trim() : ''
    }
    case 'dietary': {
      const dietary = row(product, 'Dietary')
      if (!dietary) return ''
      const ingredients = row(product, 'Ingredients')
      const gelatin = /gelatin \((\w+)\)/i.exec(ingredients)?.[1]
      const notes = [
        /\bvegan\b/.test(text) && !/\bvegan\b/i.test(dietary) ? 'It isn’t vegan.' : '',
        gelatin ? `It contains ${gelatin.toLowerCase()} gelatin.` : '',
        /\bpalm\b/i.test(ingredients) ? 'It contains palm oil.' : '',
      ].filter(Boolean)
      return [`${candy}: ${sentence(dietary)}`, ...notes].join(' ')
    }
    case 'nutrition': {
      const nutrition = row(product, 'Nutrition per 100 g')
      return nutrition ? `Per 100 g of ${candy}: ${sentence(nutrition)}` : ''
    }
    case 'casePack': {
      const pack = row(product, 'Case pack')
      if (!pack) return ''
      const net = row(product, 'Net weight')
      const pallet = row(product, 'Cases per pallet')
      return [`${product.name}: ${pack}${net ? `, ${net}` : ''}.`, pallet ? `A pallet holds ${pallet}.` : ''].filter(Boolean).join(' ')
    }
    case 'shelfLife': {
      const life = row(product, 'Shelf life')
      if (!life) return ''
      const storage = row(product, 'Storage')
      return [`${candy} keeps for ${sentence(life)}`, storage ? `Store it ${sentence(lower(storage))}` : ''].filter(Boolean).join(' ')
    }
    case 'article': {
      const article = row(product, 'Article number')
      const gtin = row(product, 'GTIN')
      return article || gtin ? `${product.name}: ${[article && `article number ${article}`, gtin && `GTIN ${gtin}`].filter(Boolean).join(', ')}.` : ''
    }
  }
}

/** Facts that are the candy's, the same in a tub and in a case of bags: answered once per candy. */
const CANDY_FACTS: readonly Fact[] = ['allergens', 'dietary', 'ingredients', 'nutrition', 'shelfLife']

/** The store's own words on a fact asked about no product in particular. */
const ENTRY_WORDS: Partial<Record<Fact, string>> = {
  allergens: 'allergens ingredients',
  ingredients: 'allergens ingredients',
  casePack: 'case packs pallets',
  shelfLife: 'shelf life best before',
}

// ── The answer ───────────────────────────────────────────────────────────────

/**
 * What a candy wholesaler's assistant says to a message, or null when it is not about
 * the minimum order, a business account, a hidden price or what a product's label says
 * (and a dietary need without a product is a request for suggestions, left to the rest).
 */
export function candyAnswer(message: string, ctx: AssistantContext, state: AssistantState, knowledge: ConfectioneryKnowledge): CandyTurn | null {
  const text = message.trim().toLowerCase()
  const trade = ctx.trade

  if (trade && MINIMUM.test(text)) {
    return { replies: [{ kind: 'text', topic: 'Minimum order', text: trade.minOrder ? `Trade orders start at ${trade.minOrder}, before tax. Mix any tubs and cases you like to reach it.` : 'There’s no minimum order.' }] }
  }

  if (trade && TRADE_ACCOUNT.test(text)) {
    const reply: AssistantReply = trade.approved
      ? { kind: 'text', topic: 'Business accounts', text: knowledge.approved, link: { label: 'Quick order', href: '/quick-order' } }
      : STATUS.test(text)
        ? { kind: 'text', topic: 'Business accounts', text: knowledge.status, link: { label: 'Your account', href: '/account' } }
        : trade.applying
          ? { kind: 'text', topic: 'Business accounts', text: knowledge.apply, link: { label: 'Apply for a business account', href: '/trade/apply' } }
          : { kind: 'text', topic: 'Business accounts', text: knowledge.closed, link: { label: 'Contact us', href: '/page/contact' } }
    return { replies: [reply] }
  }

  const named = namedProducts(text, ctx.products)
  const asked = factsAsked(withoutNames(text, named))
  if (asked.length) {
    const page = [ctx.currentProductId, state.productId].map((id) => ctx.products.find((p) => p.id === id)).find(Boolean)
    // "Which candy is vegan?" asks for suggestions even on a product page; "Is it vegan?" is about the page.
    const browsing = asked.every((fact) => fact === 'dietary') && /\b(which|do you (have|sell|make|carry))\b/.test(text) && !/\b(it|this|that|them|these|those)\b/.test(text)
    const products = named.length ? named : page && !browsing ? [page] : []
    // A dietary need with no product in mind ("Do you have vegan candy?") asks for suggestions.
    if (!products.length && asked.every((fact) => fact === 'dietary')) return null
    if (!products.length) {
      const words = asked.map((fact) => ENTRY_WORDS[fact]).find(Boolean)
      const entry = words ? bestEntry(words, ctx.entries) : null
      const url = (entry as (typeof ctx.entries)[number] | null)?.url
      return entry
        ? { replies: [{ kind: 'answer', text: entry.text, source: entry.source, ...(url ? { link: { label: `Read: ${entry.title}`, href: url } } : {}) }] }
        : { replies: [{ kind: 'text', text: knowledge.askProduct }] }
    }
    const lines: string[] = []
    for (const fact of asked) {
      // Ingredients already carry the allergens.
      if (fact === 'allergens' && asked.includes('ingredients')) continue
      const seen = new Set<string>()
      for (const product of products.slice(0, 3)) {
        const key = CANDY_FACTS.includes(fact) ? candyName(product) : product.name
        if (seen.has(key)) continue
        seen.add(key)
        const line = factLine(fact, product, text)
        if (line) lines.push(line)
      }
    }
    if (!lines.length) return { replies: [{ kind: 'text', text: `${products[0]!.name}’s page doesn’t say. Write to us and we’ll find out for you.`, link: { label: 'Contact us', href: '/page/contact' } }], productId: products[0]!.id }
    if (asked.includes('allergens') || asked.includes('ingredients')) lines.push(knowledge.labelNote)
    return { replies: [{ kind: 'text', topic: asked.includes('allergens') || asked.includes('ingredients') ? 'Allergens' : 'Product facts', text: lines.join(' ') }], productId: products[0]!.id }
  }

  if (trade && !trade.pricesShown && PRICE.test(text)) {
    return {
      replies: [{
        kind: 'text',
        topic: 'Prices',
        text: knowledge.pricesHidden,
        link: trade.applying ? { label: 'Apply for a business account', href: '/trade/apply' } : { label: 'Sign in', href: '/account' },
      }],
    }
  }

  return null
}
