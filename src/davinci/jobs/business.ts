// Business accounts and the people who sign in: applications that wait, trade invoices and what is owed, and an invitation.
// Da Vinci looks these up and opens the page that finishes them: approving, recording a payment and inviting are done there.
// Only the words are read here; the rest is in src/composables/useDaVinciBusiness.ts. Pure — see tests/davinci/business.test.ts.

import { NAME, isSubscriptionAbout, isSubscriptionAsk, subscriptionAnswered, subscriptionAsked, subscriptionFollowOn, subscriptionSaid, type SubscriptionAsk } from './subscriptions.ts'
import { isShort, plain, request } from './words.ts'

export type ApplicationState = 'Pending' | 'Approved' | 'Rejected' | 'Withdrawn'
/** "Unpaid" is open and overdue together: what is owed. */
export type InvoiceState = 'Open' | 'Overdue' | 'Paid' | 'unpaid'

export type AccountsAsk =
  /** `all`: every one of them was to be approved, which is done one at a time. */
  | { job: 'list-applications'; status: ApplicationState; count?: true; all?: true }
  /** `which`: its number, or the business or person who sent it. `decide`: what is to be done with it, on its page. */
  | { job: 'find-application'; which: string; decide?: 'approve' | 'reject' }
  | { job: 'list-invoices'; state?: InvoiceState; company?: string; count?: true }
  /** `pays`: a payment is to be recorded, on the page. */
  | { job: 'find-invoice'; number: string; pays?: true }
  /** `role`: as it was said. `name`: somebody who was named without an address. */
  | { job: 'invite-user'; emails: string[]; name?: string; role?: string }

export type BusinessAsk = SubscriptionAsk | AccountsAsk
export interface BusinessRead { ask: BusinessAsk; sure: boolean }
const ACCOUNTS = new Set<string>(['list-applications', 'find-application', 'list-invoices', 'find-invoice', 'invite-user'])
export const isBusinessAsk = (ask: { job: string }): ask is BusinessAsk => ACCOUNTS.has(ask.job) || isSubscriptionAsk(ask)

