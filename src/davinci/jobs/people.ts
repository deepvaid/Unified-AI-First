// "Tag my VIPs as Holiday 2026", "export my lapsed buyers": whom it is about, as it was said, and which tag. Who that is in
// the account is looked up in src/composables/useDaVinciContacts.ts. Pure — see tests/davinci/marketing.test.ts.

import { masked, plain, request } from './words.ts'

/** Whom: the people of the answer before ("these customers", "them"), or in the merchant's words. */
export type Who = { by: 'shown' } | { by: 'said'; who: string }

export type PeopleAsk =
  | { job: 'tag-contacts'; who: Who | null; tag: string | null; remove?: true }
  | { job: 'export-contacts'; who: Who | null }
export interface PeopleRead { ask: PeopleAsk; sure: boolean }

const PEOPLE = /\b(?:customers?|contacts?|subscribers?|buyers?|shoppers?|people|persons?|everyone|everybody|anyone|vips?|members?|leads?|sign-?ups?|segments?|audiences?|lists?|clients?|them|these|those)\b/i
/** Things with tags, labels or an Export button of their own. */
const THINGS = /\b(?:orders?|tickets?|products?|items?|skus?|campaigns?|journeys?|images?|photos?|pictures?|posts?|blogs?|files?|refunds?|returns?|conversations?|chats?|parcels?|shipments?|invoices?|reports?|results?|revenue|sales|stock|inventory|payouts?|transactions?|coupons?|forms?|data|dashboards?|charts?|apps?|receipts?|prices?|collections?|variants?|bookings?|reviews?)\b|#\d/i
/** "Customers who ordered twice", "people with 3 orders": the orders say who they are. */
const WHO_THEY_ARE = /\b(?:who|that|with(?:out)?|whose|having)\b.*$/i
const isThing = (who: string): boolean => THINGS.test(who.replace(WHO_THEY_ARE, ' '))

const SHOWN = /^(?:(?:all (?:of )?)?(?:them|these|those)(?: all)?|(?:these|those|the same|this|that|the)(?: \d[\d,]*)? (?:customers?|contacts?|subscribers?|buyers?|shoppers?|people|members?|segment|audience|list|group)|(?:this|that) (?:segment|audience|list|group))$/i
const LEAD = /^(?:(?:all |just )?(?:the )?(?:contacts|people|customers|subscribers|members|everyone|everybody) (?:in|on|from|of) (?:the |my |our )?(?:segment|list|audience)? ?|(?:the |my |our )?(?:segment|list|audience) (?:of |called |named )?(?=\S)|(?:a |the )?list of )/i
const TRAIL = / (?:segment|list|audience)$/i

function whoSaid(words: string, back: (part: string) => string): Who | null {
  const said = words.trim().replace(/[,;]$/, '')
  if (!said || /^(?:(?:the|my|our|some|a) )?(?:contacts?|customers?|people|somebody|someone)$/i.test(said) && !/^(?:my|our|the)\b/i.test(said)) return null
  if (SHOWN.test(said)) return { by: 'shown' }
  const inner = said.replace(LEAD, '')
  const named = inner !== said || TRAIL.test(inner) ? inner.replace(TRAIL, '').replace(/^(?:the|my|our) (?=[\p{Lu}\d])/u, '') : inner
  return { by: 'said', who: back(named).replace(/^“(.*)”$/, '$1') }
}

