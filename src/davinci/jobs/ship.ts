// "Mark orders 128874 and 128873 as shipped with UPS, tracking 1Z999AA1": which orders, and how they went.
//
// A request is read piece by piece, from its start: each piece is an order, a carrier, a tracking number or one of
// a few small words, or it is not understood, and then Da Vinci asks. It is never the other way round. Taking out
// what is known and looking at what is left let through "it should be 128873", "one item of" and "but not 128872",
// and the wrong order was on the card. Pure — see tests/davinci/ship.test.ts.

import { CARRIERS } from '../../commerce/fulfillment.ts'

/** Which orders to mark as shipped, as they were named. */
export type OrdersNamed =
  | { by: 'numbers'; numbers: string[] }
  /** A customer's: `all` for "Olivia's orders", one for "her order" or "her last order". */
  | { by: 'customer'; name: string; latest?: true; all?: true }
  /** `one` for "the last one" or "the newest one": of the orders just listed, when there is a list. */
  | { by: 'latest'; one?: 'last' | 'newest' }
  /** "These", "all three", "the first two", "the second one": of the orders just shown. `one` for "it", which can be the order whose page is open. */
  | { by: 'shown'; one?: true; first?: number; nth?: number; count?: number }
  /** Every order there is to send. */
  | { by: 'all' }

export interface ShipAsk {
  job: 'ship-orders'
  orders: OrdersNamed | null
  /** "All of them but 128873": the ones to leave alone, which the answer names. */
  except?: string[]
  /** The customer an order was said to be from, beside its number. */
  whose?: string
  carrier: string | null
  /** One that was named and is not offered here: "Royal Mail". */
  noCarrier?: string
  tracking: string | null
  /** Words that are not understood ("the wrist guards", "to her new address"), or one of UNCLEAR: asked about, never passed over. */
  unclear?: string
  /** The one order named beside those words, when marking the whole of it can be offered instead. */
  whole?: string
  also?: string[]
}
export const UNCLEAR = { part: 'part of an order', carriers: 'two carriers', trackings: 'two tracking numbers', span: 'that span of orders' } as const

