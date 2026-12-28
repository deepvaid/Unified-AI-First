// What a message means after the answer before it, and what to do with two requests in one message. Pure —
// unit-tested under `node --test` (tests/davinci/followOn.test.ts).
//
// "And last month?" after a revenue answer is a revenue question; on its own it is nothing, so it used to
// go to the advisor, which has no figures by date and answered for other dates.

import { MONTH } from '../segments/describedDates.ts'
import { jobAsked, withoutReason } from './jobs/ask.ts'
import { goodsAsked, goodsFollowOn, isOneRequest, twoRequests } from './jobs/goods.ts'
import { isMarketingAbout, marketingFollowOn, marketingParts } from './jobs/marketing.ts'
import { shipAsked } from './jobs/ship.ts'
import { businessAsked, businessFollowOn, businessParts, isBusinessAbout } from './jobs/business.ts'
import { isTicketAbout, ticketAsked, ticketFollowOn, ticketParts } from './jobs/tickets.ts'
import { MONEY_WORDS, moneyAsked } from './moneyAsked.ts'
import { classifyIntent, routePrompt, type RouteContext } from './promptRouting.ts'
import { beyondTotal } from './figureScope.ts'
import { NAMES_DATES, namesPeriod, revenuePeriod, withoutDates } from './revenuePeriod.ts'
import { revenueSource } from './revenueSource.ts'
import { normalizePrompt } from './widgetRequest.ts'

