// Journeys, campaigns, text messages and contacts, together: what a request asks for, the answer to a question about it, and
// what a short message means after a card. One file each reads its own words (campaigns.ts, textMessage.ts, people.ts); each
// also writes its request out in full (…Said), in words it reads the same way again. Pure — see tests/davinci/marketing.test.ts.

import { campaignAsked, campaignSaid, compareSaid, type CampaignAsk, type CampaignKind, type CampaignNamed } from './campaigns.ts'
import { peopleAsked, peopleSaid, tagAnswered, type PeopleAsk } from './people.ts'
import { textAsked, textSaid, type TextAsk } from './textMessage.ts'
import { isShort, plain, request } from './words.ts'
import { numbersSaid } from './goods.ts'

export type MarketingAsk = CampaignAsk | TextAsk | PeopleAsk
/** `sure`: it can only be this. Else it is when the account has one called that, and something else when it has not. */
export interface MarketingRead { ask: MarketingAsk; sure: boolean }

const JOBS = new Set<string>(['pause-campaign', 'resume-campaign', 'find-campaign', 'compare-campaigns', 'new-text', 'tag-contacts', 'export-contacts'])
export const isMarketing = (ask: { job: string }): ask is MarketingAsk => JOBS.has(ask.job)

export const marketingAsked = (text: string, now: Date): MarketingRead | null => textAsked(text) ?? peopleAsked(text) ?? campaignAsked(text, now)

export { campaignSaid, compareSaid, peopleSaid, textSaid }

// ── The answer to a question ─────────────────────────────────────────────────

