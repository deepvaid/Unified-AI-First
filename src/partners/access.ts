// A partner working in an account its merchant already has. The merchant gives the partner two numbers, the account's and
// an access code; with both the partner asks, and says what for, what it needs and who will come. The merchant decides:
// it lets the partner in, with that or with less, and can change or end it on any day. Pure, see model.ts.

import type { AccessLevel } from './apps.ts'
import type { Activity } from './activity.ts'
import { daysBetween } from './maropost.ts'
import type { TeamMember } from './office.ts'

/* ── What a partner can do in an account ── */

export const ACCOUNT_AREAS = [
  { id: 'store', label: 'Online store', detail: 'Themes, pages and menus' },
  { id: 'products', label: 'Products', detail: 'Products, prices, collections and stock' },
  { id: 'orders', label: 'Orders', detail: 'Orders, shipping and refunds', personal: true },
  { id: 'contacts', label: 'Contacts', detail: 'Names, emails, addresses and consent', personal: true },
  { id: 'marketing', label: 'Marketing', detail: 'Campaigns, journeys and forms' },
  { id: 'service', label: 'Service', detail: 'Tickets and replies', personal: true },
  { id: 'reports', label: 'Reports', detail: 'Dashboards and analytics' },
  { id: 'apps', label: 'Apps', detail: 'The apps in the account and their settings' },
] as const
export type AccountArea = (typeof ACCOUNT_AREAS)[number]['id']
export type AccountRights = Record<AccountArea, AccessLevel>

/** What no partner ever gets, whatever it asks for. */
export const NEVER = 'Billing, users and payouts are never part of it.'

export const noRights = (): AccountRights => ({ store: 'none', products: 'none', orders: 'none', contacts: 'none', marketing: 'none', service: 'none', reports: 'none', apps: 'none' })
export const hasRights = (rights: AccountRights): boolean => ACCOUNT_AREAS.some(({ id }) => rights[id] !== 'none')
export const sameRights = (a: AccountRights, b: AccountRights): boolean => ACCOUNT_AREAS.every(({ id }) => a[id] === b[id])
/** It would read names, emails or addresses of the merchant's customers. */
export const seesPeople = (rights: AccountRights): boolean => ACCOUNT_AREAS.some((area) => 'personal' in area && rights[area.id] !== 'none')

