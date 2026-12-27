// "Put the Trail Lamp at $39", "raise the Glide 350 by 10%": which product's price, and what it becomes. A sentence is
// read whole: what stands after the price and is not understood ("until Sunday", "for VIPs") is asked about, never
// passed over. Pure — see tests/davinci/goods.test.ts.

import { productSaid, type ProductNamed } from './products.ts'
import { CORRECTS, request } from './words.ts'

export interface PriceAsk {
  job: 'set-price'
  product: ProductNamed | null
  /** The price it should have. */
  to: number | null
  /** What is added to it, or taken off (below 0), when no price is named. `unit` is null for "by 20": dollars or percent? */
  by?: { value: number; unit: 'money' | 'percent' | null }
  /** It was asked to go up, or down: a price on the other side of today's is a slip. */
  way?: 'up' | 'down'
  /** The currency that was said: "$", "€", "£" or "kr". */
  currency?: string
  /** Words that are not understood: "until Sunday". */
  unclear?: string
  also?: string[]
}

/** `sure`: it can only be a price. Else it is one when it names a product of the shop. */
export interface PriceRead { ask: PriceAsk; sure: boolean }

const WORD = '(?:dollars?|bucks|usd|euros?|eur|pounds?|gbp|kr|sek|kronor|[€£$])'
const NUMBER = '(?:\\d+,\\d{2}(?!\\d)|\\d+(?:,\\d{3})*(?:\\.\\d+)?)'
/** "$1,299", "39.99 dollars". */
const SIGNED = `(?:(?:us)?[$€£] ?${NUMBER}(?![\\d%])|${NUMBER} ?${WORD}(?![\\p{L}%])|\\d+(?:,\\d{3})*\\.\\d{2}(?![\\d%]| ?(?:%|percent|per cent)))`
/** The same, and a bare "39", where only a price can stand. */
const AMOUNT = `(?:${SIGNED}|${NUMBER}(?![\\d%]| ?(?:%|percent|per cent|pct)))`
const PERCENT = '(?:\\d{1,3}(?:[.,]\\d+)? ?(?:%|percent|per cent|pct)|(?:a )?half)'
const PRICE = '(?:(?:new |retail |selling |sales? |list |regular |online |current )*price)'
const UP = '(?:raise|increase|up|bump(?: up)?|hike(?: up)?|put up|mark up|lift|push up)'
const DOWN = '(?:lower|reduce|drop|cut|decrease|slash|mark down|bring down|take down|put down|trim|knock down)'
const SET = '(?:set|change|update|make|put|adjust|edit|correct|fix|reset|bring|get|move|switch|have)'
const TO = '(?:to|at|as|=|:|be|for|down to|up to)'
const TAIL = '(?<tail>(?:[ ,:;–—-].*)?)$'
const P = '(?<p>.+?)'

