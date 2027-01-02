// What a partner earns, by its tier. The commission is what Maropost's public partner agreement says today
// (maropost.com/legal/maropost-partner-agreement, parts B.3 and D.3), set on this portal's four tiers. The agreement has no
// share of app sales: that scale is a PROPOSAL, and every page that shows a figure made with it says so. Pure, see model.ts.

import type { PartnerCompany, PartnerTier } from './model.ts'
import { PARTNER_TIERS, isAgency, refersCustomers, sellsApps } from './model.ts'

/** An agency's commission on what each customer it brought pays a month, lowest tier first, and for how many months: null is as long as the customer stays. */
export const AGENCY_COMMISSION = [
  { rate: 0.05, months: 12 },
  { rate: 0.1, months: null },
  { rate: 0.2, months: null },
  { rate: 0.2, months: null },
] as const
/** A Trusted Advisor's is the same at every tier: it chooses one of the two when it joins. The sample ones chose the monthly one. */
export const ADVISOR_COMMISSION = { once: 500, rate: 0.1, months: 12 } as const
/** The part of app sales Maropost keeps, lowest tier first. */
export const APP_SHARE = [0.2, 0.18, 0.15, 0.1] as const

export interface Terms {
  commission: number
  months: number | null
  share: number
}
/** What a partner agreed on for itself, whatever its tier. What is not in it follows the tier. Its commission is a pair: how much, and for how long. */
export type OwnTerms = Partial<Terms>
export function termsOf({ types, tier }: Pick<PartnerCompany, 'types' | 'tier'>, own?: OwnTerms | null): Terms {
  const at = PARTNER_TIERS.indexOf(tier)
  const { rate, months } = types.includes('agency') ? AGENCY_COMMISSION[at]! : ADVISOR_COMMISSION
  return { commission: rate, months, share: APP_SHARE[at]!, ...own }
}

/** The part of `wanted` that is not the standard of a partner's tier; null when nothing is. */
export function ownPart(wanted: Terms, company: PartnerCompany): OwnTerms | null {
  const standard = termsOf(company)
  const own: OwnTerms = {
    ...(refersCustomers(company) && (wanted.commission !== standard.commission || wanted.months !== standard.months) && { commission: wanted.commission, months: wanted.months }),
    ...(sellsApps(company) && wanted.share !== standard.share && { share: wanted.share }),
  }
  return Object.keys(own).length ? own : null
}
/** Both say the same. */
export const sameTerms = (a: OwnTerms | null, b: OwnTerms | null): boolean => a?.commission === b?.commission && a?.months === b?.months && a?.share === b?.share

/** New terms beside what counts now, as Maropost reads them. `now` is '' for a half that stays. */
export function termsLines(company: PartnerCompany, wanted: OwnTerms | null, own: OwnTerms | null): { label: string; will: string; now: string }[] {
  const [will, now] = [termsOf(company, wanted), termsOf(company, own)]
  const line = (label: string, key: 'commission' | 'share', say: (terms: Terms) => string) => {
    const same = say(will) === say(now)
    return { label, will: same ? `${say(will)}, as now` : say(will), now: same ? '' : `Now ${say(now)}${own?.[key] === undefined ? `, the standard at ${company.tier}` : ''}` }
  }
  return [
    ...(refersCustomers(company) ? [line('Commission', 'commission', commissionText)] : []),
    ...(sellsApps(company) ? [line('Our share of app sales', 'share', ({ share }) => percent(share))] : []),
  ]
}

/** A partner's tier was `before` until `month` (yyyy-mm). */
export interface TierChange {
  month: string
  before: PartnerTier
}
/** The tier a partner had in a month: `changes` are oldest first, one for a month. What was paid keeps the rates it had. */
export const tierInMonth = (now: PartnerTier, changes: readonly TierChange[] | undefined, month: string): PartnerTier =>
  changes?.find((one) => month < one.month)?.before ?? now

export const percent = (part: number): string => `${Number((part * 100).toFixed(1))}%`
/** "20% as long as they stay", "5% for 12 months". */
export const commissionText = ({ commission, months }: Pick<Terms, 'commission' | 'months'>): string =>
  `${percent(commission)} ${months ? `for ${months} months` : 'as long as they stay'}`

/** Under a figure of one partner: how it is worked out. `about` leaves out the other half of a company that is both. */
export function ratesNote(company: PartnerCompany, own?: OwnTerms | null, about?: 'apps' | 'customers'): string {
  const terms = termsOf(company, own)
  const by = own?.commission !== undefined ? 'By your own terms' : isAgency(company) ? `At ${company.tier}` : 'As a Trusted Advisor'
  return [
    about !== 'apps' && refersCustomers(company) && `${by} you earn ${percent(terms.commission)} of what your customers pay each month, ${terms.months ? `for the first ${terms.months} months of each` : 'as long as they stay'}.`,
    about !== 'customers' && sellsApps(company) && `You keep ${percent(1 - terms.share)} of what stores pay for your apps${own?.share === undefined ? ': a proposal, not decided yet' : ', by your own terms'}.`,
  ].filter(Boolean).join(' ')
}
/** The same for all partners together. */
export const RATES_NOTE = 'Worked out by each partner’s tier, or by its own terms: commission as in today’s partner agreement, and a proposed share of app sales, from 20% at Select to 10% at Platinum.'
