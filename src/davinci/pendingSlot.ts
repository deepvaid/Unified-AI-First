// Multi-turn clarification: Da Vinci asks "which engine?" / "what should the journey
// do?" / "open the wizard?" and holds a `PendingSlot` until the merchant answers.
//
// The bug this replaces: any next message was treated as the answer, so one engine
// question turned every later prompt into engine advice — even after New chat. A slot
// now only claims a reply that actually answers it. Pure — see tests/davinci/pendingSlot.test.ts.

import type { JourneyGoal } from '../composables/useJourneyGenerator.ts'
import { isAffirmation, isDecline } from './phrases.ts'
import { classifyIntent, isQuestion, type DvIntentKind } from './promptRouting.ts'
import { answerJob } from './jobs/ask.ts'
import { saysAnother } from './jobs/goods.ts'
import { marketingAsked } from './jobs/marketing.ts'
import { businessAsked } from './jobs/business.ts'
import { ticketAsked } from './jobs/tickets.ts'
import { segmentSpecFor } from './segmentRequest.ts'

export interface PendingSlot {
  intent: DvIntentKind
  slot: string
  context: Record<string, string>
}

export type SlotVerdict = 'answer' | 'decline' | 'unrelated'

/** Maps free text onto a journey goal, if one is recognizable. */
const JOURNEY_WORD = /\b(?:journeys?|automations?|flows?|series|sequences?)\b/i
const JOURNEY_FILLER = /\b(?:can|could|you|please|i|we|want|need|like|would|to|build|create|draft|make|set ?up|start|another|different|a|an|the|my|our|me|some|new|for|customers?|subscribers?|contacts?|people|emails?|sms|text|messages?|\d+|called|named)\b/gi

