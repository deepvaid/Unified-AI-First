// "Make a draft order for Northside Tire with 4 cabin air filters and 2 oil filters": who it is for, what is in it and
// how it goes out. Who and what are handed on as they were called: both are looked up in the account.
// Pure — see tests/davinci/draftOrder.test.ts.

import { masked } from './stock.ts'
import { COUNTS, request } from './words.ts'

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

const NUMBER = `(?:\\d{1,4}(?![\\d.%-]|[a-z])|(?:a|one|two|half a) dozen|${Object.keys(COUNTS).filter((word) => word !== 'a').join('|')})`
/** Another line starts here: "4 filters, 2 brake pads and a battery". */
const NEXT_LINE = new RegExp(`(?:,| and| &| \\+| plus)+ (?=(?:${NUMBER}|an?|the)(?: ?[x×])? \\S)|, ?(?=\\S)`, 'i')
const LINE = new RegExp(`^(?:(?<n>${NUMBER})(?: ?[x×](?= ))?|(?<a>an?|the|some)) (?:(?:units?|pieces?|pcs|items?|packs?|boxes) of )?(?<name>.+)$`, 'i')
const SAME = /\b(?:the )?same (?:as|order as|things? as|items? as|products? as)(?: (?:his|her|their|the))? (?:last|previous)(?: (?:time|order|one))?\b|\bsame (?:as (?:before|usual|last time)|again)\b|\b(?:their|his|her|the) usual(?: order)?\b|\b(?:their|his|her) last order(?: again)?\b/i
const SHIPPING = /(?:,| and| with| by| via)* ?\b(free|express|overnight|standard|next[- ]day) (?:shipping|delivery|post(?:age)?)\b/i
const DISCOUNT = /(?:,| and| with| at| minus| less)* ?(?:a |an )?(?:(\d{1,2}(?:\.\d+)?) ?(?:%|percent)|\$ ?(\d+(?:\.\d{1,2})?)|(\d+(?:\.\d{1,2})?) dollars) (?:discount|off)\b/i
/** "A customer": one is meant, and not said which. */
const ANYONE = /^(?:(?:a|an|my|the|some|new) )*(?:customers?|clients?|buyers?|business|company|shopper|someone|somebody|me|us|person)$/i

function linesIn(text: string): DraftLine[] {
  return text.split(NEXT_LINE).map((part) => part.trim().replace(/^(?:and|plus|with) /i, '')).filter(Boolean).map((part) => {
    const found = LINE.exec(part)?.groups
    const said = found?.n?.toLowerCase()
    const dozen = said && /^(a|one|two|half a) dozen$/.exec(said)?.[1]
    const qty = !said ? 1 : dozen ? (dozen === 'half a' ? 6 : COUNTS[dozen]! * 12) : /^\d/.test(said) ? Number(said) : COUNTS[said]!
    const name = (found?.name ?? part).trim()
    return { qty, name, ...(!found || /^(?:the|some)$/i.test(found.a ?? '') ? { one: true as const } : {}) }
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
  const discount = DISCOUNT.exec(rest)
  if (discount) {
    ask.discount = discount[1] ? { type: 'Percentage', value: Number(discount[1]) } : { type: 'Fixed', value: Number(discount[2] ?? discount[3]) }
    rest = rest.replace(discount[0], '').trim()
  }
  if (SAME.test(rest)) {
    ask.again = true
    rest = rest.replace(new RegExp(`(?:,| with| and| of|:)* ?(?:${SAME.source})`, 'i'), '').trim()
  }

  const WITH = '(?:with|containing|including|consisting of|of)'
  const inOwnNames = (lines: DraftLine[]) => lines.map((line) => ({ ...line, name: back(line.name).replace(/[“”]/g, '') }))
  const isLine = (part: string) => new RegExp(`^(?:${NUMBER})(?: ?[x×])? `, 'i').test(part)
  /** "Olivia Murphy with 2 helmets", "Northside Tire: 4 filters". */
  const forWhom = (part: string): void => {
    const [, customer, lines] = new RegExp(`^(.+?)(?:,? ${WITH} | ?[:–] ?| - |, ?(?=${NUMBER} ))(.+)$`, 'i').exec(part) ?? []
    ask.customer = who(back(customer ?? part))
    if (lines) ask.lines = inOwnNames(linesIn(lines))
  }
  /** "2 helmets for Olivia Murphy". */
  const ofWhat = (part: string): void => {
    const [, lines, customer] = /^(.+) (?:for|to) (.+)$/i.exec(part) ?? []
    if (customer) ask.customer = who(back(customer))
    ask.lines = inOwnNames(linesIn(lines ?? part))
  }
  const to = /^(?:for|to|from) (.+)$/i.exec(rest)?.[1]
  if (to) {
    if (isLine(to)) ofWhat(to)
    else forWhom(to)
  } else {
    const of = new RegExp(`^(?:${WITH} |[:,–-] ?)(.+)$`, 'i').exec(rest)?.[1]
    if (of) ofWhat(of)
  }
  return ask
}

/** The request in the words draftAsked reads. */
export function draftSaid({ customer, lines, again, shipping, discount }: Omit<DraftAsk, 'job'>): string {
  const has = lines.map(({ qty, name }) => `${qty} × “${name}”`).join(', ')
  return [
    `Make a draft order${customer ? ` for “${customer}”` : ''}`,
    has ? ` with ${has}` : again ? ' with the same as their last order' : '',
    shipping ? `, ${shipping.toLowerCase()} shipping` : '',
    discount ? `, ${discount.type === 'Percentage' ? `${discount.value}%` : `$${discount.value}`} off` : '',
  ].join('')
}

/** The answer to "What should be in it?". */
export function linesAnswered(answer: string): Pick<DraftAsk, 'lines' | 'again'> | null {
  const t = request(answer)
  if (!t || NO_REQUEST.test(t)) return null
  if (SAME.test(t)) return { lines: [], again: true }
  const { t: said, back } = masked(t.replace(/^(?:with|add|put in|i need|we need|they (?:want|need)|just|only) /i, ''))
  return { lines: linesIn(said).map((line) => ({ ...line, name: back(line.name).replace(/[“”]/g, '') })) }
}

/** The answer to "Who is it for?". */
export const customerAnswered = (answer: string): string | null => who(request(answer).replace(/^(?:for|to|it's for|it is for|it's|make it for) /i, ''))