const NTH: Record<string, number> = { first: 1, '1st': 1, top: 1, second: 2, '2nd': 2, third: 3, '3rd': 3, fourth: 4, '4th': 4, last: -1 }
const ALL_OF_THEM = /^(?:(?:all|both|every one|each)(?: of (?:them|these|those))?|everything|them all|the lot)$/i
/** No name, and no answer to "Which one?". */
const NO_NAME = /^(?:i don't know|not sure|no idea|whatever|any|wait|hold on|hmm+|help|thanks?|hello|hi|ok(?:ay)?|sure|maybe|yes|yeah|yep|no|nope)$/i
const ASKS = /\?\s*$|^(?:how|why|what|when|where|which|who|should|is|are|do|does|did|can|could)\b/i
/** A request of another kind, said where a name was asked for. */
const ASKS_ELSE = /^(?:please )?(?:create|make|build|add|draft|write|mark|refund|cancel|ship|find|show|open|take|go to|send|delete|remove|export|import|invite|pause|start|run|launch|compare|explain|give me|tell me|never ?mind|forget|nothing|none|hide|put|move|raise|lower|change|tag|stop|resume)\b/i

/** One of those that were listed: "the second one", or its name. */
function pickedName(t: string, of: readonly string[]): CampaignNamed | null {
  const nth = NTH[/^(?:the )?(\w+)(?: one)?$/i.exec(t)?.[1]?.toLowerCase() ?? '']
  if (nth && of.length) {
    const name = nth < 0 ? of[of.length - 1] : of[nth - 1]
    return name ? { by: 'name', name, exact: true } : null
  }
  const name = t.replace(/^(?:it's|its|i mean|i meant|the one (?:called|named|for|about)|with|to) /i, '').replace(/^(?:the|my|our) /i, '').replace(/ one$/i, '').replace(/[“”"]/g, '').trim()
  return name && !NO_NAME.test(name) ? { by: 'name', name, ...(of.includes(name) ? { exact: true as const } : {}) } : null
}

/**
 * The request `said`, with the answer to the one question it was waiting on. `of`: the names that were listed with the
 * question. Null when `answer` is no answer to it, and is read as a message of its own.
 */
export function marketingAnswered(said: string, slot: string, answer: string, now: Date, of: readonly string[] = []): MarketingAsk | null {
  const ask = marketingAsked(said, now)?.ask
  const t = request(answer)
  if (!ask || !t) return null
  if (slot === 'message' && ask.job === 'new-text') {
    if (ASKS.test(t) || ASKS_ELSE.test(t) && !/^(?:tell|give)\b/i.test(t)) return null
    const words = plain(answer).replace(/^["“]|["”]$/g, '')
    // "A special offer", "our winter sale" is what it is about; a sentence is what it says.
    const isTopic = /^(?:about |it's about )/i.test(t) || (isShort(t, 5) && !/\b(?:is|are|we|you|our doors|open|closed|come|get|shop|see|visit|don't)\b/i.test(t))
    return isTopic ? { ...ask, about: t.replace(/^(?:it's )?about /i, ''), message: null } : { ...ask, message: words, about: null }
  }
  // A request of its own wins: "actually, pause the win-back journey".
  const own = marketingAsked(answer, now)
  if (own?.sure && (own.ask.job !== 'tag-contacts' || slot !== 'tag')) {
    if (own.ask.job === ask.job || 'which' in own.ask) return own.ask
    return null
  }
  // "Send it to my VIPs", to "Who should get it?".
  const to = slot === 'audience' ? t.replace(/^(?:send (?:it|this|that) to|make it for|to|for|use|it's for) /i, '') : t
  if (ASKS.test(t) || (slot !== 'tag' && ASKS_ELSE.test(to))) return null
  if (slot === 'tag') {
    const tag = isShort(t, 6) && !NO_NAME.test(t) ? tagAnswered(answer) : null
    return tag && ask.job === 'tag-contacts' ? { ...ask, tag } : null
  }
  if (!isShort(t, 12)) return null
  if (slot === 'who') return ask.job === 'tag-contacts' || ask.job === 'export-contacts' ? (NO_NAME.test(t) ? null : { ...ask, who: { by: 'said', who: plain(answer).replace(/^(?:for |to |it's )/i, '').replace(/[.!?“”"]/g, '') } }) : null
  if (slot === 'audience') return ask.job === 'new-text' && !NO_NAME.test(t) ? { ...ask, audience: to } : null
  if (!('which' in ask)) return null
  if (ask.job === 'compare-campaigns') {
    const other = /^(?:the )?(?:last|latest|newest)(?: one)?$/i.test(t) ? { by: 'last' as const } : /^(?:the )?one before(?: (?:it|that))?$/i.test(t) ? { by: 'last' as const, back: 1 } : pickedName(t, of)
    return other && { ...ask, which: [...ask.which.slice(0, 1), other] }
  }
  if (ALL_OF_THEM.test(t) && of.length) return { ...ask, which: of.map((name): CampaignNamed => ({ by: 'name', name, exact: true })), all: undefined }
  const which = pickedName(t, of)
  return which && { ...ask, which: [which], all: undefined }
}

// ── A short message after a card ─────────────────────────────────────────────

const KIND: Array<[RegExp, CampaignKind]> = [[/\bjourney “/, 'journey'], [/\btext campaign “/, 'text'], [/\bcampaign “/, 'email']]
const THE_ONE = /^(?:Pause|Resume|How is) the (?:journey|email campaign|text campaign|campaign) “([^”]+)”/

/** "No, the birthday one", "actually the abandoned cart one instead", "and the birthday one?": the same, asked of another. Its name, or null. */
function anotherOne(t: string): string | null {
  const [, corrects, said] = /^((?:(?:no|nope|sorry|wait|actually|rather|i mean|i meant|not that one)\b[ ,]*)+)?(?:(?:and|what about|how about)\s+)?(?:the |my |our )(.+)$/i.exec(t) ?? []
  if (!said || !isShort(said, 6)) return null
  const name = said.replace(/ instead$/i, '').replace(/ one$/i, '')
  const isNamed = name !== said || / (?:journey|automation|series|flow|campaign)$/i.test(said) || !!corrects
  return isNamed && !NTH[name.toLowerCase()] && !/^(?:other|same|whole|next|one before)\b/i.test(name) ? name : null
}

/** "Pause it", "how is it doing?", "compare it with the last one": of the journey or campaign that `about` names. */
function ofTheOne(text: string, about: string, now: Date): string | null {
  const name = THE_ONE.exec(about)?.[1]
  const kind = KIND.find(([pattern]) => pattern.test(about))?.[1]
  if (!name || !kind) return null
  const t = request(text)
  if (/^(?:how(?:'s| is| did) (?:it|that|this)(?: (?:do|doing|perform|performing|going|go))?|is (?:it|that) (?:still )?(?:running|active|on|paused|scheduled))$/i.test(t)) return campaignSaid('find-campaign', kind, name)
  // "Send it", "launch this journey": it is opened, and sent on its own page.
  if (/^(?:send|launch|publish|schedule|start|run|resend)(?: out)? (?:it|this|that)(?: (?:journey|campaign|one))?(?: out)?(?: (?:right )?(?:now|today|again))*$/i.test(t)) return `Send the ${campaignSaid('resume-campaign', kind, name).replace(/^Resume the /, '')}`
  const other = /^compare (?:it|this|that)(?: one)? (?:with|to|and|against) (.+)$/i.exec(t)?.[1]
  if (other) return `Compare the ${kind === 'journey' ? 'journey' : kind === 'text' ? 'text campaign' : 'campaign'} “${name}” with ${other}`
  const another = anotherOne(t)
  if (another) {
    const noun = kind === 'journey' ? 'journey' : kind === 'text' ? 'text campaign' : 'email campaign'
    const named = / (?:journey|automation|series|flow|campaign|email|newsletter)$/i.test(another) ? another : `${another} ${noun}`
    return /^How is/.test(about) ? `How is the ${named} doing?` : `${about.split(' ')[0]} the ${named}`
  }
  const read = campaignAsked(text, now)?.ask
  if (!read || read.job === 'compare-campaigns' || read.which[0]?.by !== 'shown' || read.which.length > 1) return null
  // "Pause this campaign", said of a journey: another thing is meant.
  if (read.kind && read.kind !== kind && !(read.kind === 'campaign' && kind !== 'journey')) return null
  return `${campaignSaid(read.job, kind, name)}${read.later ? ` ${read.later}` : ''}${read.unclear ? ` ${read.unclear}` : ''}`
}

/** "Pause the second one", after two were set side by side. */
function ofTheTwo(text: string, about: string, now: Date): string | null {
  const [, noun, ...names] = /^Compare the (campaigns|journeys|text campaigns) “([^”]+)” and “([^”]+)”/.exec(about) ?? []
  const read = noun ? campaignAsked(text, now)?.ask : undefined
  if (!read || read.job === 'compare-campaigns' || read.which.length !== 1 || read.which[0]!.by !== 'name') return null
  const nth = NTH[read.which[0]!.name.toLowerCase()]
  const name = nth && names[nth < 0 ? 1 : nth - 1]
  return name ? campaignSaid(read.job, noun === 'journeys' ? 'journey' : noun === 'campaigns' ? 'email' : 'text', name) : null
}

/** "Say “Doors open at 9”", "for everyone instead", "with 20% off", "for Friday at 9am": the text message on the card, changed. */
function ofTheText(text: string, about: string): string | null {
  const before = /^Draft a text message/.test(about) ? textAsked(about)?.ask : undefined
  if (!before) return null
  const t = request(text)
  if (!isShort(t, 40) || ASKS.test(t)) return null
  if (/^(?:change|edit|rewrite|redo) (?:the )?(?:words|wording|text|message|copy)(?: of (?:the|it|that)(?: text| message)?)?$|^(?:say|write) something else$/i.test(t)) return textSaid({ ...before, message: null, about: null, other: true })
  // "Send it": it is drafted, and sent on its own page.
  if (/^(?:send|schedule|publish) (?:it|that|this|them|the (?:text|message|campaign))(?: out)?(?: to them)?$/i.test(t)) return textSaid(before).replace(/^Draft/, 'Send')
  const says = /^(?:(?:no|rather|actually|just)[ ,]+)*(?:(?:change|set) (?:it|the (?:text|message|words)) to(?: (?:say|read))?|(?:make it|it should|let it|have it) (?:say|read)|(?:it should )?say(?: that)?|write|use (?:the words|this text)?)\s*:?\s*(.+?)(?: instead)?$/i.exec(plain(text).replace(/\s+$/, ''))?.[1]
  if (says) return textSaid({ ...before, message: says.replace(/^["“]|["”]$/g, ''), about: null })
  if (/^["“].+["”]$/.test(t)) return textSaid({ ...before, message: t.slice(1, -1), about: null })
  // "Add the code SAVE20", "mention that it ends on Sunday".
  const more = before.about ? /^(?:and )?(?:also )?(?:add|include|mention|put in|with)(?: that)? (.+?)(?: (?:to it|in it|too|as well))*$/i.exec(t)?.[1] : undefined
  if (more) return textSaid({ ...before, about: `${before.about}, ${more.replace(/^(?:it's|it is) /i, '')}` })
  const matter = /^(?:make it )?(?:about|with|announcing) (.+?)(?: instead)?$/i.exec(t)?.[1]
  if (matter) return textSaid({ ...before, message: null, about: matter })
  const when = /^(?:schedule it |set it |send it |plan it )?(?:for|on) ((?:next |this )?(?:\w+day|tomorrow|tonight|\w+ \d{1,2}(?:st|nd|rd|th)?)(?:,? (?:at )?\d{1,2}(?::\d{2})? ?(?:am|pm)?)?)(?: instead)?$/i.exec(t)?.[1]
  if (when) return textSaid({ ...before, at: when })
  const to = /^(?:(?:no|rather|actually)[ ,]+)*(?:send it to|make it for|change (?:it|the audience|that) to|to|for)\s+(.+?)(?: instead)?$/i.exec(t)?.[1]
  return to ? textSaid({ ...before, audience: to.replace(/^(?:the|my|our) /i, '') }) : null
}

/** "Make it Winter 2026", "call it Gold": the tag on the card. */
function ofTheTag(text: string, about: string): string | null {
  const before = /^Tag “/.test(about) ? peopleAsked(about)?.ask : undefined
  if (before?.job !== 'tag-contacts' || before.who?.by !== 'said') return null
  const said = /^(?:(?:no|rather|actually)[ ,]+)*(?:make it|call it|name it|use|change (?:it|the tag) to|as|with)\s+(.+?)(?: instead)?$/i.exec(plain(text).replace(/[.!]+$/, ''))?.[1]
  const tag = said && isShort(said, 5) ? tagAnswered(said) : null
  return tag ? peopleSaid({ ...before, tag }, before.who.who) : null
}

/** "Only the ones who spent over $100", "except the VIPs": fewer of the people on the card. Whether they can be told apart is the app's to say. */
function ofThePeople(text: string, about: string): string | null {
  const before = /^(?:Tag|Untag|Export|Remove the tag) “/.test(about) ? peopleAsked(about)?.ask : undefined
  if (before?.who?.by !== 'said') return null
  const fewer = /^(?:(?:no|but|and|actually)[ ,]+)*(?:(?:only|just) (?:(?:the )?(?:ones|those|people|customers|contacts) )?((?:who|that|with|in|from|whose)\b .+)|((?:except|without|excluding|but not|not) .+))$/i.exec(request(text))
  const words = fewer?.[1] ?? fewer?.[2]
  return words && isShort(words, 14) ? peopleSaid(before, `${before.who.who} ${words}`) : null
}

/** A short message after one of these cards, as a request that stands on its own. Null when it is about something else. */
export const marketingFollowOn = (text: string, about: string, now: Date): string | null => ofThePeople(text, about) ?? ofTheOne(text, about, now) ?? ofTheTwo(text, about, now) ?? ofTheText(text, about) ?? ofTheTag(text, about)
/** What an answer of these jobs is about, as a request. */
export const isMarketingAbout = (about: string): boolean => THE_ONE.test(about) || /^(?:Draft a text message|Tag “|Remove the tag “|Export “|Compare the (?:campaigns|journeys|text campaigns) “)/.test(about)

// ── What the advisor wrote ───────────────────────────────────────────────────

const words = (text: string): string[] => plain(text).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 2)
/** Whether at least one word of a name is in what was said: "Welcome Series" for "la serie welcome", never for "the summer one". */
const isNamed = (name: string, said: string): boolean => { const own = new Set(words(said)); return words(name).some((word) => own.has(word) || [...own].some((other) => other.length > 4 && (word.startsWith(other.slice(0, 5)) || other.startsWith(word.slice(0, 5))) && word.length > 4)) }

const PROMISES = /\b(?:free|gifts?|discounts?|sale|half price|cheapest|lowest|best prices?|guarantee\w*|last chance|limited|final|today|tonight|tomorrow|weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day|ends?|expires?|only \d+|\d+ (?:hours?|days?)|vouchers?|coupons?|codes?)\b/gi

/**
 * A request the advisor wrote out, without a name, a tag or a discount nobody mentioned: it takes the first campaign it
 * was told of for one it does not know. What is left out is asked for.
 */
export function withoutUnsaidWords(ask: MarketingAsk, text: string, said: string, talk: string): string {
  if (ask.job === 'new-text') {
    const claims = `${ask.about ?? ''} ${ask.message ?? ''}`
    const numbers = numbersSaid(said)
    const invented = [...claims.matchAll(/\d+(?:[.,]\d+)?(?=\s?(?:%|percent|off))|(?<=[$€£]\s?)\d+(?:[.,]\d+)?/gi)].some(([number]) => !numbers.has(Number(number.replace(',', '.'))))
      // Words of its own for a text are welcome, a promise in them is not.
      || (!!ask.message && [...ask.message.matchAll(PROMISES)].some(([promise]) => !said.toLowerCase().includes(promise.toLowerCase())))
    return invented ? textSaid({ ...ask, message: null, about: null, ...(ask.message ? { other: true as const } : {}) }) : text
  }
  if (ask.job === 'tag-contacts') {
    const tag = ask.tag && !isNamed(ask.tag, said) && !words(said).includes(ask.tag.toLowerCase()) ? null : ask.tag
    return tag === ask.tag ? text : peopleSaid({ ...ask, tag }, ask.who?.by === 'said' ? ask.who.who : 'these contacts')
  }
  if (ask.job === 'export-contacts' || ask.job === 'compare-campaigns') return text
  const strange = ask.which.some((named) => named.by === 'name' && !isNamed(named.name, talk))
  return strange ? campaignSaid(ask.job === 'find-campaign' ? 'pause-campaign' : ask.job, ask.kind, null) : text
}