/** A tag is a word or a few: "Holiday 2026", "loyalty_member". */
function tagSaid(words: string | undefined, back: (part: string) => string): string | null {
  const said = back((words ?? '').trim()).replace(/[“”"]/g, '').replace(/^(?:a|an|the|tag)\s+/i, '').replace(/\s+tag$/i, '').replace(/[.!?,;:]+$/, '').trim()
  if (!said || said.length > 40 || !/^[\p{L}\p{N}][\p{L}\p{N} &/_.'+-]*$/u.test(said)) return null
  return said === said.toLowerCase() ? said.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase()) : said
}

/** "With more than 3 orders", "with no email": who they are, and no tag. */
const CONDITION = /^(?:more|less|fewer|over|under|at least|at most|no|an?\b(?! \w+$)|\d|the (?:tag|most|highest)|orders?|purchases?|emails?)\b/i

function tagAsked(t: string, back: (part: string) => string): PeopleRead | null {
  const ask = (who: string, tag: string | undefined, remove = false): PeopleRead | null => {
    if (isThing(who) || /^(?:it|this|that)$/i.test(who.trim())) return null
    const said = whoSaid(who, back)
    const isPerson = said?.by === 'said' && (/^[\p{L}.'-]+(?: [\p{L}.'-]+){1,2}$/u.test(said.who) || said.who.includes('@'))
    return { ask: { job: 'tag-contacts', who: said, tag: tagSaid(tag, back), ...(remove ? { remove: true as const } : {}) }, sure: !said || said.by === 'shown' || PEOPLE.test(who) || /NAME[A-Z]NAME/.test(who) || isPerson || !!tag }
  }
  const off = /^(?:remove|take|delete|drop|strip|clear)\s+(?:the\s+)?(?:(?:contact )?tag\s+(.+?)|(.+?)\s+tag)\s+(?:from|off(?: of)?|of)\s+(.+)$/i.exec(t)
  if (off) return ask(off[3]!, off[1] ?? off[2], true)
  const un = /^(?:un-?tag)\s+(.+?)(?:\s+(?:as|from|with)\s+(.+))?$/i.exec(t)
  if (un) return ask(un[1]!, un[2], true)
  // "Add a tag to my VIPs": which one is asked.
  const some = /^(?:add|apply|assign|put|attach|set)\s+(?:an?\s+|some\s+|a new\s+|new\s+)?(?:contact\s+)?tags?\s+(?:to|on|onto|for)\s+(.+)$/i.exec(t)?.[1]
  if (some) {
    const read = ask(some, undefined)
    return read && (read.sure || PEOPLE.test(some)) ? read : null
  }
  const to = /^(?:add|apply|assign|put|attach|set)\s+(?:(?:the|a|an|this)\s+)?(?:new\s+)?(?:contact\s+)?(?:tag\s+(.+?)|(.+?)\s+tag)\s+(?:to|on|onto|for)\s+(.+)$/i.exec(t)
  if (to) return ask(to[3]!, to[1] ?? to[2])
  const give = /^give\s+(.+?)\s+(?:the|a|an)\s+(?:(?:contact )?tag\s+(.+)|(\S+(?: \S+){0,3})\s+tag)$/i.exec(t)
  if (give) return ask(give[1]!, give[2] ?? give[3])
  const plainly = /^(tag|label|mark)\s+(.+)$/i.exec(t)
  if (!plainly) return null
  const [, verb, rest] = plainly
  const as = /^(.+)\s+as\s+(.+)$/i.exec(rest!) ?? /^(.+)\s+with\s+(.+)$/i.exec(rest!)
  const withTag = as && !(/\swith\s/i.test(rest!.slice(as[1]!.length, as[1]!.length + 6)) && CONDITION.test(as[2]!)) ? as : null
  // "Mark order 128874 as shipped", "mark the ticket as solved": other jobs. People can only be marked with a tag.
  if (verb!.toLowerCase() === 'mark') return withTag && PEOPLE.test(withTag[1]!) && !isThing(withTag[1]!) && !/^(?:(?:shipped|sent|fulfill?ed|delivered)\b|(?:paid|read|done|solved|spam|unsubscribed|subscribed)$)/i.test(withTag[2]!) ? ask(withTag[1]!, withTag[2]) : null
  if (withTag) return ask(withTag[1]!, withTag[2])
  // "Label my repeat buyers Loyal": the word after the people.
  const loose = verb!.toLowerCase() === 'label' ? /^(.*\b(?:customers|contacts|subscribers|buyers|shoppers|vips|members|people|everyone|them|these|those))\s+(\S+(?: \S+)?)$/i.exec(rest!) : null
  if (loose && !/^(?:who|that|with|from|in|on|of)\b/i.test(loose[2]!)) return ask(loose[1]!, loose[2])
  const read = ask(rest!, undefined)
  return read && (read.sure || PEOPLE.test(rest!)) ? read : null
}

const FILE = '(?:csv|excel|xlsx?|spreadsheet|sheet|file|google sheets?|download|export)(?: files?| sheets?)?'

function exportAsked(t: string, back: (part: string) => string): PeopleRead | null {
  const of = new RegExp(`^(?:export|download|extract|(?:give|get|make|create|build|generate|send)(?: me| us)?|(?:i|we) (?:need|want))\\s+(?:a |an |the )?(?:${FILE}|list(?= of\\b))\\s+(?:of|with|for|containing)\\s+(.+)$`, 'i').exec(t)
  const plainly = of ? null : /^(?:export|download|extract)\s+(.+)$/i.exec(t)
  const said = (of ?? plainly)?.[1]?.replace(new RegExp(`\\s+(?:as|to|in|into)\\s+(?:an? |the )?${FILE}$`, 'i'), '')
  if (!said) return null
  // "Give me a list of …" is a segment to look at; a file is asked for as one.
  if (of && /^(?:give|get|make|create|build|generate|send|i |we )/i.test(t) && !new RegExp(`\\b${FILE}\\b`, 'i').test(t.slice(0, t.length - said.length))) return null
  if (isThing(said) || /\b(?:customers?|buyers?|contacts?)['’]s? \w+$/i.test(back(said))) return null
  const who = whoSaid(said, back)
  return { ask: { job: 'export-contacts', who }, sure: !who || who.by === 'shown' || PEOPLE.test(said) || /NAME[A-Z]NAME/.test(said) }
}

export function peopleAsked(text: string): PeopleRead | null {
  if (/^(?:how|what|why|when|where|should|can i|could i|do i|don't|do not|never|which)\b/i.test(plain(text))) return null
  const { t, back } = masked(request(text))
  return tagAsked(t, back) ?? exportAsked(t, back)
}

/** The request in full, for the people `who` names: read the same way again. */
export function peopleSaid(ask: PeopleAsk, who: string): string {
  const them = `“${who.replace(/[“”"]/g, '')}”`
  if (ask.job === 'export-contacts') return `Export ${them}`
  return ask.remove ? (ask.tag ? `Remove the tag “${ask.tag}” from ${them}` : `Untag ${them}`) : ask.tag ? `Tag ${them} as “${ask.tag}”` : `Tag ${them}`
}
/** The answer to "Which tag?". */
export const tagAnswered = (text: string): string | null => {
  const { t, back } = masked(plain(text).replace(/[.!?]+$/, ''))
  return tagSaid(t.replace(/^(?:(?:use|call it|name it|as|with|it's|make it|the tag|tag them(?: as| with)?|let's (?:use|go with))\s+)+/i, ''), back)
}
