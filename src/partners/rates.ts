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
export function termsOf({ types, tier }: Pick<PartnerCompany, 'types' | 'tier'>): Terms {
  const at = PARTNER_TIERS.indexOf(tier)
  const { rate, months } = types.includes('agency') ? AGENCY_COMMISSION[at]! : ADVISOR_COMMISSION
  return { commission: rate, months, share: APP_SHARE[at]! }
}

/** A partner's tier was `before` until `month` (yyyy-mm). */
export interface TierChange {
  month: string
  before: PartnerTier
}
/** The tier a partner had in a month: `changes` are oldest first, one for a month. What was paid keeps the rates it had. */
export const tierInMonth = (now: PartnerTier, changes: readonly TierChange[] | undefined, month: string): PartnerTier =>
  changes?.find((one) => month < one.month)?.before ?? now

export const percent = (part: number): string => `${Math.round(part * 100)}%`
/** "20% as long as they stay", "5% for 12 months". */
export const commissionText = ({ commission, months }: Pick<Terms, 'commission' | 'months'>): string =>
  `${percent(commission)} ${months ? `for ${months} months` : 'as long as they stay'}`

/** Under a figure of one partner: how it is worked out. `about` leaves out the other half of a company that is both. */
export function ratesNote(company: PartnerCompany, about?: 'apps' | 'customers'): string {
  const terms = termsOf(company)
  return [
    about !== 'apps' && refersCustomers(company) && `${isAgency(company) ? `At ${company.tier}` : 'As a Trusted Advisor'} you earn ${percent(terms.commission)} of what your customers pay each month, ${terms.months ? `for the first ${terms.months} months of each` : 'as long as they stay'}.`,
    about !== 'customers' && sellsApps(company) && `You keep ${percent(1 - terms.share)} of what stores pay for your apps: a proposal, not decided yet.`,
  ].filter(Boolean).join(' ')
}
/** The same for all partners together. */
export const RATES_NOTE = 'Worked out by each partner’s tier: commission as in today’s partner agreement, and a proposed share of app sales, from 20% at Select to 10% at Platinum.'
