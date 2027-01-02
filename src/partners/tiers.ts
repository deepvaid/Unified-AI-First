// What each tier gives a partner, and what Maropost's partner team looks at before it raises one. The tier itself is set
// by hand (MEI-581). Commissions are the partner agreement's, and an agency's marks are decided. THE REST IS A PROPOSAL:
// Maropost has not decided it, and every page that shows it says so. To change one, change it here: the tier page, the
// help chat and Maropost's side read it from here.
// Pure, see model.ts.

import type { PortalPlace } from './activity.ts'
import type { PartnerCompany, PartnerTier, PartnerType } from './model.ts'
import { PARTNER_TIERS, PARTNER_TYPE_LABELS, isAgency, ratingOf } from './model.ts'
import { storesWith } from './apps.ts'
import { inDirectory } from './profile.ts'
import type { OwnTerms } from './rates.ts'
import { ADVISOR_COMMISSION, AGENCY_COMMISSION, APP_SHARE, commissionText, percent, termsOf } from './rates.ts'
import { activeCustomers } from './referrals.ts'
import { needsReply } from './tasks.ts'
import type { CompanyRecord } from './seedKit.ts'

export const TIERS_NOTE = 'Commissions follow today’s partner agreement, and what an agency needs for each tier is decided. The rest is a proposal.'
/** What no tier changes. */
export const SAME_FOR_ALL = 'The same at every tier: sandbox accounts, developer docs and the help chat.'

/* ── What each tier gives ── */

/** A value, true for "yes", or false for "not yet". */
export type BenefitValue = string | boolean
export interface TierBenefit {
  title: string
  /** What it is, in one line. */
  detail: string
  /** Lowest tier first. */
  values: [BenefitValue, BenefitValue, BenefitValue, BenefitValue]
  /** The kinds of partner it is for; every kind when absent. */
  types?: PartnerType[]
  /** Not for a company that is this too. */
  unless?: PartnerType
}
export interface BenefitGroup {
  title: string
  rows: TierBenefit[]
}

/** How long Maropost takes to review an app or a theme at most, in days, lowest tier first. Past it, it is late on Maropost's side. */
const REVIEW_DAYS = [7, 5, 4, 3] as const
export const reviewDays = (tier: PartnerTier): number => REVIEW_DAYS[PARTNER_TIERS.indexOf(tier)]!
const inDays = REVIEW_DAYS.map((days) => `${days} days`) as [string, string, string, string]

/** The same words in all four columns. */
const everywhere = (value: BenefitValue): TierBenefit['values'] => [value, value, value, value]

const COMMISSION = 'Commission on customers you bring'
const APP_SALES = 'Your part of app sales'

export const TIER_BENEFITS: BenefitGroup[] = [
  {
    title: 'What you earn',
    rows: [
      { title: COMMISSION, detail: 'Of what each one pays Maropost a month', values: AGENCY_COMMISSION.map(({ rate, months }) => commissionText({ commission: rate, months })) as TierBenefit['values'], types: ['agency'] },
      { title: COMMISSION, detail: 'You choose one when you join', values: everywhere(`$${ADVISOR_COMMISSION.once} once, or ${commissionText({ commission: ADVISOR_COMMISSION.rate, months: ADVISOR_COMMISSION.months })}`), types: ['advisor'], unless: 'agency' },
      { title: APP_SALES, detail: 'Maropost keeps the rest', values: APP_SHARE.map((share) => percent(1 - share)) as TierBenefit['values'], types: ['app'] },
    ],
  },
  {
    title: 'Being found',
    rows: [
      { title: 'Badge', detail: 'Beside your name here, and for your own website', values: [...PARTNER_TIERS] },
      { title: 'Place in the agency directory', detail: 'Where merchants see you before they search or sort', values: ['Listed', 'Above Select', 'Above Plus', 'In the top group'], types: ['agency'] },
      { title: 'Merchants who ask us for an agency', detail: 'We suggest up to three that fit the job', values: [false, 'Suggested', 'Before Plus', 'Among the first'], types: ['agency'] },
      { title: 'Featured in the app store', detail: 'Two weeks at the top of its first page', values: [false, 'Once a year', 'Twice a year', 'Four times a year'], types: ['app'] },
    ],
  },
  {
    title: 'Help from Maropost',
    rows: [
      { title: 'First answer from the partner team', detail: 'When you ask for a person', values: ['3 working days', '2 working days', '1 working day', 'Same working day'] },
      { title: 'App and theme review', detail: 'The longest it takes, from the day you send it', values: inDays, types: ['app'] },
      { title: 'Your own partner lead', detail: 'One person who knows your business', values: [false, false, true, true] },
      { title: 'Plan for the year', detail: 'Goals we set together, checked every quarter', values: [false, false, false, true] },
    ],
  },
  {
    title: 'Growing together',
    rows: [
      { title: 'A customer you refer stays yours', detail: 'Signed within this time, the commission is yours', values: ['3 months', '6 months', '9 months', '12 months'], types: ['agency', 'advisor'] },
      { title: 'New features early', detail: 'In your sandbox accounts, before merchants get them', values: [false, '2 weeks', '4 weeks', '4 weeks, and a say in what comes next'] },
      { title: 'Marketing with Maropost', detail: 'What we make and share with you', values: ['Ready-made material', 'A customer story a year', 'A story and a webinar a year', 'A campaign twice a year, cost shared'] },
    ],
  },
]

