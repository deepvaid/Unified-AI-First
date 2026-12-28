// Support tickets: which one, or which ones, a request means, and what it asks of them — to sum one up, to list some, to give
// them to somebody, close them or set a priority, or to draft a reply. Only the words are read here; the tickets are looked up
// in src/composables/useDaVinciTickets.ts. Each request can be written out in full (…Said) and is read the same way again.
// Pure — see tests/davinci/service.test.ts.

import type { TicketPriority, TicketStatus } from '../../service/model.ts'
import { numbersSaid } from './goods.ts'
import { ALL_OF_THEM, HOW_TO_SAY, oneOf, promisesUnsaid } from './marketing.ts'
import { styleIn, styleOf } from './textMessage.ts'
import { COUNTS, isShort, masked, plain, request } from './words.ts'

export interface TicketFilter {
  status?: TicketStatus[]
  priority?: TicketPriority[]
  /** "me", "" for nobody, or a name as it was said. */
  agent?: string
  /** Whose: a customer as a rule. "Chris's tickets" can be an agent's, which the app looks up. */
  from?: string
  /** In its subject, type, tags or messages. */
  about?: string
  /** The first answer is overdue. */
  late?: true
  /** Among the new and open ones, those the team has not answered. */
  waits?: true
  /** Answered by the team, and not written to since: what "solved" can mean here. */
  answered?: true
  unread?: true
  /** Days since it came in. */
  older?: number
}
export type TicketsNamed =
  | { by: 'numbers'; numbers: string[] }
  /** "It", "this ticket": the one on the card or the page. `page`: "this", which is the page's before the card's. */
  | { by: 'shown'; several?: true; page?: true }
  /** `one`: a single one is meant, whichever that is, or the latest or the oldest. */
  | { by: 'filter'; filter: TicketFilter; one?: true | 'latest' | 'oldest' }

export interface TicketChange { agent?: string; status?: TicketStatus; priority?: TicketPriority }

export type TicketAsk =
  | { job: 'sum-up-ticket'; which: TicketsNamed | null }
  | { job: 'list-tickets'; which: Extract<TicketsNamed, { by: 'filter' }>; count?: true }
  /** `unclear`: words beside it that are not understood. They are asked about, and nothing is prepared on a guess. */
  /** `needsAgent`: they are to be given to somebody, and nobody was named. */
  | { job: 'change-tickets'; which: TicketsNamed | null; to: TicketChange; needsAgent?: true; unclear?: string }
  | {
      job: 'reply-ticket'
      which: TicketsNamed | null
      message: string | null
      /** Said under what the app itself writes: "also say sorry". */
      adds?: string
      style?: string
      /** The words speak about the customer ("he can have 5%"), and not to them. */
      isAbout?: true
      /** For the team, and not for the customer. */
      isNote?: true
      sends?: true
      other?: true
      unclear?: string
    }

export interface TicketRead { ask: TicketAsk; sure: boolean }

const JOBS = new Set<string>(['sum-up-ticket', 'list-tickets', 'change-tickets', 'reply-ticket'])
export const isTicketAsk = (ask: { job: string }): ask is TicketAsk => JOBS.has(ask.job)

// ── Which ones ───────────────────────────────────────────────────────────────

/** Not "conversation", "chat" or "case": those are the talk with Da Vinci, and what phones are sold in. */
const ONE = '(?:(?:support |service |customer )?ticket|(?:support|customer) (?:request|enquiry|inquiry|complaint)|enquiry|inquiry|complaint)'
const MANY = '(?:(?:support |service |customer )?tickets|(?:support|customer) (?:requests|enquiries|inquiries|complaints)|enquiries|inquiries|complaints)'
const NOUN = `(?:${MANY}|${ONE})`
const HAS_NOUN = new RegExp(`\\b${NOUN}\\b`, 'i')
const WORD = "\\p{L}[\\p{L}.'-]*"
/** What is never a person: a day, a group, a way to sort. */
const NOBODY = /^(?:next|previous|oldest|latest|newest|first|second|third|fourth|other|others|rest|remaining|same|one|two|three|four|five|few|several|both|tickets?|enquir(?:y|ies)|inquir(?:y|ies)|complaints?|requests?|the|a|an|my|our|your|his|her|their|its|this|that|these|those|it|all|any|every|each|some|last|next|past|today|yesterday|tomorrow|tonight|now|day|days|week|weeks|month|months|year|years|weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day|january|february|march|april|may|june|july|august|september|october|november|december|customers?|people|shoppers?|everyone|everybody|anyone|somebody|someone|buyers?|type|types|priority|status|channel|agent|date|inbox|tag|tags|email|e-?mails?|message|messages|review|reviews|comment|comments|post|question|questions|page|store|shop|order|orders|high|low|medium|hold|pending|closed|solved|open|spam|trash|review|faq|website|campaign|journey|and|or|with|for|to|from|as|on|in|of|is|are|what|who)$/i
const PERSON = new RegExp(`^(?:${WORD}(?: ${WORD}){0,2}|[^\\s@]+@[^\\s@]+\\.[^\\s@]+)$`, 'u')
function personIn(words: string): string | null {
  const said = words.trim().replace(/^(?:agent|customer) (?=\S)/i, '')
  return PERSON.test(said) && !said.split(' ').some((word) => NOBODY.test(word)) ? said : null
}

const SHOWN_ONE = new RegExp(`^(?:it|(this|that)(?: one)?|(?:(this)|that|the|the current) ${ONE}|(him|her|(?:the|this) (?:customer|client|shopper)))$`, 'i')
const SHOWN_ALL = new RegExp(`^(?:(?:(?:all|both)(?: of)? )?(?:them|these|those)(?: (?:two|three|four|\\d+))?(?: ${MANY}| ones)?|both(?: ${MANY})?|(?:these|those) (?:two |three |four )?${MANY})$`, 'i')
const EACH = `(?:${NOUN} )?(?:numbers? |no\\.? ?|nr\\.? ?)?#?\\d{3,6}`
const NUMBERS = new RegExp(`^(?:the )?${EACH}(?:(?:\\s*,\\s*(?:and )?|\\s+(?:and|&|plus)\\s+)${EACH})*(?![\\w%])`, 'i')
const NONE = new RegExp(`^(?:an?|any|another|some|one)(?: of (?:the|my|our))? ${NOUN}$`, 'i')

