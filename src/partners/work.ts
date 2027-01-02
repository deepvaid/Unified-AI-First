// What waits for Maropost's partner team, one thing at a time: what to do, why, where it is done, and by when. The Overview, Partners
// and Apps read it from here, so one job never has two names. Pure, see model.ts.

import { calendarDay } from '../utils/displayDate.ts'
import type { PortalPlace } from './activity.ts'
import { pictureSrc } from './appArt.ts'
import type { ApplicationCheck, PartnerApplication } from './applications.ts'
import { applicantCompany, thingsToLookAt } from './applications.ts'
import type { Approval } from './approvals.ts'
import { forStores } from './approvals.ts'
import type { AgentCheck, PartnerApp } from './apps.ts'
import { storesText, storesWith } from './apps.ts'
import type { MadeApp, Wait } from './maropost.ts'
import { changedParts, checkState, daysText, personChecks } from './maropost.ts'
import type { PartnerCompany, PartnerLook, PartnerTier } from './model.ts'
import { storePicture } from './pictures.ts'
import type { AgencyProfile } from './profile.ts'
import { small } from './rates.ts'
import type { Referral } from './referrals.ts'
import type { PartnerTheme } from './themes.ts'
import { newest } from './themes.ts'

/** What there is to do about one record. */
export interface Job {
  /** With its name: "Finish testing Palette Swatches". */
  title: string
  /** On its own row, where the name stands already: "Finish testing it". */
  next: string
  /** Why, in a few words under that: "It changes store data". */
  detail: string
  /** Under the title in a list: who it is from. */
  about: string
  /** What is known, word for word, for who reads only this. */
  lines: string[]
  button: string
  to: PortalPlace
  look: PartnerLook
  picture?: string
}
/** With its clock. */
export interface Work extends Job {
  id: string
  /** The partner it is about, or the one it came from; '' for a company that is none yet. */
  partner: string
  /** "Late, waiting 8 days", "Due today", "Due Jan 7, 2027"; '' for what has no clock. */
  when: string
  late: boolean
}

const things = (count: number, one: string): string => `${count} ${one}${count === 1 ? '' : 's'}`
const quoted = (text: string): string => `“${text.trim()}”`
const said = (lines: (string | false | null | undefined)[]): string[] => lines.filter((line): line is string => !!line)
/** A customer has no logo with Maropost: its first letter. */
const letter = (name: string): PartnerLook => ({ hue: 'slate', initials: name.trim().charAt(0).toUpperCase() })

/** By when something is to be answered. One that is late says for how long it has waited. */
export function dueText({ days, late, due }: Pick<Wait, 'days' | 'late' | 'due'>, today: string): string {
  if (late) return `Late, waiting ${daysText(days)}`
  const left = Math.round((Date.parse(due) - Date.parse(today)) / 86_400_000)
  return left <= 0 ? 'Due today' : left === 1 ? 'Due tomorrow' : `Due ${calendarDay(due)}`
}

/** What is left to a person on an app, the shortest way: "It changes store data. It uses personal data". */
const waitingChecks = (app: PartnerApp): AgentCheck[] => personChecks(app).filter((check) => checkState(app, check) === 'waiting')

/** An app that is with Maropost. */
export function appJob({ app, company }: MadeApp): Job {
  const left = waitingChecks(app)
  const asked = app.requests.length
  const job = (title: string, next: string, detail: string, lines: string[], about = company.name): Job =>
    ({ title, next, detail, lines, about, button: app.frozen ? 'Open the app' : 'Open the review', to: { name: 'PartnerAdminApp', params: { appId: app.id } }, look: app.look, picture: storePicture(app) })
  if (app.frozen) return job(`Check the fix of ${app.name}`, 'Check the fix', quoted(app.frozen.told?.note ?? ''), [quoted(app.frozen.told?.note ?? '')], `${company.name} says it is fixed`)
  const checks = left.map((check) => `${check.label}. ${check.detail}`)
  const why = left.map((check) => check.label).join('. ')
  const about = left.length ? `${company.name} · ${things(left.length, 'check')} left` : company.name
  // What we asked for is not forgotten once somebody has started on it.
  const changes = app.requests.map((request) => `We asked: ${quoted(request.text)}`)
  const ours = asked ? `${things(asked, 'change')} we asked for` : ''
  if (app.status === 'In review') {
    if (left.length) return job(`Finish testing ${app.name}`, 'Finish testing it', [ours, why].filter(Boolean).join('. '), [...changes, ...checks], about)
    return asked ? job(`Approve ${app.name}`, 'Approve it', `Look at the ${ours} first`, changes) : job(`Approve ${app.name}`, 'Approve it', 'Every check is done', ['Every check is done.'])
  }
  if (asked) return job(`Test ${app.name} again`, 'Test it again', ours, changes, `${company.name} sent it back with the changes`)
  return left.length ? job(`Test ${app.name}`, 'Test it', why, checks, about)
    : job(`Look at ${app.name}`, 'Look at it', 'The review agent passed everything', ['The review agent passed everything, so there is nothing to test.'])
}

