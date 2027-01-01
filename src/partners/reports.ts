// What Maropost's partner team reads about a partner, an app or an agency. Nothing is added up anew: every figure is cut out
// of the monthly statements App billing shows (earnings.ts), so no two pages can disagree. Pure, see model.ts.

import type { PartnerApp } from './apps.ts'
import { storesAt } from './apps.ts'
import type { Statement } from './earnings.ts'
import { sumOf } from './earnings.ts'
import type { PartnerCompany } from './model.ts'
import type { Referral } from './referrals.ts'

/** What an app brought in: in one month, or over several. */
export interface AppSales {
  /** What stores paid for it. */
  sales: number
  /** What Maropost kept of it. */
  share: number
}
const cents = (amount: number): number => Math.round(amount * 100) / 100

export function salesOf(appId: string, statements: readonly Statement[]): AppSales {
  const lines = statements.flatMap((one) => one.lines.filter((line) => line.kind === 'app' && line.id === appId))
  const sum = (of: (line: (typeof lines)[number]) => number) => cents(lines.reduce((total, line) => total + of(line), 0))
  return { sales: sum((line) => line.sales ?? 0), share: sum((line) => (line.sales ?? 0) - line.earned) }
}

export interface AppReport extends AppSales {
  app: PartnerApp
  company: PartnerCompany
  /** Stores that used it at the end of the month. */
  stores: number
}
/** Every app that stores had in a month, most sales first. Together they are that month's "Stores paid for apps" on App billing. */
export const salesByApp = (accounts: readonly { company: PartnerCompany; statements: readonly Statement[]; apps: readonly PartnerApp[] }[], month: string): AppReport[] =>
  accounts.flatMap(({ company, statements, apps }) => {
    const statement = statements.filter((one) => one.month.key === month)
    return apps.map((app) => ({ app, company, stores: statement[0] ? storesAt(app, statement[0].month.ago) : 0, ...salesOf(app.id, statement) }))
  }).filter((one) => one.stores || one.sales).sort((a, b) => b.sales - a.sales || b.stores - a.stores || a.app.name.localeCompare(b.app.name))

/** Every amount of a partner over its last 12 months. */
export const totalsOf = (statements: readonly Statement[]) =>
  ({ sales: sumOf(statements, 'sales'), share: sumOf(statements, 'maropostShare'), apps: sumOf(statements, 'apps'), commission: sumOf(statements, 'commission'), total: sumOf(statements, 'total') })

/** The customers a partner sent through this portal: how many, how many signed, and that as a share of all. */
export function customersSent(referrals: readonly Referral[]): { sent: number; won: number; share: number | null } {
  const won = referrals.filter((one) => one.dates.Won).length
  return { sent: referrals.length, won, share: referrals.length ? Math.round((won / referrals.length) * 100) : null }
}