const made = (pattern: string) => new RegExp(`^${pattern}`, 'iu')
/** The sentences a price is changed with. `way` when they say which way it goes. */
const SENTENCES: Array<{ says: RegExp; way?: 'up' | 'down'; soft?: true }> = [
  // "Take $20 off the Glide 350", "10% off the price of the Glide 350".
  { says: made(`(?:(?:take|knock|cut|shave|get|slash) )?(?<by>${SIGNED}|${PERCENT}) off(?: of| on| for)?(?: (?:the )?${PRICE} (?:of|on|for))?(?: (?<p>.+?)(?:'s ${PRICE})?)?$`), way: 'down' },
  { says: made(`add (?<by>${SIGNED}|${PERCENT}) (?:on )?to (?:the )?${PRICE} (?:of|on|for) (?<p>.+)$`), way: 'up' },
  { says: made(`add (?<by>${SIGNED}|${PERCENT}) (?:on )?to ${P}(?:'s ${PRICE})?$`), way: 'up', soft: true },
  // "Raise the price of the Glide 350 to $499", "… by 10%", "lower it by $20", "cut it in half".
  ...([[UP, 'up'], [DOWN, 'down']] as const).flatMap(([verb, way]) => [
    { says: made(`${verb} (?:the |its |their )?${PRICE} (?:(?:of|on|for) ${P} )?(?:up |down )?(?:(?:from ${AMOUNT} )?to (?<to>${AMOUNT})|(?:by )?(?<by>${SIGNED}|${PERCENT})|by (?<bare>${NUMBER})|in (?<half>half))${TAIL}`), way },
    { says: made(`${verb} ${P}(?:'s?)? ${PRICE} (?:up |down )?(?:(?:from ${AMOUNT} )?to (?<to>${AMOUNT})|(?:by )?(?<by>${SIGNED}|${PERCENT})|by (?<bare>${NUMBER})|in (?<half>half))${TAIL}`), way },
    { says: made(`${verb} ${P} (?:up |down )?(?:(?:from ${AMOUNT} )?to (?<to>${SIGNED})|(?:by )?(?<by>${SIGNED}|${PERCENT})|in (?<half>half))${TAIL}`), way },
    { says: made(`${verb} (?:the |its |a |some |my |our )?${PRICE}s?(?: (?:of|on|for) (?<p>.+))?$`), way },
    { says: made(`${verb} (?<p>.+)'s? ${PRICE}$`), way },
  ]),
  // "Put the price of the Glide 350 up by $20", "bring it down to $399".
  ...(['up', 'down'] as const).map((way) => ({
    says: made(`(?:put|push|bring|take|mark|move|get|knock) (?:(?:the |its |their )?${PRICE}(?: (?:of|on|for) (?<p>.+?))?|(?<q>.+?)(?:'s?)? ${PRICE}|(?<r>.+?)) ${way} (?:(?:from ${AMOUNT} )?to (?<to>${AMOUNT})|(?:by )?(?<by>${SIGNED}|${PERCENT})|by (?<bare>${NUMBER}))${TAIL}`), way,
  })),
  { says: made(`(?:discount|reduce) ${P} (?:by |with )?(?<by>${SIGNED}|${PERCENT})${TAIL}`), way: 'down' },
  { says: made(`give ${P} (?:a |an )?(?<by>${SIGNED}|${PERCENT}) (?:discount|off|price cut)$`), way: 'down', soft: true },
  // "Make the Glide 350 10% cheaper".
  { says: made(`(?:make|sell|price|have|get) ${P} (?<by>${SIGNED}|${PERCENT}) (?:cheaper|less|lower)${TAIL}`), way: 'down' },
  { says: made(`(?:make|sell|price|have|get) ${P} (?<by>${SIGNED}|${PERCENT}) (?:dearer|more expensive|more|higher)${TAIL}`), way: 'up' },
  { says: made(`put ${P} (?:on (?:sale|offer|special) )?(?:at |for |by |with )?(?<by>${PERCENT})(?: off| discount| less)$`), way: 'down' },
  { says: made('halve (?:the )?price (?:of|on|for) (?<p>.+)$') },
  // "Set the price of the Glide 350 to $429", "change its price to 429".
  { says: made(`${SET} (?:the |its |their )?${PRICE} (?:(?:of|on|for) ${P} )?(?:from ${AMOUNT} )?${TO} (?<to>${AMOUNT})${TAIL}`) },
  { says: made(`${SET} ${P}(?:'s?)? ${PRICE} (?:from ${AMOUNT} )?${TO} (?<to>${AMOUNT})${TAIL}`) },
  { says: made(`${SET} (?:the )?${PRICE} (?:of|on|for) ${P} (?<to>${SIGNED})${TAIL}`) },
  { says: made(`${SET} (?:the |its |a |one |some |my |our )?${PRICE}s?(?: (?:of|on|for) (?<p>.+))?$`) },
  { says: made(`${SET} (?<p>.+)'s? ${PRICE}$`) },
  // "Put it at $39", "sell the Glide 350 for 429".
  { says: made(`(?:put|price|re-?price|sell|offer|list|mark|have) ${P} (?:up |down )?(?:at|for|to) (?<to>${AMOUNT})${TAIL}`) },
  { says: made(`re-?price (?<p>.+)$`) },
  // "The price of the Glide 350 should be $429".
  { says: made(`(?:the )?${PRICE} (?:of|on|for) ${P} (?:(?:should|must|needs to|has to) be|to|at|=|:) (?<to>${AMOUNT})${TAIL}`) },
  { says: made(`${P}(?:'s?)? ${PRICE} (?:(?:should|must|needs to|has to) be|to|at|=|:) (?<to>${AMOUNT})${TAIL}`) },
  { says: made(`${P} (?:should|must|needs to|has to|ought to) (?:now |just |only )*(?:cost|sell for|sell at|go for|be (?:priced|sold|listed) (?:at|for)) (?<to>${AMOUNT})${TAIL}`), soft: true },
  // These say it of many things: a budget, a goal, a coupon.
  { says: made(`(?:set|change|update|make|move|bring|get|switch|drop) ${P} (?:(?:to|at|for|cost|be) )?(?<to>${SIGNED})${TAIL}`), soft: true },
  { says: made(`${P} (?:should|must|needs to|has to|ought to) (?:now |just |only )*be (?:at )?(?<to>${SIGNED})${TAIL}`), soft: true },
  { says: made(`(?<p>\\S+(?: \\S+){0,7}?)(?: (?:to|at|for|=|:|now|is now|now costs))? (?<to>${SIGNED})$`), soft: true },
  { says: made(`(?:put|place) (?<p>.+) on (?:sale|offer|special)$`), way: 'down' },
  // "Drop the Glide 350 to 399".
  ...([[UP, 'up'], [DOWN, 'down']] as const).map(([verb, way]) => ({ says: made(`${verb} ${P} (?:up |down )?to (?<to>${AMOUNT})${TAIL}`), way, soft: true as const })),
]