const listed = (names: string[]): string => {
  const shown = names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} more`] : names
  return shown.length < 2 ? shown.join('') : `${shown.slice(0, -1).join(', ')} and ${shown[shown.length - 1]}`
}
/** "Edit online store and products, view reports". */
export function rightsText(rights: AccountRights): string {
  const named = (level: AccessLevel) => ACCOUNT_AREAS.filter(({ id }) => rights[id] === level).map(({ label }) => label.toLowerCase())
  const [edit, view] = [named('edit'), named('view')]
  const say = (verb: string, names: string[]) => (names.length === ACCOUNT_AREAS.length ? `${verb} everything` : names.length ? `${verb} ${listed(names)}` : '')
  const text = [say('edit', edit), say('view', view)].filter(Boolean).join(', ')
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Nothing'
}

/* ── One partner in one account ── */

/** What was done, and by whom: the partner asks, takes back, leaves and says who comes; the rest is the merchant's. */
export type AccessStep = 'asked' | 'cancelled' | 'left' | 'people' | 'given' | 'changed' | 'declined' | 'ended'
export interface AccessEvent {
  /** The day, as yyyy-mm-dd. */
  date: string
  step: AccessStep
  /** Who at the merchant did it. Only the merchant reads it. */
  by?: string
  /** What the merchant wrote with its no. */
  note?: string
}

export interface AccountAccess {
  id: string
  companyId: string
  accountId: string
  state: 'asked' | 'in' | 'out'
  /** What the partner asked for last. */
  asked: AccountRights
  /** What it may do: nothing until the merchant lets it in. */
  can: AccountRights
  /** What it will do there, in its own words. */
  why: string
  /** The team members who come, by ID. */
  people: string[]
  /** The day one of them last opened the account. */
  used?: string
  /** Newest first. A partner that asks again goes on with the same one. */
  events: AccessEvent[]
}

export const ANSWER_DAYS = 30
export const UNUSED_DAYS = 90

export type AccessStatus = 'Request sent' | 'Active' | 'Paused' | 'Expired' | 'Declined' | 'Ended' | 'Cancelled'

const lastOf = (access: AccountAccess, ...steps: AccessStep[]): AccessEvent | undefined => access.events.find((event) => steps.includes(event.step))
/** The day it was last let in, or opened, if that was later. */
function usedOn(access: AccountAccess): string {
  const [used, given] = [access.used ?? '', lastOf(access, 'given')!.date]
  return used > given ? used : given
}

/** `suspended`: Maropost suspended the partner. It cannot open anything until it is active again. */
export function statusOf(access: AccountAccess, today: string, suspended = false): AccessStatus {
  if (access.state === 'asked') return daysBetween(lastOf(access, 'asked')!.date, today) > ANSWER_DAYS ? 'Expired' : 'Request sent'
  if (access.state === 'in') return daysBetween(usedOn(access), today) > UNUSED_DAYS ? 'Expired' : suspended ? 'Paused' : 'Active'
  const { step } = lastOf(access, 'declined', 'cancelled', 'ended', 'left')!
  return step === 'declined' ? 'Declined' : step === 'cancelled' ? 'Cancelled' : 'Ended'
}

/** There is nothing to wait for or to lose: it can ask, for the first time or again. */
export const canAsk = (status: AccessStatus | undefined): boolean => !status || ['Expired', 'Declined', 'Ended', 'Cancelled'].includes(status)
/** It had access that ended by itself: the merchant can let it in again without being asked. */
export const wentUnused = (access: AccountAccess, status: AccessStatus): boolean => status === 'Expired' && access.state === 'in'

/* ── The access code ── */

/** Six digits that go with an account until its merchant makes new ones. */
export function accessCode(accountId: string, version = 0): string {
  let hash = 2166136261
  for (const letter of `${accountId}/${version}`) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619) >>> 0
  return String(100_000 + (hash % 900_000))
}
/** "482 913", to read out loud. */
export const spacedCode = (code: string): string => `${code.slice(0, 3)} ${code.slice(3)}`
const digits = (typed: string): string => typed.replace(/\D/g, '')
export const sameCode = (typed: string, code: string): boolean => digits(typed) === code

/** Six digits can be guessed by trying, so a partner gets five tries a day. */
export const TRIES_A_DAY = 5
export interface Tries { on: string; count: number }
export const triedToday = (tries: Tries | undefined, today: string): number => (tries?.on === today ? tries.count : 0)

/* ── The partner's side ── */

export interface AskForm {
  accountId: string
  code: string
  asked: AccountRights
  why: string
  people: string[]
}
export const blankAsk = (people: string[] = []): AskForm => ({ accountId: '', code: '', asked: noRights(), why: '', people })
/** To ask again: everything it said before but the code, which may have changed. */
export const askAgain = (access: AccountAccess, team: readonly TeamMember[]): AskForm => ({ accountId: access.accountId, code: '', asked: { ...access.asked }, why: access.why, people: comers(access, team).map(({ id }) => id) })

export const WHY_MIN = 20
export type AskProblems = Partial<Record<keyof AskForm, string>>

/** What the form still needs. `standing` is where this partner is with that account already. Whether the two numbers fit is only looked at when nothing else is missing (`PAIR_WRONG`). */
export function askProblems(form: AskForm, standing?: AccessStatus): AskProblems {
  return {
    ...(digits(form.accountId).length !== 7 ? { accountId: 'Enter the 7 digits of the account number.' }
      : !canAsk(standing) && { accountId: standing === 'Request sent' ? 'You asked for this account already. The merchant has not answered yet.' : 'You have access to this account already.' }),
    ...(digits(form.code).length !== 6 && { code: 'Enter the 6 digits of the access code.' }),
    ...(!hasRights(form.asked) && { asked: 'Choose at least one thing you need.' }),
    ...(form.why.trim().length < WHY_MIN && { why: `Write at least ${WHY_MIN} characters. The merchant decides by it.` }),
    ...(!form.people.length && { people: 'Choose who will work in the account.' }),
  }
}
/** The same words for an account that is not there: nobody finds out here which ones are. */
export const PAIR_WRONG = 'This account number and code do not go together. Check both with the merchant.'
export const TRIES_OVER = 'That was wrong too often today. You can try again tomorrow.'

const withEvent = (access: AccountAccess, date: string, step: AccessStep, more: Pick<AccessEvent, 'by' | 'note'> = {}): AccountAccess =>
  ({ ...access, events: [{ date, step, ...(more.by && { by: more.by }), ...(more.note?.trim() && { note: more.note.trim() }) }, ...access.events] })

/** `before`: what there was between the two, which goes on. */
export const askFor = (companyId: string, form: AskForm, today: string, before?: AccountAccess): AccountAccess => {
  const accountId = digits(form.accountId)
  return withEvent({
    id: `${companyId}-${accountId}`, companyId, accountId, state: 'asked', asked: { ...form.asked }, can: noRights(), why: form.why.trim(), people: [...form.people], ...(before?.used && { used: before.used }), events: before?.events ?? [],
  }, today, 'asked')
}
const out = (access: AccountAccess): AccountAccess => ({ ...access, state: 'out', can: noRights() })
export const takeBack = (access: AccountAccess, today: string): AccountAccess => (access.state === 'asked' ? withEvent(out(access), today, 'cancelled') : access)
export const leave = (access: AccountAccess, today: string): AccountAccess => (access.state === 'in' ? withEvent(out(access), today, 'left') : access)
export const sendPeople = (access: AccountAccess, people: string[], today: string): AccountAccess =>
  (!people.length || (people.length === access.people.length && people.every((id) => access.people.includes(id))) ? access : withEvent({ ...access, people: [...people] }, today, 'people'))
export const opened = (access: AccountAccess, today: string): AccountAccess => (access.state === 'in' ? { ...access, used: today } : access)

/** Who can come: the chosen ones who are in the team. Somebody who left it has no way in, without anyone remembering. */
export const comers = (access: Pick<AccountAccess, 'people'>, team: readonly TeamMember[]): TeamMember[] => team.filter((one) => one.status === 'Active' && access.people.includes(one.id))

/* ── The merchant's side ── */

/** Lets it in, with what it asked for or with something else, or again after it went unused. */
export const letIn = (access: AccountAccess, can: AccountRights, by: string, today: string): AccountAccess =>
  (access.state === 'out' || !hasRights(can) ? access : withEvent({ ...access, state: 'in', can: { ...can } }, today, 'given', { by }))
export const changeRights = (access: AccountAccess, can: AccountRights, by: string, today: string): AccountAccess =>
  (access.state !== 'in' || !hasRights(can) || sameRights(can, access.can) ? access : withEvent({ ...access, can: { ...can } }, today, 'changed', { by }))
export const decline = (access: AccountAccess, note: string, by: string, today: string): AccountAccess =>
  (access.state === 'asked' ? withEvent(out(access), today, 'declined', { by, note }) : access)
export const endAccess = (access: AccountAccess, by: string, today: string): AccountAccess =>
  (access.state === 'in' ? withEvent(out(access), today, 'ended', { by }) : access)

/* ── In words ── */

type Reader = 'partner' | 'merchant'
const STEP_TEXT: Record<AccessStep, Record<Reader, string>> = {
  asked: { partner: 'You asked for access', merchant: 'Asked for access' },
  cancelled: { partner: 'You took your request back', merchant: 'Took the request back' },
  left: { partner: 'You ended your access', merchant: 'Ended the access themselves' },
  people: { partner: 'You changed who works in it', merchant: 'Changed who works in the account' },
  given: { partner: 'The merchant let you in', merchant: 'Let in' },
  changed: { partner: 'The merchant changed what you can do', merchant: 'What they can do was changed' },
  declined: { partner: 'The merchant said no', merchant: 'Declined' },
  ended: { partner: 'The merchant ended your access', merchant: 'Access ended' },
}
export const stepText = ({ step, by }: AccessEvent, reader: Reader): string => `${STEP_TEXT[step][reader]}${reader === 'merchant' && by ? ` by ${by}` : ''}`

/** Where it stands, and what can happen next. `day` writes a day out. */
export function standingText(access: AccountAccess, status: AccessStatus, reader: Reader, day: (key: string) => string): string {
  const partner = reader === 'partner'
  switch (status) {
    case 'Request sent': return partner ? `The merchant has an email and decides. A request ends by itself after ${ANSWER_DAYS} days without an answer.` : 'They cannot open your account unless you let them in.'
    case 'Active': return partner ? 'You can open the account. If you need to do more in it, ask the merchant to change it.' : `They can open your account. Access ends by itself when nobody uses it for ${UNUSED_DAYS} days.`
    case 'Paused': return partner ? 'You cannot open the account while you are suspended. Your access is back once you are active again.' : 'Maropost suspended this partner. They cannot open your account until they are active again, and you can end their access now.'
    case 'Expired': return access.state === 'in'
      ? `${partner ? 'Nobody of your team' : 'Nobody'} opened the account for ${UNUSED_DAYS} days, so the access ended by itself. ${partner ? 'Ask again if you need it.' : 'You can let them in again.'}`
      : `There was no answer for ${ANSWER_DAYS} days, so the request ended by itself. ${partner ? 'You can ask again.' : 'They can ask again with your access code.'}`
    case 'Declined': return partner ? 'You can ask again, with the access code the merchant has now.' : 'They can ask again with your access code. Make a new code to stop that.'
    case 'Cancelled': return partner ? 'You can ask again at any time.' : 'There is nothing for you to do.'
    case 'Ended': {
      const ended = lastOf(access, 'ended', 'left')!
      return `${ended.step === 'left' ? (partner ? 'You' : 'They') : partner ? 'The merchant' : 'You'} ended it on ${day(ended.date)}. ${partner ? 'To come back, ask again.' : 'To come back, they have to ask again.'}`
    }
  }
}

const NEWS: Partial<Record<AccessStep, { icon: string; text: (account: string) => string }>> = {
  asked: { icon: 'send', text: (account) => `You asked for access to ${account}` },
  cancelled: { icon: 'undo-2', text: (account) => `You took your request to ${account} back` },
  left: { icon: 'log-out', text: (account) => `You ended your access to ${account}` },
  given: { icon: 'key-round', text: (account) => `${account} let you in` },
  changed: { icon: 'key-round', text: (account) => `${account} changed what you can do in its account` },
  declined: { icon: 'circle-x', text: (account) => `${account} said no to your request` },
  ended: { icon: 'log-out', text: (account) => `${account} ended your access` },
}
const OWN: AccessStep[] = ['asked', 'cancelled', 'left', 'people']

/** For the partner's Home and bell. `name` is the merchant's. */
export const accessNews = (access: AccountAccess, name: string): Activity[] =>
  access.events.flatMap(({ date, step }, index) => {
    const news = NEWS[step]
    return news ? [{ id: `access-${access.id}-${access.events.length - index}`, icon: news.icon, text: news.text(name), date, to: { name: 'PartnerMerchants', query: { open: access.id } }, own: OWN.includes(step) }] : []
  })

/** What waits for an answer first, then who is in, then what is over; the newest first in each. */
export const inOrder = <T extends { access: AccountAccess; status: AccessStatus }>(rows: readonly T[]): T[] => {
  const place = ({ status }: T) => (status === 'Request sent' ? 0 : status === 'Active' || status === 'Paused' ? 1 : 2)
  return [...rows].sort((a, b) => place(a) - place(b) || b.access.events[0]!.date.localeCompare(a.access.events[0]!.date))
}

/* ── What the browser keeps ── */

export const ACCESS_KEY = 'mp.partner-access.v1'
export interface AccessBook {
  /** null while they are the ones it started with, which stay dated from today. */
  rows: AccountAccess[] | null
  /** By account, how many times its code was made anew. */
  codes: Record<string, number>
  /** By partner. */
  tries: Record<string, Tries>
}
export const newAccessBook = (): AccessBook => ({ rows: null, codes: {}, tries: {} })

type Loose = Record<string, unknown>
const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string'
const isDay = (value: unknown): boolean => isText(value) && /^\d{4}-\d{2}-\d{2}$/.test(value)
const areRights = (value: unknown): boolean => isObject(value) && ACCOUNT_AREAS.every(({ id }) => ['none', 'view', 'edit'].includes(value[id] as string))
const STEPS = Object.keys(STEP_TEXT)
/** The step each state came by: without it, where it stands cannot be told. */
const CAME_BY: Record<string, AccessStep[]> = { asked: ['asked'], in: ['given'], out: ['declined', 'cancelled', 'ended', 'left'] }
const isAccess = (one: unknown): boolean =>
  isObject(one) && ['id', 'companyId', 'accountId', 'why'].every((key) => isText(one[key])) && areRights(one.asked) && areRights(one.can)
  && Array.isArray(one.people) && one.people.every(isText) && (one.used === undefined || isDay(one.used))
  && Array.isArray(one.events) && one.events.every((event) => isObject(event) && isDay(event.date) && STEPS.includes(event.step as string) && (event.by === undefined || isText(event.by)) && (event.note === undefined || isText(event.note)))
  && isText(one.state) && !!CAME_BY[one.state] && (one.events as AccessEvent[]).some(({ step }) => CAME_BY[one.state as string]!.includes(step))

export const isAccessBook = (value: unknown): value is AccessBook =>
  isObject(value) && (value.rows === null || (Array.isArray(value.rows) && value.rows.every(isAccess)))
  && isObject(value.codes) && Object.values(value.codes).every((version) => Number.isInteger(version) && (version as number) >= 0)
  && isObject(value.tries) && Object.values(value.tries).every((one) => isObject(one) && isDay(one.on) && Number.isInteger(one.count))
