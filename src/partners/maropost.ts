// Maropost's side of the partner portal: reviewing apps and agency profiles, moving a referral on, and how both
// funnels stand. The review agent settles what a rule can settle; a person has the rest. Pure, see model.ts.

import { localDateKey, parseLocalDateKey } from '../utils/localDate.ts'
import type { AgentCheck, AppStatus, PartnerApp } from './apps.ts'
import { agentChecks, moved } from './apps.ts'
import type { PartnerCompany } from './model.ts'
import type { AgencyProfile, ProfileFields } from './profile.ts'
import { inDirectory } from './profile.ts'
import type { Referral, ReferralStage } from './referrals.ts'
import { REFERRAL_STAGES } from './referrals.ts'

/** An app with the partner that makes it. */
export interface MadeApp {
  app: PartnerApp
  company: PartnerCompany
}

/** Whole days from one day to another. */
export const daysBetween = (from: string, to: string): number =>
  Math.round((parseLocalDateKey(to).getTime() - parseLocalDateKey(from).getTime()) / 86_400_000)

const dayAfter = (day: string, days: number): string => { const date = parseLocalDateKey(day); return localDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)) }

const median = (values: number[]): number | null => {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle]! : Math.round((sorted[middle - 1]! + sorted[middle]!) / 2)
}

/** Something that waits for Maropost this many days is late. An app and a theme have a clock of their own, by their partner's tier: `reviewDays`. */
export const LATE_AFTER = 7

/* ── What waits ── */

export interface Wait {
  id: string
  /** What waits, by name. */
  name: string
  days: number
  late: boolean
  /** The last day on time, as yyyy-mm-dd. */
  due: string
}
/** What waits for Maropost, the longest overdue first. Each can have a clock of its own (`most` days). */
export const waitsOf = (all: readonly { id: string; name: string; since: string; most?: number }[], today: string): Wait[] =>
  all.map(({ id, name, since, most = LATE_AFTER }) => { const days = daysBetween(since, today); return { id, name, days, over: days - most, due: dayAfter(since, most - 1) } })
    .sort((a, b) => b.over - a.over || b.days - a.days)
    .map(({ over, ...wait }) => ({ ...wait, late: over >= 0 }))
export const daysText = (days: number): string => (days ? `${days} ${days === 1 ? 'day' : 'days'}` : 'today')

/* ── Apps ── */

/** What the agent left to a person. */
export const personChecks = (app: PartnerApp): AgentCheck[] => agentChecks(app).filter((check) => check.result === 'person')

export type CheckState = 'passed' | 'seen' | 'waiting'
/** Where one check stands: passed by the agent, seen by a person, or waiting for one. */
export const checkState = (app: PartnerApp, check: AgentCheck): CheckState => {
  if (check.result === 'passed') return 'passed'
  return ['Approved', 'Live', 'Frozen'].includes(app.status) || app.seen.includes(check.id) ? 'seen' : 'waiting'
}

export const setSeen = (app: PartnerApp, checkId: string, seen: boolean): PartnerApp =>
  ({ ...app, seen: seen ? [...new Set([...app.seen, checkId])] : app.seen.filter((id) => id !== checkId) })

export const startTesting = (app: PartnerApp, today: string): PartnerApp =>
  app.status === 'Submitted' ? moved(app, 'In review', today, 'A person is testing it in a sandbox store') : app

/** A person approves once every check left to them is ticked. */
export const canApprove = (app: PartnerApp): boolean => app.status === 'In review' && personChecks(app).every((check) => app.seen.includes(check.id))

export const approveApp = (app: PartnerApp, today: string): PartnerApp =>
  canApprove(app) ? { ...moved(app, 'Approved', today, 'Tested in a sandbox store. Ready for the app store.'), requests: [] } : app