/** What a request means for the stores that have the app, in a few words; the request says all of it. */
function storesLine({ what, stops, urgent }: Approval, app: PartnerApp, stopped: boolean): string {
  const stores = storesText(storesWith(app))
  if (what === 'unfreeze' || stopped) return `${stores} ${storesWith(app) === 1 ? 'has' : 'have'} it`
  return stops ? `It ${urgent ? 'has stopped' : 'will stop'} for ${stores}` : `It ${urgent ? 'keeps' : 'will keep'} working for ${stores}`
}

/** A request somebody else made, for a second person. `asked`: by whom. */
export function requestJob({ one, app, company }: { one: Approval; app?: PartnerApp; company: PartnerCompany }, asked: string, stopped = false): Job {
  const name = (app ?? company).name
  const [title, next] = {
    freeze: one.urgent ? [`Should ${name} stay frozen?`, 'Decide: keep it frozen or not'] : [`Freeze ${name}?`, 'Decide: freeze it or not'],
    unfreeze: [`Unfreeze ${name}?`, 'Decide: unfreeze it or not'],
    suspend: one.urgent ? [`Should ${name} stay suspended?`, 'Decide: keep it suspended or not'] : [`Suspend ${name}?`, 'Decide: suspend it or not'],
    reactivate: [`Make ${name} active again?`, 'Decide: active again or not'],
    terms: one.terms === null ? [`The standard terms again for ${name}?`, 'Decide: standard terms or not'] : [`New terms for ${name}?`, 'Decide: new terms or not'],
  }[one.what] as [string, string]
  const stores = app && storesWith(app) ? forStores(one, app, one.urgent, stopped) : ''
  return {
    title, next, about: `${asked} asked`, button: 'Read and decide', to: requestPlace(one),
    detail: app && storesWith(app) ? storesLine(one, app, stopped) : `${asked} asked`,
    lines: said([one.why, stores && `Stores that have it: ${stores}`]),
    look: (app ?? company).look, picture: app && storePicture(app),
  }
}
const requestPlace = ({ id }: Pick<Approval, 'id'>): PortalPlace => ({ name: 'PartnerAdminApprovals', query: { open: id } })

/** A company that wants to become a partner. */
export function applicationJob(one: PartnerApplication, checks: readonly ApplicationCheck[]): Job {
  const look = thingsToLookAt(one, checks).join('. ')
  return {
    title: `Answer ${one.business}`, next: 'Answer it', detail: look, about: look ? `Applied. ${look}` : 'Applied', button: 'Read the application',
    lines: said([...checks.filter((check) => !check.passed).map((check) => `${check.detail}.`), one.wish && quoted(one.wish)]),
    to: { name: 'PartnerAdminPartners', query: { tab: 'applied', open: one.id } }, look: applicantCompany(one).look,
  }
}

const partnerPlace = (company: PartnerCompany): PortalPlace => ({ name: 'PartnerAdminPartner', params: { companyId: company.id } })
/** A partner that says what it was suspended for is fixed, or asks for other terms. */
export function answerJob(company: PartnerCompany, { fixed, wish }: { fixed?: string; wish?: string }): Job {
  const shared = { button: 'Open the partner', to: partnerPlace(company), look: company.look }
  return fixed !== undefined
    ? { ...shared, title: `Check what ${company.name} fixed`, next: 'Check what it fixed', detail: '', about: 'It says it is fixed', lines: [quoted(fixed)] }
    : { ...shared, title: `Answer ${company.name}`, next: 'Answer: it asks for other terms', detail: '', about: 'Asks for other terms', lines: [quoted(wish ?? '')] }
}
/** A partner that has what the next tier takes. */
export const raiseJob = (company: PartnerCompany, tier: PartnerTier): Job =>
  ({ title: `Raise ${company.name} to ${tier}`, next: `Raise to ${tier}`, detail: '', about: `It has what ${tier} takes`, lines: [`It has what ${tier} takes.`], button: 'Open the partner', to: partnerPlace(company), look: company.look })

