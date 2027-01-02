// What a partner earns by its agreement, in rows as the partner reads them: what counts now, and what a version to sign
// would make of it. Pure, see model.ts.

import { parseLocalDateKey } from '../utils/localDate.ts'
import type { PartnerCompany } from './model.ts'
import { isAgency, refersCustomers, sellsApps } from './model.ts'
import type { OwnTerms, Terms } from './rates.ts'
import { commissionText, percent, termsOf } from './rates.ts'

export interface TermRow {
  label: string
  text: string
  /** Muted, under it. */
  note?: string
}

/** "January 2027" for a day (yyyy-mm-dd). */
export const monthOf = (day: string): string => parseLocalDateKey(day).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

interface Half extends TermRow { own: boolean; note: string }
const halves = (company: PartnerCompany, own: OwnTerms | null | undefined, say: (half: { own: boolean; standard: string; about: string }) => string): Half[] => {
  const half = (label: string, mine: boolean, text: (terms: Terms) => string, about: string): Half =>
    ({ label, own: mine, text: text(termsOf(company, own)), note: say({ own: mine, standard: text(termsOf(company)), about }) })
  return [
    ...(refersCustomers(company) ? [half('Commission', own?.commission !== undefined, commissionText, `Of what each customer you bring pays a month. Standard at ${company.tier}.`)] : []),
    ...(sellsApps(company) ? [half('Your part of app sales', own?.share !== undefined, ({ share }) => percent(1 - share), `Standard at ${company.tier}. A proposal, not decided yet.`)] : []),
  ]
}

/** What counts now. `since` is the day it signed terms of its own. */
export const termsNow = (company: PartnerCompany, own: OwnTerms | null, since: string): TermRow[] =>
  halves(company, own, (half) => (half.own ? `Your own terms since ${monthOf(since)}. ${company.tier} has ${half.standard}.` : half.about))

/** What changes with new terms, and from when. A company that signs for the first time reads all of them. */
export function termsOffered(company: PartnerCompany, offer: OwnTerms | null, own: OwnTerms | null, today: string, first: boolean): { rows: TermRow[]; counts: string } {
  const before = halves(company, own, () => '')
  const all = halves(company, offer, (half) => (half.own ? `Standard at ${company.tier}: ${half.standard}` : half.about))
  const changed = all.map((row, index) => ({ ...row, note: `Now ${before[index]!.text}`, changed: row.text !== before[index]!.text }))
  const some = changed.filter((row) => row.changed)
  const rows = first ? all : some.length ? some : changed
  // A Trusted Advisor's standard commission is the same at every tier.
  const byTier = isAgency(company) || sellsApps(company)
  const later = rows.every((row) => row.own) ? ', and stay the same at every tier' : rows.some((row) => row.own) || !byTier ? '' : ', and change with your tier'
  return { rows, counts: `These terms count from the month you sign, ${monthOf(today)}${later}.${first ? '' : ' Earlier months do not change.'}` }
}
