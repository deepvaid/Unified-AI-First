// How the sample partners' records are written down: dates as days before today, a history from its first step
// to its last, a referral by the days it reached each stage. Pure, see model.ts.

import { localDateKey } from '../utils/localDate.ts'
import type { SandboxAccount } from './accounts.ts'
import type { AppEvent, PartnerApp } from './apps.ts'
import type { PartnerReview } from './model.ts'
import type { AgreementVersion, CompanyDetails, PartnerDocument, PartnerRole, TeamMember, TermsWish } from './office.ts'
import type { AgencyProfile, ProfileFields } from './profile.ts'
import type { Campaign, Earlier, Referral, ReferralStage } from './referrals.ts'
import type { PartnerEvent, Suspended } from './suspension.ts'
import type { PartnerTheme } from './themes.ts'

/** What a partner does with Maropost. */
export interface CompanyWork {
  apps: PartnerApp[]
  /** Null for a company that is not an agency. */
  profile: AgencyProfile | null
  referrals: Referral[]
  /** The customers it brought before this portal; absent when there are none. */
  earlier?: Earlier
  /** What stores paid for its apps before the last 12 months; absent when that was nothing. */
  soldEarlier?: number
}

/** Its own company, and what it builds in. */
export interface CompanyOffice {
  themes: PartnerTheme[]
  accounts: SandboxAccount[]
  campaigns: Campaign[]
  details: CompanyDetails
  team: TeamMember[]
  roles: PartnerRole[]
  documents: PartnerDocument[]
  /** Newest first. */
  agreement: AgreementVersion[]
}

/** Where it stands with Maropost. Nothing of it while there is nothing to say. */
export interface CompanyStanding {
  /** Why it is suspended, while it is (suspension.ts). */
  suspended?: Suspended
  /** When it was suspended before: what was due then goes out afterwards. */
  paused?: { from: string; until: string }[]
  /** What happened with it as a whole, newest first. */
  log?: PartnerEvent[]
  /** The other terms it asked for last. */
  wish?: TermsWish
}

/** What the portal keeps for one company. */
export type CompanyRecord = CompanyWork & CompanyOffice & CompanyStanding

export function seedKit(companyId: string, today: Date) {
  const ago = (days: number): string => localDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days))

  let reviewNumber = 0
  const review = (store: string, rating: number, days: number, text: string, reply?: string): PartnerReview => ({
    id: `review-${companyId}-${++reviewNumber}`,
    store,
    rating,
    date: ago(days),
    text,
    ...(reply && { reply: { text: reply, date: ago(days - 1) } }),
  })

  /** Written from the first step to the last, kept newest first. */
  const events = (...steps: [days: number, status: AppEvent['status'], note?: string][]): AppEvent[] =>
    steps.map(([days, status, note]) => ({ date: ago(days), status, ...(note && { note }) })).reverse()

  /** The usual way of an app that went live `days` ago, after `review` days with Maropost. */
  const live = (days: number, review = 9): AppEvent[] =>
    events([days + review + 24, 'Draft', 'App added'], [days + review + 1, 'Submitted', 'Sent for review'], [days + review - 1, 'In review'], [days + 1, 'Approved'], [days, 'Live', 'Listed in the app store'])

  /** Stores on a plan at the end of each of the last 12 months, growing evenly. */
  const grow = (from: number, to: number): number[] => Array.from({ length: 12 }, (_, month) => Math.round(from + ((to - from) * month) / 11))

  const referral = (number: number, company: string, website: string, contact: string, products: string[], monthly: number, days: Partial<Record<ReferralStage, number>>, note = '', via = ''): Referral => {
    const reached = Object.entries(days) as [ReferralStage, number][]
    return {
      id: `R-${number}`,
      company,
      website,
      contact,
      email: `${contact.split(' ')[0]!.toLowerCase()}@${website}`,
      products,
      note,
      via,
      stage: reached[reached.length - 1]![0],
      dates: Object.fromEntries(reached.map(([stage, count]) => [stage, ago(count)])),
      monthly,
    }
  }

  /** A profile that has been in the directory for `days`. */
  const listed = (fields: ProfileFields, days: number, reviews: PartnerReview[]): AgencyProfile => ({
    status: 'Published',
    fields: { ...fields },
    listed: fields,
    listedOn: ago(days),
    hidden: false,
    note: '',
    events: [
      { date: ago(days), status: 'Published', note: 'In the agency directory' },
      { date: ago(days + 4), status: 'Pending approval', note: 'Sent for approval' },
    ],
    reviews,
  })

  return { ago, review, events, live, grow, referral, listed }
}