export const customerJob = ({ id, company, products, note }: Referral, sender: string): Job =>
  ({ title: `Contact ${company}`, next: 'Contact it', detail: '', about: `Sent by ${sender}`, button: 'Open the customer', lines: said([`Sent by ${sender}.${products.length ? ` Interested in ${products.join(', ')}.` : ''}`, note && quoted(note)]), to: { name: 'PartnerAdminSubmissions', query: { tab: 'new', open: id } }, look: letter(company) })

export const themeJob = (theme: PartnerTheme, company: PartnerCompany): Job =>
  ({ title: `Try ${theme.name} ${newest(theme).version}`, next: 'Try it', detail: '', about: company.name, button: 'Open the theme', lines: said([newest(theme).notes]), to: { name: 'PartnerAdminThemes', query: { open: theme.id } }, look: theme.look, picture: pictureSrc(theme.picture, theme.look.hue) })

export function profileJob(company: PartnerCompany, profile: AgencyProfile): Job {
  const parts = changedParts(profile).map((part, index) => (index && !part.startsWith('Maropost') ? small(part) : part))
  const about = profile.listed ? `Changed: ${parts.join(', ') || 'nothing we show'}` : 'Its first version'
  return { title: `Read the profile of ${company.name}`, next: 'Read it', detail: '', about, button: 'Read the profile', lines: [`${about}.`], to: { name: 'PartnerAdminProfile', params: { companyId: company.id } }, look: company.look }
}

/** Where a record stands, for the column "What is next": a link while it waits for the reader's side, plain words while it waits for the other, nothing where nothing does. */
export interface Turn {
  text: string
  detail?: string
  to?: PortalPlace
  when?: string
  late?: boolean
  /** Who has it, the order of a list: the reader, a second person, the partner, nobody. */
  rank: 0 | 1 | 2 | 3
  /** What else waits for the reader there. */
  more?: number
}
export const NOBODY: Turn = { text: '', rank: 3 }
export const ourTurn = ({ next, detail, to, when, late }: Work): Turn => ({ text: next, detail, to, when, late, rank: 0 })
/** What the reader asked for, somebody else decides. */
export const secondPerson = (one: Approval): Turn => ({ text: 'Waits for a second person', to: requestPlace(one), rank: 1 })
/** An app that is not with Maropost. `suspended`: its partner is, and can put nothing live. */
export function appTurn({ status, requests, frozen }: PartnerApp, suspended = false): Turn {
  const left = requests.filter((request) => !request.done).length
  if (status === 'Changes requested') return { text: left ? `${things(left, 'change')} to make` : 'Changes made, not sent back yet', rank: 2 }
  if (status === 'Approved') return { text: suspended ? 'Waits until its partner is active again' : 'Its partner chooses when it goes live', rank: 2 }
  return frozen ? { text: 'Its partner fixes it, then tells us', rank: 2 } : NOBODY
}
/** What a partner still has to do itself. `held`: what waits for a missing detail, as an amount. */
export function partnerTurn({ suspended, signs, missing, held }: { suspended: boolean; signs: boolean; missing: readonly string[]; held: string }): Turn {
  if (suspended) return { text: 'Has to fix it first', rank: 2 }
  if (signs) return { text: 'Has to sign the agreement', rank: 2 }
  return held && missing.length ? { text: `No ${missing.join(', no ')}: ${held} on hold`, rank: 2 } : NOBODY
}

/** Late first, a request for a second person before the others; then what is due soonest; what has no clock comes last. */
export const inOrder = (a: Work & { due: string; request: boolean }, b: Work & { due: string; request: boolean }): number =>
  Number(b.late) - Number(a.late) || (a.late ? Number(b.request) - Number(a.request) : 0) || Number(!a.due) - Number(!b.due) || a.due.localeCompare(b.due)
