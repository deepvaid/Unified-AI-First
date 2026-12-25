// What a question about sales names that a total does not answer: "revenue from helmets", "in Canada", "our best
// day", "sales tax". Pure — unit-tested under `node --test` (tests/davinci/figureScope.test.ts).
//
// The words that were known used to be picked out of a question and the rest passed over, so all of these were
// answered with the whole shop's revenue, as if that were it. Now every word beside the figure, its dates and its
// sales channel is accounted for, or the answer says what it cannot split.

import { SALES_CHANNEL_WORDS } from './revenueSource.ts'
import { withoutDates } from './revenuePeriod.ts'

export type Beyond =
  /** One part of the business: a product, a place, a kind of customer. */
  | { kind: 'part'; what: string }
  /** Another measure than a total. */
  | { kind: 'average' | 'best' | 'goal' | 'tax'; what: string }

const MEASURES: [Exclude<Beyond['kind'], 'part'>, RegExp][] = [
  ['goal', /\b(?:goals?|targets?|on track|budget|forecast|quota)\b/],
  ['tax', /(?<!\bafter |\bbefore |\bless |\bminus )\b(?:sales tax|tax(?:es)?|vat|gst)\b(?! (?:categor|settings?))/],
  ['best', /\b(?:best|worst|biggest|busiest|slowest|quietest|highest|lowest|strongest|weakest|record)\b[^.]*\b(?:days?|weeks?|months?|hours?|weekdays?|sales?)\b/],
  // The average order is a figure Da Vinci has.
  ['average', /\b(?:on average|averages?|averaging|typical(?:ly)?|usual(?:ly)?|normal(?:ly)?)\b(?! order)|\b(?:a|an|per|each|every) (?:day|week|month|year|hour|customer|visitor|head)\b/],
]

/** The words of a question about sales that ask, name the figure or name the whole business. */
const PLAIN = /^(?:how|what|which|who|when|is|are|was|were|be|been|am|do|does|did|done|doing|has|have|had|can|could|would|will|please|show|tell|give|get|see|check|report|compare|compared|comparing|comparison|vs|versus|against|than|difference|between|with|and|or|to|by|the|a|an|my|our|your|their|its|it|that|this|these|those|we|i|me|us|you|they|much|many|more|less|up|down|higher|lower|better|worse|good|bad|well|so|far|total|totals|overall|gross|net|all|whole|entire|every|everything|combined|together|altogether|business|company|shop|shop's|store|store's|account|sales|sale|revenue|turnover|takings|earnings|gmv|money|income|orders?|figures?|numbers?|results?|performance|summary|overview|update|make|made|making|earn|earned|sell|sold|selling|take|took|taken|bring|brought|bringing|gross(?:ed)?|come|came|go|went|going|look|looking|like|in|of|for|from|on|at|during|over|about|across|through|as|not|only|just|also|now|then|there|right|currently|again|still|ok|okay|hey|hi|average|order|value|aov|usd|dollars?|online|website|web|general|fact|detail|terms|number|amount|here|today's|yesterday's|week's|month's|year's|quarter's|dashboard|report|whats|hows|whos|pls|plz|uh|um|er|hm+|like|really|roughly|about|looks?|doing)$/
/** Where a part is named: after one of these, or right before the figure. */
const INTRODUCES = /\b(?:from|of|for|in|on|at|by|to|with|through) (?:(?:the|my|our|your|all|this|that|these|those|just|only) )*/g
const FIGURE_WORD = /\b(?:sales|revenue|turnover|takings|earnings)\b/g

const clean = (word: string): string => word.replace(/^[^a-z#]+|[^a-z0-9#]+$/g, '')
const unknown = (word: string): boolean => word.length > 1 && word !== '#' && !/^\d/.test(word) && !PLAIN.test(word) && !PLAIN.test(word.replace(/'s$/, ''))

/** What the question asks for beyond a total of the whole shop or of one sales channel, or null. */
export function beyondTotal(text: string, now: Date = new Date()): Beyond | null {
  const t = withoutDates(text.replace(/<[^>]*>/g, ' '), now).replace(new RegExp(SALES_CHANNEL_WORDS.source, 'g'), '#').replace(/[“”"]/g, '')
  for (const [kind, words] of MEASURES) {
    const said = words.exec(t)?.[0]
    if (said) return { kind, what: said }
  }
  // "Revenue from new customers": people the shop knows as customers are the whole; a kind of them is a part.
  const people = /\b((?:vip|loyal|new|returning|repeat|first[- ]time|lapsed|existing|old|wholesale|trade|b2b|business|retail|best|top) (?:customers?|buyers?|shoppers?|accounts?|members?|clients?)|vips|members|subscribers)\b|\bin the (us|usa|uk|eu|states)\b/.exec(t)
  if (people) return { kind: 'part', what: people[1] ?? `the ${people[2]!.length < 4 ? people[2]!.toUpperCase() : people[2]}` }
  for (const match of t.matchAll(INTRODUCES)) {
    const after = t.slice(match.index + match[0].length).split(' ').map(clean)
    if (!unknown(after[0]!)) continue
    // As much of it as reads like a name: "the toronto store", "boltline glide".
    const name = [after[0]!]
    for (const word of after.slice(1, 4)) { if (word && word !== '#' && (unknown(word) || /^(?:store|shop|orders?)$/.test(word)) && !/^(?:i|we|you)$/.test(word)) name.push(word); else break }
    return { kind: 'part', what: name.join(' ') }
  }
  for (const match of t.matchAll(FIGURE_WORD)) {
    const before = t.slice(0, match.index).trim().split(' ').map(clean)
    const word = before[before.length - 1]
    if (word && unknown(word)) return { kind: 'part', what: before.length > 1 && unknown(before[before.length - 2]!) ? before.slice(-2).join(' ') : word }
  }
  return null
}