const LEAD = /^(?:(?:ok(?:ay)?|and|so|then|now|no|yes|also)\b[,.!]?\s+)*(?:(?:what|how) about\b|(?:show|give|tell) me\b|compared? (?:to|with)\b|(?:the )?same (?:for|but)\b|i mean(?:t)?\b)?\s*/
const PERIOD_WORDS = /\b(?:today|yesterday|so far|to date|(?:this|last|past|previous|current|the) (?:\d+ |two |three |four |six |few )?(?:days?|weeks?|months?|quarters?|years?)|mtd|ytd|black friday|cyber monday|(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*(?: \d{1,2}(?:st|nd|rd|th)?)?)\b/
const CHANNEL_WORDS = /\b(?:amazon|e-?bay|instagram|insta|in[- ]store|in the (?:store|shop)|pos|retail|online|web(?:site)?|store|shop|walmart|tiktok|temu|etsy|facebook|without|excluding|except)\b/
const FILLER = /\b(?:in|on|for|from|during|over|just|only|the|of|and|to|with|same|please|then|instead|period|month|week)\b/g

/** Everything a message says beside dates and channels: nothing, when it only changes those. */
function beside(text: string): string {
  let left = text
  for (const words of [NAMES_DATES, PERIOD_WORDS, CHANNEL_WORDS]) left = left.replace(new RegExp(words.source, 'g'), ' ')
  return left.replace(FILLER, ' ').replace(/[^a-z]+/g, ' ').trim()
}

const BARE_MONTH = new RegExp(`^${MONTH}`)

// "Tell me how you'd change it", Da Vinci says under a segment, and "ask me to adjust the tone" under a description.
const CHANGE_LEAD = /^(?:(?:ok(?:ay)?|and|so|then|now|no|yes|actually|please|but)\b[,.!]?\s+)*(?:(?:can|could) you (?:please )?)?(?:(?:make|change|set|turn) (?:it|that|this)(?: to| into)?|(?:what|how) about|try|use|only)?\s*/
const MONEY = /(?:over|above|more than|at least|under|below|less than|at most|up to)?\s*[$€£]\s?\d[\d,]*/
const WINDOW = /(?:(?:in|over|within|for|from) )?(?:the )?(?:last |past |previous )?(?:\d+|two|three|four|six|twelve|a|one) ?(?:days?|weeks?|months?|years?)/
const LIMIT = /^(?:over|above|more|at|under|below|less|up)/

/** "Make it over $1,000", "in the last 60 days instead": the segment before it with that amount or that window. */
function segmentChange(said: string, about: string): string | null {
  const change = said.replace(CHANGE_LEAD, '').replace(/^(?:who |that )?spent /, '').replace(/ (?:instead|please|then)$/, '').trim()
  const whole = (pattern: RegExp) => new RegExp(`^${pattern.source}$`).test(change)
  if (whole(MONEY)) {
    const amount = LIMIT.test(change) ? change : `over ${change}`
    return new RegExp(MONEY.source, 'i').test(about) ? about.replace(new RegExp(MONEY.source, 'i'), ` ${amount}`).replace(/ {2,}/g, ' ') : `${about} who spent ${amount}`
  }
  if (whole(WINDOW)) {
    const days = /\d+ ?(?:day|week|month|year)s?|(?:two|three|four|six|twelve|a|one) (?:day|week|month|year)s?/i
    const said = days.exec(change)![0]
    return days.test(about) ? about.replace(days, said) : `${about} in the last ${said}`
  }
  return null
}

/** Words for a tone the copy can be written in (src/composables/useCatalogGenerator.ts), as merchants say them. */
const TONES: Array<[RegExp, string]> = [
  [/\b(?:funn(?:y|ier)|fun|playful|cheeky|light(?:er)?|casual|friendl(?:y|ier)|warm(?:er)?|wittier|witty)\b/, 'playful'],
  [/\b(?:premium|luxur(?:y|ious)|elegant|refined|elevated|professional|formal|serious|classier|classy)\b/, 'premium'],
  [/\b(?:short(?:er)?|brief(?:er)?|concise|punch(?:y|ier)|tighter)\b/, 'short'],
]

/** "Make it funnier", "shorter please": the description before it, in that tone. */
function toneChange(said: string, about: string): string | null {
  const change = said.replace(CHANGE_LEAD, '')
  if (change.split(' ').length > 6 || !/^(?:(?:a |the )?(?:bit |little |lot |much |more |sound |tone |in |even )*)/.test(change)) return null
  const tone = TONES.find(([words]) => words.test(change))?.[1]
  return tone ? `${about.replace(/, in a (?:playful|premium|short) tone$/, '')}, in a ${tone} tone` : null
}

/** What a refund or a cancellation can be of instead of the order on screen. */
const OTHER_THING = /\b(?:campaigns?|journeys?|subscriptions?|coupons?|plan|trial|segments?|account|meeting|products?|tour|e-?mails?|notifications?|everything|request|sales?|promotions?|promos?|discounts?|newsletters?|drafts?|offers?|the refund|deliver(?:y|ies)|customers|shoppers)\b/i

/** "Show it as a bar chart", "as a line chart please". */
const AS_A_CHART = /^(?:(?:show|give|draw|put|make|can i (?:see|have)|i want)\b.*?\b)?(?:it |that |this |them )?(?:as|in|into) (?:a|an) (.*\b(?:chart|graph|table|donut|pie|line|bars?|columns?)\b)/

/**
 * The message as a request that stands on its own. `about` is what the answer before it was about, as a
 * request ("How's revenue this week?", "Show open rate over time", "Create a segment of…"); null when it was
 * something nothing can be changed about.
 */
const HER_LAST = /\b(?:her|his|their) (?:last|latest|newest|most recent) (?:one|order)\b/i
export function followOn(text: string, about: string | null, isProduct?: (name: string) => boolean): string {
  if (!about || /^Coupon /.test(about)) return text
  // "Pause it", "compare it with the last one", "make it say …": of the journey, the campaign or the text on the card.
  if (isMarketingAbout(about)) return marketingFollowOn(text, about, new Date()) ?? text
  // "To Sushant instead", "close the second one", "say it ships on Monday": of the tickets on the card.
  if (isTicketAbout(about)) return ticketFollowOn(text, about) ?? text
  // "Pause it instead", "make it January 20": of the subscription on the card.
  if (isBusinessAbout(about)) return businessFollowOn(text, about, new Date()) ?? text
  // "Hide it", "make it $45", "to Florida instead": of the product on the card.
  if (/“/.test(about) && goodsAsked(about)) return goodsFollowOn(text, about, isProduct) ?? text
  // "Refund it" after an order was looked up.
  const [, order, undone] = /^Order (\S+?)(?: \((refund|cancellation|shipping)\))?$/.exec(about) ?? []
  // "Refund it and mark order 128873 as shipped": "it" is of the first request only.
  const [, head, tail] = order ? /^((?:refund|cancell?|void)\b.*?|(?:mark|ship)\b.*?\b(?:it|that|this)\b.*?)((?:,| and| then| also)+ (?:refund|cancell?|void|mark|ship|fulfill?|dispatch)\b.*)$/i.exec(text) ?? [] : []
  if (head && tail && !/\d{4,}/.test(head) && /^refund|^cancel|^void/i.test(head) !== /^(?:,| and| then| also)+ (?:refund|cancel|void)/i.test(tail)) {
    const first = followOn(head, about)
    return first === head ? text : `${first}${tail}`
  }
  const shipping = /^Orders? (#.+) \(shipping\)$/.exec(about)?.[1]
  if (shipping) {
    // "Refund the last one" of several is the newest, or the one at the end of the list: asked about, and never the shop's last.
    if (shipping.includes(',') && /\b(?:refund|cancell?|void)\b/i.test(text)) return text.replace(/\b(?:the |my )?(?:last|latest|newest|most recent) one\b/i, 'an order')
    // "With UPS, tracking 1Z999AA1", "use DHL", "the tracking number is 1Z999AA1": of the orders on the card.
    const lead = /^\W*(?:(?:no|ok|okay|and|actually|please|instead|then|but|sorry)\b\W*)*(?:(?:make (?:it|that)|change (?:it|that|them|the carrier) to|use|go with|it(?:'s| is|’s)|send (?:it|them))\s+)?(?:(?:with|via|by|using)\s+)?(?=\S)/i.exec(text)?.[0] ?? ''
    const said = text.slice(lead.length)
    const beside = [`with ${said}`, said].map((parcel) => shipAsked(`mark these as shipped ${parcel}`, true))
      .find((ask) => ask && (ask.carrier || ask.noCarrier || ask.tracking) && !ask.unclear && !ask.also && !ask.except && ask.orders?.by === 'shown')
    if (beside) {
      const carrier = beside.carrier ?? beside.noCarrier
      return `Mark order${shipping.includes(',') ? 's' : ''} ${shipping} as shipped${carrier ? ` with ${carrier}` : ''}${beside.tracking ? `, tracking ${beside.tracking}` : ''}`
    }
  }
  if (order) {
    // "Can you cancel that", after a refund or a shipment was prepared: what was prepared. The order only when it is said.
    if ((undone === 'refund' || undone === 'shipping') && /\b(?:cancell?|void|stop)\b/i.test(text) && !/\b(?:cancell?|void) (?:(?:the|this|that|my|her|his|their|whole|entire) )*order\b/i.test(text)) return text
    // "Mark it as shipped", "ship it with UPS": the order just shown.
    const ship = shipAsked(text, true)
    if (ship) {
      const it = !ship.unclear && !ship.noCarrier && !ship.also && (ship.orders === null ? !/\borders\b|\b(?:an?|another|any|his|her|their) (?:\w+ )?(?:order|one)\b/i.test(text) : ship.orders.by === 'shown' && !!ship.orders.one)
      return it ? `Mark order ${order} as shipped${ship.carrier ? ` with ${ship.carrier}` : ''}${ship.tracking ? `, tracking ${ship.tracking}` : ''}` : text
    }
    const request = text.replace(/[?!.]+$/, '').replace(/\b(?:instead|please|then)\b/gi, ' ').replace(/\s+/g, ' ').trim()
    // The order goes before the reason: "refund it on order 128870 because it was late".
    const core = withoutReason(request)
    const own = jobAsked(text, new Date())
    // "Stop" ends something; "her last order" is not the one on screen.
    if ((own && (!('order' in own) || own.order)) || OTHER_THING.test(core) || /^\W*stop\b|\b(?:last|latest|newest|other|next|another|different|previous|wrong|yesterday|earlier|before)\b/i.test(core) || core.split(/\s+/).length > 9) return text
    // "Refund it", "refund $20", "cancel it", "refund everything but the shipping": of the order just shown.
    const there = `${core} on order ${order}${request.slice(core.length)}`
    const ask = jobAsked(there, new Date())
    return ask?.job === 'refund-order' || ask?.job === 'cancel-order' ? there : text
  }
  // "Refund the last one" after a customer's orders were listed: that customer's last.
  const customer = /^Orders from (.+)$/.exec(about)?.[1]
  if (customer) {
    const ask = jobAsked(text, new Date())
    const theirLast = ask?.job === 'ship-orders' && ask.orders ? ask.orders.by === 'latest' : ask?.job === 'ship-orders' ? HER_LAST.test(text) : ask && 'order' in ask && (ask.order ? ask.order.by === 'latest' : HER_LAST.test(text))
    return theirLast ? text.replace(/\b(?:(?:the|my|our|their|his|her) )?(last|latest|newest|most recent) (?:one|order)\b/i, `${customer}'s last order`) : text
  }
  const said = normalizePrompt(text).replace(/[?!.]+$/, '')
  const ofRevenue = classifyIntent(about) === 'revenue'

  // A cost has no chart here: that request goes on as it is, and is told so.
  const figure = ofRevenue ? moneyAsked(about) : null
  // The dates of the answer before are kept: a widget that can't follow them says so.
  const when = ofRevenue && namesPeriod(about) ? ` ${revenuePeriod(about).phrase}` : ''
  const measured = figure ? MONEY_WORDS[figure] : 'revenue'
  const asked = said.replace(/^(?:(?:ok(?:ay)?|and|so|then|now|also)\b[,.!]?\s+)+/, '')
  const chart = AS_A_CHART.exec(asked)?.[1] ?? (CHART_IT.test(asked) ? 'chart' : undefined)
  const counted = figure ? measured : HOW_MANY.test(about) ? 'orders' : AVERAGE_ORDER.test(about) ? 'average order value' : 'revenue'
  const channelBefore = ofRevenue && revenueSource(about).phrase ? ` ${revenueSource(about).phrase}` : ''
  if (chart) return ofRevenue ? `Show ${counted}${figure ? '' : ' over time'}${channelBefore}${when} as a ${chart}` : `${about.replace(/ as an? .*$/i, '')} as a ${chart}`
  const split = ofRevenue && !figure ? /^(?:split (?:it |that )?|break (?:it|that) down |show (?:it|that) )?by (channel|store|day|week|month|product)$/.exec(asked)?.[1] : undefined
  if (split) return `Show revenue by ${split}${when}`

  const intent = classifyIntent(about)
  if (intent === 'segment') return segmentChange(said, about) ?? text
  if (intent === 'product') return toneChange(said, about) ?? text
  if (!ofRevenue) return text

  // Which of the figures it was about: orders and the average order come with revenue, and are asked for by name.
  const measure = (question: string) => (figure && !HOW_MANY.test(question) && !AVERAGE_ORDER.test(question) ? `Show me ${MONEY_WORDS[figure]}` : HOW_MANY.test(question) ? 'How many orders' : AVERAGE_ORDER.test(question) ? 'Average order value' : 'Revenue')
  // "How many orders was that?": another figure for the same dates.
  if (SAME_DATES.test(asked)) return `${measure(asked)}${when}${revenueSource(about).phrase && ` ${revenueSource(about).phrase}`}`
  // "What was the profit?", "and how much did we refund?" after an answer for last month: last month's.
  if (when && !namesPeriod(asked) && !revenuePeriod(asked).unread && classifyIntent(asked) === 'revenue' && (asked !== said || /\b(?:was|were|did)\b/.test(asked))) return `${asked}${when}${moneyAsked(asked) || revenueSource(asked).phrase ? '' : channelBefore}`
  const comparing = /^(?:how (?:does|did|do) (?:that|it|this|they) )?(?:compared? (?:it |that )?(?:to|with)|vs\.?|versus|against|than) (?:in )?/.exec(asked)?.[0]
  const compares = !!comparing
  const change = (comparing ? asked.slice(comparing.length) : said.replace(LEAD, '')).replace(BARE_MONTH, compares ? '$&' : 'in $&')
  if (!change || beside(change)) return text
  const dates = NAMES_DATES.test(change) || PERIOD_WORDS.test(change)
  const channel = revenueSource(change)
  if (!dates && !channel.counts) return text
  // What it does not change stays as it was. "Compared to last month" sets those dates beside the ones before.
  const kept = [dates ? '' : revenuePeriod(about).phrase, channel.counts ? '' : revenueSource(about).phrase]
  if (compares && dates) return [measure(about), revenuePeriod(about).phrase, 'compared to', change, kept[1]].filter(Boolean).join(' ')
  // An average, a best day, two channels side by side and one part of the shop are asked again as they were, for the new dates.
  const beyond = figure ? null : beyondTotal(about)?.kind
  if (!dates && beyond === 'part') return `${about.replace(/[?.!]+$/, '')} ${change}`
  if (dates && !figure && (/^(?:average|best|part)$/.test(beyond ?? '') || revenueSource(about).each)) return `${withoutDates(about).replace(/#/g, ' ').replace(/[?.!]/g, '').replace(/\s+/g, ' ').trim()} ${change}`
  return [measure(about), change, ...kept].filter(Boolean).join(' ')
}
/** "Can you chart that?" */
const CHART_IT = /^(?:(?:can|could) (?:you|i) |please )*(?:chart|graph|plot|draw) (?:it|that|this|them)\b/
const HOW_MANY = /\b(?:how many|number of)\b[^.]*\borders?\b|^orders?\b/i
const AVERAGE_ORDER = /\b(?:aov|average order value|average order)\b/i
const SAME_DATES = /^(?:(?:how many|what(?:'s| is| was) the (?:number of|average)) )?(?:orders?|average order value|aov|order value)(?: (?:was|is|were|did we get|for))?(?: (?:that|it|then|those|in that time))?$/

/** "Revenue and profit this month", "orders and refunds yesterday": two figures of two reports. The first is answered, the second offered. */
const FIGURE_NAME = '(?:net (?:revenue|sales)|revenue|sales|orders|refunds|profits?|net income|ad spend|fees|shipping costs?|cost of goods)'
const TWO_FIGURES = new RegExp(`^(.*?\\b)(${FIGURE_NAME}) (?:and|&|plus) (?:the |my |our )?(${FIGURE_NAME})\\b(.*)$`, 'i')
/** Told together in one answer: what was sold, and in how many orders. */
const TOGETHER = /^(?:revenue|sales|orders)$/i

const NEXT_REQUEST = /\s*(?:,\s*)?\b(?:and|then|plus)\b(?: (?:also|then|please|can you|could you))*\s+(?=(?:show|create|make|build|draft|write|take|open|add|tell|give|send|run|set ?up|pause|resume|compare|tag|untag|export|download|text (?:my|our|all|them)|what|how|which|where|who|my|the)\b)/i
/** What the revenue card already shows. */
const IN_REVENUE = /^(?:my |the )?(?:orders?|sales|revenue|average order value|aov|how many orders)\b/i

/**
 * "Show me revenue and create a VIP segment": the request to answer, and the one to offer next. Two only when
 * the first is something Da Vinci does itself; "customers who ordered twice and opened an email" is one brief.
 */
export function splitRequests(text: string, ctx: RouteContext): { first: string; next: string | null } {
  // "Mark order 128874 as shipped and add tracking number 1Z…" is one request.
  const ship = shipAsked(text)
  if (ship && !ship.unclear && !ship.also) return { first: text, next: null }
  // "Cancel order 128785 and close ticket 1524": an order first, and then a ticket.
  if (!ticketAsked(text) || !/\bticket/i.test(text.split(/,|\band\b|\bthen\b/i)[0]!)) {
    for (const at of text.matchAll(/(?:\s*,\s*(?:(?:and|then|also)\s+)*|\s+(?:and|then)\s+(?:(?:then|also)\s+)*)/gi)) {
      const [first, next] = [text.slice(0, at.index).trim(), text.slice(at.index + at[0].length).trim().replace(/[.!]+$/, '')]
      if (first && !/["“”]/.test(first) && ticketAsked(next)?.sure && !ticketAsked(first) && jobAsked(first, new Date())) return { first, next: next[0]!.toUpperCase() + next.slice(1) }
    }
  }
  const tickets = ticketParts(text, (next) => !!jobAsked(next, new Date()) || classifyIntent(next) !== 'fallback')
  if (tickets) return tickets
  // "Skip Emma's next delivery and pause Olivia's subscription."
  if (businessAsked(text.split(/,|\.\s|\band\b|\bthen\b/i)[0]!, new Date())?.sure || businessAsked(text, new Date())?.sure) {
    const business = businessParts(text, new Date(), (next) => !!jobAsked(next, new Date()) || classifyIntent(next) !== 'fallback')
    if (business) return business
  }
  const marketing = marketingParts(text, new Date(), (next) => !!jobAsked(next, new Date()) || classifyIntent(next) !== 'fallback')
  if (marketing) return marketing
  const jobs = twoRequests(text, (next) => !!jobAsked(next, new Date()))
  if (jobs) return jobs
  const whole = { first: text, next: null }
  if (/["“”]/.test(text) || isOneRequest(text)) return whole
  const two = TWO_FIGURES.exec(text.trim().replace(/[?!.]+$/, ''))
  if (two && !(TOGETHER.test(two[2]!) && TOGETHER.test(two[3]!)) && classifyIntent(text) === 'revenue' && !/\b(?:vs|versus|compare|minus|less|after)\b/i.test(text)) {
    const first = /^orders$/i.test(two[2]!) && !/\bhow many\b/i.test(two[1]!) ? `How many orders${two[4]}` : `${two[1]}${two[2]}${two[4]}`
    return { first, next: `${two[3]![0]!.toUpperCase()}${two[3]!.slice(1)}${two[4]}` }
  }
  const at = NEXT_REQUEST.exec(text)
  if (!at) return whole
  const first = text.slice(0, at.index).trim()
  const next = text.slice(at.index + at[0].length).trim().replace(/[.!]+$/, '')
  if (first.split(/\s+/).length < 2 || next.split(/\s+/).length < 2 || IN_REVENUE.test(next)) return whole
  const { lane } = routePrompt(first, ctx)
  if (lane === 'gemini' || lane === 'widget-hint') return whole
  // "Mark order 128874 as shipped and the customer cancelled it": what is no request of its own changes the first one.
  if (ship && routePrompt(next, ctx).lane === 'gemini') return whole
  return { first, next: next[0]!.toUpperCase() + next.slice(1) }
}

/**
 * The advisor wrote a request out in plain words, with "the last 30 days" for the merchant's "last month" now and
 * then: their own dates stand. Only the dates are put back; what it is about, its channel and its shape stay.
 */
export function inOwnDates(request: string, text: string, now: Date = new Date()): string {
  if (classifyIntent(request) !== 'revenue' || !namesPeriod(text, now)) return request
  const [own, given] = [revenuePeriod(text, now), revenuePeriod(request, now)]
  if (own.unread || own.against || own.phrase === given.phrase) return request
  const left = withoutDates(request, now)
  return (left.match(/#/g) ?? []).length === 1 ? left.replace(/(?:\b(?:in|for|over|during|from|on) )?(?:the )?#/, own.phrase) : request
}
