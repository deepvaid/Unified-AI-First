// Journeys, campaigns, text messages and contacts, together: what a request asks for, the answer to a question about it, and
// what a short message means after a card. One file each reads its own words (campaigns.ts, textMessage.ts, people.ts); each
// also writes its request out in full (…Said), in words it reads the same way again. Pure — see tests/davinci/marketing.test.ts.

import { campaignAsked, campaignSaid, compareSaid, type CampaignAsk, type CampaignKind, type CampaignNamed } from './campaigns.ts'
import { peopleAsked, peopleSaid, tagAnswered, twoTags, type PeopleAsk } from './people.ts'
import { textAsked, textSaid, type TextAsk } from './textMessage.ts'
import { isShort, masked, plain, request } from './words.ts'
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
export const ALL_OF_THEM = /^(?:(?:all|both|every one|each)(?: of (?:them|these|those))?|everything|them all|the lot)$/i
/** No name, and no answer to "Which one?": "I don't know", "none of those", "I'll do it later". */
const NO_NAME = /^(?:i (?:don't|do not) know|not sure|no idea|none|neither|nothing|nobody|nope?|not (?:now|yet|any)|(?:maybe )?later|i'll|i will|let me|skip|leave it|never ?mind|forget|whatever|any|wait|hold on|hmm+|thanks?|help|hello|hi|ok(?:ay)?|sure|maybe|yes|yeah|yep)\b/i
const ASKS = /\?\s*$|^(?:how|why|what|when|where|which|who|should|is|are|do|does|did|can|could)\b/i
/** A request of another kind, said where a name was asked for. */
const ASKS_ELSE = /^(?:please )?(?:create|make|build|add|draft|write|mark|refund|cancel|ship|find|show|open|take|go to|send|delete|remove|export|import|invite|pause|start|run|launch|compare|explain|give me|tell me|never ?mind|forget|nothing|none|hide|put|move|raise|lower|change|tag|stop|resume)\b/i

/** One of those that were listed: "the second one", or its name. */
function pickedName(t: string, of: readonly string[]): CampaignNamed | null {
  const listed = oneOf(t, of)
  if (listed) return { by: 'name', name: listed, exact: true }
  if (of.length && NTH[/^(?:the )?(\w+)(?: one)?$/i.exec(t)?.[1]?.toLowerCase() ?? '']) return null
  const name = t.replace(/^(?:it's|its|i mean|i meant|the one (?:called|named|for|about)|with|to) /i, '').replace(/^(?:the|my|our) /i, '').replace(/ one$/i, '').replace(/[“”"]/g, '').trim()
  return name && !NO_NAME.test(name) ? { by: 'name', name, ...(of.includes(name) ? { exact: true as const } : {}) } : null
}

/** One of those that were listed, by its place or by a word of it: "the second one", "the hotmail one", "the one at aol". */
export function oneOf(t: string, of: readonly string[]): string | null {
  const flat = (text: string) => text.toLowerCase().replace(/[-–—_/]+/g, ' ').replace(/\s+/g, ' ').trim()
  const nth = NTH[/^(?:the )?(\w+)(?: one)?$/i.exec(t)?.[1]?.toLowerCase() ?? '']
  if (nth && of.length) return (nth < 0 ? of[of.length - 1] : of[nth - 1]) ?? null
  const word = t.toLowerCase().replace(/^(?:it's |its |i mean |i meant )?(?:the )?(?:one )?(?:(?:at|with|from|called|named|on|in) )?(?:the )?/i, '').replace(/ (?:one|address|e-?mail)$/i, '').trim()
  const fitting = word.length > 1 ? of.filter((name) => flat(name).includes(flat(word))) : []
  return fitting.length === 1 ? fitting[0]! : of.find((name) => flat(name) === flat(word)) ?? null
}

/** Words that greet or invite: a sentence for customers, and no subject of one. */
const SENTENCE = /^(?:happy|merry|welcome|thank|thanks|hello|hi|hey|good|congrat\w*|sorry|enjoy|see|come|get|grab|save|shop|visit|take|join|meet|try|don't|do|did|need|want|we|you|our doors|it|the wait|last chance|hurry)\b|\b(?:is|are|we|you|open|closed)\b/i
/** A question about the shop, or a job on an order: no words for a text. */
const ELSEWHERE = /^(?:how|why|what|when|where|which|who)\b.*\b(?:my|our|we|you|revenue|sales|orders?|campaigns?|journeys?|customers?|contacts?|stock)\b|\b(?:refund|cancel|ship|mark|find)\b.*(?:\border\b|#?\d{5,})/i

/** Who it goes to, and what else was said with it: "my VIPs about the winter sale". */
function withAudience(ask: TextAsk, to: string): TextAsk {
  const more = textAsked(`Draft a text for ${to}`)?.ask
  if (!more?.audience) return { ...ask, audience: to }
  return { ...ask, audience: more.audience, ...(more.at ? { at: more.at } : {}), ...(more.message ? { message: more.message, about: null } : more.about && !ask.message ? { about: more.about } : {}) }
}

/**
 * The request `said`, with the answer to the one question it was waiting on. `of`: the names that were listed with the
 * question. Null when `answer` is no answer to it, and is read as a message of its own.
 */
export function marketingAnswered(said: string, slot: string, answer: string, now: Date, of: readonly string[] = []): MarketingAsk | null {
  const ask = marketingAsked(said, now)?.ask
  const t = request(answer)
  if (!ask || !t) return null
  const own = marketingAsked(answer, now)
  if (slot === 'message' && ask.job === 'new-text') {
    if (NO_NAME.test(t) && !SENTENCE.test(t) || ELSEWHERE.test(t) || (own?.sure && own.ask.job !== 'new-text')) return null
    const words = plain(answer).replace(/^["“]|["”]$/g, '').replace(/^(?:(?:just )?(?:tell|let) (?:them|people|everyone|everybody|my \w+) (?:know )?(?:that )?|(?:it should )?say(?:s|ing)?(?: that)?:? )/i, '')
    // "A special offer", "our winter sale" is what it is about; a sentence is what it says.
    const isTopic = /^(?:about |it's about )/i.test(t) || (isShort(t, 5) && !SENTENCE.test(t) && words === plain(answer).replace(/^["“]|["”]$/g, ''))
    return isTopic ? { ...ask, about: t.replace(/^(?:it's )?about /i, ''), message: null } : { ...ask, message: words, about: null }
  }
  // A request of its own wins: "actually, pause the win-back journey", "tag Olivia Murphy as VIP" where a tag was asked for.
  if (own?.sure) {
    if (own.ask.job === 'tag-contacts' && ask.job === 'tag-contacts' && own.ask.who?.by !== 'said') return own.ask.tag ? { ...ask, tag: own.ask.tag } : null
    if (own.ask.job === ask.job || 'which' in own.ask || 'who' in own.ask) return own.ask
    return null
  }
  if (slot === 'tag' && ask.job === 'tag-contacts') {
    if (NO_NAME.test(t) || ASKS.test(t)) return null
    const tag = oneOf(t, of) ?? (isShort(t, 6) ? tagAnswered(answer) : null)
    return tag ? { ...ask, tag } : null
  }
  const to = slot === 'audience' || slot === 'who' ? t.replace(/^(?:send (?:it|this|that) to|make it for|to|for|use|it's for) /i, '') : t
  if (ASKS.test(t) || ASKS_ELSE.test(to) || NO_NAME.test(t) || !isShort(t, 16)) return null
  if (slot === 'who' && (ask.job === 'tag-contacts' || ask.job === 'export-contacts')) {
    const listed = ALL_OF_THEM.test(t) && of.length ? of.join(', ') : oneOf(t, of)
    if (listed) return { ...ask, who: { by: 'said', who: listed } }
    const who = peopleAsked(`Export ${plain(answer).replace(/^(?:for |to |it's )/i, '').replace(/[.!?]+$/, '')}`)?.ask
    return who && 'who' in who && who.who ? { ...ask, who: who.who } : { ...ask, who: { by: 'said', who: plain(answer).replace(/^(?:for |to |it's )/i, '').replace(/[.!?]+$|[“”"]/g, '') } }
  }
  if (slot === 'audience') return ask.job === 'new-text' ? withAudience(ask, oneOf(to, of) ?? to) : null
  if (!('which' in ask)) return null
  if (ask.job === 'compare-campaigns') {
    const other = /^(?:the )?(?:last|latest|newest)(?: one)?$/i.test(t) ? { by: 'last' as const } : /^(?:the )?one before(?: (?:it|that))?$/i.test(t) ? { by: 'before' as const } : pickedName(t, of)
    return other && { ...ask, which: [...ask.which.slice(0, 1), other] }
  }
  // "Pause everything" asks which of the two: "the journeys", "both".
  if (ask.all && !ask.kind) {
    if (/\bjourneys?\b/i.test(t)) return { ...ask, kind: 'journey' }
    if (/\bcampaigns?\b/i.test(t)) return { ...ask, kind: 'campaign' }
    return ALL_OF_THEM.test(t) ? { ...ask, whole: true } : null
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
  const other = /^compare (?:(?:it|this|that)(?: one)? (?:with|to|and|against)|(?:with|to|against)) (.+)$/i.exec(t)?.[1]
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

/** "Pause the second one", "pause both", after two were set side by side. */
function ofTheTwo(text: string, about: string, now: Date): string | null {
  const [, noun, ...names] = /^Compare the (campaigns|journeys|text campaigns) “([^”]+)” and “([^”]+)”/.exec(about) ?? []
  const read = noun ? campaignAsked(text, now)?.ask : undefined
  if (!read || read.job === 'compare-campaigns' || read.which.length !== 1) return null
  const [which] = read.which
  if (which!.by === 'shown' && which!.several) return `${read.job === 'pause-campaign' ? 'Pause' : 'Resume'} the ${noun} ${names.map((name) => `“${name}”`).join(' and ')}`
  if (which!.by !== 'name') return null
  const nth = NTH[which!.name.toLowerCase()]
  const name = nth && names[nth < 0 ? 1 : nth - 1]
  return name ? campaignSaid(read.job, noun === 'journeys' ? 'journey' : noun === 'campaigns' ? 'email' : 'text', name) : null
}

/** "The same for my lapsed customers", "now do my VIPs too": for other people. */
const SAME_FOR = /^(?:(?:now|and|then|ok(?:ay)?|also)[ ,]+)*(?:do )?(?:the |it )?same (?:text |thing |message |tag )?(?:for|to|with) (.+?)(?: (?:too|as well|please))?$/i
/** How to write it, and not what: "shorter", "in Spanish", "with emojis", "a better one". That is the advisor's to do. */
export const HOW_TO_SAY = /^(?:(?:please|can you|could you) )?(?:make it |write |say |change it (?:to |into )?|turn it into |put it |translate |use |with |rewrite )?(?:it |this |that |the (?:text|message) )?(?:(?:a |an |some |something |sound |be )?(?:bit |little |much |lot )?(?:more |less |better|nicer|shorter|longer|funnier|friendlier|warmer|simpler|softer|punchier|catchier|different(?:ly)?|formal|casual|another)|in (?:[a-z]+ )?(?:english|spanish|french|german|italian|portuguese|dutch|swedish|hindi|chinese|japanese|all caps|capitals|lower ?case)|(?:some )?emojis?|(?:their|the|a) (?:first |last )?names?|an? (?:e-?mail|newsletter|journey|coupon|campaign))\b/i

/** "Say “Doors open at 9”", "for everyone instead", "with 20% off", "for Friday at 9am": the text message on the card, changed. */
function ofTheText(text: string, about: string): string | null {
  const before = /^(?:Draft|Send) a text message/.test(about) ? textAsked(about.replace(/^Send/, 'Draft'))?.ask : undefined
  if (!before) return null
  const t = request(text)
  if (!isShort(t, 40) || HOW_TO_SAY.test(t)) return null
  if (/^(?:change|edit|rewrite|redo) (?:the )?(?:words|wording|text|message|copy)(?: of (?:the|it|that)(?: text| message)?)?$|^(?:say|write) something else$/i.test(t)) return textSaid({ ...before, message: null, about: null, other: true })
  // "Send it": it is drafted, and sent on its own page.
  if (/^(?:send|schedule|publish) (?:it|that|this|them|the (?:text|message|campaign))(?: out)?(?: to them)?$/i.test(t)) return textSaid(before).replace(/^Draft/, 'Send')
  // To its very end, with what stands there: "say we are closed today!".
  const whole = request(text, true)
  const says = /^(?:(?:no|rather|actually|just)[ ,]+)*(?:(?:change|set) (?:it|the (?:text|message|words)) to(?: (?:say|read))?|(?:make it|it should|let it|have it) (?:say|read)|(?:it should )?say(?: that)?|write|use (?:the words|this text)?)\s*:?\s*(.+?)(?: instead)?$/i.exec(whole)?.[1]
  if (says) return textSaid({ ...before, message: `${says.replace(/^["“]|["”]$/g, '')}${/([!?]+)["”]?\s*$/.exec(text)?.[1] ?? ''}`, about: null })
  if (/^["“].+["”]$/.test(t)) return textSaid({ ...before, message: t.slice(1, -1), about: null })
  if (ASKS.test(t)) return null
  // "Add the code SAVE20", "mention that it ends on Sunday".
  const more = before.about ? /^(?:and )?(?:also )?(?:add|include|mention|put in|with)(?: that)? (.+?)(?: (?:to it|in it|too|as well))*$/i.exec(t)?.[1] : undefined
  if (more) return textSaid({ ...before, about: `${before.about}, ${more.replace(/^(?:it's|it is) /i, '')}` })
  const matter = /^(?:make it )?(?:about|with|announcing) (.+?)(?: instead)?$/i.exec(t)?.[1]
  if (matter) return textSaid({ ...before, message: null, about: matter })
  const when = /^(?:schedule it |set it |send it |plan it )?(?:for|on) ((?:next |this )?(?:\w+day|tomorrow|tonight|\w+ \d{1,2}(?:st|nd|rd|th)?)(?:,? (?:at )?\d{1,2}(?::\d{2})? ?(?:am|pm)?)?)(?: instead)?$/i.exec(t)?.[1]
  if (when) return textSaid({ ...before, at: when })
  const same = SAME_FOR.exec(t)?.[1]
  const to = same ?? /^(?:(?:no|rather|actually|and)[ ,]+)*(?:send it to|make it for|change (?:it|the audience|that) to|to|for)\s+(.+?)(?: instead)?$/i.exec(t)?.[1]
  if (!to) return null
  // "To my repeat buyers too": both of them, and not only the second.
  const [, also] = / (?:too|as well|also)$/i.test(to) && !same ? [null, to.replace(/ (?:too|as well|also)$/i, '')] : []
  return textSaid({ ...before, audience: also && before.audience ? `${before.audience} and ${also}` : to.replace(/^(?:the|my|our) /i, '') })
}

/** People, and no name of a tag: "my repeat buyers". */
const A_GROUP = /^(?:my|our|the|all|every)\b.*\b(?:customers?|contacts?|subscribers?|buyers?|shoppers?|people|vips?|members?|leads?|sign-?ups?|clients?|list|segment)$/i
/** "Make it Winter 2026", "call it Gold": the tag on the card. */
function ofTheTag(text: string, about: string): string | null {
  const before = /^Tag “/.test(about) ? peopleAsked(about)?.ask : undefined
  if (before?.job !== 'tag-contacts' || before.who?.by !== 'said') return null
  const said = /^(?:(?:no|rather|actually)[ ,]+)*(?:make it|call it|name it|use|change (?:it|the tag) to|as|with)\s+(.+?)(?: instead)?$/i.exec(plain(text).replace(/[.!]+$/, ''))?.[1]
  const tag = said && isShort(said, 5) && !A_GROUP.test(said) ? tagAnswered(said) : null
  return tag ? peopleSaid({ ...before, tag }, before.who.who) : null
}

/** "Only the ones who spent over $100", "except the VIPs", "the same for my repeat buyers": other people than those on the card. */
function ofThePeople(text: string, about: string): string | null {
  const before = /^(?:Tag|Untag|Export|Remove the tag) “/.test(about) ? peopleAsked(about)?.ask : undefined
  if (before?.who?.by !== 'said') return null
  const t = request(text)
  const other = SAME_FOR.exec(t)?.[1] ?? /^(?:(?:no|rather|actually)[ ,]+)*(?:make it |do |use |for |to )?((?:my|our|the|all|every)\b.+) instead$/i.exec(plain(text).replace(/[.!]+$/, ''))?.[1]
  if (other && A_GROUP.test(other)) return peopleSaid(before, other)
  const fewer = /^(?:(?:no|but|and|actually)[ ,]+)*(?:(?:only|just) (?:(?:the )?(?:ones|those|people|customers|contacts) )?((?:who|that|with|in|from|whose)\b .+)|((?:except|without|excluding|but not|not) .+))$/i.exec(t)
  const words = fewer?.[1] ?? fewer?.[2]
  return words && isShort(words, 14) ? peopleSaid(before, `${before.who.who} ${words}`) : null
}

/** A short message after one of these cards, as a request that stands on its own. Null when it is about something else. */
export const marketingFollowOn = (text: string, about: string, now: Date): string | null => ofThePeople(text, about) ?? ofTheOne(text, about, now) ?? ofTheTwo(text, about, now) ?? ofTheText(text, about) ?? ofTheTag(text, about)
/** What an answer of these jobs is about, as a request. */
export const isMarketingAbout = (about: string): boolean => THE_ONE.test(about) || /^(?:(?:Draft|Send) a text message|Tag “|Remove the tag “|Export “|Compare the (?:campaigns|journeys|text campaigns) “)/.test(about)

// ── Two requests in one sentence ─────────────────────────────────────────────

const STARTS = /^(?:tag|untag|label|pause|stop|resume|export|download|compare|create|make|build|show|open|refund|cancel|mark|remove|draft|write|text (?:my|our|all|them|every)|send|take|move|put|hide|how|what|where|which)\b/i
/**
 * One request, whatever "and" is in it — two names, two groups, a message with an "and" — or two, when what follows is a
 * request of its own. Null when the sentence is none of these jobs. `isRequest`: whether words can stand alone as one.
 */
export function marketingParts(text: string, now: Date, isRequest: (text: string) => boolean): { first: string; next: string | null } | null {
  if (!marketingAsked(text, now)?.sure) return null
  const tags = twoTags(text)
  if (tags) return tags
  const { t, back } = masked(plain(text))
  for (const at of t.matchAll(/(?:\s*[,;]\s*(?:(?:and|then|also)\s+)*|\s+(?:and|then|plus)\s+)(?:(?:then|also|please|can you|could you)\s+)*/gi)) {
    const [first, next] = [back(t.slice(0, at.index).trim()), back(t.slice(at.index + at[0].length).trim()).replace(/[.!]+$/, '')]
    if (first && STARTS.test(next) && next.split(/\s+/).length > 1 && isRequest(next) && marketingAsked(first, now)?.sure) return { first, next: next[0]!.toUpperCase() + next.slice(1) }
  }
  return { first: text, next: null }
}

// ── What the advisor wrote ───────────────────────────────────────────────────

const words = (text: string): string[] => plain(text).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 2)
/** Whether at least one word of a name is in what was said: "Welcome Series" for "la serie welcome", never for "the summer one". */
const isNamed = (name: string, said: string): boolean => { const own = new Set(words(said)); return words(name).some((word) => own.has(word) || [...own].some((other) => other.length > 4 && (word.startsWith(other.slice(0, 5)) || other.startsWith(word.slice(0, 5))) && word.length > 4)) }

const PROMISES = /\b(?:free|gifts?|discounts?|sale|half price|cheapest|lowest|best prices?|guarantee\w*|last chance|limited|final|today|tonight|tomorrow|weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day|ends?|expires?|only \d+|\d+ (?:hours?|days?)|vouchers?|coupons?|codes?)\b/gi

/** The same promises in the languages a text is often asked for in, and the English words that allow them: who asks for Spanish may not read it. */
const PROMISES_ABROAD: Array<[RegExp, RegExp]> = [
  [/(?<!\p{L})(?:gratis|grátis|gratuit\p{L}*|kostenlos\p{L}*|umsonst)(?!\p{L})/iu, /\bfree\b/i],
  [/(?<!\p{L})(?:regalos?|geschenk\p{L}*|cadeaux?|regal[io])(?!\p{L})/iu, /\bgifts?\b|\bpresents?\b/i],
  [/(?<!\p{L})(?:descuentos?|rebajas?|rabatt\p{L}*|remises?|réductions?|sconti?|sconto|ofertas?|venta|angebot\p{L}*|soldes?|saldi|promoção)(?!\p{L})/iu, /\bsales?\b|\bdiscounts?\b|\boffers?\b|\bdeals?\b|\boff\b/i],
  [/(?<!\p{L})(?:hoy|heute|aujourd['’]hui|oggi|hoje|esta noche)(?!\p{L})/iu, /\btoday\b|\btonight\b/i],
  [/(?<!\p{L})(?:mañana|morgen|demain|domani|amanhã)(?!\p{L})/iu, /\btomorrow\b/i],
  [/(?<!\p{L})(?:últim[oa]s?|letzte\p{L}*|dernière?s?|ultim[oai]|termina\p{L}*|acaba\p{L}*|endet)(?!\p{L})/iu, /\blast\b|\bfinal\b|\bends?\b|\bending\b/i],
]

/** Whether words for a customer promise something that nobody said. */
export const promisesUnsaid = (message: string, said: string): boolean =>
  [...message.matchAll(PROMISES)].some(([promise]) => !said.toLowerCase().includes(promise.toLowerCase())) || PROMISES_ABROAD.some(([promise, english]) => promise.test(message) && !promise.test(said) && !english.test(said))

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
      || (!!ask.message && promisesUnsaid(ask.message, said))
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
