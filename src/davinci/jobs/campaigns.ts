// Journeys, email campaigns and text message campaigns: which one a request means, and what it asks of it — to pause it, to
// put it on again, how it is doing, or how it did next to another one. Only the words are read here; whether there is one
// called that is looked up in src/composables/useDaVinciCampaigns.ts. Pure — see tests/davinci/marketing.test.ts.

import { SHORT_MONTH, dayToCome } from './when.ts'
import { masked, plain, request } from './words.ts'

export type CampaignKind = 'journey' | 'email' | 'text'
/** As it was said: a "campaign" can be an email or a text, and a name alone can be any of the three. */
export type KindSaid = CampaignKind | 'campaign' | null

export type CampaignNamed =
  /** `exact`: it stood in quotes, or after "called". */
  | { by: 'name'; name: string; exact?: true }
  /** The one that goes out on a day. */
  | { by: 'day'; day: string }
  | { by: 'next' }
  /** The one sent last, or the one so many places before it. */
  | { by: 'last'; back?: number }
  /** The one that went out before the other of the two that are compared. */
  | { by: 'before' }
  /** "It", "this journey": the one on the card or the page. `several`: "them", "both of these". */
  | { by: 'shown'; several?: true }

/** What is asked of one of them, or of all. */
export interface OneCampaignAsk {
  job: 'pause-campaign' | 'resume-campaign' | 'find-campaign'
  kind: KindSaid
  /** None: which one is asked. */
  which: CampaignNamed[]
  /** Every one there is, or every one that `which` fits: "both spring campaigns". */
  all?: true
  /** "All but the welcome journey". */
  except?: CampaignNamed[]
  /** "All campaigns but not the texts". */
  exceptKind?: CampaignKind
  /** Journeys and campaigns alike: "both", to that question. */
  whole?: true
  /** "Until Monday", "on Friday": a button does its work when it is pressed. */
  later?: string
  /** Words beside it that are not understood: "for new subscribers". */
  unclear?: string
  /** "Send it now", "launch it": it reaches people, which happens on its own page. */
  sends?: true
}
export interface CompareAsk {
  job: 'compare-campaigns'
  kind: CampaignKind
  which: CampaignNamed[]
  /** More than two were asked for: how many, or all of them. */
  more?: number | 'all'
  /** An email and a text, or a campaign and a journey. */
  mixed?: true
}
export type CampaignAsk = OneCampaignAsk | CompareAsk

export interface CampaignRead { ask: CampaignAsk; sure: boolean }

// ── The thing itself ─────────────────────────────────────────────────────────

const JOURNEY = '(?:(?:customer|marketing|automation|e-?mail|sms) )?(?:journeys?|automations?|workflows?|flows?|series|sequences?|drips?)(?: campaigns?)?'
const TEXT = '(?:sms(?:es)?|texts?|text[- ]messages?)(?: (?:messages?|campaigns?|blasts?|sends?))?'
const EMAIL = '(?:e-?mail (?:campaigns?|blasts?|newsletters?|sends?)|newsletters?(?: campaigns?)?|e-?mails?|mailings?)'
const CAMPAIGN = '(?:(?:marketing )?campaigns?|blasts?)'
const NOUN = new RegExp(`\\b(?:(${JOURNEY})|(${TEXT})|(${EMAIL})|(${CAMPAIGN}))(?![\\w-])`, 'gi')
const PLURAL = /(?:journeys|automations|workflows|flows|sequences|drips|campaigns|blasts|newsletters|e-?mails|mailings|texts|messages|sends)$/i

