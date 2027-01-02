// What a partner earns. The commission is what Maropost's public partner agreement says today
// (maropost.com/legal/maropost-partner-agreement, parts B.3 and D.3), set on this portal's four tiers. The share of app sales
// is the same at every tier (MEI-581). Pure, see model.ts.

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
/** What stores pay for a partner's apps is all the partner's until it comes to `free`, over all its apps and years. Of what comes after, Maropost keeps `rate`. */
export const APP_SHARE = { free: 1_000_000, rate: 0.1 } as const
/** Under the part of app sales, for who signs it. */
export const COUNTED_ONCE = 'Counted once, over all your apps and all years.'
/** Whose apps sell for more, or whose company is larger, agrees on terms of its own. */
export const OWN_TERMS_ABOVE = 'App sales above $20 million, or a company with more than $100 million in revenue? Then we agree on terms together.'

export interface Terms {
  commission: number
  months: number | null
  /** The part of app sales Maropost keeps, once they have come to `APP_SHARE.free`. */
  share: number
}
/** What a partner agreed on for itself, whatever its tier. What is not in it follows the tier. Its commission is a pair: how much, and for how long. */
export type OwnTerms = Partial<Terms>
export function termsOf({ types, tier }: Pick<PartnerCompany, 'types' | 'tier'>, own?: OwnTerms | null): Terms {
  const at = PARTNER_TIERS.indexOf(tier)
  const { rate, months } = types.includes('agency') ? AGENCY_COMMISSION[at]! : ADVISOR_COMMISSION
  return { commission: rate, months, share: APP_SHARE.rate, ...own }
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
    return { label, will: same ? `${say(will)}, as now` : say(will), now: same ? '' : `Now ${small(say(now))}${own?.[key] !== undefined ? '' : key === 'share' ? ', the standard' : `, the standard at ${company.tier}`}` }
  }
  return [
    ...(refersCustomers(company) ? [line('Commission', 'commission', commissionText)] : []),
    ...(sellsApps(company) ? [line('Our share of app sales', 'share', shareText)] : []),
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
/** In the middle of a sentence. */
export const small = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1)
/** The same sum from both sides: what the partner keeps of its app sales, and what Maropost does. */
export const keepText = ({ share }: Pick<Terms, 'share'>): string => (share ? `All of the first $1 million, then ${percent(1 - share)}` : 'All of it')
export const shareText = ({ share }: Pick<Terms, 'share'>): string => (share ? `Nothing of the first $1 million, then ${percent(share)}` : 'Nothing')

/** Under a figure of one partner: how it is worked out. `about` leaves out the other half of a company that is both. */
export function ratesNote(company: PartnerCompany, own?: OwnTerms | null, about?: 'apps' | 'customers'): string {
  const terms = termsOf(company, own)
  const by = own?.commission !== undefined ? 'By your own terms' : isAgency(company) ? `At ${company.tier}` : 'As a Trusted Advisor'
  return [
    about !== 'apps' && refersCustomers(company) && `${by} you earn ${percent(terms.commission)} of what your customers pay each month, ${terms.months ? `for the first ${terms.months} months of each` : 'as long as they stay'}.`,
    about !== 'customers' && sellsApps(company) && `You keep ${terms.share ? `all of the first $1 million stores pay for your apps, and ${percent(1 - terms.share)} after that` : 'all of what stores pay for your apps'}${own?.share === undefined ? '' : ', by your own terms'}.`,
  ].filter(Boolean).join(' ')
}
/** The same for all partners together. */
export const RATES_NOTE = `Commission as in today’s partner agreement. Of app sales we keep nothing until a partner’s apps have sold for $1 million, then ${percent(APP_SHARE.rate)}. Some partners have terms of their own.`