/** The agent approves an app by itself when it left nothing to a person, and only where Maropost lets it. What a person asked for, a person reads. */
export const approvedByAgent = (app: PartnerApp, today: string): PartnerApp =>
  app.status === 'Submitted' && !personChecks(app).length && !app.requests.length
    ? { ...moved(app, 'Approved', today, 'Approved by the review agent: it only views store data and uses no personal data.'), requests: [] }
    : app

export const askForChanges = (app: PartnerApp, texts: readonly string[], today: string): PartnerApp => {
  const asked = texts.map((text) => text.trim()).filter(Boolean)
  if (!asked.length || (app.status !== 'Submitted' && app.status !== 'In review')) return app
  return {
    ...moved(app, 'Changes requested', today, `${asked.length} ${asked.length === 1 ? 'thing' : 'things'} to change before it can go live`),
    requests: asked.map((text, index) => ({ id: `request-${index + 1}`, text, done: false })),
  }
}

/** Changes the agent proposes to the reviewer, from what the app asks for. Nothing is sent until a person picks it. */
export function suggestedRequests(app: PartnerApp): string[] {
  const { access } = app
  return [
    (access.customers !== 'none' || access.contacts !== 'none') && 'Say in the privacy policy which customer data you keep, and for how long.',
    access.orders === 'edit' && 'Tell stores in the set-up guide what the app changes on an order, and how to undo it.',
    (access.products === 'edit' || access.inventory === 'edit') && 'Show the store what will change on its products before the app changes it.',
    access.storefront === 'edit' && 'Check that what the app adds to the store can be used with a keyboard and a screen reader.',
    app.pictures.length < 2 && 'Add a second picture, so a store sees more than one screen.',
  ].filter((text): text is string => !!text)
}

/** The stages Maropost follows, left to right. A draft is the partner's own. */
export const PIPELINE: AppStatus[] = ['Submitted', 'In review', 'Changes requested', 'Approved', 'Frozen', 'Live']

/** With Maropost: on its way through review, or frozen and, says its partner, fixed. */
export const withMaropost = ({ status, frozen }: PartnerApp): boolean => status === 'Submitted' || status === 'In review' || !!frozen?.told
/** The day it came. */
export const cameOn = (app: PartnerApp, today: string): string => app.frozen?.told?.on ?? reviewStart(app, today)

export interface PipelineCard extends MadeApp {
  /** Days it has been at this stage. */
  days: number
  /** Days since it came to Maropost, while it is there; 0 once it is not. */
  withUs: number
  /** Checks still waiting for a person. */
  waiting: number
}

/** The apps at each stage, the longest there first; the newest first once live. */
export function pipeline(all: readonly MadeApp[], today: string): { status: AppStatus; cards: PipelineCard[] }[] {
  return PIPELINE.map((status) => {
    const cards = all.filter(({ app }) => app.status === status).map(({ app, company }) => ({
      app,
      company,
      days: daysBetween(app.frozen?.on ?? app.events[0]?.date ?? today, today),
      withUs: withMaropost(app) ? daysBetween(cameOn(app, today), today) : 0,
      waiting: agentChecks(app).filter((check) => checkState(app, check) === 'waiting').length,
    }))
    return { status, cards: cards.sort((a, b) => (status === 'Live' ? a.days - b.days : b.days - a.days)) }
  })
}

/** The day an app was first sent, and the day it was first approved. */
const reviewSpan = (app: PartnerApp): { sent: string; approved: string } | null => {
  const first = (status: AppStatus) => app.events.filter((event) => event.status === status).pop()?.date
  const [sent, approved] = [first('Submitted'), first('Approved')]
  return sent && approved ? { sent, approved } : null
}

export function reviewFigures(all: readonly MadeApp[], withUs: readonly MadeApp[], today: string): { withUs: number; longest: number; daysToApprove: number | null } {
  const spans = all.map(({ app }) => reviewSpan(app)).filter((span) => span !== null)
  return {
    withUs: withUs.length,
    longest: Math.max(0, ...withUs.map(({ app }) => daysBetween(cameOn(app, today), today))),
    daysToApprove: median(spans.map((span) => daysBetween(span.sent, span.approved))),
  }
}

