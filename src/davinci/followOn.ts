// What a message means after the answer before it, and what to do with two requests in one message. Pure —
// unit-tested under `node --test` (tests/davinci/followOn.test.ts).
//
// "And last month?" after a revenue answer is a revenue question; on its own it is nothing, so it used to
// go to the advisor, which has no figures by date and answered for other dates.

import { MONTH } from '../segments/describedDates.ts'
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

/** "Show it as a bar chart", "as a line chart please". */
const AS_A_CHART = /^(?:(?:show|give|draw|put|make|can i (?:see|have)|i want)\b.*?\b)?(?:it |that |this |them )?(?:as|in|into) (?:a|an) (.*\b(?:chart|graph|table|donut|pie|line|bars?|columns?)\b)/

/**
 * The message as a request that stands on its own. `about` is what the answer before it was about, as a
 * request ("How's revenue this week?", "Show open rate over time"); null when it was neither revenue nor a chart.
 */
export function followOn(text: string, about: string | null): string {
  if (!about) return text
  const said = normalizePrompt(text).replace(/[?!.]+$/, '')
  const ofRevenue = classifyIntent(about) === 'revenue'

  const chart = AS_A_CHART.exec(said)?.[1]
  if (chart) return ofRevenue ? `Show revenue over time as a ${chart}` : `${about.replace(/ as an? .*$/i, '')} as a ${chart}`

  if (!ofRevenue) return text
  const change = said.replace(LEAD, '').replace(BARE_MONTH, 'in $&')
  if (!change || beside(change)) return text
  const dates = NAMES_DATES.test(change) || PERIOD_WORDS.test(change)
  const channel = revenueSource(change)
  if (!dates && !channel.counts) return text
  // What it does not change stays as it was.
  const kept = [dates ? '' : revenuePeriod(about).phrase, channel.counts ? '' : revenueSource(about).phrase]
  return ['Revenue', change, ...kept].filter(Boolean).join(' ')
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
