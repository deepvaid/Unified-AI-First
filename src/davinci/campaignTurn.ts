// What a message means to a campaign brief that is waiting for an answer. Pure — unit-tested under
// `node --test` (tests/davinci/campaignTurn.test.ts).
//
// The rule it replaces looked for single words. While a brief waited at its last step, "create a coupon",
// "I am not ready yet" and "no, do not draft it" all made the draft, and "take me to orders" became the
// goal of the campaign. A message is now read as a whole: a yes, a change, another job, or an answer.

import { readCampaignRequest } from './campaignBrief.ts'
import { jobAsked } from './jobs/ask.ts'
import { isAffirmation, isFlowExit, isSignOff } from './phrases.ts'
import { matchPlaces } from './places.ts'
import { classifyIntent, isQuestion, visualAsk } from './promptRouting.ts'
import { asksTheWay, tourAsked } from './wayfinding.ts'

export type BriefStep = 'objective' | 'audience' | 'readiness'

export type BriefTurn =
  /** "Never mind", "no, thanks", "I don't want a campaign". */
  | { kind: 'leave' }
  | { kind: 'skip' }
  /** Another campaign, asked for outright: "Draft a summer sale campaign for…". */
  | { kind: 'new-campaign' }
  /** "Change the goal to announce our new store", "a different goal": the goal, when it is said. */
  | { kind: 'change-goal'; goal: string | null }
  /** "Send it to newsletter subscribers instead", "change the audience". */
  | { kind: 'change-audience' }
  /** "Done", "check again": something was set up meanwhile. */
  | { kind: 'recheck' }
  /** A plain yes to making the draft. */
  | { kind: 'create' }
  /** "Send it now", "schedule it for Friday": Da Vinci makes the draft, and the merchant sends it. */
  | { kind: 'send' }
  /** Another job or a question: the brief waits, and the normal assistant answers. */
  | { kind: 'elsewhere' }
  /** The goal, or who receives it. */
  | { kind: 'answer' }

const tidy = (text: string): string => text.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/[.!]+$/, '')

const LEAD_IN = "(?:(?:yes|yeah|yep|ok(?:ay)?|sure|great|perfect|please|now|then|and|so)[, ]+)*(?:(?:can|could|would) you (?:please )?)?(?:go ahead (?:and )?)?"
const THE_DRAFT = "(?:it|this|that|one|(?:the|my|this|that) (?:email )?(?:draft|campaign)|(?:a|an|the|my|with a|with the) (?:new )?(?:editable |email )*draft(?: campaign)?)"
const YES_CREATE = new RegExp(`^${LEAD_IN}(?:continue|proceed|create|draft|make|save|build|do)(?: ${THE_DRAFT})?(?: (?:now|please|for me|then))*$`)
const READY = /^(?:(?:yes|ok(?:ay)?|great|perfect)[, ]+)*(?:(?:i'm|i am|we're|we are|it's|it is) )?(?:all )?(?:ready|good to go|looks (?:good|great|right|fine)|(?:that's|that is) (?:right|correct|fine|good|it))(?: (?:now|to go))*$/

/** Not "send it to my VIPs", which names who receives it. */
const SENDS_IT = /^(?:(?:please|now|then|ok(?:ay)?|yes|just|and|can you|could you)[, ]+)*(?:send|schedule|launch|publish)(?: (?:it|this|that|the (?:campaign|email)|my campaign))(?: (?:now|out|today|tonight|tomorrow|right away|immediately|please|for me|(?:on|at|for|by|this|next) (?!my\b|the\b|our\b).+))*\??$/

const RECHECK = /\b(?:re-?check|check (?:it |that |the domain |my domain )?again)\b|^(?:(?:ok(?:ay)?|yes|i'm|i am|it's|it is|that's|all|now)[, ]+)*(?:i(?:'ve| have) )?(?:done|finished|back|set up|verified|fixed)(?: (?:it|that|now|setting (?:it|that) up|with (?:it|that)))*$/

const BRIEF_PART = '(?:goal|objective|aim|purpose|brief|occasion|topic|theme)'
const CHANGE = '(?:change|different|another|new|other|edit|update|switch|restart|redo|wrong)'
const CHANGE_GOAL = new RegExp(`\\b${CHANGE}\\b[^.]*\\b${BRIEF_PART}\\b|\\b${BRIEF_PART}\\b[^.]*\\b(?:instead|is wrong|should be)\\b|^(?:start over|start again|restart)$`)
const GOAL_SAID = new RegExp(`\\b${BRIEF_PART}\\b(?: should be| instead)?(?: is)?(?: to|:) (.+)$`, 'i')
const CHANGE_AUDIENCE = new RegExp(`\\b${CHANGE}\\b[^.]*\\b(?:audience|recipients?|list|segment|people)\\b|\\b(?:audience|recipients?)\\b[^.]*\\b(?:instead|is wrong|should be)\\b`)

