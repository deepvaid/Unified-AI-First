// Business accounts and the people who sign in: applications that wait, trade invoices and what is owed, and an invitation.
// Da Vinci looks these up and opens the page that finishes them: approving, recording a payment and inviting are done there.
// Only the words are read here; the rest is in src/composables/useDaVinciBusiness.ts. Pure — see tests/davinci/business.test.ts.

import { NAME, isSubscriptionAbout, isSubscriptionAsk, placeIn, subscriptionAnswered, subscriptionAsked, subscriptionFollowOn, subscriptionSaid, type SubscriptionAsk } from './subscriptions.ts'
import { isShort, plain, request } from './words.ts'

export type ApplicationState = 'Pending' | 'Approved' | 'Rejected' | 'Withdrawn'
/** "Unpaid" is open and overdue together: what is owed. */
export type InvoiceState = 'Open' | 'Overdue' | 'Paid' | 'unpaid'

export type AccountsAsk =
  /** `all`: every one of them was to be approved, which is done one at a time. */
  | { job: 'list-applications'; status: ApplicationState; count?: true; all?: true }
  /** `which`: its number, or the business, person or store it is from. `end`: the one that waits longest, or the newest. `decide`: on its page. */
  | { job: 'find-application'; which: string; end?: 'oldest' | 'latest'; decide?: 'approve' | 'reject' }
  | { job: 'list-invoices'; state?: InvoiceState; company?: string; count?: true }
  /** `pays`: a payment is to be recorded, on the page. `company`: two stores can have the same number. `unclear`: what else was asked of it. */
  | { job: 'find-invoice'; number: string; company?: string; pays?: true; unclear?: string }
  /** `role`: as it was said, one or more. `name`: somebody who was named without an address. */
  | { job: 'invite-user'; emails: string[]; name?: string; role?: string }

export type BusinessAsk = SubscriptionAsk | AccountsAsk
export interface BusinessRead { ask: BusinessAsk; sure: boolean }
const ACCOUNTS = new Set<string>(['list-applications', 'find-application', 'list-invoices', 'find-invoice', 'invite-user'])
export const isBusinessAsk = (ask: { job: string }): ask is BusinessAsk => ACCOUNTS.has(ask.job) || isSubscriptionAsk(ask)