const DAYS: Record<string, number> = { day: 1, week: 7, month: 30, year: 365 }
/** "From last week", "since Monday": there is no reading them here, and they are not left out. */
const TIME = /\b(?:(?:from|since|in|during|before|after|over|within|of|for) )?(?:the )?(?:(?:last|past|this|next|previous) (?:\d+ |two |three |few )?(?:days?|weeks?|months?|years?|weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day)|yesterday|today|(?:from|since|on|before|after|until|till|by|this) (?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/i

const STATUS: Array<[RegExp, TicketStatus]> = [[/\bnew\b/i, 'New'], [/\bopen(?:ed)?\b/i, 'Open'], [/\bpending\b/i, 'Pending'], [/\bon[- ]hold\b/i, 'On Hold'], [/\bclosed\b/i, 'Closed']]
const PRIORITY: Array<[RegExp, TicketPriority]> = [[/\b(?:high(?:est)?|top)(?:[- ]priority)?\b|\burgent\b|\bcritical\b|\bimportant\b/i, 'High'], [/\b(?:medium|normal)(?:[- ]priority)?\b/i, 'Medium'], [/\blow(?:est)?(?:[- ]priority)?\b/i, 'Low']]

/** "The unassigned tickets", "Rohan's last ticket", "high priority tickets about refunds". What is left over is given back. */
function filterIn(phrase: string): { filter: TicketFilter; one?: true | 'latest' | 'oldest'; left: string } | null {
  // "The solved ones", but not "the last one": that is an order or a product.
  if (!HAS_NOUN.test(phrase) && !/\bones$/i.test(phrase)) return null
  const filter: TicketFilter = {}
  let left = ` ${phrase} `
  let unread = ''
  let one: true | 'latest' | 'oldest' | undefined
  const take = (pattern: RegExp, use: (match: RegExpExecArray) => boolean | void): void => {
    const match = pattern.exec(left)
    if (match && use(match) !== false) left = `${left.slice(0, match.index)} ${left.slice(match.index + match[0].length)}`
  }
  take(/\b(?:(?:that|which) are )?(?:older than|more than|over) (\d+|an?|one|two|three|four|six) (day|week|month|year)s?(?: (?:old|ago))?\b/i, ([, n, unit]) => { filter.older = (Number(n) || COUNTS[n!.toLowerCase()] || 1) * DAYS[unit!.toLowerCase()]! })
  take(TIME, (match) => { unread = match[0].trim() })
  take(/\b(?:regarding|concerning|mentioning|about|that mention)\s+(.+?)\s*$/i, ([, words]) => { filter.about = words!.replace(/^(?:the|a|an|our|my)\s+/i, '') })
  take(/\b(?:unassigned|not assigned(?: to (?:anyone|anybody))?|without (?:an? )?(?:agent|owner)|with no (?:agent|owner)|(?:that )?(?:nobody|no one) (?:has|is on|owns)|assigned to (?:nobody|no one))\b/i, () => { filter.agent = '' })
  take(new RegExp(`\\b(?:assigned to|belonging to|owned by|with|does|(?:that|which))\\s+(${WORD}(?: ${WORD})?)(?<!\\b(?:is|are|have|has))(?=\\s+(?:have|has)\\b|\\s*$|\\s+(?:about|from)\\b)`, 'iu'), ([, name]) => {
    const agent = /^(?:me|myself|i)$/i.test(name!) ? 'me' : personIn(name!)
    if (!agent) return false
    filter.agent = agent
  })
  take(/\b(?:overdue|late|past due|breached|past (?:their|the|its) sla|waiting too long)\b/i, () => { filter.late = true })
  take(/\b(?:(?:still )?waiting(?: (?:for|on) (?:an? |our |my )?(?:answer|reply|response|us|me))?|unanswered|(?:(?:that|which) )?(?:still )?needs? (?:an? )?(?:answer|reply|response|attention|answering)|to answer|without (?:an? )?(?:answer|reply)|not (?:yet )?answered(?: yet)?|(?:has|have) nobody answered(?: yet)?|(?:that )?nobody has answered(?: yet)?)\b/i, () => { filter.status = ['New', 'Open']; filter.waits = true })
  take(/\b(?:solved|resolved|(?:(?:that|which) )?(?:(?:we|i|you|we've|i've) )?(?:(?:have|has|are|already|been) )*(?:answered|replied to|dealt with|handled|done|finished))\b/i, () => { filter.answered = true })
  for (const [pattern, status] of STATUS) take(pattern, () => { filter.status = [...(filter.status ?? []), status] })
  for (const [pattern, priority] of PRIORITY) take(pattern, () => { filter.priority = [...(filter.priority ?? []), priority] })
  take(/\bunread\b/i, () => { filter.unread = true })
  take(new RegExp(`^\\s*(?:all (?:of )?|the )?(${WORD}(?: ${WORD}){0,2}?)(?:'s|(?<=s)')\\s`, 'iu'), ([, name]) => {
    const person = personIn(name!)
    if (!person) return false
    filter.from = person
  })
  take(new RegExp(`\\b(?:from|by|of|sent by)\\s+((?:${WORD}(?: ${WORD}){0,2}|[^\\s@]+@[^\\s@]+))\\s*$`, 'iu'), ([, name]) => {
    const person = personIn(name!)
    if (!person) return false
    filter.from = person
  })
  take(/^\s*(?:all )?(?:of )?my\b/i, () => { if (filter.agent === undefined && !filter.from) filter.agent = 'me' })
  take(/\b(?:latest|last|newest|most recent)\b/i, () => { one = 'latest' })
  take(/\b(?:oldest|first|longest waiting)\b/i, () => { one = 'oldest' })
  const noun = new RegExp(`\\b(${NOUN}|ones?)\\b`, 'i').exec(left)
  if (!noun) return null
  // "The refund tickets", "VIP tickets": what they are about.
  const kind = /(\S+)\s*$/.exec(left.slice(0, noun.index))?.[1]
  if (kind && !filter.about && /^\p{L}[\p{L}-]+$/u.test(kind) && !/^(?:next|previous|other|others|rest|remaining|same|two|three|four|five|few|several|\d+|to|for|from|on|with|the|all|every|each|any|of|our|an?|please|that|which|who|do|does|we|i|have|has|got|still|currently|show|list|find|which|what|are|is|and|or|but|not|no)$/i.test(kind)) {
    filter.about = kind
    left = left.replace(kind, ' ')
  }
  const isMany = new RegExp(`\\b(?:${MANY}|ones)\\b|\\b(?:all|every|each)\\b`, 'i').test(phrase)
  if (!isMany) one ??= true
  left = left.replace(new RegExp(`\\b(?:${NOUN}|ones?)\\b`, 'gi'), ' ')
    .replace(/\b(?:the|all|every|each|any|of|our|a|an|that|which|who|are|is|were|was|do|does|we|i|you|have|has|had|been|got|there|still|currently|already|right now|now|please|yet|in (?:the|my|our) inbox|here|at the moment|and)\b/gi, ' ')
  const rest = left.replace(/[^\p{L}\p{N}#%$@-]+/gu, ' ').trim()
  return { filter, ...(one ? { one } : {}), left: [unread, rest].filter(Boolean).join(' ') }
}

/** `hash`: written "#1523", as the cards write it. */
interface Named { which: TicketsNamed | null; noun: boolean; hash?: true; unclear?: string }
/** The tickets a phrase names. Null when it is about something else. */
function ticketsIn(phrase: string): Named | null {
  const said = phrase.trim().replace(/^(?:please |just )/i, '').replace(/[.!?,;:]+$/, '')
  if (!said) return null
  const one = SHOWN_ONE.exec(said)
  // "Him" and "the customer" are of the ticket we were talking about, as "it" is; "this ticket" is the one on the page.
  if (one) return { which: { by: 'shown', ...(one[1] || one[2] || (/ /.test(said) && !one[3]) ? { page: true as const } : {}) }, noun: HAS_NOUN.test(said) }
  if (SHOWN_ALL.test(said)) return { which: { by: 'shown', several: true }, noun: HAS_NOUN.test(said) }
  const numbers = NUMBERS.exec(said)?.[0]
  if (numbers && (HAS_NOUN.test(numbers) || !/\d{6}/.test(numbers))) {
    const beside = said.slice(numbers.length).replace(/^[\s,]+/, '').trim()
    return { which: { by: 'numbers', numbers: [...new Set(numbers.match(/\d{3,6}/g)!)] }, noun: HAS_NOUN.test(numbers), ...(/#/.test(numbers) ? { hash: true as const } : {}), ...(beside ? { unclear: beside } : {}) }
  }
  if (NONE.test(said)) return { which: null, noun: true }
  const found = filterIn(said)
  if (!found) return null
  const { filter, one: single, left } = found
  return { which: { by: 'filter', filter, ...(single ? { one: single } : {}) }, noun: HAS_NOUN.test(said), ...(left ? { unclear: left } : {}) }
}
const isEmpty = (filter: TicketFilter): boolean => !Object.keys(filter).length

// ── Changing them ────────────────────────────────────────────────────────────

const STATE = "(?:closed|solved|resolved|done|completed?|finished|fixed|re-?opened|open|pending|(?:on )?hold|new|(?:(?:a |the )?(?:high(?:est)?|top|medium|normal|low(?:est)?)(?: priority)?|urgent|critical|important))"
function stateOf(words: string): TicketChange | null {
  const t = words.trim().toLowerCase().replace(/^(?:an?|the) /, '')
  if (/^(?:closed|solved|resolved|done|completed?|finished|fixed)$/.test(t)) return { status: 'Closed' }
  if (/^(?:re-?opened|open)$/.test(t)) return { status: 'Open' }
  if (t === 'pending') return { status: 'Pending' }
  if (/hold$/.test(t)) return { status: 'On Hold' }
  if (t === 'new') return { status: 'New' }
  const priority = PRIORITY.find(([pattern]) => pattern.test(t))?.[1]
  return priority ? { priority } : null
}
const agentIn = (words: string): string | null => {
  const t = words.trim().replace(/^(?:our |the )?agent /i, '')
  // "Assign Laura's ticket": whose it is, and not who gets it.
  if (/'s?$/.test(t)) return null
  return /^(?:me|myself)$/i.test(t) ? 'me' : /^(?:nobody|no one|none|unassigned)$/i.test(t) ? '' : personIn(t)
}

interface Clause { target: string | null; to: TicketChange; /** The verb is used of tickets alone. */ own?: true; needsAgent?: true; /** Only a state: "high priority", after another change. "Done" alone is no request. */ bare?: true }
function clauseIn(c: string): Clause | null {
  let m: RegExpExecArray | null
  if ((m = new RegExp(`^${STATE}$`, 'i').exec(c))) return { target: null, to: stateOf(m[0])!, bare: true }
  if ((m = /^take (.+) off hold$/i.exec(c))) return { target: m[1]!, to: { status: 'Open' } }
  if ((m = /^(?:un-?assign)\s+(.+?)(?:\s+from\s+\S+(?: \S+)?)?$/i.exec(c))) return { target: m[1]!, to: { agent: '' }, own: true }
  if ((m = /^(?:take|remove|get)\s+(.+?)\s+(?:off|from)\s+(.+)$/i.exec(c)) && HAS_NOUN.test(m[2]!) && (/^(?:the |its )?agent$/i.test(m[1]!) || personIn(m[1]!))) return { target: m[2]!, to: { agent: '' } }
  if ((m = /^(?:re-?assign|assign|delegate)\s+to\s+(.+)$/i.exec(c)) && agentIn(m[1]!) !== null) return { target: null, to: { agent: agentIn(m[1]!)! }, own: true }
  // The last "to" is who gets it: "all tickets assigned to Chris to Priya".
  if ((m = /^(re-?assign|assign|delegate|give|hand(?: over)?|pass(?: on)?|transfer|forward|move|route|send)\s+(.+)\s+(?:over |on |back )?to\s+(.+)$/i.exec(c)) && agentIn(m[3]!) !== null) {
    return { target: m[2]!.replace(/\s+(?:over|on|back)$/i, ''), to: { agent: agentIn(m[3]!)! }, ...(/assign|delegate/i.test(m[1]!) ? { own: true as const } : {}) }
  }
  if ((m = /^(?:assign|give|put)\s+(.+?)\s+(?:(?:to|on)\s+)?((?:(?:the|this|that)\s+)?\S*(?:ticket|enquir|inquir|complaint).*|#\d+.*)$/i.exec(c)) && agentIn(m[1]!) !== null) return { target: m[2]!, to: { agent: agentIn(m[1]!)! } }
  if ((m = /^i(?:'ll| will) (?:take|do|handle) (it|this(?: one)?|that(?: one)?|them|these|those)$/i.exec(c))) return { target: m[1]!, to: { agent: 'me' } }
  if ((m = /^(?:i(?:'ll| will) (?:take|do|handle)|take(?! (?:me|us)\b)(?: over| on)?|claim|grab|pick up)\s+(.+)$/i.exec(c)) && HAS_NOUN.test(m[1]!)) return { target: m[1]!, to: { agent: 'me' } }
  if ((m = /^(?:re-?assign|assign|delegate)\s+(.+)$/i.exec(c))) return { target: m[1]!, to: {}, own: true, needsAgent: true }
  if ((m = /^(?:close|resolve|solve|shut)\s+(?:off |out |down |up )?(.+)$/i.exec(c))) return { target: m[1]!, to: { status: 'Closed' } }
  if ((m = /^re-?open\s+(.+)$/i.exec(c))) return { target: m[1]!, to: { status: 'Open' } }
  if ((m = /^(?:prioriti[sz]e|escalate)\s+(.+)$/i.exec(c))) return { target: m[1]!, to: { priority: 'High' } }
  if ((m = new RegExp(`^(?:set|change|update|raise|lower|bump(?: up)?|make|move|put|increase|turn|drop)\\s+(?:(?:the|its|their) )?(status|priority)(?:\\s+(?:of|on|for)\\s+(.+?))?\\s+(?:up |down |back )?(?:to|as)\\s+(${STATE})(?:\\s+(?:of|on|for)\\s+(.+))?$`, 'i').exec(c)) && !(m[2] && m[4])) {
    const to = stateOf(m[3]!)!
    return (m[1]!.toLowerCase() === 'status') === ('status' in to) ? { target: m[2] ?? m[4] ?? null, to } : null
  }
  if ((m = new RegExp(`^(?:set|change|update|raise|lower|make|move)\\s+(${EACH})(?:'s)?\\s+(status|priority)\\s+(?:to|as)\\s+(${STATE})$`, 'i').exec(c))) {
    const to = stateOf(m[3]!)!
    return (m[2]!.toLowerCase() === 'status') === ('status' in to) ? { target: m[1]!, to } : null
  }
  if ((m = new RegExp(`^(?:mark|set|flag|change|switch|turn|move|update|make|put|keep)\\s+(.+?)\\s+(?:back )?(?:(?:as|to|on|into|in)\\s+)?(${STATE})$`, 'i').exec(c))) return { target: m[1]!, to: stateOf(m[2]!)! }
  // "Close ticket 1523 tomorrow", "set ticket 1523 to pending until Monday": what stands after it.
  if ((m = new RegExp(`^(?:mark|set|flag|change|move|make|put)\\s+(${EACH})\\s+(?:(?:as|to|on)\\s+)?(${STATE})\\s+(.+)$`, 'i').exec(c))) return { target: `${m[1]} ${m[3]}`, to: stateOf(m[2]!)! }
  return null
}

/** What parts two changes: "and", a comma, or the end of a sentence, before a verb. */
const CLAUSES = new RegExp(`(?:\\s*(?:,|\\.(?=\\s))\\s*(?:(?:and|then|also)\\s+)*|\\s+(?:and|then|&)\\s+(?:(?:then|also|please)\\s+)*)(?=(?:(?:re-?)?assign|unassign|give|hand|close|resolve|solve|re-?open|mark|set|change|put|make|flag|take|prioriti[sz]e|escalate|tell|ask|let|email|message|call|remind|notify)\\b|${STATE}$)`, 'i')
/** "Assign 1519 to Priya and 1520 to Chris": the second without its verb. */
const TWO_AGENTS = new RegExp(`^((?:re-?)?assign|give)\\s+(.+?)\\s+to\\s+(${WORD}(?: ${WORD})?|me)(?:\\s*,\\s*(?:and\\s+)?|\\s+and\\s+)((?:the |my )?(?:${EACH}|[^,]*\\b${NOUN})\\b.*?\\s+to\\s+.+)$`, 'iu')

/** The change a request asks for, and what comes after it as a request of its own. */
function changeIn(t: string): { read: TicketRead; next?: string } | null {
  const two = TWO_AGENTS.exec(t)
  // "… and set the priority of ticket 1519 to high" names no second agent.
  if (two && agentIn(two[3]!) !== null && ticketsIn(two[2]!) && !clauseIn(two[4]!)) {
    const first = changeIn(`${two[1]} ${two[2]} to ${two[3]}`)
    if (first) return { read: first.read, next: `${two[1]} ${two[4]}` }
  }
  const { t: still, back } = masked(t)
  const parts = still.split(CLAUSES).map((part) => back(part).trim()).filter(Boolean)
  const first = parts[0] ? clauseIn(parts[0]) : null
  if (!first || first.bare) return null
  const named = first.target === null ? { which: null, noun: false } : ticketsIn(first.target)
  if (!named) return null
  const which: TicketsNamed | null = first.target === null ? { by: 'shown' } : named.which
  const to = { ...first.to }
  let next: string | undefined
  let beside = named.unclear
  let needsAgent = first.needsAgent
  for (const [i, part] of parts.slice(1).entries()) {
    const more = clauseIn(part)
    const theirs = more && more.target !== null ? ticketsIn(more.target) : null
    const isSame = theirs?.which?.by === 'numbers' && which?.by === 'numbers' && theirs.which.numbers.join() === which.numbers.join()
    if (more && (more.target === null || theirs?.which?.by === 'shown' || isSame) && !theirs?.unclear) {
      Object.assign(to, more.to)
      if (more.needsAgent) needsAgent = true
    // "… and tell her to call him": nothing here does that, and it is no change either.
    } else if (!more && /^(?:tell|ask|let|email|message|call|remind|notify)\b/i.test(part)) beside = [beside, part].filter(Boolean).join(', ')
    else { next = parts.slice(i + 1).join(' and '); break }
  }
  const isShown = which?.by === 'shown'
  // "Close all tickets" is of every one; "assign the tickets" names none.
  const sure = named.noun || !!named.hash || (!!first.own && (isShown || which?.by === 'numbers')) || (which?.by === 'filter' && !!which.filter.answered)
  return { read: { ask: { job: 'change-tickets', which, to, ...(needsAgent && to.agent === undefined ? { needsAgent: true as const } : {}), ...(beside ? { unclear: beside } : {}) }, sure }, ...(next ? { next } : {}) }
}

// ── A reply ──────────────────────────────────────────────────────────────────

const THEM = '(?:him|her|them|the customer|the client|the shopper)'
const CLAUSE = "(?:the|a|an|we|we're|we've|we'll|our|my|you|you're|you've|your|there|there's|it|it's|its|they|their|his|her|he|she|this|these|all|i|i'm|i've|i'll|no|nobody|everything|from|as of|today|tomorrow|until|\\d)"
const SAYS = new RegExp(`(?:^|\\s+)(?:saying(?: that)?|(?:that|which) says?|telling ${THEM}(?: that)?|to (?:say|tell ${THEM})(?: that)?|and (?:say|tell ${THEM})(?: that)?|with the words?|that(?=\\s+${CLAUSE}(?![\\p{L}])))\\s*:?\\s+(.+)$|\\s*:\\s*(.+)$|\\s+with\\s+(?=[“"])(.+)$`, 'iu')
const WRITES = /^(draft|write|prepare|compose|suggest|create|make|start|send|give me|generate)\s+(?:me |us )?(?:(?:an?|the|my|another)\s+)?((?:[\p{L}-]+ ){0,3}?)(?:reply|response|answer)\b\s*(.*)$/iu
const REPLIES = /^(reply|respond|answer|write back|get back)\b\s*(?:to\s+)?(.*)$/i
const SHOULD_SAY = /^what (?:should|can|could|do) (?:i|we) (?:reply|answer|say|write(?: back)?)\b\s*(?:to\s+)?(.*)$/i

const OTHER_WORDS = / with other words$/
const ADDS = / adding “(.+)”$/
/** For the team: "with an internal note saying call the bank", "add a note to ticket 1523". */
const NOTE = /\b(?:internal|private|team) notes?\b/i
const ADDS_NOTE = /^(?:add|leave|write|put|make)\s+(?:an?|the)\s+(?:internal |private |team )?note\s+(?:to|on|in|for|at)\s+(.+?)(?:\s*:\s*.*|\s+(?:saying|that says?|that)\s+.*)?$/i
/** Speaks about the customer, and not to them. */
const SPEAKS_ABOUT = /\b(?:he|she|him|his|her|hers|he's|she's|he'll|she'll)\b/i
/** After the words of a reply, a change to the ticket: "…, then close the ticket", "… and assign it to Priya". */
const THEN_CHANGE = /^(.+?)(?:\s*,\s*(?:and |then )*|\s+(?:and then|then|and)\s+)((?:close|reopen|re-open|assign|reassign|set|put|mark|make)\b.+)$/i
function withoutChange(message: string): { message: string; next: string } | null {
  const [, words, change] = THEN_CHANGE.exec(message) ?? []
  if (!words || !change) return null
  const more = withoutChange(change)
  const read = changeIn(change)?.read
  const ask = read?.ask.job === 'change-tickets' ? read.ask : undefined
  // "Try again and close it" can be said to a customer; "close the ticket" and "assign it to Priya" can't.
  const isChange = ask && !ask.unclear && ask.which && (read!.sure || (ask.which.by === 'shown' && !(ask.to.status === 'Closed' && !/\bthen\b/i.test(message.slice(words.length, message.length - change.length)))))
  return isChange ? { message: words.trim(), next: change } : more ? { message: `${message.slice(0, message.length - change.length)}${more.message}`, next: more.next } : null
}

function replyIn(asked: string): (TicketRead & { next?: string }) | null {
  const note = ADDS_NOTE.exec(request(asked))
  if (note) {
    const named = ticketsIn(note[1]!)
    return named?.noun || named?.hash ? { ask: { job: 'reply-ticket', which: named.which, message: null, isNote: true }, sure: true } : null
  }
  const adds = ADDS.exec(asked)?.[1]
  const text = asked.replace(OTHER_WORDS, '').replace(ADDS, '')
  const whole = request(text, true)
  const t = SAYS.test(whole) ? whole : request(text)
  const writes = WRITES.exec(t)
  const replies = writes ? null : REPLIES.exec(t)
  const should = writes || replies ? null : SHOULD_SAY.exec(t)
  if (!writes && !replies && !should) return null
  const ask: Extract<TicketAsk, { job: 'reply-ticket' }> = { job: 'reply-ticket', which: { by: 'shown' }, message: null, ...(OTHER_WORDS.test(asked) ? { other: true as const } : {}), ...(adds ? { adds } : {}) }
  let next: string | undefined
  let rest = (writes?.[3] ?? replies?.[2] ?? should![1]!).trim()
  if (/^send/i.test(writes?.[1] ?? '')) ask.sends = true
  const beside = writes?.[2]?.trim()
  const manner = beside ? styleOf(beside) : undefined
  // "A product answer", "an email reply": something else, unless it is only what kind of reply.
  if (beside && manner === undefined && !/^(?:(?:quick|short|brief|friendly|nice|polite|good|first|new|support|customer|email|e-mail)\s*)+$/i.test(beside)) return null
  if (manner) ask.style = manner
  const says = SAYS.exec(rest)
  if (says) {
    ask.message = (says[1] ?? says[2] ?? says[3])!.replace(/^["“]|["”]$/g, '').trim()
    // Its own full stop went with the end of the request.
    const end = /([.!?]+)["”]?\s*$/.exec(text)?.[1]
    if (end && /[\p{L}\p{N}]$/u.test(ask.message)) ask.message += end
    const isQuoted = /^["“].*["”]$/.test((says[1] ?? says[2] ?? says[3])!.trim())
    const apart = isQuoted ? null : withoutChange(ask.message.replace(/[.!]+$/, ''))
    if (apart) ({ message: ask.message, next } = apart)
    rest = rest.slice(0, says.index).trim()
  }
  if (NOTE.test(rest) || NOTE.test(beside ?? '')) { ask.isNote = true; ask.message = null; rest = rest.replace(/\s*(?:with |as )?(?:an? |the )?(?:internal|private|team) notes?\b/i, '').trim() }
  // "Reply “we are on it” to ticket 1523", "reply yes to ticket 1523": the words stand first.
  const before = replies && !ask.message && !/^(?:reply|respond|answer|write back|get back)\s+to\b/i.test(t) ? /^(.+)\s+(?:to|on|for)\s+(.+)$/i.exec(rest) : null
  if (before && !ticketsIn(before[1]!) && ticketsIn(before[2]!) && (ticketsIn(before[2]!)!.noun || ticketsIn(before[2]!)!.which?.by === 'numbers')) {
    ask.message = before[1]!.replace(/^["“]|["”]$/g, '').trim()
    rest = before[2]!
  }
  if (ask.message && (SPEAKS_ABOUT.test(ask.message) || /^to \w/i.test(ask.message))) ask.isAbout = true
  const how = styleIn(rest)
  if (how) { ask.style = how.style; rest = how.rest }
  rest = rest.replace(/^(?:to|for|on|in)\s+/i, '').trim()
  const read = (sure: boolean) => ({ ask, sure, ...(next ? { next } : {}) })
  if (!rest || /^them$/i.test(rest)) return read(false)
  const named = ticketsIn(rest)
  if (named) {
    ask.which = named.which
    if (named.unclear) ask.unclear = named.unclear
    return read(named.noun || !!named.hash)
  }
  // "Reply to Rohan": when a ticket is from somebody called that.
  const person = personIn(rest.replace(/\s+about\b.*$/i, ''))
  const about = /\babout\s+(?:the |his |her |their |a )?(.+)$/i.exec(rest)?.[1]
  if (!person) return null
  ask.which = { by: 'filter', filter: { from: person, ...(about ? { about } : {}) }, one: true }
  return read(false)
}

// ── Summing one up, and finding some ─────────────────────────────────────────

const SUMS = /^(?:summari[sz]e|sum up|recap|tl;?dr(?: (?:of|on|for))?|brief me on|catch me up (?:on|with)|fill me in on|bring me up to (?:speed|date) (?:on|with)|(?:(?:give me|i need|write(?: me)?|make(?: me)?|get me|show me) )?(?:(?:an?|the) )?(?:quick |short |brief )?(?:summary|recap|rundown|gist|overview|tl;?dr) (?:of|on|for))\s+(.+)$/i
const LOOKS = [
  /^(?:tell me (?:more )?about|explain|read(?: me)?|show(?: me)?|open|find|look up|pull up|check|see|view|get)\s+(.+)$/i,
  /^what(?:'s| is| was) (.+?) (?:all )?about$/i,
  /^what(?:'s| is| has)? ?(?:happened|happening|going on|up) (?:with|in|on|to) (.+)$/i,
  /^what(?:'s| is) the (?:status|state) of (.+)$/i,
  /^how(?:'s| is) (.+?) (?:going|doing|coming along)$/i,
]
const WANTS = /^what (?:does|did|do) (.+?) (?:say|want|need|ask(?: for)?|write)$/i
const LISTS = /^(?:(how many)|(?:show|list|give|get|find|tell)(?: me| us)?|see|view|which|what|any|are there(?: any)?|do (?:i|we) have(?: any)?|is there(?: any)?)\s+(.+)$/i
/** "Who hasn't had an answer from us yet". */
const UNHEARD = /^(?:who|which (?:customers?|people|shoppers?))\b(?=.*(?:\b(?:has|have|is|are|did)n'?t|\bnot|\bnever|\bno)\b).*\b(?:(?:had|got|received|been given) (?:an? |any |our )?(?:answer|reply|response)|answered|replied to|heard(?: back)?)(?: (?:from|by) (?:us|the team))?(?: yet| so far)?$/i

function lookIn(t: string): TicketRead | null {
  const summed = SUMS.exec(t)?.[1]
  const looked = summed ?? LOOKS.map((pattern) => pattern.exec(t)?.[1]).find(Boolean) ?? WANTS.exec(t)?.[1] ?? (new RegExp(`^${ONE} #?\\d{3,6}$`, 'i').test(t) ? t : undefined)
  if (looked) {
    const named = ticketsIn(looked)
    const isOne = named && (named.which === null || (named.which.by === 'numbers' && named.which.numbers.length === 1) || (named.which.by === 'shown' && !named.which.several) || (named.which.by === 'filter' && !!named.which.one))
    // "In two sentences" changes nothing about which one it is; "ticket types" is a page.
    // "Open a ticket" makes one.
    if (named && isOne && (named.which || summed) && !(named.unclear && named.which?.by === 'filter')) {
      if (named.noun || summed || WANTS.test(t)) return { ask: { job: 'sum-up-ticket', which: named.which }, sure: named.noun || (!!summed && !!named.hash) }
    }
    const person = WANTS.test(t) ? personIn(looked) : null
    if (person) return { ask: { job: 'sum-up-ticket', which: { by: 'filter', filter: { from: person }, one: 'latest' } }, sure: false }
  }
  // "Who has been waiting the longest?"
  if (UNHEARD.test(t) || /^(?:who|which (?:customers?|people|shoppers?))(?:'s| is| are| has| have)?(?: still)?(?: been)? waiting\b(?: (?:the )?longest)?(?: for (?:us|me|an? (?:answer|reply)))?(?: to (?:answer|reply|(?:get|write) back(?: to them)?))?$/i.test(t)) return { ask: { job: 'list-tickets', which: { by: 'filter', filter: { status: ['New', 'Open'], waits: true } } }, sure: true }
  const [, many, said] = LISTS.exec(t) ?? (new RegExp(`^(?:(?:the|all|my|our) )?${MANY}\\s+\\S`, 'i').test(t) ? [t, undefined, t] : [])
  const found = said ? filterIn(said) : null
  if (!found || found.left || found.one || isEmpty(found.filter)) return null
  const { filter } = found
  // Here it is a word for closed ones; "close the solved ones" can't mean those.
  if (filter.answered) { delete filter.answered; filter.status = ['Closed'] }
  return { ask: { job: 'list-tickets', which: { by: 'filter', filter }, ...(many ? { count: true as const } : {}) }, sure: true }
}

const ASKS_HOW = /^(?:how (?:do|does|can|could|should|would|to)\b|should\b|can i\b|could i\b|why\b|when\b|don't\b|do not\b|never\b|is it\b)/i

const [TEENS, TENS, ONES] = ['ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen', 'twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety', 'one|two|three|four|five|six|seven|eight|nine']
const IN_TWOS = new RegExp(`(\\b(?:${NOUN}|number|and)\\s+|,\\s*|#\\s*)(${TEENS}|${TENS})[- ](${TEENS}|(?:${TENS})(?:[- ](?:${ONES}))?)(?![\\w-])`, 'gi')
/** "Ticket fifteen twenty three" is how 1523 is said aloud, and "# 1519" how it is typed. */
function withNumbers(text: string): string {
  if (!HAS_NOUN.test(text)) return text.replace(/#\s+(?=\d)/g, '#')
  const value = (words: string) => words.toLowerCase().split(/[- ]/).reduce((sum, word) => sum + COUNTS[word]!, 0)
  let out = text.replace(/#\s+(?=\d)/g, '#')
  for (let before = ''; before !== out;) { before = out; out = out.replace(IN_TWOS, (_, lead: string, a: string, b: string) => `${lead}${value(a)}${value(b)}`) }
  return out
}

/** With what stands after the first request, when that is one of its own. */
function readWhole(said: string): (TicketRead & { next?: string }) | null {
  const text = withNumbers(said)
  if (ASKS_HOW.test(plain(text))) return null
  const t = request(text)
  if (!t) return null
  const reply = replyIn(text)
  if (reply) return reply
  const change = changeIn(t)
  return change ? { ...change.read, ...(change.next ? { next: change.next } : {}) } : lookIn(t)
}
export function ticketAsked(text: string): TicketRead | null {
  const read = readWhole(text)
  return read && { ask: read.ask, sure: read.sure }
}

// ── Written out in full ──────────────────────────────────────────────────────

const listed = (numbers: readonly string[]): string => {
  const all = numbers.map((number) => `#${number.replace('#', '')}`)
  return all.length > 1 ? `tickets ${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}` : `ticket ${all[0]}`
}
/** `numbers`: of which tickets; none for a request that still has to ask which. */
export function changeSaid(to: TicketChange & { needsAgent?: true }, numbers: readonly string[]): string {
  const [these, it] = numbers.length ? [listed(numbers), numbers.length > 1 ? 'them' : 'it'] : ['a ticket', 'it']
  const parts: string[] = []
  const of = () => (parts.length ? it : these)
  if (to.agent !== undefined) parts.push(to.agent ? `assign ${of()} to ${to.agent}` : `unassign ${of()}`)
  else if (to.needsAgent) parts.push(`assign ${of()}`)
  if (to.status) parts.push(to.status === 'Closed' ? `close ${of()}` : to.status === 'On Hold' ? `put ${of()} on hold` : `set ${of()} to ${to.status.toLowerCase()}`)
  if (to.priority) parts.push(`set the priority of ${of()} to ${to.priority.toLowerCase()}`)
  if (!parts.length) parts.push(`assign ${these}`)
  const said = parts.join(' and ')
  return said[0]!.toUpperCase() + said.slice(1)
}
export const sumSaid = (number: string | null): string => (number ? `Summarize ${listed([number])}` : 'Summarize a ticket')
export const replySaid = (number: string | null, message: string | null = null): string =>
  `Draft a reply to ${number ? listed([number]) : 'a ticket'}${message ? ` saying “${message.replace(/[“”"]/g, "'").replace(/\s*\n+\s*/g, ' ')}”` : ''}`
/** The app's own words, with these under them. */
const replyAdding = (number: string, words: string): string => `${replySaid(number)} adding “${words.replace(/[“”"]/g, "'")}”`
const withOrder = / · order (\S+)$/
/** What an answer is about, with the order the ticket is about: "cancel the order" after it means that one. */
export const aboutTicket = (said: string, order?: string): string => (order ? `${said} · order ${order.replace('#', '')}` : said)
/** What a short message after a list is about. */
export const listSaid = (numbers: readonly string[]): string => `Tickets ${numbers.map((number) => `#${number.replace('#', '')}`).join(', ')}`

// ── The answer to a question ─────────────────────────────────────────────────

/** "The first two", "the last three tickets". */
const SOME = /\b(?:the )?(first|last) (two|three|four|\d)(?: ones| tickets)?\b/i
function severalOf<T>([, end, many]: RegExpExecArray, of: readonly T[]): T[] {
  const n = COUNTS[many!.toLowerCase()] ?? Number(many)
  return /first/i.test(end!) ? of.slice(0, n) : of.slice(-n)
}

const NO_ANSWER = /^(?:i (?:don't|do not) know|not sure|no idea|none|neither|nothing|nope?|not (?:now|yet)|(?:maybe )?later|let me|skip|leave it|never ?mind|forget|whatever|wait|hold on|thanks?|help|hello|hi|ok(?:ay)?|sure|maybe|yes|yeah|yep)\b/i
const ASKS = /\?\s*$|^(?:how|why|what|when|where|which|who|should|is|are|do|does|did|can|could)\b/i

/** `of`: the ones that were listed, each as "#1523 Where is my refund? Rohan Bhatia". */
export function ticketAnswered(said: string, slot: string, answer: string, of: readonly string[] = []): TicketAsk | null {
  const ask = ticketAsked(said)?.ask
  const t = request(answer)
  if (!ask || !t) return null
  const own = ticketAsked(answer)
  if (slot === 'message' && ask.job === 'reply-ticket') {
    if (NO_ANSWER.test(t)) return null
    // "Draft a reply to ticket 1519": another request, and no words for a customer.
    if (own?.sure) return own.ask
    return { ...ask, other: undefined, adds: undefined, message: plain(answer).replace(/^["“]|["”]$/g, '').replace(/^(?:(?:just )?(?:tell|let) (?:him|her|them|the customer) (?:know )?(?:that )?|(?:it should )?say(?:ing)?(?: that)?:? )/i, '') }
  }
  if (own?.sure) return own.ask
  if (NO_ANSWER.test(t) || (ASKS.test(t) && !ALL_OF_THEM.test(t))) return null
  if (slot === 'agent' && ask.job === 'change-tickets') {
    const agent = agentIn(oneOf(t, of) ?? t.replace(/^(?:to|give it to|it's for|for) /i, ''))
    return agent === null ? null : { ...ask, to: { ...ask.to, agent } }
  }
  if (slot !== 'which' || ask.job === 'list-tickets') return null
  const numberOf = (entry: string) => /#(\d+)/.exec(entry)![1]!
  const chosen = (numbers: string[]): TicketAsk => ({ ...ask, ...(ask.job === 'change-tickets' ? { unclear: undefined } : {}), which: { by: 'numbers', numbers } }) as TicketAsk
  if (ALL_OF_THEM.test(t) && of.length) return ask.job === 'change-tickets' ? chosen(of.map(numberOf)) : null
  // "The first two": of those that were listed.
  const some = SOME.exec(t)
  if (some && of.length) return ask.job === 'change-tickets' ? chosen(severalOf(some, of).map(numberOf)) : null
  const picked = oneOf(t, of)
  if (picked) return chosen([numberOf(picked)])
  const end = /^(?:the )?(latest|newest|most recent|oldest)(?: one)?$/i.exec(t)?.[1]
  if (end) return { ...ask, which: { by: 'filter', filter: {}, one: /oldest/i.test(end) ? 'oldest' : 'latest' } } as TicketAsk
  const named = ticketsIn(t)
  if (named?.which && !named.unclear) return { ...ask, which: named.which } as TicketAsk
  const person = isShort(t, 4) ? personIn(t.replace(/^(?:the one (?:from|by|of)|from|the) /i, '').replace(/(?:'s)?(?: one)?$/i, '')) : null
  return person ? { ...ask, which: { by: 'filter', filter: { from: person }, one: true } } as TicketAsk : null
}

// ── A short message after a card ─────────────────────────────────────────────

const ABOUT_REPLY = /^Draft a reply to ticket #(\d+)/
const ABOUT = /^(?:Tickets #|(?:Summarize|Assign|Unassign|Close|Put|Set) (?:the priority of )?tickets? #|Draft a reply to ticket #)/
export const isTicketAbout = (about: string): boolean => ABOUT.test(about)
const NTH: Record<string, number> = { first: 0, second: 1, third: 2, fourth: 3, last: -1 }

const CORRECTS = '(?:(?:no|not that one|sorry|wait|actually|rather|i mean|i meant)[ ,]+)'

/** "To Sushant instead", "say it ships on Monday", "close the second one": of the tickets that `about` names. Null when it is about something else. */
export function ticketFollowOn(text: string, about: string): string | null {
  const order = withOrder.exec(about)?.[1]
  const of = about.replace(withOrder, '')
  const numbers = [...of.matchAll(/#(\d+)/g)].map(([, number]) => number!)
  const t = request(text)
  // "Cancel the order", "refund him": the order of the ticket we are talking about.
  if (order && /^(?:please |can you |now |then |also )*(?:refund|cancel|ship|mark|track|show|open|find|where|when|has|is|did|what)\b/i.test(t)) {
    if (/\b(?:the|his|her|their|this|that|my) order\b/i.test(t)) return t.replace(/\b(?:the|his|her|their|this|that|my) order\b/i, `order ${order}`)
    if (/^(?:also |then )?refund (?:him|her|them|the customer)$/i.test(t)) return `Refund order ${order}`
  }
  // "Summarize the second one", "close the first two": of those that were listed.
  if (numbers.length > 1) {
    const some = SOME.exec(t)
    const listedOnes = some ? severalOf(some, numbers) : []
    if (some && listedOnes.length > 1) return t.replace(some[0], listed(listedOnes))
    const nth = /\bthe (first|second|third|fourth|last)(?: one| ticket)\b/gi
    const told = t.replace(nth, (whole, place: string) => { const at = NTH[place.toLowerCase()]!; const number = at < 0 ? numbers[numbers.length - 1] : numbers[at]; return number ? `ticket #${number}` : whole })
    if (told !== t) return /^ticket #\d+$/.test(told) ? sumSaid(told.slice(8)) : told
  }
  const ask = ticketAsked(of)?.ask
  const change = ask?.job === 'change-tickets' ? ask : undefined
  const bare = plain(text).replace(/[\s.!?]+$/, '')
  const other = new RegExp(`^(?:(?:and|what about|how about)\\s+|${CORRECTS})+(?:ticket\\s+)?#?(\\d{3,6})(?: instead)?$`, 'i').exec(bare)?.[1] ?? /^(?:ticket\s+)?#?(\d{3,6}) instead$/i.exec(bare)?.[1]
  // "No, 1520": the same, of that one.
  if (other) return ABOUT_REPLY.test(of) ? replySaid(other) : change ? changeSaid({ ...change.to, ...(change.needsAgent ? { needsAgent: true } : {}) }, [other]) : sumSaid(other)
  const reply = ABOUT_REPLY.exec(of)?.[1]
  const whole = request(text, true)
  // "Tell him it ships on Monday", after a summary. After a ticket was given to somebody, "her" can be the agent.
  const tells = !reply && !change?.to.agent && numbers.length === 1 ? /^(?:tell|let) (?:him|her|them|the customer)(?: know)?(?: that)? (.+)$/i.exec(whole)?.[1] : undefined
  if (tells) return `Reply to ticket #${numbers[0]} saying ${tells}`
  if (reply) {
    if (HOW_TO_SAY.test(t)) return null
    if (/^(?:change|edit|rewrite|redo) (?:the )?(?:words|wording|text|message|reply|answer)(?: of (?:the|it|that)(?: reply)?)?$|^(?:say|write) something else$/i.test(t)) return `${replySaid(reply)} with other words`
    if (/^(?:send|post) (?:it|that|this|the (?:reply|answer|message))(?: (?:to (?:him|her|them)|off|out))*$/i.test(t)) return `Send a reply to ticket #${reply}`
    const before = /saying “(.+)”$/.exec(of)?.[1]
    // "Also say sorry" is said under what is there; "say sorry" takes its place.
    const more = /^\W*(?:(?:and|also|please)\s+)*(?:and|also)\s+(?:say|write|(?:tell|let) (?:him|her|them)(?: know)?)(?: that)? (.+?)[.!]*$/i.exec(plain(text))?.[1] ?? /^(?:(?:and|also)\s+)*(?:add|include|mention|put in)(?: that)? (.+?)(?: (?:to it|in it|too|as well))*$/i.exec(whole)?.[1]
    if (more) return before ? replySaid(reply, `${before}${/[.!?]$/.test(before) ? '' : '.'} ${more[0]!.toUpperCase()}${more.slice(1)}`) : replyAdding(reply, more)
    const says = /^(?:(?:no|rather|actually|just)[ ,]+)*(?:(?:change|set) (?:it|the (?:reply|text|message|words)) to(?: (?:say|read))?|(?:make it|it should|let it|have it) (?:say|read)|(?:it should )?say(?: that)?|write(?: that)?|(?:tell|let) (?:him|her|them|the customer)(?: know)?(?: that)?)\s*:?\s*(.+?)(?: instead)?$/i.exec(whole)?.[1]
    if (says) return `Reply to ticket #${reply} saying ${says}${/([.!?]+)["”]?\s*$/.exec(text)?.[1] ?? ''}`
  }
  // "No, to Sushant", "Chris instead": somebody else for the same ones.
  if (change?.to.agent) {
    const to = new RegExp(`^${CORRECTS}*(?:make it |give (?:it|them) to |to )?(.+?)( instead)?$`, 'i').exec(t)
    const agent = to && (to[2] || /^(?:no|sorry|wait|actually|rather|i mean|to)\b/i.test(t)) ? agentIn(to[1]!) : null
    if (agent) return changeSaid({ ...change.to, agent }, numbers)
  }
  // "Put it on hold" can be said of a campaign: here it is said of the ticket. "This ticket" is looked for on the page.
  const own = ticketAsked(t)?.ask
  if (own?.job === 'change-tickets' && own.which?.by === 'shown' && !own.which.page && !own.unclear && (own.which.several || numbers.length === 1) && /\bon hold\b/i.test(t)) return changeSaid(own.to, numbers)
  return null
}

/** One request, or two when what follows the first is a request of its own: "assign it to Priya and close the solved ones". */
export function ticketParts(text: string, isRequest: (text: string) => boolean): { first: string; next: string | null } | null {
  const read = readWhole(text)
  if (!read) return null
  const capital = (words: string) => words[0]!.toUpperCase() + words.slice(1)
  const numbered = 'which' in read.ask && read.ask.which?.by === 'numbers' && read.ask.which.numbers.length === 1 ? read.ask.which.numbers[0] : undefined
  /** Of the same ticket, by its number: "it" may be another one by then. */
  const following = (next: string): string => {
    const ask = ticketAsked(next)?.ask
    const isSame = numbered && ask && ask.job !== 'list-tickets' && ask.which?.by === 'shown'
    return capital(!isSame ? next : ask.job === 'reply-ticket' ? replySaid(numbered, ask.message) : ask.job === 'change-tickets' ? changeSaid({ ...ask.to, ...(ask.needsAgent ? { needsAgent: true } : {}) }, [numbered]) : sumSaid(numbered))
  }
  if (read.next) {
    const whole = plain(withNumbers(text))
    // "Assign" can have been put before it: "assign 1519 to Priya and 1520 to Chris".
    const own = whole.toLowerCase().lastIndexOf(read.next.toLowerCase())
    const at = own > 0 ? own : whole.lastIndexOf(read.next.replace(/^(?:(?:re-?)?assign|give) (?=(?:the |my )?(?:#|\d|ticket).* to )/i, ''))
    const first = (at > 0 ? whole.slice(0, at) : whole).replace(/(?:[\s,.]+(?:and|then|also|&))*[\s,.]*$/i, '')
    return { first, next: following(read.next) }
  }
  if (read.ask.job === 'reply-ticket' && read.ask.message) return { first: text, next: null }
  // "Close ticket 1512 and refund order 128874", "summarize ticket 1523 and draft a reply": another kind of request.
  const [, first, other] = /^(.+?)(?:\s*,\s*(?:and |then )*|\s+(?:and|then)\s+(?:then |also )?)(.+)$/i.exec(request(text)) ?? []
  // "Assign ticket 1519 and set it to high" was read as one.
  const isOne = read.ask.job === 'change-tickets' && !!other && ticketAsked(other)?.ask.job === 'change-tickets'
  // "Close #1515 and #1516": a number alone is no request.
  if (first && other && !isOne && !/^(?:ticket )?#?\d+$/i.test(other) && ticketAsked(first) && (ticketAsked(other) || isRequest(other))) return { first, next: following(other) }
  return read.ask.job === 'change-tickets' ? { first: text, next: null } : null
}

// ── What the advisor wrote ───────────────────────────────────────────────────

/** A request the advisor wrote out, without a ticket, a person or a promise that nobody mentioned. What is left out is asked for. */
export function withoutUnsaidTickets(ask: TicketAsk, text: string, said: string, known: string): string {
  const numbers = ask.which?.by === 'numbers' ? ask.which.numbers : []
  const strange = numbers.some((number) => !known.includes(number))
  if (ask.job === 'reply-ticket') {
    const figures = numbersSaid(known)
    const invented = !!ask.message && (promisesUnsaid(ask.message, known) || [...ask.message.matchAll(/\d+(?:[.,]\d+)*/g)].some(([figure]) => !known.includes(figure) && !figures.has(Number(figure.replace(/,/g, '')))))
    const number = strange ? null : numbers[0] ?? null
    if (!strange && !invented) return text
    return `${number ? replySaid(number, invented ? null : ask.message) : replySaid(null, invented ? null : ask.message).replace('a ticket', 'this ticket')}${invented ? ' with other words' : ''}`
  }
  if (ask.job === 'change-tickets') {
    const isSaid = (name: string) => name === 'me' || name === '' || name.toLowerCase().split(' ').some((word) => word.length > 2 && plain(said).toLowerCase().includes(word))
    const to = ask.to.agent !== undefined && !isSaid(ask.to.agent) ? { ...ask.to, agent: undefined, needsAgent: true as const } : ask.to
    return strange || to !== ask.to ? changeSaid(to, strange ? [] : numbers) : text
  }
  return strange ? sumSaid(null) : text
}
