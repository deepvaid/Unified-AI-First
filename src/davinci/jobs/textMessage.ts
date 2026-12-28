// "Draft a text message for my VIPs about the winter sale": who gets it, what it says, or what it is about, and the words a
// draft starts with. It is saved as a draft and sent by nobody but the merchant, on its own page. Pure — see
// tests/davinci/marketing.test.ts.

import { readCampaignDetails, readCampaignRequest } from '../campaignBrief.ts'
import { masked, plain, request } from './words.ts'

export interface TextAsk {
  job: 'new-text'
  /** Who gets it, as it was said: looked up in the account. */
  audience: string | null
  /** The words of the message, when they were given. */
  message: string | null
  /** What it is about, when only that was. */
  about: string | null
  /** When it should go out, as written: set as the draft's date, and never sent by itself. */
  at?: string
  /** "Send", "text my VIPs": it is drafted all the same. */
  sends?: true
  /** "Change the words": what it should say is asked. */
  other?: true
  unclear?: string
}
export interface TextRead { ask: TextAsk; sure: boolean }

const PEOPLE = /\b(?:customers?|contacts?|subscribers?|buyers?|shoppers?|people|everyone|everybody|anyone|vips?|members?|leads?|sign-?ups?|segments?|audiences?|lists?|them|these|those|who|circle|clients?|fans|followers|opted)\b/i
const MAKES = '(?:draft|write|create|make|compose|prepare|set ?up|build|start|generate|do|new|send(?: out)?|schedule|plan|launch|run|(?:i|we) (?:need|want))'
const SMS = '(?:sms(?:es)?|text[- ]messages?)(?: (?:messages?|campaigns?|blasts?|drafts?))?|texts? (?:campaigns?|blasts?|drafts?)'
const NOUN_FORM = new RegExp(`^(${MAKES})\\s+(?:(?:me|us|out)\\s+)?(?:(?:an?|the|another|some|one|my|our)\\s+)?((?:(?!to\\b|for\\b|that\\b|saying\\b|about\\b)\\S+\\s+){0,4}?)(${SMS}|texts?)(?![\\w-])\\s*(.*)$`, 'i')
const VERB_FORM = /^(?:text|sms)\s+(?!me\b|us\b|him\b|her\b|back\b|size\b|editor\b|messages?\b|campaigns?\b)(.+)$/i
/** "The customer", "this buyer": one person, whom a campaign never goes to. */
export const ONE_PERSON = /^(?:(?:the|this|that|my|our|a|one|her|his) )?(?:customer|contact|subscriber|buyer|shopper|client|person|member|guest|lead)(?: (?:who|that|of|from|with|on)\b.*)?$/i
/** Of a message, and nothing of what it is about. */
const KIND = /^(?:(?:new|quick|short|little|friendly|nice|simple|marketing|promotional|promo|single)\s+)+$/i
/** A text that is read on a page, not on a phone. */
const COPY = /\b(?:for|on|in|of|under|above|to go on)\s+(?:the\s+|my\s+|our\s+|a\s+)?(?:[\w-]+\s+){0,3}(?:page|website|site|homepage|banner|button|footer|header|blog|poster|flyer|label|image|photo|form|checkout|popup|pop-up|widget|app|template|policy|post)\b/i
const COPY_KIND = /\b(?:product|alt|seo|meta|legal|button|body|placeholder|help|error|intro|marketing copy|ad|website|landing)\b/i

