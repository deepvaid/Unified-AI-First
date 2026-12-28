// "Hide the Trail Lamp from the store", "publish the Apex Pro", and the questions that only look: "how many Glide 350
// do we have?", "what does it cost?". Pure — see tests/davinci/goods.test.ts.

import { productSaid, type ProductNamed } from './products.ts'
import { COUNT, LATER, masked, request } from './words.ts'

export interface StoreAsk {
  job: 'set-shown'
  product: ProductNamed | null
  /** Into the store, or out of it. */
  shown: boolean
  /** Back to a draft: "unpublish it". Without it, a product is hidden and stays published. */
  draft?: true
  /** A store or a marketplace that was named: "Amazon". */
  where?: string
  /** "Remove it from the store": hiding deletes nothing, and that is said. */
  removes?: true
  unclear?: string
  also?: string[]
}

/** One product, looked at: what it costs, what is in stock and where, whether shoppers see it. */
export interface LookAsk {
  job: 'find-product'
  product: ProductNamed | null
  about: 'stock' | 'price' | 'product'
  /** The place it was asked about: "in Bondi". */
  at?: string
}

export interface StoreRead { ask: StoreAsk; sure: boolean }

const made = (pattern: string) => new RegExp(`^${pattern}$`, 'iu')
const P = '(?<p>.+?)'
const STORE = "(?:(?:the|my|our|your|this) )?(?:(?:online|web|internet|public) )?(?:stores?|shops?|store ?fronts?|web ?sites?|sites?|web ?shops?|web ?stores?|catalog(?:ue)?)"
/** Where: the store, or a name that is looked up. */
const IN = (words: string) => `(?: (?:${words}) (?<w>.+?))?`
const AGAIN = '(?: (?:again|back|once more))?'

const HIDES: Array<{ says: RegExp; draft?: true; removes?: true }> = [
  { says: made(`hide ${P}${IN('from|in|on')}`) },
  { says: made(`(?:un-?list|de-?list) ${P}${IN('from|on|in')}`) },
  { says: made(`un-?publish ${P}${IN('from|on|in')}`), draft: true },
  { says: made(`(?:remove|drop) ${P} (?:from|off|out of) (?<w>.+?)`), removes: true },
  { says: made(`(?:take|pull|get) ${P} (?:off|out of|from|down from|off of) (?<w>.+?)`) },
  { says: made(`(?:take|pull) ${P} (?:off-?line|down)`) },
  { says: made(`(?:stop|quit|no longer) (?:sell(?:ing)?|show(?:ing)?|list(?:ing)?|offer(?:ing)?) ${P}${IN('in|on|from|to|at')}`) },
  { says: made(`(?:don't|do not) (?:sell|show|list|offer) ${P}(?: (?:any ?more|any longer))?${IN('in|on|at')}(?: (?:any ?more|any longer))?`) },
  { says: made(`make ${P} (?:invisible|hidden|private|unavailable|not visible)${IN('in|on|to')}`) },
  { says: made(`(?:set|mark|change|turn|switch|move|put|save) ${P} (?:to|as|back to|into|back into|in) (?:a )?(?:draft|unpublished)(?: status| mode)?`), draft: true },
  { says: made(`(?:set|mark|change|turn|switch) ${P} (?:to|as) hidden`) },
]
const SHOWS: Array<{ says: RegExp; needsStore?: true }> = [
  { says: made(`un-?hide ${P}${IN('in|on')}`) },
  { says: made(`(?:re-?publish|publish|re-?list) ${P}${AGAIN}${IN('in|on|to')}${AGAIN}`) },
  { says: made(`(?:show|list|put|display|bring|get|offer|sell|add|start selling|start showing) ${P}${AGAIN} (?:in|on|to|into|at) (?<w>${STORE})${AGAIN}`), needsStore: true },
  { says: made(`(?:show|sell|list|offer) ${P} again${IN('in|on')}`) },
  { says: made(`(?:bring|put|get|take) ${P} back(?: (?:up|online|on-?line))?${IN('in|on|to|into')}`) },
  { says: made(`start (?:selling|showing|listing|offering) ${P}${AGAIN}${IN('in|on')}`) },
  { says: made(`make ${P} (?:visible|available|public|live|active)${AGAIN}${IN('in|on|to')}`) },
  { says: made(`(?:set|mark|change|turn|switch) ${P} (?:to|as|back to) (?:published|live|active|visible|public)`) },
]