/** What a journey request is about when no template is for it: "birthday". Null when it names nothing. */
export function journeyTheme(text: string): string | null {
  const theme = text.replace(/["“][^"“”]*["”]/g, ' ').replace(new RegExp(JOURNEY_WORD.source, 'gi'), ' ').replace(JOURNEY_FILLER, ' ').replace(/[^\p{L}' -]+/gu, ' ').replace(/\s+/g, ' ').trim()
  return theme.length > 2 ? theme : null
}

/** How many emails a request asks for: "3 emails", "a three-email series". */
export function emailsAsked(text: string): number | null {
  const words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']
  const said = new RegExp(`\\b(\\d{1,2}|${words.join('|')})[- ]?(?:e-?mails?|messages?|steps?)\\b`, 'i').exec(text)?.[1]?.toLowerCase()
  return said ? (words.indexOf(said) + 1 || Number(said) || null) : null
}

export function detectJourneyGoal(text: string): JourneyGoal | null {
  const t = text.toLowerCase()
  if (/welcome|onboard|new subscriber/.test(t)) return 'welcome'
  if (/abandon|cart/.test(t)) return 'abandoned-cart'
  if (/nurture|\bleads?\b/.test(t)) return 'nurture'
  if (/advoca|referral|refer a friend|vip perk/.test(t)) return 'advocacy'
  if (/re-?engage|inactive|quiet|dormant/.test(t)) return 're-engagement'
  if (/win[- ]?back|lapsed|stopped buying/.test(t)) return 'lapsed-buyer'
  return null
}

const ENGINE_KEYS: Array<[string, RegExp]> = [
  ['popular', /popular|best.?sell|top seller/],
  ['newest', /newest|new arrival|fresh|latest/],
  ['trending', /trend/],
  ['personalized', /personal|history|behaviou?r/],
  ['fbt', /frequently|together|basket|bundle/],
  ['recent', /recently viewed|left off|browsed/],
]

const ENGINE_PAGES: Array<[string, RegExp]> = [
  ['Home', /home\s?page|homepage|front page/],
  ['Category', /category|listing|plp/],
  ['Product', /product page|pdp/],
  ['Cart', /cart|checkout/],
  ['Custom', /custom page/],
]

const firstMatch = (table: Array<[string, RegExp]>, text: string): string | null =>
  table.find(([, pattern]) => pattern.test(text.toLowerCase()))?.[0] ?? null

export const detectEngineKey = (text: string): string | null => firstMatch(ENGINE_KEYS, text)
export const detectEnginePage = (text: string): string | null => firstMatch(ENGINE_PAGES, text)

const ASKS_FOR_WIDGET = /\b(?:widget|chart|graph|table|kpi|tile|dashboard)\b/i
/** How an answer is put: "What about…", "And…", "Use…", "Let's go with…", "Yes, …" — followed by the engine or page. */
const FOLLOW_UP_LEAD = /^(?:(?:ok(?:ay)?|yes|yeah|sure|and|then|now)\b[,.!]?\s+)*(?:(?:what|how) about\b|(?:let'?s\s+)?(?:go with|use|try|pick|choose)\b|i(?:'d| would)? (?:like|prefer|want)\b)?\s*/
const FOLLOW_UP_TAIL = /\b(?:instead|rather(?: than)?)\b.*$/
const ENGINE_FILLER = /\b(?:the|a|an|my|our|for|on|in|to|of|page|pages|products?|items?|engines?|recommendations?|widgets?|type|please|just|only|ones?|options?|bought|purchased|now)\b/g

/**
 * The message is nothing BUT an engine or page name ("Trending", "newest products", "the cart page").
 * One word beyond that — "show revenue trend", "latest orders", "cart abandonment rate" — is another
 * question that happens to contain one, so the old "any short message with a keyword" rule read it
 * as an answer and returned engine advice.
 */
function isBareEnginePhrase(t: string): boolean {
  // `\w*` on both sides: the tables match a stem ("trend", "best.?sell"), the merchant wrote the whole word.
  const rest = [...ENGINE_KEYS, ...ENGINE_PAGES].reduce((left, [, pattern]) => left.replace(new RegExp(`\\w*(?:${pattern.source})\\w*`, 'g'), ' '), t)
  return rest.replace(ENGINE_FILLER, ' ').replace(/[^a-z]+/g, ' ').trim() === ''
}

/**
 * "What about Newest Products?", "Trending", "And for the cart page?", "Let's go with trending" — not "Show open
 * rate trend for last 30 days", and not "What about cart abandonment rate?" either: the lead-in ("what about",
 * "and", "use", "yes") is taken off first, and what is left must still be only an engine or page name.
 */
function answersEngine(text: string): boolean {
  const t = text.trim().toLowerCase().replace(/[’‘]/g, "'")
  if (!detectEngineKey(t) && !detectEnginePage(t)) return false
  return isBareEnginePhrase(t.replace(FOLLOW_UP_LEAD, '').replace(FOLLOW_UP_TAIL, ''))
}

const OTHER_JOB = /^(?:show|open|take|go|plot|run|send)\b|\b(?:journeys?|automations?|campaigns?|tours?)\b/i
const NAMES_PEOPLE = /^(?:customers|people|subscribers|contacts|shoppers|buyers|anyone|everyone|those)\b/i

/** "Who should be in it?": people, or a condition a segment can test. */
function answersSegment(t: string): boolean {
  if (isQuestion(t) || OTHER_JOB.test(t) || /^(?:campaign|product|revenue|engine)$/.test(classifyIntent(t))) return false
  return NAMES_PEOPLE.test(t) || segmentSpecFor(t).spec !== null
}

/**
 * Does `text` answer the open clarification? `unrelated` releases the slot so the
 * message routes like any other; `decline` gets an acknowledgement, not a new offer.
 */
export function slotVerdict(slot: PendingSlot, text: string): SlotVerdict {
  const t = text.trim()
  if (!t || ASKS_FOR_WIDGET.test(t)) return 'unrelated'
  if (slot.intent === 'journey' || slot.intent === 'engine' || slot.intent === 'segment' || slot.intent === 'job') {
    const isOffer = slot.intent === 'job' && !!slot.context.of && /^(?:product|line:\d+)$/.test(slot.slot)
    if (isDecline(t) && !(isOffer && saysAnother(t))) return 'decline'
  }
  if (slot.intent === 'journey' && slot.slot === 'open') return isAffirmation(t) ? 'answer' : 'unrelated'
  // "How many carts were abandoned?" contains a goal word but asks something else.
  // "A birthday journey" names one there is no template for: that is an answer too, and is told so.
  if (slot.intent === 'journey' && slot.slot === 'goal') return !isQuestion(t) && (detectJourneyGoal(t) || JOURNEY_WORD.test(t)) ? 'answer' : 'unrelated'
  if (slot.intent === 'segment') return answersSegment(t) ? 'answer' : 'unrelated'
  // What a text should say, which tag it is, "the journeys": those readers tell a request of its own apart themselves.
  if (slot.intent === 'job') return (marketingAsked(slot.context.said ?? '', new Date()) || ticketAsked(slot.context.said ?? '') || businessAsked(slot.context.said ?? '', new Date()) || !OTHER_JOB.test(t)) && answerJob(slot.context.said ?? '', slot.slot, t, new Date(), slot.context.of?.split('|')) ? 'answer' : 'unrelated'
  if (slot.intent === 'engine') return answersEngine(t) ? 'answer' : 'unrelated'
  return 'unrelated'
}