/** What else can be paused, stopped or switched off, and is none of these. */
const OTHER = /\b(?:subscriptions?|plans?|trial|accounts?|stores?|shops?|channels?|products?|items?|voice|sound|audio|music|mic(?:rophone)?|listening|talking|speaking|reading|tours?|chat(?:s|bots?)?|bots?|notifications?|notices?|alerts?|reminders? (?:for|to) me|mode|theme|coupons?|promotions?|discounts?|ads?|adverts?|orders?|shipments?|shipping|payouts?|payments?|refunds?|tickets?|bookings?|reservations?|sync(?:ing)?|unsubscribed?|brief|wizard|reports?|pages?|dashboards?|widgets?)\b/i
/** "Stop talking", "stop emailing them": something Da Vinci or the shop does. */
const DOING = /^(?:talking|speaking|listening|reading|playing|recording|typing|asking|answering|showing|sending|e-?mailing|texting|messaging|syncing|working|doing|going|calling|charging|billing|selling|tracking|loading|scrolling|moving|laughing|using|making|being)\b/i
/** "Let's stop here", "stop there for now": the talk, and nothing that is called so. */
const NO_NAME = /^(?:(?:right )?(?:here|there|now|then|again|please|for (?:now|today)|(?:(?:the|our|this) )?(?:conversation|discussion|talk|rest))\b ?)+$/i
const DETERMINER = /^(?:(?:the|my|our|a|an|any|one(?: of)?|of|some|current|currently|active|running|live|scheduled|planned|waiting)(?:\s+|$))+/i
const ALL = /^(?:all|every|each|both|any and all)\b(?: (?:of|one of))?(?: (?:the|my|our|these|those))?\s*/i
const SHOWN = /^(?:it|this|that|this one|that one)$/i
const THEM = /^(?:both|(?:all|both|the two) of (?:them|these|those)|(?:them|these|those)(?: (?:all|both|two|ones))?|(?:these|those) (?:two )?(?:campaigns|journeys|emails|texts))$/i
/** "All journeys except the welcome one", "all but the VIP campaign". */
const EXCEPT = /^((?:all|every(?:thing)?|each|both)\b.*?)[ ,]+(?:but(?: not)?|except(?: for)?|apart from|other than|besides|excluding|without|save for|not)\s+(.+)$/i
/** Why, which changes nothing: "because it is broken". */
const REASON = /[ ,]+(?:because|'?cause|coz|since (?:it|we|i|they|the|there)\b|as (?:it|we|i|they)\b).+$/i
/** How many, and not which. */
const HOW_MANY_SAID = /^(?:two|three|four|five|\d{1,2}|a few|few|several|a couple(?: of)?|couple(?: of)?)$/i

const DAY = new RegExp(`^(?:next |this |the )?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tonight|tomorrow|${SHORT_MONTH}\\.? \\d{1,2}(?:st|nd|rd|th)?(?:,? 20\\d\\d)?|\\d{1,2}(?:st|nd|rd|th)? (?:of )?${SHORT_MONTH}(?:,? 20\\d\\d)?|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?|20\\d\\d-\\d\\d-\\d\\d|\\d{1,2}(?:st|nd|rd|th))(?:'s)?$`, 'i')
const wholeDay = (said: string, now: Date): string | null => (DAY.test(said) ? dayToCome(said.replace(/'s$/i, ''), now) : null)
/** "Scheduled for", "that goes out on": how a day belongs to a campaign. */
const GOES_OUT = /^(?:(?:that(?:'s| is| was)?|which(?: is)?|that will) )?(?:scheduled|planned|set|due|going out|goes out|go out|sent|being sent|be sent)?\s*(?:for|on|at)?\s*/i
/** A time or a condition for the pause itself. */
const LATER = new RegExp(`^(?:until|till|til|from|starting|beginning|during|over|when|once|after|before|if|unless|as soon as|next (?:week|month)|tomorrow|tonight|(?:in|for) (?:the (?:next|rest|weekend|holidays?|week|month)\\b|an?|one|two|three|four|five|six|seven|\\d+|christmas|new year)|(?:on|this|by) (?:${DAY.source.replace(/^\^|\$$/g, '')}|weekend))(?![\\w-])`, 'i')

const TIMED = /^(.+?)\s+((?:until|till|til|starting|tomorrow|tonight|next (?:week|month)|(?:in|for) (?:the (?:next|rest|weekend|holidays?|week|month)|an?|one|two|three|\d+)|on (?:(?:mon|tues|wednes|thurs|fri|satur|sun)day))\b.*)$/i

interface Thing { kind: KindSaid; which: CampaignNamed[]; all?: true; except?: CampaignNamed[]; exceptKind?: CampaignKind; later?: string; unclear?: string }

const kindOf = (match: RegExpMatchArray): KindSaid => (match[1] ? 'journey' : match[2] ? 'text' : match[3] ? 'email' : 'campaign')

/** What stands beside the noun, as what it says: a name, a day, "the next one". */
function named(words: string, back: (part: string) => string, now: Date, kind: KindSaid): CampaignNamed | null {
  if (/^(?:the |that )?one before(?: (?:it|that|this|then|(?:the )?last))?$/i.test(words)) return { by: 'last', back: 1 }
  const said = words.replace(DETERMINER, '').replace(/^(?:called|named|titled)\s+/i, '').replace(/\s+ones?$/i, '').trim()
  if (!said || HOW_MANY_SAID.test(said)) return null
  if (SHOWN.test(said)) return { by: 'shown' }
  if (kind !== 'journey') {
    if (/^(?:next|upcoming|coming)(?: scheduled)?$/i.test(said)) return { by: 'next' }
    const day = wholeDay(said, now)
    if (day) return { by: 'day', day }
  }
  if (/^(?:very )?(?:last|latest|newest|most recent|previous)(?: one)?(?: of (?:the|my|our|all)(?: my| our)?)?$/i.test(said)) return { by: 'last' }
  if (/^(?:second|2nd)[- ]?(?:to[- ])?(?:last|latest)$/i.test(said)) return { by: 'last', back: 1 }
  const quoted = /^NAME[A-Z]NAME$/.test(said)
  return { by: 'name', name: quoted ? back(said).slice(1, -1) : back(said), ...(quoted ? { exact: true as const } : {}) }
}

/** "The welcome journey", "Friday's campaign", "the email campaign Spring Collection", "all my automations". Null when it is something else. */
function thingSaid(phrase: string, now: Date): Thing | null {
  const { t, back } = masked(phrase)
  let said = t.trim()
  if (THEM.test(said)) return { kind: null, which: [{ by: 'shown', several: true }] }
  const [, those, left] = EXCEPT.exec(said) ?? []
  if (those && left) {
    const but = thingsSaid(back(left), now)
    const whole = /^(?:all|every|each|both)$/i.test(those) ? { kind: null, which: [], all: true as const } : thingSaid(back(those), now)
    if (!whole?.all) return null
    return { ...whole, kind: whole.kind ?? but?.kind ?? null, ...(but?.which.length ? { except: but.which } : but?.kind && but.kind !== 'campaign' && !but.unclear ? { exceptKind: but.kind } : { unclear: `except ${back(left)}` }) }
  }
  const all = ALL.exec(said)?.[0]
  if (all) said = said.slice(all.length)
  if (/^(?:everything|(?:my |our |the )?(?:marketing|sends))$/i.test(said) && (all || /^everything/i.test(said))) return { kind: null, which: [], all: true }

  // "The journey called Welcome Series": what follows is the name, whatever words are in it.
  const [, before, after] = /^(.*?)\b(?:called|named|titled)\s+(.+)$/i.exec(said) ?? []
  if (before !== undefined && after) {
    const [noun] = [...before.matchAll(NOUN)]
    return { kind: noun ? kindOf(noun) : null, which: [{ by: 'name', name: back(after).replace(/[“”]/g, ''), exact: true }] }
  }

  const nouns = [...said.matchAll(NOUN)]
  const noun = nouns[nouns.length - 1]
  if (!noun) {
    if (OTHER.test(said) || DOING.test(said) || NO_NAME.test(said) || said.split(' ').length > 8) return null
    // "It until Monday", "the abandoned cart for a week".
    const [, own, later] = TIMED.exec(said) ?? []
    const which = named(own ?? said, back, now, null)
    return which && (which.by === 'name' || which.by === 'shown') ? { kind: null, which: [which], ...(later ? { later: back(later) } : {}) } : null
  }
  const kind = kindOf(noun)
  const head = said.slice(0, noun.index).trim()
  let tail = said.slice(noun.index + noun[0].length).trim().replace(/^,\s*/, '')
  if (OTHER.test(head) || OTHER.test(tail.split(' ').slice(0, 2).join(' '))) return null
  // "The email campaign for my VIPs": a name before it, or after it, or neither.
  const first = head ? named(head, back, now, kind) : null
  // "Pause two campaigns": how many, and not which.
  const isSeveral = PLURAL.test(noun[0]) && !HOW_MANY_SAID.test(head.replace(DETERMINER, '').trim())
  const base = { kind, ...(all || (isSeveral && !first && !tail) ? { all: true as const } : {}) }
  if (!tail) return { ...base, which: first ? [first] : [] }
  if (!first && kind !== 'journey') {
    const day = wholeDay(tail.replace(GOES_OUT, ''), now)
    if (day) return { ...base, which: [{ by: 'day', day }] }
  }
  // "The text campaign “Loyalty VIP Offer” for Friday": the name, and what stands after it.
  const [, own, rest] = /^(NAME[A-Z]NAME)\s+(.+)$/.exec(tail) ?? []
  if (own && rest && !first) return { ...base, which: [{ by: 'name', name: back(own).slice(1, -1), exact: true }], ...(LATER.test(rest) || wholeDay(rest.replace(GOES_OUT, ''), now) ? { later: back(rest) } : { unclear: back(rest) }) }
  tail = back(tail)
  if (LATER.test(tail)) return { ...base, which: first ? [first] : [], later: tail }
  if (first || all) return { ...base, which: first ? [first] : [], unclear: tail }
  const name = named(said.slice(noun.index + noun[0].length).trim(), back, now, kind)
  return { ...base, which: name && !/^(?:for|to|of|with|about|in|from|that|which|who)\b/i.test(tail) ? [name] : [], ...(name && /^(?:for|to|of|with|about|in|from|that|which|who)\b/i.test(tail) ? { unclear: tail } : {}) }
}

/** "The welcome journey and the win-back journey" are two; "the welcome and win-back journeys" is looked up whole, and then in parts. */
function thingsSaid(phrase: string, now: Date): Thing | null {
  const { t, back } = masked(phrase)
  const parts = t.split(/\s*,\s*(?:and\s+)?|\s+(?:and|&|plus)\s+/i).filter(Boolean)
  const hasNoun = (part: string) => [...part.matchAll(NOUN)].length > 0
  if (parts.length > 1 && parts.every((part) => hasNoun(part) || /NAME[A-Z]NAME/.test(part))) {
    const each = parts.map((part) => thingSaid(back(part), now))
    if (each.every((entry) => entry && !entry.all && entry.which.length === 1 && !entry.unclear)) {
      const kinds = new Set(each.flatMap((entry) => entry!.kind ?? []))
      return { kind: kinds.size === 1 ? [...kinds][0]! : null, which: each.map((entry) => entry!.which[0]!), ...(each[each.length - 1]!.later ? { later: each[each.length - 1]!.later } : {}) }
    }
  }
  return thingSaid(phrase, now)
}

/** "Welcome and win-back", when no one thing is called that: a name each. */
export const nameParts = (name: string): string[] => name.split(/\s*,\s*(?:and\s+)?|\s+(?:and|&|plus)\s+(?:the |my |our )?/i).map((part) => part.trim()).filter(Boolean)

// ── Pausing, and putting on again ────────────────────────────────────────────

/** "End of January" and "no end date" are about a date, and "end the call" about the talk. */
const PAUSES = /^(?:pause|stop|halt|suspend|freeze|disable|deactivate|end(?! (?:of|dates?|(?:(?:the|this|our) )?(?:call|session|meeting))\b)|kill|switch off|turn off|shut (?:off|down)|hold(?: off(?: on)?)?)\s+(.+)$/i
const PAUSES_AROUND = /^(?:(?:put|place)\s+(.+?)\s+on (?:hold|pause|ice)|(?:turn|switch|shut)\s+(.+?)\s+off|take\s+(.+?)\s+(?:off (?:the )?air|offline|down))\b\s*(.*)$/i
/** "I want the welcome journey paused", "make sure the spring campaign doesn't go out". */
const WANTS_PAUSED = /^(?:(?:i|we)(?: want| need| would like|'d like)|get|have)\s+(.+?)\s+(?:paused|stopped|(?:put )?on hold|(?:switched|turned) off)$|^(?:make sure|ensure|see to it)(?: that)?\s+(.+?)\s+(?:doesn't|does not|don't|do not|won't|will not|never|isn't|is not)\s+(?:go(?:es)? out|going out|get sent|be sent|sent|send|run|start)$/i
/** Said of a campaign, it is not sent. Of an order, a plan or a booking it is another thing. */
const CALLS_OFF = /^(?:cancel|call off|unschedule|un-schedule|abort)\s+(.+)$/i
const RESUMES = /^(?:resume|un-?pause|re-?start|re-?activate|activate|re-?enable|enable|turn on|switch on|turn back on)\s+(.+)$/i
const RESUMES_AROUND = /^(?:(?:turn|switch|put)\s+(.+?)\s+(?:back )?on(?: again)?|(?:start|run|launch)\s+(.+?)\s+again)$/i

function stateAsked(asked: string, now: Date): CampaignRead | null {
  const t = asked.replace(REASON, '')
  const wanted = WANTS_PAUSED.exec(t)
  const around = PAUSES_AROUND.exec(t)
  const plainly = PAUSES.exec(t)?.[1]?.replace(/^(?:sending|running)(?: out)?\s+/i, '')
  const calledOff = CALLS_OFF.exec(t)?.[1]
  const pauses = wanted ? wanted[1] ?? wanted[2] : around ? [around[1] ?? around[2] ?? around[3], around[4]].filter(Boolean).join(' ') : plainly ?? calledOff
  if (pauses) {
    const thing = thingsSaid(pauses, now)
    // "Take the Glide 350 offline" is about a product.
    if (!thing || ((calledOff || around?.[3] || wanted) && !thing.kind)) return null
    // "Turn off emails", "stop the texts": which ones, and to whom, is not said.
    if ((thing.kind === 'email' || thing.kind === 'text') && !thing.which.length && !/\bcampaigns?|\bblasts?|\bnewsletters?/i.test(pauses)) return null
    return { ask: { job: 'pause-campaign', ...thing }, sure: thing.kind !== null || !!thing.all }
  }
  const back = RESUMES_AROUND.exec(t)
  const resumes = back ? back[1] ?? back[2] : RESUMES.exec(t)?.[1]
  if (!resumes) return null
  const thing = thingsSaid(resumes.replace(/ again$/i, ''), now)
  if (!thing || thing.all || (!thing.which.length && !thing.kind)) return null
  return { ask: { job: 'resume-campaign', ...thing }, sure: thing.kind !== null }
}

const SENDS = /^(?:send(?: out)?|launch|publish|schedule|start|run)\s+(.+)$/i
/**
 * "Send the spring collection campaign now", "launch the referral journey": of one that is there and is not out yet, which the
 * caller looks up. Where there is none, a new one is made. Null for "a campaign" and "a new journey".
 */
export function sendAsked(text: string, now: Date): OneCampaignAsk | null {
  const t = request(text)
  const said = HOW_TO.test(plain(text)) ? undefined : SENDS.exec(t)?.[1]?.replace(/(?:\s+(?:right |straight )?(?:now|out|away|today|immediately|already|asap|please))+$/i, '')
  if (!said || /^(?:an?|another|some|one|new|my first|me|us|him|her|them)\b|\bnew (?:\w+ )?(?:campaign|journey)/i.test(said)) return null
  const thing = thingSaid(said, now)
  return thing && !thing.all && thing.which.length === 1 && thing.which[0]!.by === 'name' ? { job: 'resume-campaign', ...thing, sends: true } : null
}

// ── How one is doing ─────────────────────────────────────────────────────────

const ASKS_HOW = [
  /^(?:is|are|was)\s+(.+?)\s+(?:still |already |currently |now |even )*(?:running|active|on|off|live|paused|going(?: out)?|scheduled|sent(?: out)?|done|finished|working|stopped|(?:switched|turned) (?:on|off))$/i,
  /^how(?:'s| is| are| did| was| has| does)\s+(.+?)\s+(?:been )?(?:do(?:ing|ne)?|perform(?:ing|ed)?|go(?:ing|ne)?|look(?:ing)?|work(?:ing|ed)?)$/i,
  /^what(?:'s| is| was| are| were) the (?:status|state|results?|figures?|numbers?|performance|(?:open|click|unsubscribe|click[- ]through) rates?|revenue|sales)\s+(?:of|for|from)\s+(.+)$/i,
  /^when (?:does|is|will|did|was)\s+(.+?)\s+(?:go(?:ing)? out|go live|be sent|sent|send|scheduled|start)$/i,
  /^how many (?:people |contacts |customers |subscribers )?(?:have )?(?:opened|clicked(?: on| in)?|got|received|are in|are on|entered|finished|unsubscribed from|bought from|were sent)\s+(.+)$/i,
  /^how much (?:money |revenue )?(?:did|has|have)\s+(.+?)\s+(?:make|made|bring(?: in)?|brought(?: in)?|earn(?:ed)?|generated?)$/i,
]
const SHOWS = /^(?:show(?: me)?|find|open|look up|check(?: on)?|pull up|see|view|go to|take me to)\s+(.+)$/i

function lookAsked(t: string, now: Date): CampaignRead | null {
  const asked = ASKS_HOW.map((pattern) => pattern.exec(t)?.[1]).find(Boolean)
  const shown = asked ? undefined : SHOWS.exec(t)?.[1]
  const thing = asked ?? shown ? thingSaid((asked ?? shown)!, now) : null
  // "How did my last campaign do?" is told by the advisor, who has its figures and something to say about them. It has none of a text's.
  if (!thing?.kind || thing.all || thing.later || thing.unclear || (thing.which[0]?.by === 'last' && thing.kind !== 'text')) return null
  // "How is a journey doing?" holds the question "Which one do you mean?" open.
  if (thing.which.length !== 1 && !(asked && !thing.which.length && /^an?\s/i.test(asked))) return null
  return { ask: { job: 'find-campaign', kind: thing.kind, which: thing.which }, sure: !!asked }
}

// ── Two side by side ─────────────────────────────────────────────────────────

const HOW_MANY: Record<string, number> = { two: 2, couple: 2, three: 3, four: 4, five: 5, six: 6, few: 3 }
const RECENT = '(?:last|latest|past|previous|most recent|recent|newest)'
const LAST_FEW = new RegExp(`\\b(?:${RECENT} (two|three|four|five|six|few|couple(?: of)?|\\d+)|(two|three|four|five|six|\\d+) ${RECENT}) (.+)$`, 'i')
const COMPARES = /\bcompar(?:e|es|ed|ing|ison)\b|\bside by side\b|\bnext to each other\b|\bvs\.?(?= )|\bversus\b|\bstack up\b/i
/** The one that went out before the other. */
const BEFORE = /^(?:the |that )?(?:one (?:sent |that went out )?(?:right |just )?before(?: (?:it|that|this|then))?|(?:previous|prior|preceding)(?: one)?)$/i
/** A name of one word is a campaign's when it is an occasion; "helmets and gloves" are products. */
const OCCASION = /^(?:halloween|easter|christmas|xmas|thanksgiving|valentines?|valentine's|hanukkah|diwali|carnival|newsletter|welcome|birthday|abandoned|clearance|spring|summer|autumn|fall|winter)$/i
/** Figures by date, by channel or by plan are compared too: not here. */
const NOT_THESE = /\b(?:revenue|sales|turnover|profit|orders?|months?|weeks?|years?|quarters?|today|yesterday|amazon|e-?bay|instagram|stores?|channels?|plans?|pric(?:e|es|ing)|products?|open rates?|click rates?|customers?|segments?|competitors?|other shops?|industry|january|february|march|april|may|june|july|august|september|october|november|december)\b/i
const BETWEEN = String.raw`(?:with|to|against|vs\.?|versus|next to)`

function compareAsked(t: string, now: Date): CampaignRead | null {
  // "Which of my two latest mailings went better?"
  const which = /^which (?:one )?of\s+(.+?)\s+(?:went|did|was|worked|performed|sold|got|had|made|brought in|has done|is doing)\b.*\b(?:better|best|worse|worst|more|most)\b/i.exec(t)?.[1]
  const few = which ? LAST_FEW.exec(which) : COMPARES.test(t) ? LAST_FEW.exec(t.replace(/\s+(?:compare|side by side|next to each other|stack up)$/i, '')) : null
  if (few) {
    const noun = [...few[3]!.matchAll(NOUN)][0]
    if (!noun || noun.index !== 0 || few[3]!.slice(noun[0].length).trim()) return null
    const kind = kindOf(noun)
    if (kind === 'journey') return null
    const said = (few[1] ?? few[2])!.toLowerCase().replace(/ of$/, '')
    const many = HOW_MANY[said] ?? Number(said)
    return many > 1 ? { ask: { job: 'compare-campaigns', kind: kind === 'text' ? 'text' : 'email', which: [{ by: 'last' }, { by: 'last', back: 1 }], ...(many > 2 ? { more: many } : {}) }, sure: true } : null
  }

  const whole = /^compare\s+(.+)$/i.exec(t)?.[1]
  // "Compare my campaigns": the last two, and the rest is a page.
  const plural = whole && new RegExp(`^(?:(?:all|my|our|the|of|recent|email|sms|text|sent)\\s+)*(?:${EMAIL}|${TEXT}|${CAMPAIGN})$`, 'i').test(whole) && PLURAL.test(whole)
  if (plural) return { ask: { job: 'compare-campaigns', kind: /\b(?:sms|text)/i.test(whole) ? 'text' : 'email', which: [{ by: 'last' }, { by: 'last', back: 1 }], more: 'all' }, sure: true }

  const { t: still, back } = masked(t)
  const sides = (() => {
    const object = /^compare\s+(.+)$/i.exec(still)?.[1]
    if (object) {
      // "Compare with the last one": the one on screen with it.
      const [, other] = new RegExp(`^${BETWEEN}\\s+(.+)$`, 'i').exec(object) ?? []
      if (other) return ['it', other]
      const two = new RegExp(`^(.+?)\\s+${BETWEEN}\\s+(.+)$`, 'i').exec(object)
      if (two) return [two[1]!, two[2]!]
      const parts = nameParts(object)
      return parts.length > 2 ? parts : (/^(.+)\s+(?:and|&)\s+(.+)$/i.exec(object)?.slice(1) ?? [object])
    }
    const two = /^(?:which|what)\b[^,:]*?\b(?:better|best|worse|more|worked|performed|won|sold)\b[^,:]*[,:]\s*(.+?),? or (.+)$/i.exec(still)
      ?? /^(?:did|was|does|has|is|do)\s+(.+?)\s+(?:(?:do|perform|work|done|go|performed|sell|make)\s+)?(?:better|worse|more)(?: \w+)? than\s+(.+)$/i.exec(still)
      ?? new RegExp(`^how (?:did|does|do|is|was)\\s+(.+?)\\s+(?:do|doing|perform|go|compare|stack up|did)\\s*(?:compared (?:to|with)|${BETWEEN}|relative to)\\s+(.+)$`, 'i').exec(still)
      ?? /^(?:what(?:'s| is) |show me )?(?:the )?difference between\s+(.+?)\s+and\s+(.+)$/i.exec(still)
      ?? /^(.+?)\s+(?:vs\.?|versus)\s+(.+)$/i.exec(still)
    return two ? [two[1]!, two[2]!] : null
  })()
  if (!sides) return null
  const nouns = [...still.matchAll(NOUN)].map(kindOf)
  if (!nouns.length && NOT_THESE.test(still)) return null
  const kinds = new Set<string>()
  const both = sides.map((side): CampaignNamed | null => {
    // The last word for one says what it is: "the SMS opt-in journey" is a journey.
    const noun = [...side.matchAll(NOUN)].pop()
    if (noun) kinds.add(kindOf(noun)!)
    const name = (noun ? `${side.slice(0, noun.index)} ${side.slice(noun.index + noun[0].length)}` : side).replace(/\s+/g, ' ').trim()
    return THEM.test(side) ? { by: 'shown', several: true } : BEFORE.test(side) || BEFORE.test(name) ? { by: 'before' } : named(name, back, now, 'journey')
  })
  const [one, other] = both
  if (one?.by === 'before') return null
  if (one?.by === 'last' && other?.by === 'before') both[1] = { by: 'last', back: (one.back ?? 0) + 1 }
  if (!nouns.length && both.some((entry) => entry?.by === 'name' && !entry.exact && !entry.name.includes(' ') && !OCCASION.test(entry.name))) return null
  // An email has opens, a text has none, and a journey is none of either.
  const mixed = kinds.size > 1 && (kinds.has('journey') || (kinds.has('email') && kinds.has('text')))
  if (both.some((entry) => !entry) || both.some((entry) => entry!.by === 'name' && entry!.name.split(' ').length > 12)) return null
  const kind: CampaignKind = kinds.has('journey') ? 'journey' : kinds.has('text') ? 'text' : 'email'
  // A figure beside them ("compare revenue from Halloween and Veterans Day") is in the card anyway.
  const clean = both.map((entry): CampaignNamed => (entry!.by === 'name' && !entry!.exact ? { by: 'name', name: entry!.name.replace(/^(?:the )?(?:revenue|results|performance|figures|open rates?|numbers) (?:of|from|for) (?:the |my )?/i, '') } : entry!))
  return { ask: { job: 'compare-campaigns', kind, which: clean.slice(0, 2), ...(clean.length > 2 ? { more: clean.length } : {}), ...(mixed ? { mixed: true as const } : {}) }, sure: nouns.length > 0 }
}

// ── Together ─────────────────────────────────────────────────────────────────

const HOW_TO = /^(?:how (?:do|can|should|would|could|to)\b(?! (?:my|the|our)\b.*\b(?:compare|stack up))|should\b|can i\b|could i\b|why\b|(?:don't|do not|never)\b|what (?:is|are) an?\b)/i

export function campaignAsked(text: string, now: Date): CampaignRead | null {
  const t = request(text)
  if (!t || HOW_TO.test(plain(text)) || HOW_TO.test(t)) return null
  const sent = sendAsked(text, now)
  // Named in quotes, it is one that is there. "The spring campaign" may be one still to be made.
  return compareAsked(t, now) ?? stateAsked(t, now) ?? (sent?.which.some((named) => named.by === 'name' && named.exact) ? { ask: sent, sure: true } : lookAsked(t, now))
}

const NOUN_OF: Record<Exclude<KindSaid, null>, string> = { journey: 'journey', email: 'email campaign', text: 'text campaign', campaign: 'campaign' }

/** The request in full, for the one called `name`: read the same way again. */
export function campaignSaid(job: 'pause-campaign' | 'resume-campaign' | 'find-campaign', kind: KindSaid, name: string | null): string {
  const noun = kind ? NOUN_OF[kind] : 'one'
  const verb = job === 'pause-campaign' ? 'Pause' : 'Resume'
  if (name === null) return job === 'find-campaign' ? `How is ${/^[aeiou]/.test(noun) ? 'an' : 'a'} ${noun} doing?` : kind ? `${verb} ${/^[aeiou]/.test(noun) ? 'an' : 'a'} ${noun}` : `${verb} it`
  return job === 'find-campaign' ? `How is the ${noun} “${name}” doing?` : `${verb} the ${noun} “${name}”`
}
export const compareSaid = (kind: CampaignKind, names: string[]): string =>
  `Compare the ${kind === 'journey' ? 'journeys' : kind === 'text' ? 'text campaigns' : 'campaigns'} ${names.map((name) => `“${name}”`).join(' and ')}`
