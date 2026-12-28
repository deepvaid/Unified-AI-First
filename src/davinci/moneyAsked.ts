// Which figure of the Profit report a question asks for ("how much did we spend on ads?", "what's my net revenue?").
// Pure — unit-tested under `node --test` (tests/davinci/moneyAsked.test.ts).
//
// Any "how much did we…" used to be answered with revenue: ad spend, refunds and fees too. And net revenue got the
// gross figure, beside a dashboard whose Net revenue card says another.

import { MONTH } from '../segments/describedDates.ts'

export type MoneyFigure = 'net' | 'marketing' | 'refunds' | 'fees' | 'shipping' | 'cogs' | 'profit'

/** Each figure as a question names it: how a follow-up about it is asked again (src/davinci/followOn.ts). */
export const MONEY_WORDS: Record<MoneyFigure, string> = {
  net: 'net revenue', marketing: 'ad spend', refunds: 'refunds', fees: 'fees', shipping: 'shipping costs', cogs: 'cost of goods', profit: 'profit',
}

const FIGURES: Array<[MoneyFigure, RegExp]> = [
  ['refunds', /\brefund(?:s|ed)?\b|\bg(?:ive|ave|iven) back\b/],
  ['marketing', /\b(?:spend|spent|spending|pay|paid|costs?|costing)\b[^.]*\b(?:ads?|adverts?|advertising|marketing|google|meta|facebook|instagram|tiktok)\b|\b(?:ads?|advertising|marketing) (?:spend(?:ing)?|costs?|budget)\b/],
  ['fees', /\b(?:payment|gateway|processing|transaction|marketplace|card|selling)? ?fees?\b/],
  ['shipping', /\b(?:spend|spent|spending|pay|paid|costs?|costing)\b[^.]*\b(?:shipping|postage|packaging)\b|\b(?:shipping|postage|packaging) (?:costs?|spend)\b/],
  ['cogs', /\bcosts? of goods\b|\bcogs\b/],
  ['net', /\bnet (?:revenue|sales|turnover)\b/],
  ['profit', /\bprofits?\b|\bnet income\b|\bbottom line\b/],
]

/** Said of one order or one person, or of how it is done, it is no total ("refund order 1042", "refund policy", "refund rate"). */
const NO_TOTAL = /\b(?:order #?\d+|#\d+|rate|policy|reasons?|rules?|settings?|calculator|per order|report|average|typical|normal|tickets?|waiting|pending|approv\w+|good|like (?:mine|ours|me|us))\b|\b(?:last|latest|biggest|largest) refund\b/
/** "What is contribution profit?": what the word means. "What is our…" and "what is profit this month" ask for the figure. */
const MEANS = /^(?:and |so )?what(?:'s| is| are| does)(?: an?)? (?:contribution |gross |net |operating )?(?:profits?|revenue|sales|income|cogs|costs? of goods|refunds?|fees?|ad spend)(?: mean| exactly)?\??$/
/** "Refund Olivia Murphy", "did Sarah pay": one person's, not the shop's. Read with its capitals. */
const A_PERSON = /\b[Rr]efund(?:ed)?(?: to)? (?!Google|Meta|Amazon|E-?[Bb]ay)\p{Lu}\p{Ll}+|\b(?:did|has|have) (?!Google|Meta|Amazon|E-?[Bb]ay|We\b|Our\b|My\b|The\b)\p{Lu}\p{Ll}+/u
/** What may follow "on", "for" or "from" in a question about the whole shop: a time, the ads, the shop itself. "Profit on helmets" is one product's. */
const WHOLE_SHOP = new RegExp(`^(?:in |on |the |our |my |all |this |that |last |past |previous |each |every )*(?:${MONTH}|\\d|days?|weeks?|months?|quarters?|years?|weekend|today|yesterday|(?:mon|tues|wednes|thurs|fri|satur|sun)day|christmas|new year|black|cyber|bfcm|q[1-4]|two|three|four|six|few|ads?|adverts?|advertising|marketing|google|meta|facebook|instagram|tiktok|shipping|postage|packaging|fees?|refunds?|payments?|cards?|goods|business|shop|store|stores|orders|sales|customers|whole|amazon|e-?bay|online|web|website|in[- ]store|pos|walmart|temu|everything|us|now|total|all|general|full|fact|dollars|usd|profits?|costs?|revenue|return)`)

/** Money coming in, by a noun or a verb, and what is taken off it. */
const COMES_IN = '\\b(?:revenue|sales|turnover|takings|make|made|making|earn(?:ed)?|take|took|taken|bring in|brought in)\\b[^.]*'
const TAKEN_OFF = '\\b(?:after|minus|less|net of|without|excluding|excl\\.?|ex|not including|taking off)\\b (?:[a-z]+ ){0,4}?'
const LEFT_AFTER_COSTS = new RegExp(`${COMES_IN}${TAKEN_OFF}(?:fees|costs|expenses|ad spend|ads|advertising|marketing|cost of goods)\\b(?! (?:went|were|started|ran|launched|on|from))`)
const LEFT_AFTER_REFUNDS = new RegExp(`${COMES_IN}${TAKEN_OFF}(?:refunds?|returns?|tax(?:es)?|vat|gst)\\b`)
/** "Revenue before refunds", "sales including tax": the gross figure, which the revenue answer gives. */
const GROSS = new RegExp(`${COMES_IN}\\b(?:before|including|incl\\.?|inc|with) (?:any |the |our |sales )*(?:refunds?|returns?|tax(?:es)?|vat|gst|fees|costs|expenses)\\b`)

export function moneyAsked(text: string): MoneyFigure | null {
  const t = text.toLowerCase().replace(/[’‘]/g, "'")
  if (NO_TOTAL.test(t) || MEANS.test(t) || A_PERSON.test(text)) return null
  if (GROSS.test(t)) return null
  if (LEFT_AFTER_COSTS.test(t)) return 'profit'
  // "Revenue after refunds", "sales minus refunds", "revenue excluding tax": what is kept.
  if (LEFT_AFTER_REFUNDS.test(t)) return 'net'
  const figure = FIGURES.find(([, words]) => words.test(t))?.[0] ?? null
  const about = [...t.matchAll(/\b(?:on|for|from|to|in) (?=\w)/g)].map((match) => t.slice(match.index + match[0].length))
  return figure && about.every((words) => WHOLE_SHOP.test(words)) ? figure : null
}