/** The day the app last came to Maropost. */
export const reviewStart = (app: PartnerApp, today: string): string => app.events.find((event) => event.status === 'Submitted')?.date ?? today

/* ── Agency profiles ── */

const PART_LABELS: Record<keyof ProfileFields, string> = {
  logo: 'Logo',
  summary: 'One-line summary',
  description: 'Description',
  website: 'Website',
  email: 'Email',
  phone: 'Phone',
  services: 'Services',
  products: 'Maropost products',
  industries: 'Industries',
  countries: 'Countries',
  languages: 'Languages',
  projectsFrom: 'Price of a project',
  work: 'Work',
}

/** A field as words, a list of them where it is one. */
const inWords = (fields: ProfileFields, key: keyof ProfileFields): string | string[] => {
  if (key === 'work') return fields.work.map((one) => `${one.store}: ${one.what}`)
  if (key === 'projectsFrom') return fields.projectsFrom ? `From $${fields.projectsFrom.toLocaleString('en-US')}` : 'Not said'
  return fields[key]
}

export interface ProfileChange {
  /** The part that changed: "Services". */
  label: string
  /** A text before and now; a list by what was added and removed. */
  lines: { says: 'Before' | 'Now' | 'Added' | 'Removed'; text: string }[]
}

/** What is different from the version Maropost approved last, in words; empty for a first version. */
export function profileChanges({ fields, listed }: AgencyProfile): ProfileChange[] {
  if (!listed) return []
  return (Object.keys(PART_LABELS) as (keyof ProfileFields)[]).flatMap((key) => {
    if (JSON.stringify(listed[key]) === JSON.stringify(fields[key])) return []
    const before = inWords(listed, key)
    const now = inWords(fields, key)
    const lines: ProfileChange['lines'] = key === 'logo'
      ? [{ says: 'Now', text: now.length ? 'A new picture' : 'No picture' }]
      : Array.isArray(before) && Array.isArray(now)
        ? [
            { says: 'Added', text: now.filter((one) => !before.includes(one)).join(', ') },
            { says: 'Removed', text: before.filter((one) => !now.includes(one)).join(', ') },
          ]
        : [{ says: 'Before', text: String(before) }, { says: 'Now', text: String(now) || 'Nothing' }]
    const told = lines.filter((line) => line.text)
    // Only a picture of the work is different.
    return [{ label: PART_LABELS[key], lines: told.length ? told : [{ says: 'Now', text: 'A new picture' }] }]
  })
}

/** The parts that changed, by name. */
export const changedParts = (profile: AgencyProfile): string[] => profileChanges(profile).map((change) => change.label)

const decided = (profile: AgencyProfile, status: AgencyProfile['status'], date: string, note: string): AgencyProfile =>
  ({ ...profile, status, events: [{ date, status, note }, ...profile.events] })

export const approveProfile = (profile: AgencyProfile, today: string): AgencyProfile =>
  profile.status === 'Pending approval'
    ? { ...decided(profile, 'Published', today, profile.listed ? 'New version in the agency directory' : 'In the agency directory'), listed: { ...profile.fields }, listedOn: today, hidden: false, note: '' }
    : profile

export const askProfileChanges = (profile: AgencyProfile, note: string, today: string): AgencyProfile =>
  profile.status === 'Pending approval' && note.trim() ? { ...decided(profile, 'Changes requested', today, 'Maropost asked for changes'), note: note.trim() } : profile

export const rejectProfile = (profile: AgencyProfile, note: string, today: string): AgencyProfile =>
  profile.status === 'Pending approval' && note.trim() ? { ...decided(profile, 'Rejected', today, 'Not accepted'), note: note.trim() } : profile