const isFor = (row: TierBenefit, company: PartnerCompany): boolean => (!row.types || row.types.some((type) => company.types.includes(type))) && !(row.unless && company.types.includes(row.unless))
/** The benefits that concern this partner's kinds. */
export const benefitsFor = (company: PartnerCompany, groups = TIER_BENEFITS): BenefitGroup[] =>
  groups.map((group) => ({ ...group, rows: group.rows.filter((row) => isFor(row, company)) })).filter((group) => group.rows.length)

/** What a partner agreed on for itself, by the title of the row it takes the place of: no tier changes that. */
export const ownBenefits = (company: PartnerCompany, own?: OwnTerms | null): Record<string, string> => ({
  ...(own?.commission !== undefined && { [COMMISSION]: `${commissionText(termsOf(company, own))}, at every tier` }),
  ...(own?.share !== undefined && { [APP_SALES]: `${percent(1 - own.share)}, at every tier` }),
})

export const tierAbove = (tier: PartnerTier): PartnerTier | undefined => PARTNER_TIERS[PARTNER_TIERS.indexOf(tier) + 1]

export interface BenefitLine {
  title: string
  value: BenefitValue
  /** What the tier below gives. */
  before: BenefitValue
}
const lines = (company: PartnerCompany, tier: PartnerTier, keep: (row: TierBenefit, at: number) => boolean): BenefitLine[] => {
  const at = PARTNER_TIERS.indexOf(tier)
  return benefitsFor(company).flatMap((group) => group.rows).filter((row) => keep(row, at)).map((row) => ({ title: row.title, value: row.values[at]!, before: row.values[at - 1] ?? false }))
}
/** What a partner has at a tier. */
export const benefitsAt = (company: PartnerCompany, tier: PartnerTier): BenefitLine[] => lines(company, tier, (row, at) => row.values[at] !== false)
/** Whether some of it is money, also for a partner that has not earned any yet, and whether that rests on the share of app sales, which is a proposal. */
export const addsMoney = (added: readonly BenefitLine[]): boolean => added.some(({ title }) => title === COMMISSION || title === APP_SALES)
export const addsProposed = (added: readonly BenefitLine[]): boolean => added.some(({ title }) => title === APP_SALES)
/** What a tier adds to the one below it, or makes better. */
export const changesAt = (company: PartnerCompany, tier: PartnerTier): BenefitLine[] => lines(company, tier, (row, at) => row.values[at] !== row.values[at - 1])

/* ── What the partner team looks at ── */

/** How a tier is raised and kept. */
export const TIER_RULE = 'The partner team looks every three months. A tier you reach is yours for at least a year.'

interface TierFigures {
  /** Customers it brought that are with Maropost now. */
  customers: number
  /** Stores on its live apps, also while those are stopped with a suspended partner: one that uses two counts twice. */
  installs: number
  /** The average its apps, or its agency profile, got; 0 while there is no review. */
  appRating: number
  agencyRating: number
  /** Reviews of its apps with three stars or fewer that wait for its answer. */
  waiting: number
}
export interface TierMark {
  title: string
  /** What the partner has, and beside it what is asked or still to go. */
  value: string
  note: string
  /** How far it is, from 0 to 1. */
  part: number
  met: boolean
  /** What is missing, in words; empty when it is met. */
  gap: string
}