/** What else has a price, an amount or a figure, and is no product of the shop. */
const NOT_A_PRODUCT = /\b(?:orders?|refunds?|shipping|delivery|postage|coupons?|vouchers?|campaigns?|journeys?|segments?|audiences?|customers?|contacts?|subscribers?|people|buyers?|shoppers?|plans?|subscriptions?|budgets?|goals?|targets?|tax(?:es)?|invoices?|drafts?|tickets?|reports?|widgets?|charts?|dashboards?|revenue|profit|costs?|ads?|prices?|minimum|who|that|which|over|above|under|below|more than|less than|between|stock|inventory|payouts?|balance|credits?|discounts?|codes?)\b/i
/** "Max $480" is a limit, "$20 back" money. */
const NO_NAME_ALONE = /^(?:and |but |with |at )*(?:a )?(?:max(?:imum)?|min(?:imum)?|at (?:most|least)|up to|down to|no (?:more|less|higher|lower)(?: than)?|not (?:more|less|over|under|above|below)(?: than)?|limit(?:ed)?|cap(?:ped)?|ceiling|floor|total|just|only|exactly|about|around|roughly|say)(?: of| at| to| is)?$/i
/** To one person, or for some: a price is the same for everybody. */
const FOR_SOME = /[ ,]+((?:(?:only |just )?(?:for|to) (?:(?:all|my|our|the|new|old|returning|existing|loyal|first[- ]time|best|top|vip|some|certain|wholesale|trade|business) )*(?:customers?|clients?|members?|vips?|subscribers?|shoppers?|buyers?|people|friends|family|staff|employees|contacts?|followers|students|seniors|retailers|wholesalers|resellers|companies|businesses|one person|him|her|them)\b.*)|with (?:the |a |my )?(?:promo |discount |coupon )?(?:code|coupon|voucher)\b.*)$/i
/** "Raise all prices by 10%". */
const EVERY_PRICE = /^(?:all|every|each)(?: of)?(?: (?:my|our|the))? prices?$/i
/** "Add a product: linen shirt, $45" adds one. */
const DOES_ELSE = /^(?:add|create|draft|write|send|show|find|give|refund|cancel|open|spend|pay|charge|buy|order|run|launch|plan|budget)\b/i
/** A question about prices, or asking for the opposite. */
const NO_REQUEST = /^(?:how|why|what|when|where|which|who|should|shall|is|are|am|was|were|do|does|did|has|have (?:i|we)|if|whether|don't|do not|never|not|stop|undo|explain|tell me|show me|remind|suppose|what's)\b/i
const ON_SALE = / on (?:a )?(?:sale|offer|special|discount)$/i
/** Beside the price, and nothing of it: where it is sold, why, "each". */
const NOTHING = /^(?:(?:and|but|,|in|on|at|for|across|the|my|our|all|online|web|stores?|shops?|website|site|storefront|catalog(?:ue)?|everywhere|each|apiece|a (?:piece|unit)|per (?:unit|piece|item)|please|now|from now on|today|instead|then|only|just|flat|even|exactly)[ ,.]*)+$/i
const WHY = /(?:^|[ ,;–—-]+)(?:because|since|as (?=it|we|they|i)|so (?=it|we|they|that|i)|cause|cos|to (?=clear|match|compete|sell|move|shift|get rid|make room|keep up)|(?:it|they|that)(?:'s| is|'re| are) (?:too|not|only|more|less|going|out)\b).*$/i
/** In a reason, or beside the price, these are no reason: they set it a time, a place or a limit. */
const LIMITS = /\b(?:only|just) (?:for|on|in|at|until|till|this|to|during|when|if|while|online|members|vips|subscribers)\b|\b(?:but|except|unless|until|till|til|if|weekend|tomorrow|tonight|maximum|minimum|at least|at most)\b|\bnot (?:on|in|for|at|to)\b|\b(?:amazon|e-?bay|walmart|tik ?tok|temu|etsy)\b|\bfor (?:a|one|two|three|\d+|this|the next) (?:day|week|month|weekend|season)/i
/** "In store only": one part of where it is sold. */
const ONLY_THERE = /\b(?:only|just|exclusively)\b.*\b(?:in|on|online|web|stores?|shops?|website|site|storefront)\b|\b(?:online|web|stores?|shops?|website|site|storefront)\b.*\b(?:only|exclusively)\b/i
/** A price for a time: here it is changed from now on. */
const WHEN = /[ ,]+((?:until|till|til|from|starting|beginning|for the|for (?:a|one|two|\d+) (?:day|week|month)s?|this|next|on (?:mon|tues|wednes|thurs|fri|satur|sun)day|on (?:black|cyber)|tomorrow|tonight|over|during|by) ?.*)$/i

