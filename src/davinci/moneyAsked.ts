// Which figure of the Profit report a question asks for ("how much did we spend on ads?", "what's my net revenue?").
// Pure — unit-tested under `node --test` (tests/davinci/moneyAsked.test.ts).
//
// Any "how much did we…" used to be answered with revenue: ad spend, refunds and fees too. And net revenue got the
// gross figure, beside a dashboard whose Net revenue card says another.

export type MoneyFigure = 'net' | 'marketing' | 'refunds' | 'fees' | 'shipping' | 'cogs' | 'profit'

const FIGURES: Array<[MoneyFigure, RegExp]> = [
  ['refunds', /\brefund(?:s|ed)?\b|\bg(?:ive|ave|iven) back\b/],
  ['marketing', /\b(?:spend|spent|spending|pay|paid|costs?|costing)\b[^.]*\b(?:ads?|adverts?|advertising|marketing|google|meta|facebook)\b|\b(?:ads?|advertising|marketing) (?:spend(?:ing)?|costs?|budget)\b/],
  ['fees', /\b(?:payment|gateway|processing|transaction|marketplace|card|selling)? ?fees?\b/],
  ['shipping', /\b(?:spend|spent|spending|pay|paid|costs?|costing)\b[^.]*\b(?:shipping|postage|packaging)\b|\b(?:shipping|postage|packaging) (?:costs?|spend)\b/],
  ['cogs', /\bcosts? of goods\b|\bcogs\b/],
  ['net', /\bnet (?:revenue|sales|turnover)\b/],
  ['profit', /\bprofits?\b|\bnet income\b|\bbottom line\b/],
]

/** Said of one order or one person, or of how it is done, it is no total ("refund order 1042", "refund policy", "refund rate"). */
const NO_TOTAL = /\b(?:order #?\d+|#\d+|rate|policy|reasons?|rules?|settings?|calculator|per order|report)\b/

export function moneyAsked(text: string): MoneyFigure | null {
  const t = text.toLowerCase().replace(/[’‘]/g, "'")
  if (NO_TOTAL.test(t)) return null
  return FIGURES.find(([, words]) => words.test(t))?.[0] ?? null
}