const number = (value: number): string => value.toLocaleString('en-US', { maximumFractionDigits: 1 })
const things = (count: number, one: string, many = `${one}s`): string => `${number(count)} ${count === 1 ? one : many}`
/** A count to reach. */
const count = (title: string, one: string) => (have: number, needs: number): TierMark => {
  const met = have >= needs
  return { title, value: number(have), note: met ? `needs ${number(needs)}` : `${number(needs - have)} to go`, part: Math.min(1, have / needs), met, gap: met ? '' : things(needs - have, `more ${one}`) }
}
/** An average to reach. */
const rating = (title: string, of: string) => (have: number, needs: number): TierMark => {
  const met = have >= needs
  return { title, value: have ? number(have) : 'No reviews yet', note: `needs ${number(needs)}`, part: Math.min(1, have / needs), met, gap: met ? '' : `an average rating of ${number(needs)} for your ${of}` }
}
/** How each figure reads as a mark. */
const MARKS: Record<keyof TierFigures, (have: number, needs: number) => TierMark> = {
  customers: count('Active customers', 'customer'),
  installs: count('Installs of your live apps', 'install'),
  appRating: rating('Average rating of your apps', 'apps'),
  agencyRating: rating('Average rating of your agency', 'agency'),
  waiting: (have) => ({ title: 'Reviews of 3 stars or fewer', value: have ? `${have} without your answer` : 'All answered', note: '', part: have ? 0 : 1, met: !have, gap: have ? `to answer ${things(have, 'low review')}` : '' }),
}

export function figuresOf(record: CompanyRecord): TierFigures {
  const live = record.apps.filter((app) => app.status === 'Live')
  const onApps = record.apps.flatMap((app) => app.reviews)
  const onAgency = record.profile?.reviews ?? []
  return {
    customers: activeCustomers(record),
    installs: live.reduce((total, app) => total + storesWith(app), 0),
    appRating: ratingOf(onApps)?.average ?? 0,
    agencyRating: ratingOf(onAgency)?.average ?? 0,
    waiting: onApps.filter(needsReply).length,
  }
}
/** What a partner can do about a mark it misses, from where it stands now. Nothing where that has to be sent, or found by merchants, and it is suspended. */
function wayTo(mark: keyof TierFigures, { apps, profile, suspended }: CompanyRecord): TierPath['act'] {
  if (suspended && (mark === 'customers' || mark === 'agencyRating')) return undefined
  if (mark === 'customers') return { label: 'Refer a customer', to: { name: 'PartnerReferrals', query: { new: '1' } } }
  if (mark === 'waiting') return { label: 'Answer your reviews', to: { name: 'PartnerApp', params: { appId: apps.find((one) => one.reviews.some(needsReply))!.id }, query: { tab: 'reviews' } } }
  // Only a customer who finds the agency can review it.
  if (mark === 'agencyRating') return profile && inDirectory(profile) ? { label: 'Ask a customer for a review', to: { name: 'PartnerProfile', query: { tab: 'reviews' } } } : { label: 'Finish your agency profile', to: { name: 'PartnerProfile' } }
  return apps.length ? { label: 'See your apps', to: { name: 'PartnerApps' } } : { label: 'Add your first app', to: { name: 'PartnerApps', query: { new: '1' } } }
}

/** An agency's steps are those of the partner agreement (1, 6 and 21 active clients), and at the top 50 and a rating of 4.5 (MEI-581). Every other figure is a proposal. */
export const TIER_MARKS: Record<Exclude<PartnerTier, 'Select'>, Record<PartnerType, Partial<TierFigures>>> = {
  Plus: { app: { installs: 100 }, agency: { customers: 6 }, advisor: { customers: 3 } },
  Premier: { app: { installs: 400, appRating: 4 }, agency: { customers: 21 }, advisor: { customers: 6 } },
  Platinum: { app: { installs: 1000, appRating: 4.5, waiting: 0 }, agency: { customers: 50, agencyRating: 4.5 }, advisor: { customers: 12 } },
}
/** What each tier takes, in a line for each kind of partner. */
function takes(type: PartnerType, title: string): TierBenefit {
  const words = ({ customers, installs, appRating, agencyRating, waiting }: Partial<TierFigures>): string => {
    const stars = appRating ?? agencyRating
    return `${number((customers ?? installs)!)} or more${stars ? `, rated ${number(stars)} or better` : ''}${waiting === 0 ? ', every low review answered' : ''}`
  }
  return { title, detail: type === 'app' ? 'Of all your live apps together' : 'Customers you brought that are with Maropost now', values: ['Any number', words(TIER_MARKS.Plus[type]), words(TIER_MARKS.Premier[type]), words(TIER_MARKS.Platinum[type])], types: [type], ...(type === 'advisor' && { unless: 'agency' as const }) }
}
const TAKES: BenefitGroup = { title: 'What it takes', rows: [takes('agency', 'Active customers'), takes('advisor', 'Active customers'), takes('app', 'Installs')] }

