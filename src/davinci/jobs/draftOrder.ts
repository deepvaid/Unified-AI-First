// "Make a draft order for Northside Tire with 4 cabin air filters and 2 oil filters": who it is for, what is in it and
// how it goes out. Who and what are handed on as they were called: both are looked up in the account.
// Pure — see tests/davinci/goods.test.ts.

import { masked } from './stock.ts'
import { COUNTS, countOf, request } from './words.ts'

export interface DraftLine {
  qty: number
  name: string
  /** No number was said with it: one is meant, and that is said. */
  one?: true
  /** What was listed when it was asked which one this is, as the caller keys it. */
  among?: string[]
}
export interface DraftAsk {
  job: 'new-draft'
  customer: string | null
  lines: DraftLine[]
  /** The same as their last order. */
  again?: true
  /** One of the draft order page's shipping methods. */
  shipping?: 'Standard' | 'Express' | 'Overnight' | 'Free'
  discount?: { type: 'Percentage' | 'Fixed'; value: number }
  /** Said of it, and not in it: "$15 each", "10% off the oil filters", "but double". */
  unclear?: string[]
  also?: string[]
}

const MAKES = '(?:make|create|set ?up|raise|prepare|write up|put together|put in|build|do|draft|begin|enter|key in)'
/** Said of an order that is there as well: "open the order". */
const STARTS = '(?:open|start|place|add|need|want)'
const KIND = '(?:(?:draft|manual|phone|telephone|trade|wholesale|b2b|sales|new|custom) )*'
/** "A draft order", "an order", "a quote", up to what stands behind it. An order that has a number is one that is there. */
const LEAD = new RegExp(`^(?:(?:${MAKES} (?:me |us )?(?:up )?(?:(?:a|an|another|one|my|the(?= (?:draft|manual))) )?|${STARTS} (?:a|an|another|new) )${KIND}(?:order|quote)(?: draft)?|(?:a )?(?:new|draft|manual) ${KIND}(?:order|quote))(?= (?:for|to|with|of|containing|including|from)\\b| ?[:,–-]|$)`, 'i')
const REPEATS = /^(?:repeat|re-?order|redo|duplicate|copy) (?:(?<c>.+?)'s? last order|(?:the |their )?last order (?:for|of|from) (?<d>.+?))(?: as a draft(?: order)?)?$/i
const NO_REQUEST = /^(?:how|why|what|when|where|which|who|should|shall|is|are|do|does|did|has|if|whether|don't|do not|never|not|stop|explain|tell me|show me)\b/i

const NUMBER = `(?:\\d{1,3}(?:,\\d{3})+(?![\\d.%-])|\\d{1,6}(?![\\d.%-]|(?!x )[a-z])|(?:a|one|two|half a) dozen|a couple(?: of)?|${Object.keys(COUNTS).filter((word) => word !== 'a').join('|')})`
/** Another line starts here: "4 filters, 2 brake pads and a battery". */
const NEXT_LINE = new RegExp(`(?:,| and| &| \\+| plus)+ (?=(?:${NUMBER}|an?|the)(?: ?[x×])? \\S)|,(?!\\d{3}\\b) ?(?=\\S)`, 'i')
const LINE = new RegExp(`^(?:(?<n>${NUMBER})(?: ?[x×](?= ))?|(?<a>an?|the|some)) (?:(?:units?|pieces?|pcs|items?|packs?|boxes) of )?(?<name>.+)$`, 'i')
/** "Cabin air filters x4". */
const TIMES = /^(.+?),? ?(?:[x×] ?(\d{1,4})|(\d{1,4}) ?[x×])$/i
/** "4 filters at $15 each": a draft has the usual prices. */
const OWN_PRICE = /,? (?:(?:at|for|@) )?(?:[$€£] ?\d[\d.,]*|\d[\d.,]* ?(?:dollars|bucks|usd))(?: (?:each|apiece|a piece|per (?:unit|piece|item)|a unit))?$/i
const SAME = /\b(?:the )?same (?:as|order as|things? as|items? as|products? as)(?: (?:his|her|their|the))? (?:last|previous)(?: (?:time|order|one|week|month|year))?\b|\bsame (?:as (?:before|usual|last time)|again)\b|\b(?:their|his|her|the) usual(?: order)?\b|\b(?:their|his|her) last order(?: again)?\b/i
const SHIPPING = /(?:,| and| with| by| via)* ?\b(free|express|overnight|standard|next[- ]day) (?:shipping|delivery|post(?:age)?)\b/i
const DISCOUNT = /(?:,| and| with| at| minus| less)* ?(?:a |an )?(?:(\d{1,2}(?:\.\d+)?) ?(?:%|percent)|\$ ?(\d+(?:\.\d{1,2})?)|(\d+(?:\.\d{1,2})?) dollars) (?:discount|off)\b/i
/** "A customer": one is meant, and not said which. */
const ANYONE = /^(?:(?:a|an|my|the|some|new) )*(?:customers?|clients?|buyers?|business|company|shopper|someone|somebody|me|us|person)$/i

function linesIn(text: string, unclear: string[]): DraftLine[] {
  return text.split(NEXT_LINE).map((part) => part.trim().replace(/^(?:and|plus|with) /i, '')).filter(Boolean).map((said) => {
    const price = OWN_PRICE.exec(said)?.[0]
    if (price) unclear.push(price.replace(/^,? ?(?:(?:at|for|@) )?/i, ''))
    const part = price ? said.slice(0, said.length - price.length) : said
    const found = LINE.exec(part)?.groups
    const [, before, after, infront] = found?.n ? [] : TIMES.exec(part) ?? []
    const count = found?.n?.toLowerCase().replace(/ of$/, '')
    const qty = before ? Number(after ?? infront) : count ? Number(countOf(count)) : 1
    const name = (before ?? found?.name ?? part).replace(/^(?:of|an?(?= \S)) /i, '').trim()
    return { qty, name, ...(!before && (!found || /^(?:the|some)$/i.test(found.a ?? '')) ? { one: true as const } : {}) }
  })
}
const who = (text: string): string | null => {
  const t = text.trim().replace(/^(?:the )?(?:customer|company|business|client|buyer) /i, '').replace(/[“”"]/g, '').replace(/[,.]+$/, '').trim()
  return !t || ANYONE.test(t) ? null : t
}

/** What a sentence says of a new draft order; null when it is about something else. */
export function draftAsked(text: string): DraftAsk | null {
  const { t: whole, back } = masked(request(text))
  if (NO_REQUEST.test(whole)) return null
  const repeats = REPEATS.exec(whole)?.groups
  if (repeats) return { job: 'new-draft', customer: who(back((repeats.c ?? repeats.d)!)), lines: [], again: true }
  const lead = LEAD.exec(whole)
  if (!lead) return null
  let rest = whole.slice(lead[0].length).trim()
  const ask: DraftAsk = { job: 'new-draft', customer: null, lines: [] }

  const shipping = SHIPPING.exec(rest)
  if (shipping) {
    const said = shipping[1]!.toLowerCase()
    ask.shipping = said === 'free' ? 'Free' : said === 'express' ? 'Express' : said === 'standard' ? 'Standard' : 'Overnight'
    rest = rest.replace(shipping[0], '').trim()
  }
  const unclear: string[] = []
  const discount = DISCOUNT.exec(rest)
  if (discount) {
    // "10% off the oil filters": of one line, which the draft's own page does.
    const behind = rest.slice(discount.index + discount[0].length)
    const [of = ''] = /^ (?:(?:on|of|for) (?!\d))?(?!(?:and|with|for|to|on|of)\b)[^,]+?(?=,| and (?:\d|with)| with |$)/i.exec(behind) ?? []
    const part = of && !/^ (?:(?:on|of|for) )?(?:(?:the|this|their|whole|entire|total|full) )*(?:order|draft|lot|total|everything|all|it)$/i.test(of)
    if (part) unclear.push(`${discount[0].replace(/^(?:,| and| with| at| minus| less)* ?/i, '')}${of}`)
    else ask.discount = discount[1] ? { type: 'Percentage', value: Number(discount[1]) } : { type: 'Fixed', value: Number(discount[2] ?? discount[3]) }
    // "For Northside Tire with 10% off and 4 filters": what is in it comes behind.
    const next = /^.*\bwith\b/i.test(discount[0]) ? /^,? (?:and|plus) (?=\S)/i.exec(behind)?.[0] : undefined
    rest = rest.replace(`${discount[0]}${of}${next ?? ''}`, next ? ' with ' : '').trim()
  }
  const same = SAME.exec(rest)
  if (same) {
    ask.again = true
    // "The same as last time plus 2 oil filters": what comes on top of it, or what is not understood.
    const after = rest.slice(same.index + same[0].length).trim()
    const more = /^,? ?(?:and|plus|with|\+|also|as well as|but (?:with|add|also)) (?:also |another |an extra )?(.+)$/i.exec(after)?.[1]
    rest = rest.slice(0, same.index).trimEnd().replace(/(?:,| with| and| of|:)+$/i, '')
    if (more) ask.lines = linesIn(more, unclear).map((line) => ({ ...line, name: back(line.name).replace(/[“”]/g, '') }))
    else if (after && !/^(?:please|again|thanks)$/i.test(after)) unclear.push(after.replace(/^[, ]+/, ''))
  }

  const WITH = '(?:with|containing|including|consisting of|of)'
  const inOwnNames = (lines: DraftLine[]) => lines.map((line) => ({ ...line, name: back(line.name).replace(/[“”]/g, '') }))
  const isLine = (part: string) => new RegExp(`^(?:${NUMBER})(?: ?[x×])? `, 'i').test(part)
  /** "Olivia Murphy with 2 helmets", "Northside Tire: 4 filters". */
  const forWhom = (part: string): void => {
    const [, customer, lines] = new RegExp(`^(.+?)(?:,? ${WITH} | ?[:–] ?| - |(?:, ?| for )(?=${NUMBER} ))(.+)$`, 'i').exec(part) ?? []
    ask.customer = who(back(customer ?? part))
    if (lines) ask.lines = inOwnNames(linesIn(lines, unclear))
  }
  /** "2 helmets for Olivia Murphy". */
  const ofWhat = (part: string): void => {
    const [, lines, customer] = /^(.+) (?:for|to) (.+)$/i.exec(part) ?? []
    if (customer) ask.customer = who(back(customer))
    ask.lines = inOwnNames(linesIn(lines ?? part, unclear))
  }
  const to = /^(?:for|to|from) (.+)$/i.exec(rest)?.[1]
  if (to) {
    if (isLine(to)) ofWhat(to)
    else forWhom(to)
  } else {
    const of = new RegExp(`^(?:${WITH} |[:,–-] ?)(.+)$`, 'i').exec(rest)?.[1]
    if (of) ofWhat(of)
  }
  return unclear.length ? { ...ask, unclear } : ask
}

/** The request in the words draftAsked reads. */
export function draftSaid({ customer, lines, again, shipping, discount }: Omit<DraftAsk, 'job'>): string {
  const has = lines.map(({ qty, name, one }) => `${one ? 'some' : `${qty} ×`} “${name}”`).join(', ')
  return [
    `Make a draft order${customer ? ` for “${customer}”` : ''}`,
    again ? ` with the same as their last order${has ? ` plus ${has}` : ''}` : has ? ` with ${has}` : '',
    shipping ? `, ${shipping.toLowerCase()} shipping` : '',
    discount ? `, ${discount.type === 'Percentage' ? `${discount.value}%` : `$${discount.value}`} off` : '',
  ].join('')
}

/** The answer to "What should be in it?". */
export function linesAnswered(answer: string): Pick<DraftAsk, 'lines' | 'again' | 'unclear'> | null {
  const t = request(answer)
  if (!t || NO_REQUEST.test(t)) return null
  if (SAME.test(t)) return { lines: [], again: true }
  const { t: said, back } = masked(t.replace(/^(?:with|add|put in|i need|we need|they (?:want|need)|just|only) /i, ''))
  const unclear: string[] = []
  const lines = linesIn(said, unclear)
  return { ...(unclear.length ? { unclear } : {}), lines: lines.map((line) => ({ ...line, name: back(line.name).replace(/[“”]/g, '') })) }
}

/** The answer to "Who is it for?". */
export const customerAnswered = (answer: string): string | null => who(request(answer).replace(/^(?:for|to|it's for|it is for|it's|make it for) /i, ''))