/** Takes a listed profile out of the directory, or puts it back. Nothing the agency wrote is lost. */
export const setHidden = (profile: AgencyProfile, hidden: boolean, today: string): AgencyProfile =>
  profile.listed && profile.hidden !== hidden
    ? { ...profile, hidden, events: [{ date: today, status: hidden ? 'Unpublished' : 'Published', note: hidden ? 'Taken out of the directory' : 'Back in the directory' }, ...profile.events] }
    : profile

/** The day the agency last sent it: Maropost can take one out of the directory while a new version waits. */
export const sentOn = (profile: AgencyProfile): string | undefined => profile.events.find((event) => event.status === 'Pending approval')?.date

/** The order Maropost works through profiles in: the ones waiting for a decision, the oldest first, then the rest by name. */
export function profileQueue<T extends { company: PartnerCompany; profile: AgencyProfile }>(all: readonly T[]): T[] {
  const rank = ({ profile }: T) => (profile.status === 'Pending approval' ? 0 : profile.status === 'Changes requested' ? 1 : inDirectory(profile) ? 2 : 3)
  const sent = ({ profile }: T) => (profile.status === 'Pending approval' ? sentOn(profile) ?? '' : '')
  return [...all].sort((a, b) => rank(a) - rank(b) || sent(a).localeCompare(sent(b)) || a.company.name.localeCompare(b.company.name))
}

/* ── Customer submissions ── */

/** Where Maropost can move a submission from each stage. */
export const NEXT_STAGES: Record<ReferralStage, ReferralStage[]> = {
  Submitted: ['In talks', 'Not won'],
  'In talks': ['Won', 'Not won'],
  Won: ['Live'],
  Live: [],
  'Not won': [],
}

/** Moves a submission on. A won customer needs what it pays a month: the partner's commission is worked out from it. */
export function moveReferral(referral: Referral, stage: ReferralStage, today: string, monthly = 0): Referral {
  if (!NEXT_STAGES[referral.stage].includes(stage)) return referral
  if (stage === 'Won' && !(monthly > 0)) return referral
  return { ...referral, stage, dates: { ...referral.dates, [stage]: today }, monthly: stage === 'Won' ? monthly : referral.monthly }
}

export interface FunnelStep {
  stage: string
  /** How many got at least this far. */
  count: number
  /** Share of the stage before that got here, 0 to 100; null for the first. */
  share: number | null
}

/** How many submissions reached each stage, whatever became of them since. */
export function referralFunnel(referrals: readonly Referral[]): FunnelStep[] {
  const counts = REFERRAL_STAGES.map((stage) => referrals.filter((referral) => !!referral.dates[stage]).length)
  return REFERRAL_STAGES.map((stage, index) => {
    const before = counts[index - 1]
    return { stage, count: counts[index]!, share: index === 0 ? null : before ? Math.round((counts[index]! / before) * 100) : 0 }
  })
}

const APP_WAY: { stage: string; status: AppStatus }[] = [{ stage: 'Sent', status: 'Submitted' }, { stage: 'Tested', status: 'In review' }, { stage: 'Approved', status: 'Approved' }, { stage: 'Live', status: 'Live' }]

/** How many apps got at least as far as each step of their review. One the agent approved by itself counts as tested. */
export function appFunnel(apps: readonly PartnerApp[]): FunnelStep[] {
  const far = apps.map((app) => Math.max(-1, ...app.events.map((event) => APP_WAY.findIndex((step) => step.status === event.status))))
  const counts = APP_WAY.map((_, index) => far.filter((step) => step >= index).length)
  return APP_WAY.map(({ stage }, index) => ({ stage, count: counts[index]!, share: index === 0 ? null : counts[index - 1] ? Math.round((counts[index]! / counts[index - 1]!) * 100) : 0 }))
}

/** Days it usually takes from a submission to a customer. */
export const daysToWin = (referrals: readonly Referral[]): number | null =>
  median(referrals.filter((referral) => referral.dates.Won && referral.dates.Submitted).map((referral) => daysBetween(referral.dates.Submitted!, referral.dates.Won!)))