/** What a store has beside its products: its pages and what is on them. */
const PART_OF_A_STORE = /\b(?:banners?|menus?|pages?|headers?|footers?|sections?|reviews?|ratings?|pictures?|images?|photos?|videos?|logos?|chat ?bots?|chat|widgets?|charts?|graphs?|tiles?|bars?|pop-?ups?|forms?|blogs?|posts?|prices?|buttons?|links?|categor(?:y|ies)|collections?|filters?|announcements?|countdown|badges?|stock|search|cart|checkout|languages?|currenc(?:y|ies)|themes?|fonts?|texts?|titles?|tags?|side ?bar|drawers?|columns?|fields?|orders?|customers?|contacts?|coupons?|campaigns?|journeys?|segments?|emails?|sales|revenue|visits?|traffic|figures?|numbers?|discounts?|codes?|shipping|store|shop|website|site|dashboards?|reports?|apps?|domains?|accounts?|messages?|notifications?)\b/i
/** Where a product can be taken from as well: "the dashboard", "the summer collection". */
const NO_STORE = /\b(?:orders?|dashboards?|pages?|lists?|reports?|menus?|side ?bar|e-?mails?|campaigns?|newsletters?|segments?|journeys?|carts?|collections?|categor(?:y|ies)|plans?|kits?|bundles?|stock|inventory)\b/i
const NO_REQUEST = /^(?:how|why|what|when|where|which|who|should|shall|is|are|am|was|were|does|did|has|if|whether|never|explain|tell me)\b/i
const A_STORE = new RegExp(`^${STORE}$`, 'i')
/** "Until Monday", "for now": hidden is hidden until it is shown again. */
const WHEN = /[ ,]+((?:until|till|til|from (?:mon|tues|wednes|thurs|fri|satur|sun|tomorrow)|starting|for (?:a|one|two|\d+) (?:day|week|month)s?|this (?:week|month|weekend)|next|on (?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|tonight|over the) ?.*)$/i
const FOR_NOW = /[ ,]+(?:for a while|temporarily|again|because .*|since .*|as it .*|it's .*|it is .*|they're .*)$/i
/** "3 brass bells", "10%", "$20": a number of units, or money. "10-inch tyre" is a name. */
const AN_AMOUNT = new RegExp(`^(?:(?:${COUNT}|a few|some) \\S|[$€£] ?\\d|\\d+(?:[.,]\\d+)? ?(?:%|percent|per cent|dollars?|bucks|usd)|half(?: |$)|${COUNT}$)`, 'i')

/** What a sentence says of a product's place in the store; null when it is about something else. */
export function shownAsked(text: string): StoreRead | null {
  const { t: whole, back: quoted } = masked(request(text))
  let t = whole
  if (NO_REQUEST.test(t)) return null
  let unclear = WHEN.exec(t)?.[1]
  if (unclear) t = t.slice(0, t.length - unclear.length).replace(/[ ,]+$/, '')
  const again = / again$/i.test(t)
  if (!again) {
    const why = FOR_NOW.exec(t)?.[0]
    // "It's only for the weekend" is a time, and no reason.
    if (why && (LATER.test(why) || /\b(?:only|just) (?:for|on|in|at)\b|\bfor (?:the|a|one|two|\d+) (?!while\b)/i.test(why))) unclear ??= why.replace(/^[ ,]+/, '')
    if (why) t = t.slice(0, t.length - why.length)
  }
  const read = (says: RegExp) => says.exec(t)?.groups
  const [out, hides] = first(HIDES, read)
  const [back, shows] = out ? [undefined, undefined] : first(SHOWS, read)
  const found = out ?? back
  if (!found) return null
  // "Hide the boot in size 8", "hide the tee in navy from the store": the size and the color are the product's.
  const [, size, store] = /^((?:size|colou?r|flavou?r) .+?)(?: (?:from|in|on|off) (.+))?$/i.exec(found.w ?? '') ?? /^(.+?) from (.+)$/i.exec(found.w ?? '') ?? []
  const w = size ? store : found.w
  const phrase = `${found.p!.trim()}${size ? ` in ${size}` : ''}`
  // "Take 3 off the Glide 350" is stock, "take 10% off" a price. "Remove all brass bells from Bondi" is for the caller, who knows the places.
  if ((AN_AMOUNT.test(phrase) && !/^(?:all|every|everything)\b/i.test(phrase)) || NO_STORE.test(w ?? '')) return null
  if (PART_OF_A_STORE.test(phrase.replace(/^(?:the |this |that )?(?:product|item) /i, ''))) return null
  // "Add a new item to my store", "sell a candle online": something the shop does not have yet.
  if ((!out && /^(?:an?|some|new|another|more) /i.test(phrase)) || /^(?:me|us|you|him|her)(?: |$)/i.test(phrase)) return null
  const where = w && !A_STORE.test(w) ? w.replace(/^(?:(?:in|at|on) )?(?:(?:the|my|our) )?/i, '').replace(/ (?:store|shop|channel|marketplace)$/i, '') : undefined
  const product = productSaid(quoted(phrase))
  const said = !!w || !!shows?.needsStore || !!hides?.draft || /\b(?:products?|items?)\b/i.test(phrase) || /\bpublished\b/i.test(t)
  // "Remove Tom Brady from my account": somebody who signs in, and no product.
  if (where && /^(?:my |our |the |this )?(?:account|team|users?|user list|workspace|staff)$/i.test(where)) return null
  return {
    ask: {
      job: 'set-shown', product, shown: !out,
      ...(hides?.draft ? { draft: true as const } : {}), ...(where ? { where } : {}), ...(hides?.removes ? { removes: true as const } : {}), ...(unclear ? { unclear: quoted(unclear) } : {}),
    },
    sure: said && product !== null,
  }
}
function first<T extends { says: RegExp }>(list: T[], read: (says: RegExp) => Record<string, string> | undefined): [Record<string, string>, T] | [undefined, undefined] {
  for (const entry of list) {
    const found = read(entry.says)
    if (found) return [found, entry]
  }
  return [undefined, undefined]
}

/** The request in the words shownAsked reads. */
export const shownSaid = ({ shown, draft }: Pick<StoreAsk, 'shown' | 'draft'>, name: string): string =>
  shown ? `Show “${name}” in the store` : draft ? `Unpublish “${name}”` : `Hide “${name}” from the store`

// ── One product, looked at ───────────────────────────────────────────────────

const AT = '(?: (?:in|at) (?<at>.+?))?'
const HAVE = '(?:do (?:we|i|you) (?:still |currently )?have|have (?:we|i|you) (?:still )?got|(?:are|is) there)'
const LEFT = '(?:in stock|left|on hand|available|in total|altogether|to sell)'
const STOCK = '(?:(?:current )?(?:stock|inventory|quantity|availability)(?: levels?| counts?)?)'
const GIVE = "(?:what(?:'s| is|s| are)|check|show(?: me)?|tell me|give me|get|see|and)"
const LOOKS: Array<[RegExp, LookAsk['about']]> = [
  [made(`(?:and )?how (?:many|much(?: stock)?)(?: (?:units?|pieces?))?(?: of)?(?: (?<p>.+?))?? (?:${HAVE}|(?:are|is) (?:still )?${LEFT}|${LEFT})(?: (?:still )?${LEFT})*${AT}(?: (?:still )?${LEFT})*(?: (?:right )?now)?`), 'stock'],
  [made(`${GIVE} (?:the |our |my )*${STOCK} (?:of|for|on) ${P}${AT}`), 'stock'],
  [made(`${STOCK} (?:of|for|on) ${P}${AT}`), 'stock'],
  [made(`(?:${GIVE} )?(?<p>(?!(?:is|are|do|does|where|which|hide|take|remove|set|move|add|adjust|update|count|low)\\b).+?)(?<! in| of| on| the| my| our)(?:'s)? (?:stock|inventory|stock levels?)${AT}`), 'stock'],
  [made(`(?:is|are) (?:the |there |there any |any |our )?${P} (?:still |currently |now )?(?:in stock|available|left|sold out|out of stock|on hand)${AT}`), 'stock'],
  [made(`do (?:we|i) (?:still )?have (?:any |some |the )?${P}(?: ${LEFT})?${AT}(?: ${LEFT})?`), 'stock'],
  [made(`where (?:is|are) (?:the |my |our |all )?${P} (?:in stock|stocked|kept|stored|left)`), 'stock'],
  [made(`where do (?:we|i) (?:have|keep|stock) ${P}`), 'stock'],
  [made(`${GIVE} (?:the |our |current )*price (?:of|for|on) ${P}`), 'price'],
  [made(`(?:${GIVE} )?${P}(?:'s)? price`), 'price'],
  [made(`price (?:of|for) ${P}`), 'price'],
  [made(`how much (?:do|does|did|are|is) (?:we|i|the shop|the store) (?:sell|selling|charge|charging) (?:for )?${P}(?: for)?`), 'price'],
  [made(`how much (?:is|are|does|do) (?:the |a |an |our )?${P}(?: (?:cost|sell for|go for))?`), 'price'],
  [made(`what (?:does|do) (?:the |a |an |our )?${P} (?:cost|sell for|go for)`), 'price'],
  [made(`what (?:do|does|did) (?:we|i|the shop|the store) (?:sell|charge for) ${P}(?: for)?`), 'price'],
  [made(`(?:show(?: me)?|find|open|look up|pull up|bring up|search for|see|view|tell me about) ${P}`), 'product'],
]

/** "How do I change a price" is no product called "how do I change a". */
const NOT_A_NAME = /^(?:how|why|what|when|where|which|who|should|is|are|was|were|do|does|did|can|could|would|will|has|have|i|we|you|they|me|us|if|to|not|no|yes|change|set|update|raise|lower|increase|make|create|add|give|get|help|more|money|time|people|anything|everything|something|nothing)\b/i

/** A question about one product. It is one only when the shop has a product called that, which the caller knows. */
export function lookAsked(text: string): LookAsk | null {
  const { t, back } = masked(request(text))
  for (const [says, about] of LOOKS) {
    const found = says.exec(t)?.groups
    if (!found) continue
    const phrase = (found.p ?? 'it').replace(/^(?:any|some|all) /i, '').replace(new RegExp(` (?:in|on|at) ${STORE}$`, 'i'), '')
    if (PART_OF_A_STORE.test(phrase) || NOT_A_NAME.test(phrase)) return null
    const product = productSaid(back(phrase))
    if (!product || product.by === 'many') return null
    return { job: 'find-product', product, about, ...(found.at ? { at: back(found.at).replace(/[“”]/g, '') } : {}) }
  }
  return null
}