const SAYS = /(?:^|\s)(?:(?:that|which) (?:says?|reads)|saying(?: that)?|reading|to (?:say|tell (?:them|people|everyone))(?: that)?|telling (?:them|people|everyone)(?: that)?|with the (?:text|message|words))\s*:?\s+(.+)$|\s*:\s*(.+)$/i
const ABOUT = 'about|announcing|promoting|advertising|regarding|mentioning|with|offering|for'
const CUE = `(?=\\s*,?\\s+(?:to|${ABOUT}|on)\\b|\\s*$)`
const DURING = /\b(?:this (?:weekend|week|month|(?:mon|tues|wednes|thurs|fri|satur|sun)day)|today(?: only)?|tonight(?: only)?|tomorrow(?: only)?|(?:until|till|through) (?:the end of )?[\w']+(?: \d{1,2}(?:st|nd|rd|th)?)?|for (?:the next )?(?:\d+|two|three|24|48) (?:hours|days))\b/i

const OTHER_WORDS = / with other words$/

/** A day it goes out on, and not one it tells of: "for Friday at 9am", but not "our Friday sale". */
function sendTimeIn(text: string): string | null {
  const said = readCampaignDetails(text).sendTime
  if (!said) return null
  const at = text.toLowerCase().indexOf(said.toLowerCase())
  const before = text.slice(0, at)
  const after = text.slice(at + said.length)
  const isWhen = /(?:^|\s)(?:on|for|at|by)\s+$/i.test(before) || /^(?:tomorrow|tonight|today)/i.test(said)
  return isWhen && new RegExp(`^(?:\\s*,?\\s+(?:to|about|announcing|promoting|with|saying|that|for)\\b.*|\\s*)$`, 'i').test(after) ? said : null
}

export function textAsked(text: string): TextRead | null {
  if (/^(?:how|what|why|when|should|can i|could i|do i|don't|do not|never)\b/i.test(plain(text))) return null
  const other = OTHER_WORDS.test(text)
  const { t, back } = masked(request(text.replace(OTHER_WORDS, '')))
  const verb = VERB_FORM.exec(t)?.[1]
  const noun = verb ? null : NOUN_FORM.exec(t)
  if (!verb && !noun) return null
  if (verb && !PEOPLE.test(verb) && !/^NAME/.test(verb)) return null
  const isSms = !!verb || /sms|message|campaign|blast/i.test(noun![3]!)
  const beside = noun?.[2]?.trim() ?? ''
  let rest = verb ? `to ${verb}` : noun![4]!
  // "Make a coupon I can text to customers" makes a coupon.
  if (/\b(?:i|we|you|they|he|she|it|can|could|will|would)\b/i.test(beside)) return null
  if (COPY_KIND.test(beside) || (!isSms && COPY.test(` ${rest}`)) || /\b(?:whats ?app|push)\b/i.test(t)) return null

  const ask: TextAsk = { job: 'new-text', audience: null, message: null, about: null, ...(other ? { other: true as const } : {}) }
  if (verb || /^(?:send|schedule|launch|run)/i.test(noun![1]!)) ask.sends = true

  // The message runs to the end, whatever words are in it.
  const said = SAYS.exec(rest) ?? (verb ? /\s(?:that)\s+(.+)$/i.exec(rest) : null)
  if (said) {
    ask.message = back(said[1] ?? said[2]!).replace(/^“|”$/g, '').trim()
    rest = rest.slice(0, said.index)
  }
  // "Draft a text “Doors open at 9” for my VIPs": in quotes, unless it is who gets it.
  const quoted = /(?<!\b(?:to|for) (?:the )?)(NAME[A-Z]NAME)/.exec(rest)?.[1]
  if (quoted && !ask.message) {
    ask.message = back(quoted).slice(1, -1)
    rest = rest.replace(quoted, ' ')
  }
  const at = sendTimeIn(rest)
  if (at) {
    ask.at = at
    rest = rest.replace(new RegExp(`\\b(?:on|for|at|by)?\\s*${at.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'), ' ').replace(/\s+/g, ' ').trim()
  }
  if (beside && !KIND.test(`${beside} `)) ask.about = beside.replace(/^(?:new|quick|short)\s+/i, '')

  const isPeople = (words: string) => PEOPLE.test(words) || /NAME[A-Z]NAME/.test(words)
  const isMatter = (words: string) => !isPeople(words) && (!!readCampaignRequest(words).topic || !!readCampaignDetails(words).offer || /\b(?:sales?|offers?|launch|event|opening|holidays?|arrivals?)\b/i.test(words))
  // "To my VIPs", "for lapsed customers"; "for Black Friday" is what it is about.
  for (const part of rest.matchAll(new RegExp(`(?:^|\\s)(to|for)\\s+(.+?)${CUE}`, 'gi'))) {
    const words = part[2]!.trim()
    if (part[1]!.toLowerCase() === 'for' && isMatter(words)) ask.about ??= words
    else if (!ask.audience) ask.audience = words
    else continue
    rest = rest.replace(part[0], ' | ')
  }
  const matter = new RegExp(`(?:^|\\s|\\|)(?:${ABOUT.replace('|for', '')}|on)\\s+(.+?)(?=\\s*\\||\\s*$)`, 'i').exec(rest)
  if (matter) {
    ask.about = ask.about ? `${ask.about}: ${matter[1]!.trim()}` : matter[1]!.trim()
    rest = rest.replace(matter[0], ' ')
  }
  const left = rest.replace(/[|,]/g, ' ').replace(/\s+/g, ' ').trim()
  if (ask.audience) ask.audience = back(ask.audience).replace(/^(?:the |my |our )?“([^“”]*)”$/, '$1')
  if (ask.about) ask.about = back(ask.about)
  if (left) ask.unclear = back(left)
  // "Make the text bigger": words on a page.
  if (!isSms && left && !ask.audience && !ask.message && !ask.about) return null
  // "Write a text for the Glide 350" is copy for a page, unless a list is called so.
  return { ask, sure: isSms || !ask.audience || isPeople(ask.audience) }
}

/** The request in full, read the same way again. */
export function textSaid(ask: Pick<TextAsk, 'audience' | 'message' | 'about' | 'at' | 'other'>, audience = ask.audience): string {
  const quote = (words: string) => `“${words.replace(/[“”"]/g, '')}”`
  return `Draft a text message${audience ? ` for ${/^“/.test(audience) ? audience : quote(audience)}` : ''}${ask.at ? ` for ${ask.at}` : ''}${ask.message ? ` saying ${quote(ask.message)}` : ask.about ? ` about ${ask.about}` : ''}${ask.other ? ' with other words' : ''}`
}

// ── What it says ─────────────────────────────────────────────────────────────

/** Characters a phone network sends in one place each: a curly quote or a long dash makes a text more than twice as long. */
export const forSms = (text: string): string => text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/\u00a0/g, ' ').trim()

const capital = (text: string): string => text.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase())
/** Occasions that are a sale by themselves. */
const SALE_DAY = /^(?:Black Friday|Cyber Monday|Cyber Week|Boxing Day|Clearance)$/
const IS_NEW = /\bnew\b|\barrivals?\b|\bcollection\b|\blaunch|\brestock|\bback in stock\b/i

/** Words of a subject that its short form leaves out. */
const hasMore = (about: string, used: string[]): boolean => {
  const known = new Set(used.join(' ').toLowerCase().split(/[^\p{L}\p{N}%]+/u))
  return about.toLowerCase().split(/[^\p{L}\p{N}%]+/u).some((word) => word.length > 2 && !known.has(word) && !/^(?:the|our|my|and|for|now|big|new|this|its|sales?|day|offers?|deals?)$/.test(word))
}

/** What a draft starts with, from what was said it is about. It claims nothing that was not said: no discount, no date. */
export function textCopy({ message, about }: Pick<TextAsk, 'message' | 'about'>, audience: string): { name: string; message: string } {
  if (message) {
    const words = forSms(capital(message))
    return { name: words.length > 40 ? `${words.slice(0, 38).replace(/\s+\S*$/, '')}…` : words.replace(/[.!]$/, ''), message: /[\p{L}\p{N}]$/u.test(words) ? `${words}.` : words }
  }
  if (about) {
    const { topic } = readCampaignRequest(about)
    const { offer } = readCampaignDetails(about)
    const during = DURING.exec(about)?.[0]
    const matter = about.replace(/^(?:the|our|my|a|an)\s+/i, '')
    const code = /,?\s*\b(?:(?:and|with|use|using) )?(?:the |our )?(?:(?:discount|coupon|promo) )?code ([A-Z0-9][A-Z0-9-]{2,})\b/i.exec(about)
    if (code) {
      const rest = textCopy({ message: null, about: about.replace(code[0], '').trim() || 'a special offer' }, audience)
      return { name: rest.name, message: rest.message.replace(/ (Take a look|Shop now|See the offers): /, ` Use code ${code[1]!.toUpperCase()}. $1: `) }
    }
    if (offer) return { name: topic ? `${topic}: ${offer}` : offer, message: forSms(`${topic ? `${topic}: ` : ''}${offer}${during ? ` ${during}` : ''}${topic ? '' : ', just for you'}. Shop now: {{link}}`) }
    // "The winter sale at our Austin store": more than the occasion was said, so it stands as it was said.
    if (topic && hasMore(about, [topic, during ?? ''])) return { name: capital(matter), message: forSms(`${capital(about.replace(/^my /i, 'our '))}. Take a look: {{link}}`) }
    if (topic) return { name: topic, message: forSms(SALE_DAY.test(topic) ? `${topic} is here${during ? ` ${during}` : ''}. See the offers: {{link}}` : / Sale$/.test(topic) ? `Our ${topic} is on${during ? ` ${during}` : ''}. Take a look: {{link}}` : `${topic} is coming. Take a look: {{link}}`) }
    if (IS_NEW.test(about)) return { name: capital(matter), message: forSms(`Just in: ${about.replace(/^my /i, 'our ')}. Take a look: {{link}}`) }
    return { name: capital(matter), message: forSms(`A quick note about ${about.replace(/^my /i, 'our ')}: {{link}}`) }
  }
  if (/\bvips?\b|\bloyal/i.test(audience)) return { name: 'A first look', message: 'You get to see it first. Take a look: {{link}}' }
  if (/\blapsed\b|\bwin.?back\b|\binactive\b|\bre-?engage/i.test(audience)) return { name: 'We miss you', message: 'We miss you. See what is new: {{link}}' }
  return { name: 'Something new', message: 'Something new is waiting for you. Take a look: {{link}}' }
}
