// What a partner earns by its agreement, in rows as the partner reads them: what counts now, and what a version to sign
// would make of it. Pure, see model.ts.

import { parseLocalDateKey } from '../utils/localDate.ts'
import type { PartnerCompany } from './model.ts'
import { isAgency, refersCustomers, sellsApps } from './model.ts'
import type { OwnTerms, Terms } from './rates.ts'
import { COUNTED_ONCE, commissionText, keepText, small, termsOf } from './rates.ts'

export interface TermRow {
  label: string
  text: string
  /** Muted, under it. */
  note?: string
}

/** "January 2027" for a day (yyyy-mm-dd). */
export const monthOf = (day: string): string => parseLocalDateKey(day).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

interface Half extends TermRow { own: boolean; note: string; byTier: boolean }
const halves = (company: PartnerCompany, own: OwnTerms | null | undefined, say: (half: { own: boolean; standard: string; about: string; byTier: boolean }) => string): Half[] => {
  const half = (label: string, mine: boolean, text: (terms: Terms) => string, about: string, byTier: boolean): Half =>
    ({ label, own: mine, byTier, text: text(termsOf(company, own)), note: say({ own: mine, standard: text(termsOf(company)), about, byTier }) })
  return [
    ...(refersCustomers(company) ? [half('Commission', own?.commission !== undefined, commissionText, `Of what each customer you bring pays a month. Standard at ${company.tier}.`, isAgency(company))] : []),
    ...(sellsApps(company) ? [half('Your part of app sales', own?.share !== undefined, keepText, `${COUNTED_ONCE} The same at every tier.`, false)] : []),
  ]
}

/** What counts now. `since` is the day it signed terms of its own. */
export const termsNow = (company: PartnerCompany, own: OwnTerms | null, since: string): TermRow[] =>
  halves(company, own, (half) => (half.own ? `Your own terms since ${monthOf(since)}. ${half.byTier ? `${company.tier} has ${half.standard}` : `The standard: ${small(half.standard)}`}.` : half.about))

/** What changes with new terms, and from when. A company that signs for the first time reads all of them. */
export function termsOffered(company: PartnerCompany, offer: OwnTerms | null, own: OwnTerms | null, today: string, first: boolean): { rows: TermRow[]; counts: string } {
  const before = halves(company, own, () => '')
  const all = halves(company, offer, (half) => (half.own ? `${half.byTier ? `Standard at ${company.tier}` : 'The standard'}: ${small(half.standard)}` : half.about))
  const changed = all.map((row, index) => ({ ...row, note: `Now ${small(before[index]!.text)}`, changed: row.text !== before[index]!.text }))
  const some = changed.filter((row) => row.changed)
  const rows = first ? all : some.length ? some : changed
  // Only an agency's commission grows with its tier.
  const byTier = rows.some((row) => row.byTier && !row.own)
  const later = rows.every((row) => row.own) ? ', and stay the same at every tier' : rows.some((row) => row.own) || !byTier ? '' : ', and your commission changes with your tier'
  return { rows, counts: `These terms count from the month you sign, ${monthOf(today)}${later}.${first ? '' : ' Earlier months do not change.'}` }
}