export interface TierPath {
  type: PartnerType
  title: string
  marks: TierMark[]
  met: boolean
  /** Where to go for the first mark that is missing. */
  act?: { label: string; to: PortalPlace }
}
const missingOf = (path: TierPath): TierMark[] => path.marks.filter((mark) => !mark.met)
/** How far a partner is from a tier, for each of its kinds. Meeting every mark of one is enough, so the nearest comes first. An agency that is an advisor too earns as an agency, and climbs as one. */
export function pathsTo(tier: PartnerTier, company: PartnerCompany, record: CompanyRecord): TierPath[] {
  if (tier === 'Select') return []
  const have = figuresOf(record)
  return company.types.filter((type) => type !== 'advisor' || !isAgency(company)).map((type) => {
    const asked = (Object.entries(TIER_MARKS[tier][type]) as [keyof TierFigures, number][]).map(([key, needs]) => ({ key, ...MARKS[key](have[key], needs) }))
    const missing = asked.find((mark) => !mark.met)
    return {
      type,
      title: `As ${PARTNER_TYPE_LABELS[type]}`,
      marks: asked.map(({ key: _key, ...mark }) => mark),
      met: !missing,
      act: missing && wayTo(missing.key, record),
    }
  }).sort((a, b) => missingOf(a).length - missingOf(b).length)
}
const joined = (words: readonly string[]): string => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0] ?? '')
/** What is missing on one way up, as words: "1 more customer". '' when nothing is. What is to have comes before what is to do. */
export function missingText(path: TierPath): string {
  const gaps = missingOf(path).map((mark) => mark.gap)
  const toDo = gaps.filter((gap) => gap.startsWith('to '))
  return [joined(gaps.filter((gap) => !toDo.includes(gap))), ...toDo].filter(Boolean).join(', and ')
}
/** Where a partner stands on the way up, in one sentence: by the kind that has the least missing. */
export function standing(company: PartnerCompany, record: CompanyRecord): string {
  const next = tierAbove(company.tier)
  if (!next) return 'This is the highest tier.'
  const missing = missingText(pathsTo(next, company, record)[0]!)
  return missing ? `For ${next} you still need ${missing}.` : `You have what ${next} takes. The partner team decides when it looks next.`
}
/** What a partner is still missing for a tier, as Maropost says it: "1 more customer"; '' when it has all of it. */
export function missingFor(tier: PartnerTier, company: PartnerCompany, record: CompanyRecord): string {
  const gaps = tier === 'Select' ? [] : missingOf(pathsTo(tier, company, record)[0]!).map((mark) => mark.gap.replace('your', 'its').replace(/^to answer (.*)$/, '$1 answered'))
  return gaps.length > 1 ? `${gaps.slice(0, -1).join(', ')} and ${gaps[gaps.length - 1]}` : gaps[0] ?? ''
}
/** How far the next tier is, for the partner team. */
export function nextTierText(company: PartnerCompany, record: CompanyRecord): string {
  const next = tierAbove(company.tier)
  if (!next) return 'This is the highest tier'
  const missing = missingFor(next, company, record)
  return missing ? `${next} takes ${missing}` : `It has what ${next} takes`
}
/** The tier above a partner's own, when it has what that takes. The partner team decides. */
export function readyFor(company: PartnerCompany, record: CompanyRecord): PartnerTier | undefined {
  const next = tierAbove(company.tier)
  return next && pathsTo(next, company, record).some((path) => path.met) ? next : undefined
}

/** Everything side by side: what each tier takes, then what it gives. */
export const tierTable = (company: PartnerCompany): BenefitGroup[] => benefitsFor(company, [TAKES, ...TIER_BENEFITS])