const value = (said: string): number => Number(said.replace(/(?<=\d),(?=\d{2}(?!\d))(?!.*\.)/, '.').replace(/[^\d.]/g, ''))
const signOf = (said: string): string | undefined => /€|\beur/i.test(said) ? '€' : /£|\bpounds?|\bgbp/i.test(said) ? '£' : /\b(?:kr|sek|kronor)\b/i.test(said) ? 'kr' : /\$|dollar|bucks|usd/i.test(said) ? '$' : undefined

/** What a sentence says of a price; null when it is about something else. */
export function priceAsked(text: string): PriceRead | null {
  const t = request(text)
  if (NO_REQUEST.test(t)) return null
  for (const { says, way, soft } of SENTENCES) {
    const found = says.exec(t)?.groups
    if (!found) continue
    let phrase = (found.p ?? found.q ?? found.r ?? '').replace(ON_SALE, '').replace(/ back$/i, '').trim()
    let beside = (found.tail ?? '').replace(/^[ ,:;–—-]+/, '').trim()
    // "Put the price up by 5% on the Glide 350".
    const last = phrase ? undefined : /^(?:of|on|for) (.+)$/i.exec(beside)?.[1]
    if (last) { phrase = last; beside = '' }
    const why = WHY.exec(beside)?.[0]
    let left = why && LIMITS.test(why) ? beside : beside.replace(WHY, '').trim()
    if (!/["“]/.test(phrase)) {
      // "10% off the Glide 350 for new customers", "sell a Glide 350 to Olivia for $429": not a price for everybody.
      const some = FOR_SOME.exec(phrase)?.[1]
      if (some && found.tail === undefined) { left = some; phrase = phrase.slice(0, phrase.length - some.length).replace(/[ ,]+$/, '') }
      else if (some || (/^(?:sell|offer)\b/i.test(t) && / to \S/.test(phrase))) return null
      // "10% off the Glide 350 until Sunday": the product stands last, and the time with it.
      if (found.tail === undefined && !some) {
        const reason = WHY.exec(phrase)?.[0]
        if (reason && !LIMITS.test(reason)) phrase = phrase.slice(0, phrase.length - reason.length)
        const when = WHEN.exec(phrase)?.[1]
        if (when) { left = when; phrase = phrase.slice(0, phrase.length - when.length).replace(/[ ,]+$/, '') }
      }
    }
    if (NO_NAME_ALONE.test(phrase)) return null
    if (!/^["“]/.test(phrase) && !EVERY_PRICE.test(phrase) && (NOT_A_PRODUCT.test(phrase) || (soft && (DOES_ELSE.test(phrase) || /^(?:an?|some|new|another) /i.test(phrase))))) return null
    // "Make it $10 off" is a discount, and of something else.
    if (/^(?:off|discount|less|more|or|worth|in|per (?:month|week|year|day|customer|order))\b/i.test(left) && !NOTHING.test(left)) return null
    const product = productSaid(phrase)
    const said = found.to ?? found.by ?? found.bare ?? ''
    const amount = found.half || /half/i.test(said) || /^halve/i.test(t) ? 50 : said ? value(said) : null
    const isShare = !!found.half || /%|percent|per cent|pct|half/i.test(said) || /^halve/i.test(t)
    const currency = said && !isShare ? signOf(said) : undefined
    const down = way === 'down' || /^halve/i.test(t)
    const by = found.to === undefined && amount !== null
      ? { value: down ? -amount : amount, unit: isShare ? 'percent' as const : currency || /\.\d/.test(said) ? 'money' as const : null }
      : undefined
    // "39.999" is no price.
    const odd = /\.\d{3,}/.test(said) ? said : undefined
    // "At $429, no, $439": the last one said.
    const instead = CORRECTS.test(left) ? priceAnswered(left.replace(CORRECTS, '')) : null
    if (instead) return { ask: { job: 'set-price', product, ...(way ? { way } : {}), ...(currency ? { currency } : {}), ...instead }, sure: !soft && product !== null }
    const unclear = odd ?? (left && (!NOTHING.test(left) || ONLY_THERE.test(left)) ? left : undefined)
    return {
      ask: {
        job: 'set-price', product, to: found.to === undefined ? null : amount,
        ...(by ? { by } : {}), ...(way ? { way } : {}), ...(currency ? { currency } : {}), ...(unclear ? { unclear } : {}),
      },
      // "20% off" by itself may be about a coupon.
      sure: !soft && (product !== null || /\bprices?\b|\ba product\b/i.test(t)),
    }
  }
  return null
}

const dollars = (amount: number, sign = '$') => (sign === 'kr' ? `${amount} kr` : `${sign}${amount}`)

/** The request in the words priceAsked reads: what a button under a question sends, and what a short message after a card changes. */
export function priceSaid(ask: Pick<PriceAsk, 'to' | 'by' | 'currency' | 'way'>, name: string | null, every = false): string {
  const of = name === null ? 'a product' : `${every ? 'every version of ' : ''}“${name}”`
  if (ask.to !== null) return `Put ${of} at ${dollars(ask.to, ask.currency)}`
  if (!ask.by) return name === null ? `${ask.way === 'up' ? 'Raise' : ask.way === 'down' ? 'Lower' : 'Change'} a price` : `${ask.way === 'up' ? 'Raise' : ask.way === 'down' ? 'Lower' : 'Change'} the price of ${of}`
  const { value: change, unit } = ask.by
  return `${change < 0 ? 'Lower' : 'Raise'} the price of ${of} by ${unit === 'percent' ? `${Math.abs(change)}%` : unit === 'money' ? dollars(Math.abs(change), ask.currency) : Math.abs(change)}`
}

/** The answer to "What should it cost?", or a new price for the card above: "$45", "45", "10% less", "make it 45 instead". */
export function priceAnswered(answer: string): Pick<PriceAsk, 'to' | 'by' | 'currency' | 'way'> | null {
  const t = request(answer).replace(/^(?:(?:make|set|change|put) (?:it|that|them)(?: (?:to|at))?|(?:to|at|for|it's|it should (?:be|cost)|just|only|rather|no)) /i, '').trim()
  const exact = new RegExp(`^${AMOUNT}$`, 'iu').test(t) ? t : null
  if (exact) return { to: value(exact), ...(signOf(exact) ? { currency: signOf(exact)! } : {}) }
  const by = new RegExp(`^(?:by )?(${SIGNED}|${PERCENT}) (less|off|lower|cheaper|more|higher|up|down)$`, 'iu').exec(t)
  if (by) {
    const share = /%|percent|per cent|pct|half/i.test(by[1]!)
    const amount = /half/i.test(by[1]!) ? 50 : value(by[1]!)
    const down = !/more|higher|up/i.test(by[2]!)
    return { to: null, by: { value: down ? -amount : amount, unit: share ? 'percent' : 'money' }, way: down ? 'down' : 'up', ...(share ? {} : { currency: signOf(by[1]!) ?? '$' }) }
  }
  return null
}
