// What a question about sales names that a total does not answer: "revenue from helmets", "in Canada", "our best
// day", "sales tax". Pure — unit-tested under `node --test` (tests/davinci/figureScope.test.ts).
//
// The words that were known used to be picked out of a question and the rest passed over, so all of these were
// answered with the whole shop's revenue, as if that were it. Now every word beside the figure, its dates and its
// sales channel is accounted for, or the answer says that it is for the whole shop. A word that is only not on the
// list costs a sentence, never the answer.

import { SALES_CHANNEL_WORDS } from './revenueSource.ts'
import { revenuePeriod, withoutDates } from './revenuePeriod.ts'

export type Beyond =
  /** One part of the business: a product, a place, a kind of customer. */
  | { kind: 'part'; what: string }
  /** Another measure than a total. */
  | { kind: 'average' | 'best' | 'goal' | 'tax'; what: string }

const MEASURES: [Exclude<Beyond['kind'], 'part'>, RegExp][] = [
  ['goal', /\b(?:goals?|targets?|on track|budget|forecast|quota)\b/],
  ['tax', /(?<!\b(?:after|before|less|minus|including|incl\.?|inc|excluding|excl\.?|ex|with|without|plus|net of|of) )\b(?:sales tax|tax(?:es)?|vat|gst)\b(?! (?:categor|settings?|returns?|purposes|reasons|time|office|season|year|filing|authorit))/],
  ['best', /\b(?:best|worst|top|biggest|busiest|slowest|quietest|highest|lowest|strongest|weakest|record)\b[^.#]*\b(?:days?|weeks?|months?|hours?|weekdays?)\b|\b(?:which|what) (?:day|week|month|weekday|hour) (?:had|has|was|did|do|sold|made|brought)\b[^.#]*/],
  // "Our record sales this month", "the highest revenue we've had": of a day.
  ['best', /\b(?:best|worst|highest|lowest|record|strongest|weakest|biggest|busiest|slowest|quietest) (?:ever )?(?:sales|revenue|takings|turnover)\b(?! (?:channels?|products?|stores?))/],
  // The average order is a figure Da Vinci has.
  ['average', /\b(?:on average|averages?|averaging|typical(?:ly)?|usual(?:ly)?|normal(?:ly)?)\b(?! order)|\b(?:a|an|per|each|every) (?:day|week|month|year|hour|customer|visitor|head)\b(?! (?:ago|earlier|before|later))/],
]

/** The words of a question about sales that ask, name the figure or name the whole business. */
const PLAIN = /^(?:how|what|which|who|when|is|are|was|were|be|been|am|do|does|did|done|doing|has|have|had|can|could|would|will|please|show|tell|give|get|see|check|report|compare|compared|comparing|comparison|vs|versus|against|than|difference|between|with|and|or|to|by|the|a|an|my|our|your|their|its|it|that|this|these|those|we|i|me|us|you|they|much|many|more|less|up|down|higher|lower|better|worse|good|bad|well|so|far|total|totals|overall|gross|net|all|whole|entire|every|everything|combined|together|altogether|business|company|shop|shop's|store|store's|account|sales|sale|revenue|turnover|takings|earnings|gmv|money|income|orders?|figures?|numbers?|results?|performance|summary|overview|update|make|made|making|earn|earned|sell|sold|selling|take|took|taken|bring|brought|bringing|gross(?:ed)?|come|came|go|went|going|look|looking|like|in|of|for|from|on|at|during|over|about|across|through|as|not|only|just|also|now|then|there|right|currently|again|still|ok|okay|hey|hi|average|order|value|aov|usd|dollars?|online|website|web|general|fact|detail|terms|number|amount|here|today's|yesterday's|week's|month's|year's|quarter's|dashboard|report|moment|minute|annual|annually|yearly|daily|weekly|monthly|hourly|quarterly|bookkeeper|bookkeeping|spreadsheet|headline|point|expected|showing|shows|plot|draw|visuali[sz]e|growth|trends?|tax(?:es)?|vat|gst|refunds?|returns?|any|no|yes|yeah|need|want|wants|know|view|display|pull|fetch|find|list|share|gimme|got|getting|actually|meant|mean|quick|quickly|current|latest|exact|exactly|total|days?|weeks?|months?|quarters?|years?|periods?|dates?|time|same|other|before|after|last|past|next|if|because|let|lets|let's|look|think|thinking|channels?|products?|customers?|people|shoppers|sources?|stores?|shops?|today|yesterday|date|once|first|second|both|two|yet|ever|already|lately|recently|own|real|actual|please|thanks|thank|mate|man|boss|ma'am|sir|say|said|wondering|curious|break|breakdown|high|low|great|okay|alright|most|least|new|end|start|started|begin|close|closing|way|try|trying|question|note|fyi|btw|brief|briefly|final|face|rough|roughly|running|run|worldwide|storewide|companywide|company-wide|store-wide|wide|aggregate|cumulative|approximate|approximately|estimated|estimate|count|counts|calculate|clarify|confirm|confirmed|completed|memory|chance|hear|heard|thing|things|thought|opinion|example|context|course|bet|cool|asap|reference|records|present|presentation|topline|top-line|line|short|board|meeting|accountant|team|owners?|partner|wife|husband|investors?|bank|personal|extra|true|out|ecom|ecommerce|e-commerce|digital|global|locations?|branches|brands|countries|regions|everyone|each|one|site|where's|todays|yesterdays|amazons|peak|full|item|items|ago|till|receive|received|place|placed|arrive|arrived|come|coming|through|whats|hows|whos|pls|plz|uh|um|er|hm+|like|really|roughly|about|looks?|doing)$/
/** Where a part is named: after one of these, or right before the figure. */
const INTRODUCES = /\b(?:from|of|for|in|on|off|at|by|to|with|without|excluding|except|outside|inside|counting|through|over|selling) (?:(?:the|a|an|any|every|my|our|your|all|this|that|these|those|just|only) )*/g
/** Says little alone, and much with the word after it: "new york", "full face helmets". */
const ADDS_TO = /^(?:new|full|great|high|low|own|second|best|big|small|good|other|extra|open|real|first|old|last|top)$/
/** "How much did Sarah make", "how much has the Toronto team sold". */
const DID_SOMEONE = /\bhow (?:much|many(?: orders| sales)?)(?: money| revenue)? (?:did|has|have) (?:(?:the|my|our) )?([a-z][a-z' -]*?) (?:make|made|sell|sold|bring|brought|earn|earned|take|taken|spend|spent|buy|bought|orders?|ordered|place|placed)\b/
const FIGURE_WORD = /\b(?:sales|revenue|turnover|takings|earnings)\b/g

const clean = (word: string): string => word.replace(/^[^a-z#]+|[^a-z0-9#]+$/g, '')
const unknown = (word: string): boolean => word.length > 1 && word !== '#' && !/^\d/.test(word) && !PLAIN.test(word) && !PLAIN.test(word.replace(/'s$/, ''))

/** Kinds of customer, and ways of selling, that a total cannot be split by. */
const PEOPLE = /\b((?:vip|loyal|new|returning|repeat|first[- ]time|lapsed|existing|old|wholesale|trade|b2b|business|retail|best|top) (?:customers?|buyers?|shoppers?|accounts?|members?|clients?)|vips|members|subscribers)\b|\b(?:in|to|from|outside|within|inside|for) the (us|usa|uk|eu|states)\b/
/** "Which channel sold the most": a ranking, which the advisor and the charts know. */
export const RANKS = /\b(?:best|top|worst)(?:[- ](?:performing|selling))? (?:sales )?(?:channels?|products?|items?|categor(?:y|ies)|stores?|customers?|brands?)\b|^(?:so |and |ok |hey )*(?:which|what) (?:sales |of (?:my|our|the) )?(?:channels?|products?|items?|categor(?:y|ies)|stores?|customers?|brands?|countr(?:y|ies)|campaigns?)\b/
const ORDERS_THAT = /\b(?:how many|number of) (?:new |# )?(?:orders|sales)\b(.*)$/

/** What the question asks for beyond a total of the whole shop or of one sales channel, or null. */
export function beyondTotal(text: string, now: Date = new Date()): Beyond | null {
  const t = withoutDates(text.replace(/<[^>]*>/g, ' '), now).replace(new RegExp(SALES_CHANNEL_WORDS.source, 'g'), '#').replace(/#'s\b/g, '#').replace(/\bnon[- ]#/g, '#').replace(/[“”"]/g, '').replace(/\bscooter village\b/g, 'shop')
  for (const [kind, words] of MEASURES) {
    const said = words.exec(t)?.[0]
    // "Which month was better, October or November?" is two totals side by side.
    if (said && kind === 'best' && /^(?:which|what)\b/.test(said) && revenuePeriod(text, now).against) continue
    if (said) return { kind, what: said.replace(/[#?]/g, '').replace(/\s+/g, ' ').trim() }
  }
  // "Revenue from new customers": people the shop knows as customers are the whole; a kind of them is a part.
  // "US sales", with its capitals, is a country, and "orders over $100" are some of them.
  if (/\bU\.?S\.?A?\.? (?:sales|revenue|orders|turnover)\b/.test(text)) return { kind: 'part', what: 'the US' }
  const priced = /\borders? ((?:over|under|above|below|more than|less than|at least)\s*[$€£]?\s?\d[\d,.]*)/.exec(t)?.[1]
  if (priced) return { kind: 'part', what: priced }
  // "Toronto store sales" are one shop's, not every register's.
  const shop = /\b([a-z'-]+) store sales\b/.exec(text.toLowerCase())?.[1]
  if (shop && shop !== 'and' && unknown(shop) && !SALES_CHANNEL_WORDS.test(shop) && !/^(?:online|physical|retail)$/.test(shop)) return { kind: 'part', what: `${shop} store` }
  const people = PEOPLE.exec(t)
  if (people) return { kind: 'part', what: people[1] ?? `the ${people[2]!.length < 4 ? people[2]!.toUpperCase() : people[2]}` }
  // As much of a part as reads like a name: "the toronto store", "boltline glide".
  const nameFrom = (words: string[]): string => {
    const name = [words[0]!]
    for (const word of words.slice(1, 4)) { if (word && word !== '#' && (unknown(word) || /^(?:store|shop|orders?)$/.test(word)) && !/^(?:i|we|you)$/.test(word)) name.push(word); else break }
    return name.join(' ')
  }
  for (const match of t.matchAll(INTRODUCES)) {
    const after = t.slice(match.index + match[0].length).split(' ').map(clean)
    if (unknown(after[0]!)) return { kind: 'part', what: nameFrom(after) }
    const named = ADDS_TO.test(after[0]!) ? after.slice(1, 3).findIndex((word) => word === '#' || unknown(word)) + 1 : 0
    if (named && after[named] !== '#') return { kind: 'part', what: [...after.slice(0, named), nameFrom(after.slice(named))].join(' ') }
  }
  const someone = DID_SOMEONE.exec(t)?.[1]?.split(' ').map(clean)
  if (someone?.some(unknown)) return { kind: 'part', what: someone.join(' ') }
  // "How many orders used a coupon", "… over $100", "… did Olivia Murphy place".
  const which = ORDERS_THAT.exec(t)?.[1]
  if (which) {
    const held = /^ (?:that )?((?:had|have|contain(?:ed|ing)?|includ(?:ed|ing)|used|using) (?!we\b|i\b)[^#?]+)/.exec(which)?.[1]
    if (held) return { kind: 'part', what: held.trim().split(' ').slice(0, 5).join(' ') }
    const over = /\b(?:over|under|above|below|more than|less than|at least)\s*[$€£]?\s?\d[\d,.]*/.exec(which)?.[0]
    if (over) return { kind: 'part', what: over }
    const words = which.split(' ').map(clean)
    const at = words.findIndex(unknown)
    const end = words.findIndex((word, i) => i > at && (!word || /^(?:#|in|on|during|for|since|place|placed|make|made|get|buy)$/.test(word)))
    if (at >= 0) return { kind: 'part', what: words.slice(at, end < 0 ? at + 4 : Math.min(end, at + 4)).join(' ') }
  }
  for (const match of t.matchAll(FIGURE_WORD)) {
    const before = t.slice(0, match.index).trim().split(' ').map(clean)
    const word = before[before.length - 1]
    if (word && unknown(word)) return { kind: 'part', what: before.length > 1 && unknown(before[before.length - 2]!) ? before.slice(-2).join(' ') : word }
  }
  return null
}
