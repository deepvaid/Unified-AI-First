// What Maropost's partner team reads about a partner, an app or an agency. Nothing is added up anew: every figure is cut out
// of the monthly statements App billing shows (earnings.ts), so no two pages can disagree. Pure, see model.ts.

import { formatCurrency } from '../utils/formatCurrency.ts'
import type { PartnerApp } from './apps.ts'
import { payingAt, storesAt } from './apps.ts'
import type { Statement } from './earnings.ts'
import { sumOf } from './earnings.ts'
import type { PartnerCompany } from './model.ts'
import type { Referral } from './referrals.ts'
import { isCustomer } from './referrals.ts'
import type { CompanyRecord } from './seedKit.ts'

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
  /** Stores that used it at the end of the month, and the ones among them that paid. */
  stores: number
  paying: number
}
/** Every app that stores had in a month, most sales first. Together they are that month's "Stores paid for apps" on App billing. */
export const salesByApp = (accounts: readonly { company: PartnerCompany; statements: readonly Statement[]; apps: readonly PartnerApp[] }[], month: string): AppReport[] =>
  accounts.flatMap(({ company, statements, apps }) => {
    const statement = statements.filter((one) => one.month.key === month)
    const ago = statement[0]?.month.ago
    return apps.map((app) => ({ app, company, stores: ago === undefined ? 0 : storesAt(app, ago), paying: ago === undefined ? 0 : payingAt(app, ago), ...salesOf(app.id, statement) }))
  }).filter((one) => one.stores || one.sales).sort((a, b) => b.sales - a.sales || b.stores - a.stores || a.app.name.localeCompare(b.app.name))

export interface AppChange extends AppReport {
  /** What stores paid for it the month before. */
  before: number
}
/** The apps of a month beside the month before; one that sold then and nothing now keeps its row, so that the biggest change is not the one nobody sees. */
export const besideLast = (now: readonly AppReport[], last: readonly AppReport[]): AppChange[] => [
  ...now.map((one) => ({ ...one, before: last.find(({ app }) => app.id === one.app.id)?.sales ?? 0 })),
  ...last.filter((was) => was.sales && !now.some(({ app }) => app.id === was.app.id)).map((was) => ({ ...was, before: was.sales, sales: 0, share: 0, stores: 0, paying: 0 })),
]

/** An amount beside the one of the month before, whose short name is `month`: "+$206 on Dec", "As in Dec", "Nothing in Dec" for what is new or came back. */
export function changeText(now: number, before: number, month: string): string {
  const by = now - before
  return now && !before ? `Nothing in ${month}` : Math.abs(by) < 0.5 ? `As in ${month}` : `${by > 0 ? '+' : '−'}${formatCurrency(Math.abs(by))} on ${month}`
}

/** What a partner's customers pay Maropost a month, also those from before this portal. */
export const customersPay = ({ referrals, earlier }: Pick<CompanyRecord, 'referrals' | 'earlier'>): number =>
  cents(referrals.filter(isCustomer).reduce((total, one) => total + one.monthly, earlier?.monthly ?? 0))

/** Under a number of stores, when not all of them pay: "96 pay". */
export const payText = (paying: number): string => (paying ? `${paying.toLocaleString('en-US')} ${paying === 1 ? 'pays' : 'pay'}` : 'None pays')

/** Every amount of a partner over its last 12 months. */
export const totalsOf = (statements: readonly Statement[]) =>
  ({ sales: sumOf(statements, 'sales'), share: sumOf(statements, 'maropostShare'), apps: sumOf(statements, 'apps'), commission: sumOf(statements, 'commission'), total: sumOf(statements, 'total') })

/** The customers a partner sent through this portal: how many, how many signed, and that as a share of all. */
export function customersSent(referrals: readonly Referral[]): { sent: number; won: number; share: number | null } {
  const won = referrals.filter((one) => one.dates.Won).length
  return { sent: referrals.length, won, share: referrals.length ? Math.round((won / referrals.length) * 100) : null }
}
