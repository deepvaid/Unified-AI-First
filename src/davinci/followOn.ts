// What a message means after the answer before it, and what to do with two requests in one message. Pure —
// unit-tested under `node --test` (tests/davinci/followOn.test.ts).
//
// "And last month?" after a revenue answer is a revenue question; on its own it is nothing, so it used to
// go to the advisor, which has no figures by date and answered for other dates.

import { MONTH } from '../segments/describedDates.ts'
import { jobAsked } from './jobs/ask.ts'
import { MONEY_WORDS, moneyAsked } from './moneyAsked.ts'
import { classifyIntent, routePrompt, type RouteContext } from './promptRouting.ts'
import { NAMES_DATES, revenuePeriod } from './revenuePeriod.ts'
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

/** "Show it as a bar chart", "as a line chart please". */
const AS_A_CHART = /^(?:(?:show|give|draw|put|make|can i (?:see|have)|i want)\b.*?\b)?(?:it |that |this |them )?(?:as|in|into) (?:a|an) (.*\b(?:chart|graph|table|donut|pie|line|bars?|columns?)\b)/

/**
 * The message as a request that stands on its own. `about` is what the answer before it was about, as a
 * request ("How's revenue this week?", "Show open rate over time", "Create a segment of…"); null when it was
 * something nothing can be changed about.
 */
export function followOn(text: string, about: string | null): string {
  if (!about) return text
  // "Refund it" after an order was looked up.
  const order = /^Order (\S+)$/.exec(about)?.[1]
  if (order) {
    const ask = jobAsked(text, new Date())
    return ask && 'order' in ask && !ask.order ? `${text.replace(/[?!.]+$/, '')} order ${order}` : text
  }
  const said = normalizePrompt(text).replace(/[?!.]+$/, '')
  const ofRevenue = classifyIntent(about) === 'revenue'

  const chart = AS_A_CHART.exec(said)?.[1]
  // A cost has no chart here: that request goes on as it is, and is told so.
  const figure = ofRevenue ? moneyAsked(about) : null
  if (chart && figure) return `Show ${MONEY_WORDS[figure]} as a ${chart}`
  if (chart) return ofRevenue ? `Show revenue over time as a ${chart}` : `${about.replace(/ as an? .*$/i, '')} as a ${chart}`

  const intent = classifyIntent(about)
  if (intent === 'segment') return segmentChange(said, about) ?? text
  if (intent === 'product') return toneChange(said, about) ?? text
  if (!ofRevenue) return text
  const change = said.replace(LEAD, '').replace(BARE_MONTH, 'in $&')
  if (!change || beside(change)) return text
  const dates = NAMES_DATES.test(change) || PERIOD_WORDS.test(change)
  const channel = revenueSource(change)
  if (!dates && !channel.counts) return text
  // What it does not change stays as it was.
  const kept = [dates ? '' : revenuePeriod(about).phrase, channel.counts ? '' : revenueSource(about).phrase]
  return [figure ? `Show me ${MONEY_WORDS[figure]}` : 'Revenue', change, ...kept].filter(Boolean).join(' ')
}

const NEXT_REQUEST = /\s*(?:,\s*)?\b(?:and|then|plus)\b(?: (?:also|then|please|can you|could you))*\s+(?=(?:show|create|make|build|draft|write|take|open|add|tell|give|send|run|set ?up|what|how|which|where|who|my|the)\b)/i
/** What the revenue card already shows. */
const IN_REVENUE = /^(?:my |the )?(?:orders?|sales|revenue|average order value|aov|how many orders)\b/i

/**
 * "Show me revenue and create a VIP segment": the request to answer, and the one to offer next. Two only when
 * the first is something Da Vinci does itself; "customers who ordered twice and opened an email" is one brief.
 */
export function splitRequests(text: string, ctx: RouteContext): { first: string; next: string | null } {
  const whole = { first: text, next: null }
  if (/["“”]/.test(text)) return whole
  const at = NEXT_REQUEST.exec(text)
  if (!at) return whole
  const first = text.slice(0, at.index).trim()
  const next = text.slice(at.index + at[0].length).trim().replace(/[.!]+$/, '')
  if (first.split(/\s+/).length < 2 || next.split(/\s+/).length < 2 || IN_REVENUE.test(next)) return whole
  const { lane } = routePrompt(first, ctx)
  if (lane === 'gemini' || lane === 'widget-hint') return whole
  return { first, next: next[0]!.toUpperCase() + next.slice(1) }
}