const EMAIL = /[^\s@,;<>()“”"]+@[^\s@,;<>()“”"]+\.[^\s@,;<>()“”".]+(?:\.[^\s@,;<>()“”".]+)*/g
const emailsIn = (t: string): string[] => [...new Set([...t.matchAll(EMAIL)].map(([email]) => email.toLowerCase()))]
/** A business can be called almost anything: up to six words, the first of them none of the sentence around it. */
const BUSINESS = "[\\p{L}\\d][\\p{L}\\d&.'-]*(?: [\\p{L}\\d&][\\p{L}\\d&.'-]*){0,5}"
const NO_BUSINESS = /^(?:the|a|an|my|our|your|this|that|it|them|him|her|they|he|she|all|every|each|any|some|new|next|last|business|trade|wholesale|company|customer|store|shop|we|i|us|me|who|how|pending|waiting|open|overdue|unpaid|paid|total|much|first|second|third|status)$/i
function businessIn(words: string | undefined): string | null {
  const said = (words ?? '').trim().replace(/'s$/i, '')
  return said && new RegExp(`^${BUSINESS}$`, 'u').test(said) && !NO_BUSINESS.test(said.split(' ')[0]!) ? said : null
}

// ── Applications ─────────────────────────────────────────────────────────────

const APPLICATION = '(?:(?:(?:business|trade|wholesale|b2b)(?: account)?|account) )?applications?'
const TA = '(ta-\\d{3,})'
const DECIDES: Array<[RegExp, 'approve' | 'reject']> = [[/^(?:approve|accept)\b\s*/i, 'approve'], [/^(?:reject|decline|turn down|refuse|deny)\b\s*/i, 'reject']]
const LOOKS = /^(?:show|open|find|see|view|get|review|check|look at|what(?:'s| is)|how(?:'s| is)|tell me about|summari[sz]e)\b(?: me| us)?\s*(?:(?:the )?status (?:of|for) )?/i

function applicationIn(t: string): BusinessRead | null {
  const decided = DECIDES.find(([pattern]) => pattern.test(t))
  const decide = decided?.[1]
  const rest = decided ? t.replace(decided[0], '') : LOOKS.test(t) ? t.replace(LOOKS, '') : null
  const one = (which: string, sure = true, end?: 'oldest' | 'latest'): BusinessRead => ({ ask: { job: 'find-application', which, ...(end ? { end } : {}), ...(decide ? { decide } : {}) }, sure })
  if (new RegExp(`^${TA}$`, 'i').test(t)) return one(t.toUpperCase())
  if (rest !== null) {
    const number = new RegExp(`^(?:the )?(?:${APPLICATION} )?${TA}$`, 'i').exec(rest)?.[1]
    if (number) return one(number.toUpperCase())
    const end = new RegExp(`^(?:the )?(oldest|longest waiting|latest|newest|most recent|last) ${APPLICATION}$`, 'i').exec(rest)?.[1]
    if (end) return one('', true, /^(?:oldest|longest)/i.test(end) ? 'oldest' : 'latest')
    const named = businessIn(new RegExp(`^(?:the )?(.+?)(?:'s|(?<=s)')? ${APPLICATION}$`, 'i').exec(rest)?.[1]) ?? businessIn(new RegExp(`^(?:the |an? )?${APPLICATION} (?:from|of|by|for|on|at) (?:the )?(.+)$`, 'i').exec(rest)?.[1])
    if (named && !/^(?:rejected|approved|withdrawn|pending|waiting|open|new)$/i.test(named)) return one(named)
    if (decide && new RegExp(`^(?:all|every|each)(?: (?:of )?(?:the|my|our))?(?: (?:pending|waiting|open))? ${APPLICATION}$`, 'i').test(rest)) return { ask: { job: 'list-applications', status: 'Pending', all: true }, sure: true }
    // "Approve Riverbend Strength": a business, when there is one of that name.
    if (decide && businessIn(rest)) return one(businessIn(rest)!, false)
  }
  // "Who applied for a business account?", "any new business accounts to approve?"
  if (/^(?:who|which (?:business(?:es)?|compan(?:y|ies))|has (?:any(?:one|body))) (?:has |have )?(?:just )?applied\b(?: (?:for|to) .*)?$/i.test(t)
    || /^(?:any|are there(?: any)?|do (?:we|i) have(?: any)?|which|show(?: me)?)(?: new)? (?:business|trade|wholesale|b2b) (?:accounts?|customers?) (?:to (?:approve|review)|waiting(?: for .*)?)$/i.test(t)) return { ask: { job: 'list-applications', status: 'Pending' }, sure: true }
  const list = new RegExp(`^(?:(how many)|which|what|any|show(?: me)?|list|see|view|are there(?: any)?|do (?:we|i) have(?: any)?)\\s+(?:(?:the|new|open|my|our|all)\\s+)*(?:(pending|waiting|unanswered|approved|rejected|withdrawn)\\s+)?${APPLICATION}(?:\\s+(.+))?$`, 'i').exec(t)
  if (!list) return null
  const [, many, before, after = ''] = list
  const from = businessIn(/^(?:from|of|by|for|on|at) (?:the )?(.+)$/i.exec(after)?.[1])
  if (from) return one(from)
  const state = `${before ?? ''} ${after}`
  const status: ApplicationState = /\brejected\b/i.test(state) ? 'Rejected' : /\bapproved\b/i.test(state) ? 'Approved' : /\bwithdrawn\b/i.test(state) ? 'Withdrawn' : 'Pending'
  if (!/^(?:|(?:(?:are|is|still|were|do we have|have been|do i have|there|that|to|we|i|have|need(?:s)?|come in|came in|waiting|pending|open|review|approve|rejected|approved|withdrawn|me|for|approval|an answer)\s*)+)$/i.test(after)) return null
  // Without a word of how they stand it is the page: "Show business applications".
  if (!many && !before && !after && !/^(?:any|are there|do)\b/i.test(t)) return null
  return { ask: { job: 'list-applications', status, ...(many ? { count: true as const } : {}) }, sure: true }
}

// ── Invoices ─────────────────────────────────────────────────────────────────

const INV = /\b(?:invoice (?:number |no\.? )?#?)?(inv-\d{3,})\b/i
const INVOICE_STATES: Array<[RegExp, InvoiceState]> = [[/\b(?:overdue|late|past due)\b/i, 'Overdue'], [/\b(?:unpaid|outstanding|not (?:yet )?paid|still (?:to be )?(?:paid|due|open)|owed)\b/i, 'unpaid'], [/\bopen\b/i, 'Open'], [/\bpaid\b/i, 'Paid']]
/** What is done with an invoice that Da Vinci does not do. */
const DOES_MORE = /^(?:cancel|void|delete|remove|send|remind|e-?mail|chase|refund|credit|change|edit|update|print|download|dispute|extend|move|split|write off|reopen|re-?send)\b/i
const PAYS = /^(?:mark|set) .+ (?:as )?paid\b|^(?:record|add|enter|log|register) (?:a |the )?payment\b|\b(?:has |have |just )?(?:been )?paid (?:the |this |their )?(?:invoice )?inv-\d+|\binv-\d+(?: (?:of|for|from) .+?)? (?:is|was|has been|got)(?: now)? paid$/i
function invoiceIn(t: string): BusinessRead | null {
  // What Maropost bills the merchant is on the Billing page.
  if (/\b(?:maropost|billing|my (?:last |latest )?invoices?|plan|subscription)\b/i.test(t)) return null
  const list = (state?: InvoiceState, company?: string | null, count?: boolean, sure = true): BusinessRead => ({ ask: { job: 'list-invoices', ...(state ? { state } : {}), ...(company ? { company } : {}), ...(count ? { count: true as const } : {}) }, sure })
  const at = INV.exec(t)
  if (at) {
    if (!isShort(t, 16)) return null
    const asks = /^(?:is|was|has|have|did|when|why|who|what)\b/i.test(t)
    const pays = PAYS.test(t) && !asks
    const company = businessIn(/^\s*(?:of|for|from|by|at) (.+?)(?: (?:as|is|was|has been) (?:now )?paid)?$/i.exec(t.slice(at.index + at[0].length))?.[1])
    const amount = pays ? /[$€£]\s?\d[\d,.]*|\b\d[\d,.]* (?:dollars|euros?|pounds)\b/i.exec(t)?.[0] : undefined
    const unclear = DOES_MORE.test(t) ? t : amount
    return { ask: { job: 'find-invoice', number: at[1]!.toUpperCase(), ...(company ? { company } : {}), ...(pays ? { pays: true as const } : {}), ...(unclear ? { unclear } : {}) }, sure: true }
  }
  if (/^(?:who|which (?:compan(?:y|ies)|customers?|business(?:es)?)) (?:still )?owes? (?:us|me)(?: (?:money|anything))?$|^(?:how much|what) (?:are we|am i|is) (?:still )?owed(?: to us)?$|^how much (?:money )?(?:do|does) (?:companies|customers|everyone|they) (?:still )?owe (?:us|me)$/i.test(t)
    || /^(?:who|which (?:compan(?:y|ies)|business(?:es)?)) (?:has|have)(?:n't| not) (?:yet )?paid(?: (?:us|me))?(?: yet)?$/i.test(t)) return list('unpaid')
  const owes = businessIn(/^(?:how much|what) (?:does|do) (.+?) (?:still )?owe(?: (?:us|me))?$/i.exec(t)?.[1] ?? /^(?:does|do) (.+?) (?:still )?owe (?:us|me)(?: (?:money|anything))?$/i.exec(t)?.[1])
  if (owes) return list('unpaid', owes)
  // "How much did Emma pay?" can be asked of any customer: a company, when there is one called that.
  const has = businessIn(/^(?:what|how much|which invoices) (?:did|does|has|have) (.+?) (?:pay|paid)(?: us)?$/i.exec(t)?.[1])
  if (has) return list('Paid', has, false, false)
  const paid = businessIn(/^(?:has|have|did) (.+?) (?:paid|pay)(?: (?:us|yet|their invoices?|its invoices?))*$/i.exec(t)?.[1])
  if (paid) return list('unpaid', paid, false, false)
  const whose = /^(?:show(?: me)?|list|see|view|find|open|any) (?:the )?(.+?)(?:'s|(?<=s)') (?:(overdue|late|unpaid|outstanding|open|paid) )?(?:(?:trade|b2b) )?invoices$/i.exec(t)
  if (whose && businessIn(whose[1])) return list(INVOICE_STATES.find(([pattern]) => pattern.test(whose[2] ?? ''))?.[1], businessIn(whose[1]))
  const found = /^(?:(how many)|which|what|any|show(?: me)?|list|see|view|are there(?: any)?|do (?:we|i) have(?: any)?)\s+(.*?)(?:\b(?:trade|b2b|company) )?invoices\b\s*(.*)$/i.exec(t) ?? /^()()(?:the )?invoices (.*)$/i.exec(t)
  if (!found) return null
  const [, many, before = '', after = ''] = found
  const state = INVOICE_STATES.find(([pattern]) => pattern.test(`${before} ${after}`))
  const left = `${before} ${after}`.replace(state?.[0] ?? /$^/, ' ').replace(/\b(?:the|all|our|are|is|do|we|have|that|which|still|there|not|yet|to|us|right|now|currently)\b/gi, ' ').replace(/\s+/g, ' ').trim()
  const company = businessIn(/^(?:for|of|from|by|at) (.+)$/i.exec(left)?.[1])
  if ((left && !company) || (!state && !company && !many)) return null
  return list(state?.[1], company, !!many)
}

// ── An invitation ────────────────────────────────────────────────────────────

const PEOPLE = '(?:user|colleague|teammate|team ?member|co-?worker|employee|person|somebody|someone|staff(?: member)?|agent)s?'
const NO_USER = /\b(?:contacts?|customers?|subscribers?|shoppers?|buyers?|recipients?|vips?|members? of|list|segment|newsletter|sale|event|webinar|review|audience|companies|company)\b/i
const TO_US = '(?:to|into|on) (?:my|our|the|this) (?:account|team|workspace|maropost|store|shop|company)'
function inviteIn(t: string): BusinessRead | null {
  const emails = emailsIn(t)
  const invites = /^(?:invite|send (?:an? )?(?:invite|invitation) to|(?:an? )?(?:invite|invitation) (?:for|to))\b\s*(.*)$/i.exec(t)?.[1]
  const adds = /^(?:add|give|set up|create)\s+(.*)$/i.exec(t)?.[1]
  const said = invites ?? adds
  if (said === undefined || NO_USER.test(t.replace(EMAIL, ' '))) return null
  const words = said.replace(EMAIL, ' @ ').replace(/@(?:\s*(?:,|and|&)\s*@)+/g, '@').replace(/\s+/g, ' ').trim()
  const invite = (role?: string, name?: string | null): BusinessRead => ({ ask: { job: 'invite-user', emails, ...(name ? { name } : {}), ...(role ? { role } : {}) }, sure: true })
  const roleOf = (role: string) => role.trim().replace(/^(?:an?|the) /i, '').replace(/ (?:role|access|rights|permissions?)$/i, '').trim()
  // "Give tom@example.com read-only access".
  if (/^give\b/i.test(t)) {
    const given = /^@ (?:the )?(.+?) (?:access|role|rights|permissions?)$/i.exec(words)?.[1]
    return given && emails.length ? invite(roleOf(given)) : null
  }
  const parts = new RegExp(`^(@|(?:(?:an?|another|one|my|our|the|new) )*${PEOPLE}(?:,? @)?|${NAME}(?:,? @)?)( ${TO_US})?(?:,? (?:as|with) (.+?))?( ${TO_US})?$`, 'iu').exec(words)
  if (!parts) return null
  const [, whom = '', to, role, toUs] = parts
  if (role?.includes('@')) return null
  const isSomebody = new RegExp(`${PEOPLE}(?:,? @)?$`, 'i').test(whom)
  const own = to ?? toUs ?? ''
  // "Add tom@example.com" alone, or to the store, can be a customer; "add Tom" is nothing. An invitation needs no more words.
  if (invites === undefined && !(isSomebody ? /\b(?:user|team|colleague|co-?worker|employee|staff)/i.test(whom) : whom.endsWith('@') && (role || /(?:account|team|workspace|maropost)$/i.test(own)))) return null
  const name = whom === '@' || isSomebody ? null : whom.replace(/,? @$/, '')
  // "Invite Tom": with a role, an address, or to the account. "Invite friends" is neither.
  if (name && !role && !own && !emails.length) return null
  return invite(role ? roleOf(role) : undefined, name)
}

/** A request about subscriptions, business accounts or an invitation, or null. */
export function businessAsked(text: string, now: Date): BusinessRead | null {
  const t = request(text).replace(/[“”"]/g, '')
  if (!t || /^(?:how (?:do|can|to|should)|take me|go to|where|why (?:do|should)|write|draft)\b/i.test(t)) return null
  return subscriptionAsked(text, now) ?? applicationIn(t) ?? invoiceIn(t) ?? inviteIn(t)
}

// ── Written out ──────────────────────────────────────────────────────────────

const and = (words: readonly string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0] ?? '')
export const inviteSaid = ({ emails, name, role }: Extract<AccountsAsk, { job: 'invite-user' }>): string =>
  `Invite ${emails.length ? and(emails) : name ?? 'a new user'}${role ? ` as ${/^[aeiou]/i.test(role) ? 'an' : 'a'} ${role}` : name && !emails.length ? ' to my account' : ''}`
export const applicationSaid = (number: string, decide?: 'approve' | 'reject'): string => `${decide === 'approve' ? 'Approve' : decide === 'reject' ? 'Reject' : 'Show'} application ${number}`
export const invoiceSaid = (number: string, company = '', pays = false): string => `${pays ? 'Mark' : 'Show'} invoice ${number}${company ? ` of ${company}` : ''}${pays ? ' as paid' : ''}`

// ── What is said next ────────────────────────────────────────────────────────

/** Asks something, or something else: no role. */
const NO_ROLE = /^(?:how|what|which|who|why|when|where|can|could|do|does|did|is|are|show|list|open|find|give|tell|skip|pause|cancel|create|make (?!(?:him|her|them)\b)|i (?:don't|do not|am|'m)|don't|not|no|none|never ?mind)\b/i
/** The answer to a question of these jobs. `of`: what was listed with it. */
export function businessAnswered(ask: BusinessAsk, slot: string, answer: string, now: Date, of: readonly string[] = []): BusinessAsk | null {
  if (isSubscriptionAsk(ask)) return subscriptionAnswered(ask, slot, answer, now, of)
  const t = request(answer)
  if (slot === 'which') {
    // Each of those that were listed is a request in full.
    const picked = placeIn(t, of)
    if (picked) return businessAsked(picked, now)?.ask ?? null
    const said = businessIn(t.replace(/^(?:(?:it's|its|it is|the one|i mean) )*(?:(?:for|of|from) )?(?:the )?/i, '').replace(/ one$/i, ''))
    if (!said || !isShort(t, 7)) return null
    return ask.job === 'find-invoice' ? { ...ask, company: said } : ask.job === 'find-application' ? { ...ask, which: said } : null
  }
  if (ask.job !== 'invite-user') return null
  if (slot === 'email') {
    const emails = emailsIn(t)
    return emails.length ? { ...ask, emails } : null
  }
  if (slot !== 'role' || !isShort(t, 8) || t.includes('@')) return null
  const role = placeIn(t, of) ?? t.replace(/^(?:(?:he|she|they)(?:'s|'re| is| are| will be) )?(?:(?:as|with|make (?:him|her|them)|the|an?) )*/i, '').replace(/ (?:role|access|rights)$/i, '').trim()
  return role && !NO_ROLE.test(role) ? { ...ask, role } : null
}

const APPLICATION_ABOUT = /^(?:Show|Approve|Reject) application (TA-\d+)$/
const INVOICE_ABOUT = /^(?:Show|Mark) invoice (INV-\d+)(?: of (.+?))?(?: as paid)?$/
const LIST_ABOUT = /^(Subscriptions|Applications|Invoices): (.+)$/
export const listAbout = (what: 'Subscriptions' | 'Applications' | 'Invoices', of: readonly string[]): string => `${what}: ${of.join('; ')}`
export const isBusinessAbout = (about: string): boolean => isSubscriptionAbout(about) || APPLICATION_ABOUT.test(about) || INVOICE_ABOUT.test(about) || LIST_ABOUT.test(about)
/** "Approve it", "it's paid", "open the first one": of what `about` names. Null when it is about something else. */
export function businessFollowOn(text: string, about: string, now: Date): string | null {
  if (isSubscriptionAbout(about)) return subscriptionFollowOn(text, about, now)
  const t = request(text).replace(/^(?:(?:ok|okay|and|then|now|yes)[ ,]+)+/i, '')
  const [, what, listed] = LIST_ABOUT.exec(about) ?? []
  if (what && listed) {
    const [, before = '', place, after = ''] = /^(.*?)\b(?:the )?((?:first|second|third|fourth|last)(?: one)?|(?:first|second|third|fourth|last) (?:invoice|application|subscription))\b(.*)$/i.exec(t) ?? []
    const one = place ? placeIn(place.replace(/ (?:invoice|application|subscription)$/i, ''), listed.split('; ')) : undefined
    if (!one) return null
    const noun = { Subscriptions: 'subscription', Applications: 'application', Invoices: 'invoice' }[what]!
    return `${before.trim() || 'Show'} ${noun} ${one}${after}`
  }
  const application = APPLICATION_ABOUT.exec(about)?.[1]
  if (application) {
    const verb = /^(approve|accept|reject|decline|open|show|review) (?:it|this|that|them|this one|the application)$/i.exec(t)?.[1]?.toLowerCase()
    return verb ? applicationSaid(application, /^(?:approve|accept)$/.test(verb) ? 'approve' : /^(?:reject|decline)$/.test(verb) ? 'reject' : undefined) : null
  }
  const [, invoice, company] = INVOICE_ABOUT.exec(about) ?? []
  if (!invoice) return null
  if (/^(?:mark|set) (?:it|this|that|them) (?:as )?paid$|^(?:it|that|this)(?:'s| is| was| has been) paid(?: now)?$|^(?:they|he|she|we) (?:have |has |'ve |got )?(?:just )?paid(?: (?:it|us|me))?$|^(?:record|add|enter|log) (?:a |the |their )?payment$/i.test(t)) return invoiceSaid(invoice, company, true)
  return /^(?:open|show) (?:it|this|that)$/i.test(t) ? invoiceSaid(invoice, company) : null
}

/** "Invite ann@example.com as campaign manager and bob@example.com as stock counter": one of them at a time. */
const TWO_INVITES = /^((?:invite|add)\s+[^\s@]+@\S+\s+(?:as|with)\s+[^@]+?)\s*(?:,|\band\b)\s*(?:invite |add )?([^\s@]+@\S+\s+(?:as|with)\s+.+)$/i
/** Two requests in one message, when the first of them is one of these jobs: "cancel Emma's subscription and pause Olivia's subscription". */
export function businessParts(text: string, now: Date, isRequest: (text: string) => boolean): { first: string; next: string | null } | null {
  const invites = TWO_INVITES.exec(text.trim())
  if (invites) return { first: invites[1]!, next: `Invite ${invites[2]!.replace(/[.!]+$/, '')}` }
  for (const at of text.matchAll(/(?:\s*(?:[,;]|[.!?](?=\s))\s*(?:(?:and|then|also)\s+)*|\s+(?:and|then)\s+(?:(?:then|also)\s+)*)/gi)) {
    const [first, next] = [text.slice(0, at.index).trim(), text.slice(at.index + at[0].length).trim().replace(/[.!]+$/, '')]
    if (first && next && businessAsked(first, now)?.sure && (businessAsked(next, now)?.sure || isRequest(next))) return { first, next: next[0]!.toUpperCase() + next.slice(1) }
  }
  return businessAsked(text, now)?.sure ? { first: text, next: null } : null
}

// ── What the advisor wrote ───────────────────────────────────────────────────

/** A request the advisor wrote out, without a person, an address, a number or a day that nobody mentioned. What is left out is asked for. */
export function withoutUnsaidBusiness(ask: BusinessAsk, text: string, said: string, talk: string): string {
  const known = plain(talk).toLowerCase()
  const isKnown = (name: string) => name.toLowerCase().split(/\s+/).some((word) => word.length > 2 && known.includes(word.replace(/s$/, '')))
  if (ask.job === 'invite-user') {
    const emails = ask.emails.filter((email) => known.includes(email))
    // A role in another language was written in English: it is kept, since the card shows it before anything is sent.
    return emails.length === ask.emails.length ? text : inviteSaid({ ...ask, emails })
  }
  if (ask.job === 'find-application') return !ask.which || (/^TA-/.test(ask.which) ? known.includes(ask.which.toLowerCase()) : isKnown(ask.which)) ? text : 'Which applications are waiting?'
  if (ask.job === 'find-invoice') return known.includes(ask.number.toLowerCase()) || known.includes(ask.number.replace(/\D/g, '')) ? text : 'Show unpaid invoices'
  if (ask.job === 'list-invoices') return !ask.company || isKnown(ask.company) ? text : `Show ${ask.state?.toLowerCase() ?? 'unpaid'} invoices`
  if (!('who' in ask)) return text
  const who = ask.who?.by === 'number' ? (known.includes(ask.who.number.toLowerCase()) ? ask.who : null) : ask.who?.by === 'customer' ? (isKnown(ask.who.name) ? ask.who : null) : ask.who
  // A day it moves to has to be in the merchant's own words.
  const moves = ask.job === 'change-subscription' && ask.what === 'move'
  const isDated = !moves || !(ask.to || ask.by !== undefined || ask.months !== undefined) || /\d|\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b|\b(?:days?|weeks?|months?|tomorrow|end of|christmas|new year|lunes|martes|semanas?|d[ií]as?|mes|woche|wochen|tage?|monat|semaine|jours?|mois)\b/i.test(said)
  if (who === ask.who && isDated) return text
  const { to: _to, by: _by, months: _months, later: _later, ...rest } = ask as Extract<SubscriptionAsk, { job: 'change-subscription' }>
  return subscriptionSaid({ ...(isDated ? ask : rest), who } as Exclude<SubscriptionAsk, { job: 'list-subscriptions' }>)
}
