// Whether a request asks the way somewhere, or asks to be shown around. Pure: no Vue, no
// Pinia, no `@/` imports, so `npm run test:davinci` runs it in Node. promptRouting.ts calls
// these; the places themselves are in places.ts and the tours in src/tour/tour.ts.

import { matchPlaces } from './places.ts'
import type { Place } from './places.ts'
import type { TourId } from '../tour/tour.ts'

/**
 * A request that can only be asking for a page: "take me to…", "go to…", "open the…",
 * "where is…", "where do I find…", "how do I get to…". It is answered with the place even
 * where another lane would have had a go ("go to the sales summary report").
 */
const HARD_WAY = /^(?:please |can you |could you )?(?:take|bring|get) me (?:too?|into|back to)\b|(?:take|bring|get) me (?=home\b|back\b)|\b(?:go|navigate|jump|head) (?:to|into|back to)\b|\bopen (?:the|my|up)\b|\bwhere(?:’s|'s| is| are)\b|\bwhere (?:do|can|would|should) i (?:find|go|change|set up|manage|edit|add|create|invite)\b|\bhow (?:do|can) i (?:get to|find)\b(?! (?:\d|more|new|my best|the best|better|our best))|\bhow (?:do|can) i reach (?=the .*\b(?:page|screen|settings|list)\b)|\bwhich (?:page|screen)\b/i

/**
 * A request that may be asking for a page or for an answer here: "where do I see…",
 * "show me the … page", a bare "open …". The lanes that answer here go first (a chart
 * that can be drawn, a figure that can be given); a place is offered when they have nothing.
 */
const SOFT_WAY = /\bwhere (?:do|can) i (?:see|view|check|look at|track)\b|\bshow me (?:the |my )?.*\b(?:page|screen|settings|list)\b|^open\b/i

/** Words about people: "customers who don't open my emails" describes them, and asks for no page. */
const OF_PEOPLE = /\b(?:who|whom|people|those|anyone|everyone|customers?|contacts?|subscribers?|shoppers?|buyers?)\b/i

export type WayStrength = 'hard' | 'soft'

export function asksTheWay(text: string): WayStrength | null {
  const said = text.trim()
  const hard = HARD_WAY.exec(said)
  if (hard && !OF_PEOPLE.test(said.slice(0, hard.index))) return 'hard'
  return SOFT_WAY.test(said) ? 'soft' : null
}

/** The places a request asks the way to: none unless it asks the way at all. */
export function wayTo(text: string, strength: WayStrength): Place[] {
  return asksTheWay(text) && (strength === 'soft' || asksTheWay(text) === 'hard') ? matchPlaces(text) : []
}

// ── A new store ──────────────────────────────────────────────────────────────

/** What stands between "a" and "store" in something else: "a segment of store shoppers", "an email for the shop". */
const NOT_BETWEEN = '(?:segments?|audiences?|campaigns?|e-?mails?|newsletters?|journeys?|widgets?|charts?|reports?|products?|coupons?|lists?|pages?|posts?|tickets?|orders?|of|for|to|about|in|at|on|from|with|by|and|that|which)'
const NEW_STORE = new RegExp(`\\b(?:open|start|make|create|build|launch|set ?up|want|need|get)\\b (?:me |us |up )*(?:an?|another|my own|my first|our own|our first)\\b (?:(?!${NOT_BETWEEN}\\b)[\\w’'-]+ ){0,3}(?:e-?commerce |online |web ?)?(?:store|shop|storefront|webshop|webstore)\\b(?! (?:credits?|page|segment|campaign|widget|report|locator|visit|manager|tour|collection|filter|email|theme)\\b)`, 'i')
/** "I want to start selling candles", "help me sell mugs online": the thing sold is named, the store is not. */
const START_SELLING = /\b(?:want|like|ready|help me|how (?:do|can) i)\b[^.?!]{0,20}\bstart selling (?!more|on\b|through|better)\w+|\bhelp me sell (?!more|on\b|better)[\w ,’'-]+ online\b/i
/** Wants to know about it, not to do it: "should I open a second store?", "what does it cost to open a shop?" */
const ONLY_ASKING = /^(?:should|what|why|when|is|are|does|do|did|which|who|where|how (?:much|long|many|hard))\b/i

/** Whether a request is for a new store: "open a store for handmade candles". */
export function asksForStore(text: string): boolean {
  const said = text.trim()
  return !ONLY_ASKING.test(said) && (NEW_STORE.test(said) || START_SELLING.test(said))
}

// ── Tours ────────────────────────────────────────────────────────────────────

/** Asks to be shown around, whatever the subject: with no tour named, all of them are offered. */
const SHOW_AROUND = /\bshow me around\b|\blook around\b|\b(?:give|show) me (?:a|the) (?:guided |quick )?tour\b(?! (?:campaign|sales|orders|ideas|products?))|\btake (?:a|the) (?:guided |quick )?tour\b|\b(?:a|the) guided tour\b|\bwhat tours\b|\bwhich tours\b/i
/** "Show me the tours", "start a tour", "list the tours", and nothing after it: a shop can sell tours too. */
const LISTS_TOURS = /^(?:(?:please|can you|could you|ok|hey)[, ]+)*(?:give|show|list|start) (?:me )?(?:(?:a|the|your|all the) )?(?:guided |quick )?tours?(?: (?:please|you have|again|now))*[.!?]*$/i

/** Asks how one thing works: a tour only when the thing is one a tour covers. */
const WALK_THROUGH = /\bwalk me through\b|\bguide me through\b|\bhow does .+ work\b|\bhow do .+ work\b|\bshow me how .+ works?\b|\btour of\b/i

const TOUR_SUBJECT: Record<TourId, RegExp> = {
  company: /\b(?:company (?:admin|tour)|company orders|b2b compan(?:y|ies)|buyer admin|trade credit)\b/i,
  b2b: /\b(?:b2b|(?:business|trade) accounts?|trade ordering|wholesale)\b/i,
  profit: /\bprofit\b/i,
  marketplaces: /\b(?:marketplaces?|amazon|ebay|walmart)\b/i,
  subscriptions: /\b(?:subscriptions?|subscribers?|renewals?)\b/i,
  merchandising: /\b(?:merchandising|merchandise cloud|free trials?)\b/i,
}

/** "Show me the profit tour", "Start the B2B tour": a tour by its name. */
const NAMES_A_TOUR = /\btours?\b/i
/** Something to write, send or make that only mentions a tour ("a campaign about our winery tour"). */
const ABOUT_A_TOUR = /\b(?:write|draft|send|e-?mails?|campaigns?|newsletters?|sms|posts?|segments?|audiences?|journeys?|products?|widgets?|create|build|make)\b/i

/** The tour a request names, if it names one. */
export function tourSubject(text: string): TourId | null {
  return (Object.keys(TOUR_SUBJECT) as TourId[]).find((id) => TOUR_SUBJECT[id].test(text)) ?? null
}

/**
 * Whether a request asks for a tour: `{ tour }` names the one it means, `{ tour: null }`
 * means "show me around" with none named, and `null` means it asks for no tour.
 */
export function tourAsked(text: string): { tour: TourId | null } | null {
  const subject = tourSubject(text)
  if (SHOW_AROUND.test(text) || LISTS_TOURS.test(text.trim())) return { tour: subject }
  if (subject && NAMES_A_TOUR.test(text) && !ABOUT_A_TOUR.test(text)) return { tour: subject }
  // "Walk me through last month's profit" asks for a figure.
  if (WALK_THROUGH.test(text) && subject && !/\b(?:last|this|yesterday|today)\b/i.test(text)) return { tour: subject }
  return null
}