const MAKES = '(?:run|send|create|launch|draft|set ?up|start|schedule|build|make|write|plan|want|need|do)'
/** With "a", "another" or "new" in front: "create the campaign" is a yes to the one on screen. */
const ANOTHER_CAMPAIGN = new RegExp(`\\b${MAKES}\\b[^.]{0,20}\\b(?:an?|another|one more|a second|new)\\b[^.]*\\b(?:campaigns?|promotions?|promos?|blasts?|newsletters?(?! subscribers?\\b))\\b`)

/** What a campaign is for, in the merchant's words. "Tell me", "let me" and "get me" ask Da Vinci for something. */
const GOAL_LEAD = /^(?:(?:(?:i|we) (?:want|need|would like) to|(?:i|we)'d like to|let's|help (?:me|us)|the goal is(?: to)?|it(?:'s| is) (?:to|for)|mainly|just|to)\s+)*(?:promot\w*|announc\w*|advertis\w*|sell|increase|grow|boost|drive|get|win|bring|reconnect|re-?engage|share|tell|let|invite|remind|thank|introduc\w*|launch|celebrat\w*|clear|raise|reward|offer|educate|encourage|inform|push|highlight)\b(?! (?:me|us)\b)/
/** An errand of another kind: something to find or show, whatever comes after it. */
const ASKS = "(?:(?:please|now|then|can you|could you|i want to|i'd like to|i want you to)\\s+)*"
const FETCHES = new RegExp(`^${ASKS}(?:delete|remove|cancel|refund|export|import|list|edit|pause|show|give me|tell me|get me|print|download)\\b`)
/** Or a making verb with a thing of the app as its object. "Generate leads", "find new customers" and "write to customers about our new hours" are goals. */
const ERRAND = new RegExp(`^${ASKS}(?:create|make|add|build|write|draft|open|find|update|set ?up|schedule|generate|ship|move|change)\\b.*\\b(?:coupons?|vouchers?|discount codes?|segments?|audiences?|lists?|tags?|products?|descriptions?|stores?(?= page| settings)|orders?|tickets?|widgets?|charts?|dashboards?|reports?|refunds?|invoices?|journeys?|automations?|forms?|pages?|themes?|contacts?|users?|\\d+ units?)\\b`)
/** …unless what it makes is a message or a feeling: "make people aware of our new store", "draft a thank-you email". */
const ERRAND_FOR_THIS = /\b(?:awareness|aware|excite\w*|buzz|demand|urgency|interest|e-?mails?|messages?|announcements?|people|everyone|sales?|more orders)\b/
const OTHER_THINGS = /\b(?:tickets?|widgets?|charts?|dashboards?|reports?|refunds?|invoices?|revenue)\b|^(?:my |the |our )?orders?$|\borders? (?:waiting|to (?:be )?(?:ship|send)\w*|in progress)\b/

/** Something other than this campaign, however it is put. */
function isElsewhere(text: string, t: string): boolean {
  if (/^(?:what|how) about\b/.test(t)) return false // "What about the VIPs?" answers "Who should receive it?"
  if (jobAsked(text, new Date()) || tourAsked(text) || (asksTheWay(text) && matchPlaces(text).length)) return true
  if (isQuestion(text)) return true
  const intent = classifyIntent(text)
  if (intent === 'segment' || intent === 'engine' || intent === 'product' || intent === 'revenue') return true
  // Goal language alone ("win back lapsed customers") is a fair goal for a campaign; a journey by name is another job.
  if (intent === 'journey' && /\b(?:journey|automation|drip|flow|series|sequence)\b/.test(t)) return true
  if (GOAL_LEAD.test(t)) return false
  if (visualAsk(text) === 'chart') return true
  if (FETCHES.test(t) || ERRAND.test(t)) return !ERRAND_FOR_THIS.test(t) || /\bcoupons?\b/.test(t)
  if (readCampaignRequest(text).objective) return false // "20% off orders over $50"
  return OTHER_THINGS.test(t)
}

/** A yes in the words people say it in, one after another: "yes go ahead", "sounds great", "yes that works". Dictation leaves the commas out. */
const YES_WORDS = "(?:yes|yeah|yep|yup|ok(?:ay)?|sure(?: thing)?|great|perfect|lovely|cool|alright|all right|absolutely|definitely|certainly|of course|please(?: do)?|(?:that |it )?sounds (?:good|great|perfect|fine)|go (?:ahead|for it)|let'?s (?:do (?:it|that|this)|go)|(?:that|it|this)(?:'s| is)? (?:works?|great|perfect|fine|good)|works for me|do (?:it|that)|i(?:'m| am) happy with (?:it|that))"
const ALL_YES = new RegExp(`^${YES_WORDS}(?:[,.! ]+(?:${YES_WORDS}|thanks?|thank you|then|now|for me))*$`)

export function briefTurn(text: string, step: BriefStep): BriefTurn {
  const t = tidy(text)
  // "I'm done" where Da Vinci asked to be told so is no goodbye.
  if (step === 'readiness' && RECHECK.test(t)) return { kind: 'recheck' }
  // "Stop the campaign", said while one is being made: that one, and none that is out there.
  if (isFlowExit(text) || isSignOff(text) || /^(?:please )?(?:stop|cancel|end|quit|abort|drop) (?:the|this|that|my) campaign(?: (?:setup|brief|draft))?$/.test(t)) return { kind: 'leave' }
  if (/^(?:(?:please|let's|you can|just)\s+)*skip\b/.test(t)) return { kind: 'skip' }
  if (SENDS_IT.test(t)) return { kind: 'send' }
  if (CHANGE_AUDIENCE.test(t) && step === 'readiness') return { kind: 'change-audience' }
  if (CHANGE_GOAL.test(t)) return { kind: 'change-goal', goal: GOAL_SAID.exec(text.trim())?.[1]?.replace(/[.!]+$/, '') ?? null }
  if (step === 'readiness') {
    if (YES_CREATE.test(t.replace(/\?$/, '')) || READY.test(t) || ALL_YES.test(t) || isAffirmation(text)) return { kind: 'create' }
  }
  if (ANOTHER_CAMPAIGN.test(t) && classifyIntent(text) === 'campaign') return { kind: 'new-campaign' }
  return isElsewhere(text, t) ? { kind: 'elsewhere' } : { kind: 'answer' }
}

// ── The audience ─────────────────────────────────────────────────────────────

/** "VIP Customer Circle" and "vip customers circle" are the same words. */
const words = (text: string): string => ` ${text.toLowerCase().replace(/[’‘']/g, '').replace(/[^a-z0-9à-ÿ]+/g, ' ').trim().split(' ').map((word) => (word.length > 3 ? word.replace(/s$/, '') : word)).join(' ')} `

const EVERYONE = /\b(?:everyone|everybody|all (?:of )?(?:my |our |the )?(?:contacts|subscribers|customers|people|buyers|shoppers)|(?:my|our|the) (?:whole|entire|full|master) list|(?:my|our|the) subscribers|all of them)\b|^(?:to |use )?(?:all|subscribers)$/

interface Named { name: string; count: number }

/** Every list or segment the text names, the longest name first: "Newsletter Subscribers" is not "Subscribers". */
export function audiencesNamed<T extends Named>(text: string, all: T[]): T[] {
  let rest = words(text)
  return [...all]
    .sort((a, b) => b.name.length - a.name.length)
    .filter((audience) => {
      const name = words(audience.name)
      if (!name.trim() || !rest.includes(name)) return false
      rest = rest.replace(name, ' · ')
      return true
    })
}

/** The list or segment the text means: by its name, else by who it says ("my VIPs", "everyone"). Null when it says neither. */
export function audienceMeant<T extends Named>(text: string, all: T[]): T | null {
  // "Everyone except the VIPs" is no list there is, and least of all the VIPs.
  if (/\b(?:except|excluding|exclude|without|but not|not (?:to )?(?:the |my |our )?|don'?t send)\b/i.test(text.replace(/[’‘]/g, "'").replace(/\bwho (?:have |has |did |do |are |were )?(?:not|n't)\b/gi, ''))) return null
  const named = audiencesNamed(text, all)[0]
  if (named) return named
  const t = tidy(text)
  const find = (pattern: RegExp) => all.find((audience) => pattern.test(audience.name.toLowerCase())) ?? null
  if (/\bvips?\b|\bloyal\b|\bbest customers?\b/.test(t)) return find(/\bvip\b|\bloyal/)
  if (/\blapsed\b|\binactive\b|\bwin[- ]?back\b/.test(t)) return find(/\blapsed\b|\bwin.?back\b|\binactive\b/)
  if (EVERYONE.test(t)) return find(/\bmaster\b/) ?? find(/\ball\b|\bsubscribers?\b/)
  return null
}