const SENT = '(?:shipp?ed|sent|d[ei]spatched|full?fill?ed)'
const SEND = '(?:ship|d[ei]spatch|full?fill?)'
/** Before a request, and nothing of it. */
export const HELLO = /^(?:(?:please|pls|plz|kindly|hi|hiya|hello|hey(?: there)?|good (?:morning|afternoon|evening)|morning|ok(?:ay)?|right|alright|so|well|u+m+|u+h+|e+r+m*|yes|yeah|yep|sure|and|then|now|also|just|actually|no(?! (?:need|have)\b)|sorry|wait|but|quickly|go ahead(?: and)?|help me(?: to)?|let's|lets|da ?vinci|great|perfect|cool|nice|brilliant|awesome|thanks|i mean(?:t)?|(?:i'd|(?:i|we) (?:would|'d)) like (?:you )?to|(?:i |we )?(?:want|need|have) (?:you )?to|(?:will|would) (?:you|u))[ ,.!]+)*/i
/** "Can you ship it?" asks for it, "Can we ship to Canada?" does not, and both start like this. */
const CAN = /^(?:can|could) (you|u|we|i)(?: please| just| also)*[ ,]+/i

const MARKS = /^(?:mark|flag|tick)(?: off)? /i
/** Said of many things: only with an order, or its status, right behind it. */
const SETS = /^(?:set|update|change|record|make|get|put|move) (?=(?:(?:the|my|our|this|that) )*(?:orders?\b|status\b|#?\d{4,}|(?:it|them|this|that|these|those)\b|(?:shipping|delivery|fulfill?ment|order) status\b)|[\p{L}'. -]+?'s? (?:last |latest )?orders?\b)/iu
const SHIPS = new RegExp(`^(?:(?:partial(?:ly)?|partly) )?(?:${SEND}(?: (?:out|off))?|send (?:out|off)) (?!(?:status|date|time|day|method|address|notice|note|to|from|by)\\b)`, 'i')
const SENDS = /^send (?=(?:the |my |our )?(?:orders? (?:(?:number|no\.?) )?#? ?\d|# ?\d|\d{5,8}\b|orders? (?:for|from) ))/i
const TOLD = new RegExp(`^(?:(?:i|we)(?:'ve| have)? (?:(?:just|already|now|also) )*)?${SENT}(?: (?:out|off))? `, 'i')
/** "Order 128874: mark as shipped". */
const NUMBER_FIRST = new RegExp(`^(?:for )?(?:the )?(?:orders? )?(?:(?:number|no\\.?) )?#? ?\\d{4,8}(?:(?: ,| and| &| \\/| to)+ (?:orders? )?#? ?\\d{4,8})*(?: ,| :| -)?(?: (?:is|are|has been|have been) (?:ready|packed|done|collected|picked up|gone)(?: to go)?)?(?: ,| :| -)?(?: (?:please|so|and|can you|could you|you can|needs? to be|should be|can be))* mark(?:ed)?(?: (?:it|them|this|these))? (?:as )?${SENT}\\b`, 'i')

const NEGATED = new RegExp(`\\b(?:not|never|\\w+n't)(?: (?:yet|been|be|get|got|gotten|actually|even|being|marked|as))* ${SENT}\\b|\\b(?:as|to) (?:un|not )-?${SENT}\\b|\\b(?:as|to) (?:unfulfilled|unsent)\\b`, 'i')
/** With no order named right after the verb, these are what the request is about. */
const OTHER_THING = /\b(?:tickets?|messages?|settings?|rates?|labels?|invoices?|quotes?|customers|contacts|shoppers|subscribers|people|filters?|range|charts?|goals?|reports?|columns?|templates?|segments?|widgets?|campaigns?|newsletters?|e-?mails?|sms|coupons?|products?|payments?|refunds?|returns|rules?|reminders?|remind|notify|automatic(?:ally)?|automations?|when(?:ever)?|what|who|how|why|which|whether)\b/i

/** Asked for by name, and not offered here. */
const OTHER_CARRIERS = '(?:royal mail|parcel ?force|evri|hermes|yodel|dpd(?: local)?|dx|tnt|gls|aramex|australia post|auspost|aus post|star ?track|couriers ?please|sendle|toll|canada post|purolator|canpar|ontrac|laser ?ship|lso|amazon(?: logistics)?|deutsche post|hermes|post ?nl|bpost|bring|posti|an post|correos|seur|colissimo|chronopost|mondial relay|la poste|poste italiane|swiss post|nz post|new zealand post|japan post|yamato|sf express|india post|delhivery|blue ?dart|airmee|instabox|early ?bird|best transport|city ?link|interlink|uk ?mail|whistl|collect\\+?|in ?post)'
const WITH = '(?:(?:and|with|via|by|using|through|on|the|carrier|courier|carrier\'s|is|was|:|=) )*'
/** The same said of the orders just named: "it went with UPS". */
const WENT = '(?:(?:and|,) )*(?:(?:(?:it|they)(?:\'s| is| was| has| have| will| are| were)? )?(?:goes|go|going|went|gone|left|leaving|sent|being sent|shipped)(?: out| off)?|(?:send|ship) (?:it|them)(?: out| off)?|(?:it\'s|they\'re)) (?:with|via|by|on|using|through) (?:the )?'

const ORDER_WORDS = '(?:(?:and|plus) )?(?:(?:the|my|our|this|that|these|those|whole|entire|full|all|both|of|(?:everything|all (?:the )?items) (?:in|on|from|of)) )*(?:(?:web |online |store )?orders?|parcels?|packages?|shipments?)?(?: ?(?:numbers?|nos?\\.?|nr\\.?|ids?|hash|:|#))* ?'
const NUMBER = '(?:(?:pos|ff)-\\d{1,8}|\\d{4,8}|\\d{3}[ ,]\\d{3})(?![\\w-]|[.,]\\d)'
const SPAN = /^ ?(?:to|through|thru|until|till|up to|-|–|—|\.{2,3}|…) ?(?:order )?#? ?(\d{4,8})(?![\w-])/i
const ONE_ORDER = new RegExp(`^(${ORDER_WORDS})(${NUMBER})`, 'i')
/** "Order 874": short, and an order because it is said to be one. */
const SHORT_ORDER = /^(?:(?:and|the|my|our) )*(?:orders?(?: (?:number|no\.?|id))? ?#? ?|# ?)(\d{3,12})(?![\w-]|[.,]\d)/i

/** "And 128872 too": one more, whatever word stands before it. */
const ONE_MORE = new RegExp(`^${ORDER_WORDS}#?\\d{4,8}(?: (?:too|as well|also)(?= |,|$)| , (?:too|as well|also)(?= ,|$))`, 'i')
/** Said of a list that goes on: "except 128872, 128873". After "not 128872, 128873" nobody knows. */
const LISTS = /\b(?:except|excluding|excl|without|apart from|aside from|other than|minus|besides|bar)/i
const LEAVES = new RegExp(`^(?:(?:but|and|just|please) )*(?:except(?:ing)?(?: for)?|excluding|excl\\.?|without|apart from|aside from|other than|minus|besides|bar|instead of|rather than|not|leave(?: out)?|skip(?:ping)?|never ?mind|(?:don't|do not|dont) (?:touch|include|${SEND}|send|mark|do)|leaving(?: out)?|all but|but)(?: for)? (?=(?:for )?${ORDER_WORDS}#?(?:\\d{4,8}|(?:pos|ff)-\\d))`, 'i')
const CORRECTS = new RegExp(`^(?:(?:no|oh|oops|ah|wait|sorry|actually|i mean(?:t)?|make that|rather|scratch that|correction|never ?mind ,|not that(?: one)?|wrong one|wrong|(?:it )?should be|it's)[ ,]+)+(?=${ORDER_WORDS}#?\\d{4,8}(?!\\d))`, 'i')

const FEW: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }
const NTH: Record<string, number> = { first: 1, second: 2, '2nd': 2, third: 3, '3rd': 3, fourth: 4, '4th': 4, fifth: 5, '5th': 5 }
const SOME = `(?:${Object.keys(FEW).join('|')}|\\d{1,2})`
const howMany = (word: string): number => FEW[word.toLowerCase()] ?? Number(word)
const END = '(?= |,|:|$)'
const STATES = '(?:open|un-?shipped|unfulfilled|unsent|pending|remaining|outstanding|waiting|ready|unprocessed)'
const ALL = new RegExp(`^(?:(?:all|every|each)(?: single)?(?: of)?(?: (?:the|my|our))?(?: ${STATES})* orders?|(?:the |my |our )?(?:${STATES} )+orders|everything|every single one)${END}(?: (?:that|which)(?:'s| is| are)?(?: still)?(?= ))?(?: (?:still |currently )?${STATES}| left)?(?: (?:to (?:be )?(?:ship(?:ped)?|sent?|go(?: out)?|dispatch(?:ed)?)|for shipping|for dispatch))?`, 'i')
const LATEST = '(?:last|latest|newest|most recent)'

const COURTESY = /^(?:please|pls|plz|thanks?(?: you)?(?: (?:so|very) much)?|thx|ty|ta|cheers|mate|buddy|da ?vinci|for (?:me|us)|kindly|right (?:away|now)|straight ?away|asap|as soon as possible|immediately|real quick|quickly|now|already|today|also|too|as well|then|will you|would you|if you (?:can|could|would)|you can)(?= |,|$)/i
/** Between the pieces, and before one that follows: "and mark order 128873", "and add tracking number". */
const AGAIN = new RegExp(`^(?:please )?(?:(?:mark(?:ed)?|${SEND}|add|include)(?: off| out)? (?=(?:(?:the|a|its) )*(?:as |${SENT}|(?:orders? )?#? ?\\d{4,}|orders? \\d))|(?:mark(?:ed)?|add|include|use|put|send|ship)(?: it| them)? (?=(?:(?:the|a|its|my|our) )*(?:tracking|consignment|waybill|carrier|courier|with |via |(?=[a-z0-9-]*\\d{3})[a-z0-9-]{9,})))`, 'i')
const AS_SENT = new RegExp(`^(?:from (?:[a-z-]+ ){1,3}(?=to (?:now |already )?${SENT}))?(?:(?:as|to|is|are|was|were|has|have|been|being|now|already|fully|status|=|:) )*${SENT}(?: (?:out|off))?(?: status)?(?= |,|:|$)(?! (?:back|orders?)\\b)`, 'i')
const STATUS = /^(?:the |its |their )?(?:(?:shipping|full?fill?ment|order|delivery) )?status(?: (?:of|for|on))?(?= )/i
const PART = new RegExp(`^(?:only |just )?(?:half|part(?:ial(?:ly)?|ly)?|some|most|(?:one|a|1|${SOME}) (?:of the |of those |of its )?(?:items?|pieces?|units?|parcels?|packages?|box(?:es)?|products?|things?))\\b`, 'i')

/** No name of a customer by itself: what else stands before "order", or after "from" and "for". */
const NO_NAME = /^(?:a|an|the|my|our|his|her|their|its|your|this|that|these|those|it|them|me|us|him|all|both|every|each|any|some|one|other|another|same|next|first|second|last|latest|oldest|old|new|newest|recent|early|big|small|whole|entire|half|today|todays|tomorrow|yesterday|tonight|now|later|morning|afternoon|evening|week|weekend|month|year|(?:mon|tues|wednes|thurs|fri|satur|sun)day|january|february|march|april|june|july|august|september|october|november|december|pick-?up|collection|delivery|shipping|shipment|export|store|shop|web|online|express|standard|priority|urgent|vip|wholesale|trade|retail|b2b|international|domestic|local|customers?|buyers?|shoppers?|people|person|everyone|everybody|someone|orders?|parcels?|packages?|items?|products?|amazon|ebay|instagram|facebook|tiktok|walmart|etsy|shopify|google|paid|unpaid|open|pending|ready|refunded|cancell?ed|returned|returns|completed|processing|hold|free|gift|sale|and|or|not|no|with|without|by|via|using|except|but|as|to|from|for|of|in|on|at|is|are|was|if|when|because|please|be|been|accounts?|po|sku|batch|return|transfer|subscription|invoice|ticket|mistake|accident|hand|print|follow)$/i
/** Ends a name that is said after "for" or "from". */
const AFTER_NAME = new RegExp(`^(?:as|be|with|via|by|using|through|and|but|except|please|pls|plz|thanks?|thx|cheers|mate|now|today|asap|tracking|carrier|courier|on|in|to|is|are|was|has|have|for|from|at|because|it|she|he|they|${SENT}|${CARRIERS.join('|').replace(/ /g, '|')})$`, 'i')
const WORD = "\\p{L}[\\p{L}'.-]*"
const capital = (word: string): boolean => /^\p{Lu}/u.test(word)
/** Two words with capitals can be a name whatever they mean: "Mark Chen", "My Nguyen", "April Stone". */
const isName = (words: string[]): boolean => words.length > 0 && words.length <= 3 && (words.every((word) => !NO_NAME.test(word)) || (words.length > 1 && words.every(capital)))
/** The name a text starts with, up to the first word that cannot be one. */
function nameAt(text: string): string | null {
  const address = /^[\w.+-]+@[\w-]+\.[\w.]*\w/.exec(text)?.[0]
  if (address) return address
  const words: string[] = []
  for (const word of (new RegExp(`^${WORD}(?: ${WORD}){0,2}`, 'u').exec(text)?.[0] ?? '').split(' ').filter(Boolean)) {
    if (AFTER_NAME.test(word)) break
    words.push(word)
  }
  return isName(words) ? words.join(' ') : null
}

/** Capitals that are words of the request, and no piece of a tracking number. */
const NO_PIECE = new RegExp(`^(?:and|for|via|with|to|on|by|now|the|it|as|in|at|pls|thx|${CARRIERS.join('|')})$`, 'i')
/** "3kg", "2pcs", "5pm", "x2": beside a number, and no piece of it. */
const MEASURE = /^(?:\d{1,4}(?:kg|g|lbs?|oz|cm|mm|m|pcs?|x|am|pm|st|nd|rd|th)|x\d{1,3})$/i
/**
 * The tracking number a text starts with. Dictated, it comes in pieces, "1Z 999 AA1 0123456784" or "94001 00000 00000";
 * the word or the order after it is not one of them. Six to eight digits on their own are an order's.
 */
function trackingAt(text: string): string | null {
  let said = ''
  let end = 0
  let last = 0
  for (const { 0: piece, 1: token = '', index } of text.matchAll(/ ?([a-z0-9-]+)/gi)) {
    if (index !== end) break
    const next = text.slice(index + piece.length)
    const digits = /\d/.test(token) && !MEASURE.test(token)
    const letters = /^[A-Z]{2}$/.test(token) && !NO_PIECE.test(token) && (said ? said.length >= 8 : /^ \d+(?= |,|$)/.test(next)) // "RR 123 456 785 SE"
    const fits = !said || (last < 10 && (said.length < 8 ? !/^\d{6,8}$/.test(token) : token.length <= 4 || (token.length === 5 && last === 5) || token.length >= 9))
    if (!(digits ? fits : letters && last < 10)) break
    said += token
    last = token.length
    end = index + piece.length
  }
  return /\d/.test(said) ? text.slice(0, end) : null
}
/** Where words that are not understood end and the parcel begins: "tomorrow with DHL, tracking 1Z999AA1". */
const PARCEL = new RegExp(`^(?:(?:with|via|by) (?:${CARRIERS.join('|')})(?= |,|$)|(?:and |with )?tracking (?:number )?#?[a-z]{0,4}\\d)`, 'i')
/** A number that can only be a tracking number: nine digits or more, or letters and digits mixed. */
const BARE_TRACKING = /^#?((?=[a-z0-9]*\d{3})(?=[a-z0-9]{8,})(?!\d{1,8}(?![a-z0-9]))[a-z0-9]+)(?= |,|$)/i
const TRACKING = /^(?:(?:and|with|the|my|our|its?|his|her|their|a|use|using|has|have|under|is) )*(?:tracking|consignment|(?:air ?)?waybill|awb|trk|tn)(?: (?:number|code|ref(?:erence)?|no\.?|nr\.?|id|info(?:rmation)?|details))*(?: (?:is|was|:|=))* ?#? ?/i
const NO_TRACKING = /^(?:(?:and|but|it|has|have|there's|there is|i have|we have) )*(?:no|without(?: an?y?)?|don't have (?:a|the)) tracking(?: (?:number|code|ref(?:erence)?|info(?:rmation)?|details))*(?: yet)?(?= |,|$)/i

/** Where a second order is marked in words of its own, and what makes that a request apart. */
const CLAUSE = new RegExp(` (?:(?:,|and|&|then|also|please) )+(?=(?:mark|${SEND}) (?:the )?(?:orders? )?(?:number )?#? ?\\d{4,8}\\b)`, 'i')
const SAYS_PARCEL = new RegExp(`\\b(?:${CARRIERS.join('|')}|${OTHER_CARRIERS}|tracking|consignment|waybill)\\b`, 'i')

/** One space between words, punctuation on its own, and quotation marks out: "128874/128873, please." */
const tidied = (text: string): string => text.replace(/[’‘`]/g, "'").replace(/\)/g, ' ) ').replace(/\bu\.p\.s\b\.?|\bu ?p ?s\b/gi, 'UPS').replace(/\bu\.s\.p\.s\b\.?|\bu ?s ?p ?s\b/gi, 'USPS').replace(/\bd\.h\.l\b\.?|\bd ?h ?l\b/gi, 'DHL').replace(/\bfed ex\b/gi, 'FedEx').replace(/\bpost nord\b/gi, 'PostNord').replace(/\p{Extended_Pictographic}|\uFE0F/gu, ' ').replace(/\b(orders?|#)(?=\d{4,})/gi, '$1 ').replace(/\b(?:ordr|oder|orer|ordre|odrer)(s?)\b/gi, 'order$1').replace(/["“”(]|(?<![\p{L}\d])'|(?<!s)'(?!\p{L})/gu, ' ').replace(/\bw\/ ?(?=\p{L})/giu, 'with ').replace(/\b(dr|mrs?|ms|st|jr|sr)\.(?= )/gi, '$1').replace(/([,;:])(?!\d{3}(?!\d))/g, ' $1 ').replace(/(\d)([/&+])(?=#?\d)/g, '$1 $2 ').replace(/;/g, ',')
  // "128870-128874" is a span; "tracking 1234-5678" is one number.
  .replace(/(tracking\D{0,12})?\b(\d{4,8}) ?[-–—] ?#?(\d{4,8})(?![\w-])/gi, (said, tracking, from, to) => (tracking || from.length !== to.length ? said : `${from} to ${to}`))
  .replace(/\b(nos?|nr|excl)\.(?=[ \d#])/gi, '$1').replace(/[.!?]+(?= |$)/g, ' , ').replace(/\s+/g, ' ').replace(/^[ ,]+|[ ,]+$/g, '')

/**
 * What a request to mark orders as shipped names. Null when it is no such request. After an answer about one order
 * (`afterOrder`), "mark it as sent" is that order; without one it can be a campaign.
 */
export function shipAsked(text: string, afterOrder = false): ShipAsk | null {
  const asks = /\?\s*$/.test(text)
  const [request, ...also] = tidied(text).split(/ (?:(?:,|and|&|then|also) )+(?=(?:refund|cancell?|void) [^,]*(?:\border\b|\d{3}))/i)
  // "Mark 128874 as shipped, then mark 128873 as shipped with DHL": DHL is said of one of them, so they are two requests.
  const clauses = request!.split(CLAUSE)
  if (clauses.length > 1 && clauses.some((clause) => SAYS_PARCEL.test(clause)) && clauses.every((clause) => new RegExp(`\\b${SENT}\\b|^(?:please )?${SEND}\\b`, 'i').test(clause))) also.unshift(...clauses.splice(1))
  let rest = clauses.length > 1 ? request! : clauses[0]!
  /** "Send it out with DHL". */
  const OUT = /^(?:out|off)(?= |$)/i
  /** Takes a piece off the front. */
  const take = (piece: RegExp): RegExpExecArray | null => {
    const match = piece.exec(rest)
    if (match?.[0]) rest = rest.slice(match[0].length).trimStart()
    return match?.[0] ? match : null
  }

  // ── What is asked ──
  take(HELLO)
  const can = take(CAN)?.[1]?.toLowerCase()
  if (can) take(HELLO)
  const whole = rest
  const partly = /^part/i.test(rest)
  const kind = take(MARKS) ? 'mark' : take(SETS) ? 'set' : take(SHIPS) ? 'ship' : take(SENDS) || (afterOrder && take(/^send (?=(?:it|this|that one)\b)/i)) ? 'send' : !asks && take(TOLD) ? 'told' : NUMBER_FIRST.test(rest) ? 'number' : null
  if (!kind || NEGATED.test(whole.replace(new RegExp(`\\bfrom (?:un-?|not )${SENT} (?=to\\b)`, 'i'), 'from unshipped '))) return null
  const strong = kind === 'number' || !!ONE_ORDER.exec(rest) || SHORT_ORDER.test(rest)
  if (!strong && OTHER_THING.test(whole)) return null
  if (asks && /\b(?:need|have) to $/i.test(tidied(text).slice(0, -whole.length || undefined))) return null // "Need to ship order 128874?"

  // ── Its pieces ──
  const numbers: string[] = []
  const except: string[] = []
  const unknown: string[] = partly ? [UNCLEAR.part] : []
  let orders: Exclude<OrdersNamed, { by: 'numbers' }> | null = null
  let whose: string | undefined
  let carrier: string | null = null
  let noCarrier: string | undefined
  let tracking: string | null = null
  let sent = kind === 'ship' || kind === 'send' || kind === 'told'
  let leaving = false
  /** The piece before was "and". */
  let joined = false
  /** "As shipped" has been said, and an order was named again after it: a carrier now is said of that one only. */
  let closed = false
  let reopened = false
  /** "Not 128872, 128871": a list of what stays, or one of each? Only "except" goes on for certain. */
  let leavesList = false
  let left = 0
  /** "Change the status to shipped": of the order just shown. */
  let byStatus = false
  const named = () => numbers.length > 0 || !!orders
  const add = (list: string[]) => {
    if (leaving && !leavesList && left++) unknown.push(`not ${except[except.length - 1]}, ${list[0]}`)
    if (closed && !leaving && numbers.length) reopened = true
    for (const number of list) if (!(leaving ? except : numbers).includes(number)) (leaving ? except : numbers).push(number)
  }
  const track = (number: string) => {
    const said = number.replace(/[ #]/g, '').toUpperCase()
    if (tracking && tracking !== said) unknown.unshift(UNCLEAR.trackings)
    tracking = said
  }

  /** "128873 is already shipped", after "mark 128874 as shipped", tells something of another order. */
  const saysSent = () => !closed || /^(?:as|to) /i.test(rest)
  while (rest) {
    let match: RegExpExecArray | null
    if (take(NO_TRACKING)) continue
    match = take(TRACKING)
    if (match) {
      const number = trackingAt(rest)
      if (number) { track(number); rest = rest.slice(number.length).trimStart() }
      else if (kind === 'send') return null // "Send order 128874 the tracking number"
      else if (!/^(?:and )?with\b/i.test(match[0])) unknown.push(match[0].trim()) // "… and add order 128873 tracking"
      continue
    }
    // ── The carrier ──
    match = take(new RegExp(`^(?:${named() && orders?.by !== 'all' ? `${WENT}|` : ''}${WITH})(${CARRIERS.join('|')})(?= |,|:|$)`, 'i'))
    if (match) {
      const name = CARRIERS.find((one) => one.toLowerCase() === match![1]!.toLowerCase())!
      if (reopened || (carrier && carrier !== name)) unknown.unshift(UNCLEAR.carriers)
      carrier = name
      leaving = false
      const number = trackingAt(rest.replace(/^(?:(?:number|no|ref|:|,|#) )*/i, ''))
      // "With UPS: 128874 128873" goes on with the orders.
      const first = /^\d+(?= |$)/.exec(number ?? '')?.[0].length ?? 0
      const isOrders = first > 0 && first < 9 && (!named() || first === numbers[0]?.length)
      if (number && !isOrders && number.replace(/\D/g, '').length >= 4 && number.replace(/ /g, '').length >= (/^\d/.test(number) ? 7 : 9)) { track(number); rest = rest.slice(rest.indexOf(number) + number.length).trimStart() }
      continue
    }
    match = take(new RegExp(`^(?:${named() ? `${WENT}|` : ''}${WITH})(${OTHER_CARRIERS})(?= |,|:|$)`, 'i'))
    if (match) { noCarrier = match[1]!; continue }

    // ── The orders ──
    match = numbers.length === 1 && !orders ? CORRECTS.exec(rest) : null
    if (match) {
      rest = rest.slice(match[0].length)
      // "Oh and 128873 too" adds one.
      if (!/^(?:and|plus) /i.test(rest) && !ONE_MORE.test(rest)) numbers.length = 0
      leaving = false
      continue
    }
    if (leaving && !leavesList && ONE_MORE.test(rest)) leaving = false
    if (leaving && take(/^also (?=(?:not|except|without|with|via|by|don't|do not)\b)/i)) continue
    match = LEAVES.exec(rest)
    // "But 128872" after the end of it, or after "not 128873": left out, or that one instead? Asked about.
    if (match && /^but (?!not\b|don't\b|do not\b|leave\b|skip\b|except)/i.test(match[0]) && (sent || leaving) && !ONE_MORE.test(rest.slice(4))) match = null
    if (match) {
      rest = rest.slice(match[0].length)
      leaving = !ONE_MORE.test(rest)
      leavesList = LISTS.test(match[0])
      left = 0
      continue
    }
    if (take(/^\)(?= |$)/)) { leaving = false; continue }
    // "But only 128872": one of those, and not the others.
    match = new RegExp(`^(?:but )?(?:only|just|nothing but) (?=(?:(?:mark|${SEND}) )?${ORDER_WORDS}#?${NUMBER})`, 'i').exec(rest)
    if (match && !named()) { rest = rest.slice(match[0].length); continue }
    if (!named()) take(new RegExp(`^(?:the )?${STATES} (?=orders? #? ?\\d)`, 'i'))
    match = /^(?:and )?(?:all )?(?:the )?(?:orders? )?(?:between|from) (?=(?:orders? )?#?\d{4,8} (?:and|to|-|through) )/i.exec(rest)
    if (match) {
      const ends = /^(?:orders? )?#?(\d{4,8}) (?:and|to|-|through) (?:order )?#?(\d{4,8})(?![\w-])/i.exec(rest.slice(match[0].length))
      if (ends) { rest = `${ends[1]} to ${ends[2]}${rest.slice(match[0].length + ends[0].length)}` }
    }
    // "For 128874" names the order when none is yet; after one it is an amount or a time.
    if (!numbers.length) take(new RegExp(`^(?:(?:for|on) (?=${ORDER_WORDS}#?${NUMBER})|(?:from|in|of) (?=(?:the |my )?order (?:number )?#? ?\\d))`, 'i'))
    match = BARE_TRACKING.exec(rest)
    if (match) { track(match[1]!); take(BARE_TRACKING); continue }
    match = ONE_ORDER.exec(rest) ?? SHORT_ORDER.exec(rest)
    if (match) {
      const number = (match[2] ?? match[1]!).replace(/(\d)[ ,](\d)/, '$1$2').toUpperCase()
      const said = match[0]
      // A bare 2026 is a year. "It and 128873" is two things, and only one of them is a number.
      const year = /^20\d\d$/.test(number) && !/order|#/i.test(said)
      // "These and 128872" is more than the number.
      const more = joined || /^(?:and|plus)\b/i.test(said)
      const beside = orders && !leaving && more || orders && !leaving && !(orders.by === 'customer' && !orders.latest) && !(orders.by === 'shown' && !orders.one && !orders.first && !orders.nth)
      if (!year && !beside) {
        rest = rest.slice(said.length)
        const to = SPAN.exec(rest)
        if (to) {
          rest = rest.slice(to[0].length)
          const [first, last] = [Number(number), Number(to[1])]
          if (last < first || last - first > 200) unknown.unshift(UNCLEAR.span)
          else add(Array.from({ length: last - first + 1 }, (_, i) => String(first + i)))
        } else add([number])
        rest = rest.trimStart()
        if (!leaving && orders) {
          // "Olivia Murphy's order 128874": the number names it, the customer has to be hers.
          if (orders.by === 'customer') whose = orders.name
          orders = null
        }
        continue
      }
    }
    if (saysSent() && take(AS_SENT)) { sent = closed = true; leaving = false; continue }
    if (leaving && take(/^n?or(?= )/i)) { left = 0; continue } // "not 128872 or 128873"
    match = take(/^(?:[,:&/+]|and|plus|-)(?= |$)/i)
    if (match) { joined = /^(?:and|plus|&|\+)/i.test(match[0]); continue }
    if (named() && take(new RegExp(`^(?:please )?(?:mark|set|flag|tick) (?:it|them|this|these) (?=(?:as )?${SENT})`, 'i'))) { leaving = false; continue }
    if (take(AGAIN)) { leaving = false; continue }
    if (kind === 'number' && take(/^(?:(?:is|are) (?:ready|packed|done)(?: to go)?|needs? to be|can be|should be)(?= |$)/i)) continue
    if (!(leaving && /^(?:also|then) /i.test(rest)) && take(COURTESY) || (numbers.length === 1 && take(/^(?:only|just)(?= as\b| with\b| via\b|$)/i)) || (sent && take(OUT))) continue
    if (named() && take(/^(?:to|for) (?:the (?:customer|buyer|shopper)|her|him|them)(?= as\b| with\b| via\b|,|$)/i)) continue
    match = take(new RegExp(`^to be ${SENT}(?: out)?(?: .*)?$`, 'i'))
    if (match) { unknown.push(match[0]); sent = true; continue }
    match = take(new RegExp(`^(?:any|one|a couple|a few|few|most|some|each|${SOME}) of (?:them|these|those)${END}`, 'i'))
    if (match) { unknown.push(match[0]); continue }
    if (take(PART)) { unknown.unshift(UNCLEAR.part); continue }
    if ((kind === 'mark' || kind === 'set') && !sent && take(STATUS)) { byStatus = true; continue }

    if (!named()) {
      // ── A customer's ──
      match = new RegExp(`^(?:(all|both|every one|each)(?: of)? )?(?:the )?(?:customer )?(${WORD}(?: ${WORD}){0,2}?)(?:'s|') (?:(${LATEST}) )?(?:${STATES} )?(orders?|one|parcels?|packages?)(?= |,|$)`, 'iu').exec(rest)
        ?? /^()(?:the )?(\p{Lu}[\p{L}'.-]*(?: \p{Lu}[\p{L}'.-]*)+)() (order)(?= |,|$)/u.exec(rest)
      if (match && isName(match[2]!.split(' '))) {
        const [said, all, name, latest, noun] = match
        rest = rest.slice(said.length).trimStart()
        orders = { by: 'customer', name: name!, ...(latest ? { latest: true } : all || /s$/i.test(noun!) ? { all: true } : {}) }
        continue
      }
      match = new RegExp(`^(?:(all|both|every|each)(?: of)? )?(?:(?:the|my|our) )?(?:(${LATEST}) )?(orders?|one|parcels?|packages?) (?:from|for|by|of|placed by) (?:customer )?`, 'i').exec(rest)
      const theirs = match && nameAt(rest.slice(match[0].length))
      if (match && theirs) {
        rest = rest.slice(match[0].length + theirs.length).trimStart()
        orders = { by: 'customer', name: theirs, ...(match[2] ? { latest: true } : match[1] || /s$/i.test(match[3]!) ? { all: true } : {}) }
        continue
      }
      // "Her last order": nobody here knows whose.
if (take(new RegExp(`^(?:his|her|their) (?:${LATEST} )?(?:orders?|one|parcel|package)${END}`, 'i'))) continue

      // ── The shop's last, all of them, the ones on screen ──
      match = take(new RegExp(`^(?:(?:the|my|our) )?(?:very )?(${LATEST}) (order|sale|one)${END}(?! (?:from|of|for|over|under|by|on|with|worth)\\b(?! (?:${CARRIERS.join('|')})\\b))`, 'i'))
      if (match) { orders = { by: 'latest', ...(/one/i.test(match[2]!) ? { one: /^last$/i.test(match[1]!) ? 'last' : 'newest' } : {}) }; continue }
      if (take(ALL)) { orders = { by: 'all' }; continue }
      match = take(new RegExp(`^the (?:first|top) (${SOME})${END}(?: (?:orders|ones))?`, 'i'))
      if (match) { orders = { by: 'shown', first: howMany(match[1]!) }; continue }
      match = take(new RegExp(`^the (${Object.keys(NTH).join('|')}) (?:order|one)${END}`, 'i'))
      if (match) { orders = { by: 'shown', nth: NTH[match[1]!.toLowerCase()]! }; continue }
      if (take(new RegExp(`^both${END}(?: (?:of )?(?:them|these|those))?(?: orders)?`, 'i'))) { orders = { by: 'shown', count: 2 }; continue }
      match = take(new RegExp(`^(?:all|these|those|the) (${SOME})${END}(?: of (?:them|these|those)| orders| ones)?`, 'i'))
      if (match) { orders = { by: 'shown', count: howMany(match[1]!) }; continue }
      if (take(new RegExp(`^(?:all (?:of )?)?(?:them|these|those|the following)${END}(?: (?:orders|ones|parcels|packages)${END})?(?: all${END})?`, 'i')) || (/^all(?: |$)/i.test(rest) && AS_SENT.test(rest.slice(4)) && take(/^all(?= |$)/i))) { orders = { by: 'shown' }; continue }
      if (take(new RegExp(`^(?:(?:all|the whole) of it|the (?:whole|entire) (?:thing|order|lot)|(?:it|this|that)(?= all\\b) all)${END}`, 'i'))) { orders = { by: 'shown', one: true }; continue }
      if (take(new RegExp(`^(?:it|this|that)${END}(?: (?:one|order|parcel|package)${END})?|^the (?:order|parcel|package)${END}(?! (?:from|for|of|by|with the|that|which)\\b)`, 'i'))) { orders = { by: 'shown', one: true }; continue }
      if (take(new RegExp(`^(?:an? |any )?orders?${END}(?! (?:from|for|of|by|over|under|that|which|with the|worth|in|on|placed|paid)\\b)`, 'i'))) continue
    } else if (numbers.length === 1 && !whose) {
      // "Order 128874 for Olivia Murphy".
      match = /^(?:for|from|to) (?:customer )?/i.exec(rest) ?? new RegExp(`^,? ?(?=\\p{L}+ \\p{L}+,? (?:[,)]|(?:as )?${SENT}))`, 'iu').exec(rest)
      const theirs = match && nameAt(rest.slice(match[0].length))
      if (match && theirs) { whose = theirs; rest = rest.slice(match[0].length + theirs.length).trimStart(); continue }
    }

    // ── Not understood: as far as the next comma, or as "as shipped" ──
    const words: string[] = []
    do {
      const word = /^\S+/.exec(rest)![0]
      words.push(word)
      rest = rest.slice(word.length).trimStart()
    } while (rest && !/^[,)]/.test(rest) && !(AS_SENT.test(rest) && saysSent()) && !PARCEL.test(rest) && !(!numbers.length && /^(?:on|from|in|of|for) (?:the |my )?order (?:number )?#? ?\d/i.test(rest)))
    unknown.push(`${joined && /^#?\d{4,}$/.test(words[0]!) ? 'and ' : ''}${words.join(' ')}`)
  }

  // ── Whether it is a request at all ──
  const [unclear] = unknown
  const isUnclear = !!unclear
  const concrete = numbers.length > 0 || orders?.by === 'customer'
  if (!sent || (kind === 'send' && (isUnclear || !!whose))) return null
  const ofThem = unclear === UNCLEAR.part || /\b(?:them|these|those)$/i.test(unclear ?? '')
  // "I shipped order 128874, she never got it" tells a story. Only the plain sentence is a request.
  if (kind === 'told' && (isUnclear || !!whose || !named() || orders?.by === 'all')) return null
  // "Can we ship all orders with UPS?", "Can you ship this to Norway?"
  if (can && !concrete && (isUnclear || can === 'we' || can === 'i') && !(can === 'i' && orders?.by === 'shown')) return null
  if (kind === 'ship' && !named() && !ofThem && (!/\b(?:orders?|rest|others?)\b/i.test(whole) || (isUnclear && /^\S+ orders /i.test(whole)))) return null
  if (kind === 'mark' && !named() && !ofThem && !/\b(?:orders?|parcels?|packages?|rest|others?|ones?)\b/i.test(whole) && isUnclear) return null
  if (kind === 'set' && !named() && !(byStatus && afterOrder) && !/\borders?\b/i.test(whole)) return null
  // "Mark it as sent" may be a campaign: only "shipped" says a parcel by itself.
  if (!concrete && !afterOrder && !/\border/i.test(whole) && !new RegExp(SENT.replace('|sent', ''), 'i').test(whole) && kind !== 'ship') return null

  const chosen = numbers.filter((number) => !except.includes(number))
  const which: OrdersNamed | null = chosen.length ? { by: 'numbers', numbers: chosen } : orders
  return {
    job: 'ship-orders', orders: which, ...(except.length && which ? { except } : {}), ...(whose && chosen.length ? { whose } : {}),
    carrier, ...(noCarrier && !unclear ? { noCarrier } : {}), tracking,
    ...(unclear ? { unclear } : {}),
    ...(unclear && strong && chosen.length === 1 && !except.length && !unknown.some((words) => /\d{4,}|\b(?:cancel|not|never|don't|wrong|back|return)/i.test(words)) ? { whole: chosen[0]! } : {}),
    ...(also.length ? { also } : {}),
  }
}