const EMAIL = /[^\s@,;<>()“”"]+@[^\s@,;<>()“”"]+\.[^\s@,;<>()“”".]+(?:\.[^\s@,;<>()“”".]+)*/g
/** A business can be called almost anything: up to five words, none of them of the sentence around it. */
const BUSINESS = "[\\p{L}\\d][\\p{L}\\d&.'-]*(?: [\\p{L}\\d&][\\p{L}\\d&.'-]*){0,4}"
const NO_BUSINESS = /^(?:the|a|an|my|our|your|this|that|it|them|all|every|each|any|some|new|next|last|latest|first|business|trade|wholesale|company|customer|store|shop|we|i|us|me|who|how|pending|waiting|open|overdue|unpaid|paid|total|much)$/i
function businessIn(words: string | undefined): string | null {
  const said = (words ?? '').trim().replace(/'s$/i, '')
  return said && new RegExp(`^${BUSINESS}$`, 'u').test(said) && !NO_BUSINESS.test(said.split(' ')[0]!) ? said : null
}

// ── Applications ─────────────────────────────────────────────────────────────

const APPLICATION = '(?:(?:(?:business|trade|wholesale|b2b)(?: account)?|account) )?applications?'
const TA = /\b(ta-\d{3,})\b/i
const DECIDES: Array<[RegExp, 'approve' | 'reject']> = [[/^(?:approve|accept)\b\s*/i, 'approve'], [/^(?:reject|decline|turn down|refuse|deny)\b\s*/i, 'reject']]
const LOOKS = /^(?:show|open|find|see|view|get|review|check|look at|what(?:'s| is)|tell me about|summari[sz]e)\b(?: me| us)?\s*/i

function applicationIn(t: string): BusinessRead | null {
  const decided = DECIDES.find(([pattern]) => pattern.test(t))
  const decide = decided?.[1]
  const rest = decided ? t.replace(decided[0], '') : LOOKS.test(t) ? t.replace(LOOKS, '') : null
  const one = (which: string, sure = true): BusinessRead => ({ ask: { job: 'find-application', which, ...(decide ? { decide } : {}) }, sure })
  if (new RegExp(`^${TA.source}$`, 'i').test(t)) return one(t.toUpperCase())
  if (rest !== null) {
    const number = new RegExp(`^(?:the )?(?:${APPLICATION} )?${TA.source}$`, 'i').exec(rest)?.[1]
    if (number) return one(number.toUpperCase())
    const named = businessIn(new RegExp(`^(?:the )?(.+?)(?:'s|(?<=s)')? ${APPLICATION}$`, 'i').exec(rest)?.[1]) ?? businessIn(new RegExp(`^(?:the |an? )?${APPLICATION} (?:from|of|by|for) (.+)$`, 'i').exec(rest)?.[1])
    if (named && !/^(?:rejected|approved|withdrawn|pending|waiting|open|new)$/i.test(named)) return one(named)
    // "Approve Riverbend Strength": a business, when there is one of that name.
    if (decide && /^\p{Lu}/u.test(rest) && businessIn(rest)) return one(businessIn(rest)!, false)
    if (decide && new RegExp(`^(?:all|every|each)(?: (?:of )?(?:the|my|our))?(?: (?:pending|waiting|open))? ${APPLICATION}$`, 'i').test(rest)) return { ask: { job: 'list-applications', status: 'Pending', all: true }, sure: true }
  }
  // "Who applied for a business account?", "any new business accounts to approve?"
  if (/^(?:who|which (?:business(?:es)?|compan(?:y|ies))|has (?:any(?:one|body))) (?:has |have )?(?:just )?applied\b(?: (?:for|to) .*)?$/i.test(t)
    || /^(?:any|are there(?: any)?|do (?:we|i) have(?: any)?|which|show(?: me)?)(?: new)? (?:business|trade|wholesale|b2b) (?:accounts?|customers?) (?:to (?:approve|review)|waiting(?: for .*)?)$/i.test(t)) return { ask: { job: 'list-applications', status: 'Pending' }, sure: true }
  const list = new RegExp(`^(?:(how many)|which|what|any|show(?: me)?|list|see|view|are there(?: any)?|do (?:we|i) have(?: any)?)\\s+(?:(?:the|new|open|my|our|all)\\s+)*(?:(pending|waiting|unanswered|approved|rejected|withdrawn)\\s+)?${APPLICATION}(?:\\s+(.+))?$`, 'i').exec(t)
  if (!list) return null
  const [, many, before, after = ''] = list
  const state = `${before ?? ''} ${after}`
  const status: ApplicationState = /\brejected\b/i.test(state) ? 'Rejected' : /\bapproved\b/i.test(state) ? 'Approved' : /\bwithdrawn\b/i.test(state) ? 'Withdrawn' : 'Pending'
  if (!/^(?:|(?:(?:are|is|still|were|do we have|have been|do i have|there|that|to|we|i|have|need(?:s)?|come in|came in|waiting|pending|open|review|approve|rejected|approved|withdrawn|me|for|approval|an answer)\s*)+)$/i.test(after)) return null
  // Without a word of how they stand it is the page: "Show business applications".
  if (!many && !before && !after && !/^(?:any|are there|do)\b/i.test(t)) return null
  return { ask: { job: 'list-applications', status, ...(many ? { count: true as const } : {}) }, sure: true }
}

// ── Invoices ─────────────────────────────────────────────────────────────────

const INV = /\b(inv-\d{3,})\b/i
const INVOICE_STATES: Array<[RegExp, InvoiceState]> = [[/\b(?:overdue|late|past due)\b/i, 'Overdue'], [/\b(?:unpaid|outstanding|not (?:yet )?paid|still (?:to be )?(?:paid|due|open)|owed)\b/i, 'unpaid'], [/\bopen\b/i, 'Open'], [/\bpaid\b/i, 'Paid']]
function invoiceIn(t: string): BusinessRead | null {
  // What Maropost bills the merchant is on the Billing page.
  if (/\b(?:maropost|billing|my (?:last |latest )?invoices?|plan|subscription)\b/i.test(t)) return null
  const list = (state?: InvoiceState, company?: string | null, count?: boolean, sure = true): BusinessRead => ({ ask: { job: 'list-invoices', ...(state ? { state } : {}), ...(company ? { company } : {}), ...(count ? { count: true as const } : {}) }, sure })
  const number = INV.exec(t)?.[1]?.toUpperCase()
  if (number) {
    const pays = /^(?:mark|set) .+ (?:as )?paid$|^(?:record|add|enter|log|register) (?:a |the )?payment\b|\b(?:has|have|was|were) (?:just )?(?:paid|been paid)\b(?!\?)/i.test(t) && !/^(?:is|was|has|have)\b/i.test(t)
    return isShort(t, 9) ? { ask: { job: 'find-invoice', number, ...(pays ? { pays: true as const } : {}) }, sure: true } : null
  }
  if (/^(?:who|which (?:compan(?:y|ies)|customers?|business(?:es)?)) (?:still )?owes? (?:us|me)(?: (?:money|anything))?$|^(?:how much|what) (?:are we|am i|is) (?:still )?owed(?: to us)?$|^how much (?:money )?(?:do|does) (?:companies|customers|everyone|they) (?:still )?owe (?:us|me)$/i.test(t)) return list('unpaid')
  const owes = businessIn(/^(?:how much|what) (?:does|do) (.+?) (?:still )?owe(?: (?:us|me))?$/i.exec(t)?.[1])
  if (owes) return list('unpaid', owes)
  const has = businessIn(/^(?:what|how much|which invoices) (?:did|does|has|have) (.+?) (?:pay|paid)(?: us)?$/i.exec(t)?.[1])
  if (has) return list('Paid', has)
  const paid = businessIn(/^(?:has|have|did) (.+?) (?:paid|pay)(?: (?:us|yet|their invoices?|its invoices?))*$/i.exec(t)?.[1])
  if (paid && /^\p{Lu}/u.test(paid)) return list('unpaid', paid, false, false)
  const whose = businessIn(/^(?:show(?: me)?|list|see|view|find|open|any) (?:the )?(.+?)(?:'s|(?<=s)') (?:(?:trade|b2b) )?invoices$/i.exec(t)?.[1])
  if (whose) return list(undefined, whose)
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
const TO_US = /^(?: ?(?:to|into|on) (?:my|our|the|this) (?:account|team|store|shop|workspace|maropost|company))?$/i
function inviteIn(t: string): BusinessRead | null {
  const emails = [...new Set([...t.matchAll(EMAIL)].map(([email]) => email.toLowerCase()))]
  const invites = /^(?:invite|send (?:an? )?(?:invite|invitation) to|(?:an? )?(?:invite|invitation) (?:for|to))\b\s*(.*)$/i.exec(t)?.[1]
  const adds = /^(?:add|give|set up|create)\s+(.*)$/i.exec(t)?.[1]
  const said = invites ?? adds
  if (said === undefined || NO_USER.test(t.replace(EMAIL, ' '))) return null
  const words = said.replace(EMAIL, ' @ ').replace(/@(?:\s*(?:,|and|&)\s*@)+/g, '@').replace(/\s+/g, ' ').trim()
  const invite = (role?: string, name?: string | null): BusinessRead => ({ ask: { job: 'invite-user', emails, ...(name ? { name } : {}), ...(role ? { role } : {}) }, sure: true })
  const roleOf = (role: string) => role.trim().replace(/^(?:an?|the) /i, '').replace(/ (?:role|access|rights|permissions?)$/i, '').trim()
  // "Give tom@example.com read-only access".
  const given = /^give\b/i.test(t) ? /^@ (?:the )?(.+?) (?:access|role|rights|permissions?)$/i.exec(words)?.[1] : undefined
  if (/^give\b/i.test(t)) return given && emails.length ? invite(roleOf(given)) : null
  const parts = new RegExp(`^(@|(?:(?:an?|another|one|my|the|new) )*${PEOPLE}|${NAME})((?: (?:to|into|on) (?:my|our|the|this) (?:account|team|store|shop|workspace|company))?)(?: (?:as|with) (.+?))?((?: (?:to|into|on) (?:my|our|the|this) (?:account|team|store|shop|workspace|company))?)$`, 'iu').exec(words)
  if (!parts) return null
  const [, whom, , role] = parts
  const isSomebody = new RegExp(`${PEOPLE}$`, 'i').test(whom!)
  // "Add tom@example.com" alone can be a contact; "add Tom" is nothing. An invitation needs no more words.
  if (invites === undefined && !(isSomebody || (whom === '@' && (role || !TO_US.test('x') || parts[2] || parts[4])))) return null
  if (invites === undefined && isSomebody && !/\b(?:user|team|colleague|co-?worker|employee|staff)/i.test(whom!)) return null
  const name = whom === '@' || isSomebody ? null : whom!
  // "Invite Tom": with a role, or to the account. "Invite friends" is neither.
  if (name && !role && !parts[2] && !parts[4]) return null
  return invite(role ? roleOf(role) : undefined, name)
}

/** A request about subscriptions, business accounts or an invitation, or null. */
export function businessAsked(text: string, now: Date): BusinessRead | null {
  const t = request(text)
  if (!t || /^(?:how (?:do|can|to|should)|take me|go to|where|why (?:do|should)|write|draft)\b/i.test(t)) return null
  return subscriptionAsked(text, now) ?? applicationIn(t) ?? invoiceIn(t) ?? inviteIn(t)
}

// ── Written out, and what is said next ───────────────────────────────────────

const and = (words: readonly string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0] ?? '')
export const inviteSaid = ({ emails, name, role }: Extract<AccountsAsk, { job: 'invite-user' }>): string =>
  `Invite ${emails.length ? and(emails) : name ?? 'a new user'}${role ? ` as ${/^[aeiou]/i.test(role) ? 'an' : 'a'} ${role}` : name && !emails.length ? ' to my account' : ''}`

/** The answer to a question of these jobs. */
export function businessAnswered(ask: BusinessAsk, slot: string, answer: string, now: Date, of: readonly string[] = []): BusinessAsk | null {
  if (isSubscriptionAsk(ask)) return subscriptionAnswered(ask, slot, answer, now, of)
  if (ask.job !== 'invite-user') return null
  const t = request(answer)
  if (slot === 'email') {
    const emails = [...new Set([...t.matchAll(EMAIL)].map(([email]) => email.toLowerCase()))]
    return emails.length ? { ...ask, emails } : null
  }
  if (slot !== 'role' || !isShort(t, 7) || t.includes('@')) return null
  const role = t.replace(/^(?:(?:as|with|make (?:him|her|them)|the|an?) )+/i, '').replace(/ (?:role|access|rights)$/i, '').trim()
  return role ? { ...ask, role } : null
}

export const isBusinessAbout = (about: string): boolean => isSubscriptionAbout(about)
export const businessFollowOn = (text: string, about: string, now: Date): string | null => subscriptionFollowOn(text, about, now)

/** Two requests in one message, when each of them is one of these jobs: "skip Emma's next delivery and pause Olivia's subscription". */
export function businessParts(text: string, now: Date, isRequest: (text: string) => boolean): { first: string; next: string | null } | null {
  const whole = businessAsked(text, now)
  if (whole?.sure && whole.ask.job !== 'change-subscription') return { first: text, next: null }
  for (const at of text.matchAll(/(?:\s*(?:[,;]|\.(?=\s))\s*(?:(?:and|then|also)\s+)*|\s+(?:and|then)\s+(?:(?:then|also)\s+)*)/gi)) {
    const [first, next] = [text.slice(0, at.index).trim(), text.slice(at.index + at[0].length).trim().replace(/[.!]+$/, '')]
    if (first && next && businessAsked(first, now)?.sure && (businessAsked(next, now) || isRequest(next))) return { first, next: next[0]!.toUpperCase() + next.slice(1) }
  }
  return whole?.sure ? { first: text, next: null } : null
}

/** A request the advisor wrote out, without a person, an address, a number or a day that nobody mentioned. What is left out is asked for. */
export function withoutUnsaidBusiness(ask: BusinessAsk, text: string, said: string, talk: string): string {
  const known = plain(talk).toLowerCase()
  const isKnown = (name: string) => name.toLowerCase().split(/\s+/).some((word) => word.length > 2 && known.includes(word))
  if (ask.job === 'invite-user') {
    const emails = ask.emails.filter((email) => known.includes(email))
    // A role in another language was written in English: it is kept, since the card shows it before anything is sent.
    return emails.length === ask.emails.length ? text : inviteSaid({ ...ask, emails })
  }
  if (ask.job === 'find-application') return /^TA-/.test(ask.which) ? (known.includes(ask.which.toLowerCase()) ? text : 'Which applications are waiting?') : isKnown(ask.which) ? text : 'Which applications are waiting?'
  if (ask.job === 'find-invoice') return known.includes(ask.number.toLowerCase()) || known.includes(ask.number.replace(/\D/g, '')) ? text : 'Show unpaid invoices'
  if (ask.job === 'list-invoices') return !ask.company || isKnown(ask.company) ? text : `Show ${ask.state?.toLowerCase() ?? 'unpaid'} invoices`
  if (!('who' in ask)) return text
  const who = ask.who?.by === 'number' ? (known.includes(ask.who.number.toLowerCase()) ? ask.who : null) : ask.who?.by === 'customer' ? (isKnown(ask.who.name) ? ask.who : null) : ask.who
  // A day it moves to has to be in the merchant's own words.
  const moves = ask.job === 'change-subscription' && ask.what === 'move'
  const isDated = !moves || !(ask.to || ask.by !== undefined) || /\d|\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b|\b(?:days?|weeks?|months?|tomorrow|end of|christmas|new year|lunes|martes|semanas?|d[ií]as?|mes|woche|wochen|tage?|monat|semaine|jours?|mois)\b/i.test(said)
  if (who === ask.who && isDated) return text
  const { to: _to, by: _by, ...rest } = ask as Extract<SubscriptionAsk, { job: 'change-subscription' }>
  return subscriptionSaid({ ...(isDated ? ask : rest), who } as Exclude<SubscriptionAsk, { job: 'list-subscriptions' }>)
}
