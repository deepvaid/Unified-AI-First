// What a partner earns: its part of what stores pay for its apps, and a commission on the customers it
// referred, month by month, with the day each month is paid out. Every figure on the portal is worked
// out here from the same apps and referrals, at the rates of its tier (rates.ts), so no two screens can disagree.
// Pure, see model.ts.

import { localDateKey, parseLocalDateKey } from '../utils/localDate.ts'
import type { PartnerApp } from './apps.ts'
import { appSalesAt, storesAt } from './apps.ts'
import type { CompanyDetails } from './office.ts'
import { payoutGaps } from './office.ts'
import type { Terms } from './rates.ts'
import type { Earlier, Referral } from './referrals.ts'
import { isCustomer } from './referrals.ts'

/** A month is paid out on this day of the next one. */
export const PAYOUT_DAY = 15
/** Days a payout takes to reach the bank. */
const TRANSIT_DAYS = 3

export interface Month {
  /** "2026-12". */
  key: string
  /** "December 2026". */
  label: string
  /** "Dec". */
  short: string
  /** 0 for the current month, 1 for the last. */
  ago: number
}

/** The last `count` months, oldest first, ending with the one `today` is in. */
export function monthsTo(today: Date, count = 12): Month[] {
  return Array.from({ length: count }, (_, index) => {
    const ago = count - 1 - index
    const first = new Date(today.getFullYear(), today.getMonth() - ago, 1)
    return {
      key: localDateKey(first).slice(0, 7),
      label: first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      short: first.toLocaleDateString('en-US', { month: 'short' }),
      ago,
    }
  })
}

const cents = (amount: number): number => Math.round(amount * 100) / 100

/** The line that adds up the customers a partner had before the portal. */
export const EARLIER = 'earlier'

export interface StatementLine {
  id: string
  kind: 'app' | 'referral'
  name: string
  detail: string
  /** What stores paid for an app; null for a referral, whose price is not the partner's to see. */
  sales: number | null
  earned: number
}

export type PayoutStatus = 'Upcoming' | 'On hold' | 'In transit' | 'Sent to bank'

export interface Statement {
  month: Month
  lines: StatementLine[]
  /** What stores paid for the apps, before Maropost's share. */
  sales: number
  maropostShare: number
  /** The partner's part of it. */
  apps: number
  commission: number
  total: number
  /** The day it is paid out, as yyyy-mm-dd. */
  paidOn: string
  status: PayoutStatus
}

/** The day a month's earnings are paid out. */
export function payoutDay(month: Month): string {
  const first = parseLocalDateKey(`${month.key}-01`)
  return localDateKey(new Date(first.getFullYear(), first.getMonth() + 1, PAYOUT_DAY))
}

/** On hold from the day something it needs is missing; from the start when it was never there. */
function payoutStatus(paidOn: string, today: Date, details?: CompanyDetails): PayoutStatus {
  if (details && payoutGaps(details).length && paidOn >= (details.missingSince ?? '')) return 'On hold'
  const day = localDateKey(today)
  if (day < paidOn) return 'Upcoming'
  const arrives = parseLocalDateKey(paidOn)
  arrives.setDate(arrives.getDate() + TRANSIT_DAYS)
  return day < localDateKey(arrives) ? 'In transit' : 'Sent to bank'
}

const monthNumber = (key: string): number => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7))
/** How many months one day or month is after another, both as text that starts with yyyy-mm. */
export const monthsAfter = (from: string, to: string): number => monthNumber(to) - monthNumber(from)
/** A referred customer earns from the month it was won, for as long as the terms say. */
function earnsIn(referral: Referral, month: string, { months }: Pick<Terms, 'months'>): boolean {
  if (!isCustomer(referral) || !referral.dates.Won) return false
  const age = monthsAfter(referral.dates.Won, month)
  return age >= 0 && (months === null || age < months)
}
/** What a referred customer earns the partner in a month, given as yyyy-mm or a day in it. */
export const commissionOf = (referral: Referral, terms: Pick<Terms, 'commission' | 'months'>, month: string): number =>
  (earnsIn(referral, month, terms) ? cents(referral.monthly * terms.commission) : 0)

/** What a partner earns from. */
export interface Earner {
  apps: readonly PartnerApp[]
  referrals: readonly Referral[]
  /** The customers it brought before this portal, all together. */
  earlier?: Earlier
  /** What a payout needs. */
  details?: CompanyDetails
}

export function statementFor(month: Month, { apps, referrals, earlier, details }: Earner, today: Date, terms: Terms): Statement {
  const appLines = apps.flatMap((app): StatementLine[] => {
    const sales = appSalesAt(app, month.ago)
    const stores = storesAt(app, month.ago)
    if (!stores) return []
    return [{
      id: app.id,
      kind: 'app',
      name: app.name,
      detail: `${stores.toLocaleString('en-US')} ${stores === 1 ? 'store' : 'stores'}`,
      sales,
      earned: cents(sales * (1 - terms.share)),
    }]
  })
  const referralLines = referrals.filter((referral) => earnsIn(referral, month.key, terms)).map((referral): StatementLine => ({
    id: referral.id,
    kind: 'referral',
    name: referral.company,
    detail: referral.products.join(', '),
    sales: null,
    earned: commissionOf(referral, terms, month.key),
  }))
  // Longer with Maropost than any limit in months.
  if (earlier && terms.months === null) {
    referralLines.push({ id: EARLIER, kind: 'referral', name: 'Customers from before this portal', detail: `${earlier.customers} customers`, sales: null, earned: cents(earlier.monthly * terms.commission) })
  }
  const sum = (lines: readonly StatementLine[], of: (line: StatementLine) => number) => cents(lines.reduce((total, line) => total + of(line), 0))
  const sales = sum(appLines, (line) => line.sales ?? 0)
  const appPart = sum(appLines, (line) => line.earned)
  const commission = sum(referralLines, (line) => line.earned)
  const paidOn = payoutDay(month)
  return {
    month,
    lines: [...appLines, ...referralLines],
    sales,
    maropostShare: cents(sales - appPart),
    apps: appPart,
    commission,
    total: cents(appPart + commission),
    paidOn,
    status: payoutStatus(paidOn, today, details),
  }
}

/** The last 12 months, oldest first, each at the terms the partner had then. */
export const statementsFor = (earner: Earner, today: Date, termsIn: (month: string) => Terms): Statement[] =>
  monthsTo(today).map((month) => statementFor(month, earner, today, termsIn(month.key)))

/** What a month comes to over several partners, in one line. */
export const sumOf = (statements: readonly Statement[], part: 'sales' | 'maropostShare' | 'apps' | 'commission' | 'total'): number =>
  cents(statements.reduce((total, one) => total + one[part], 0))

/** The next payout: the earliest month that has earnings and is not paid out yet. */
export const nextPayout = (statements: readonly Statement[]): Statement | undefined => statements.find((one) => one.total > 0 && one.status !== 'Sent to bank')

/** What was earned in the calendar year `today` is in. */
export const earnedThisYear = (statements: readonly Statement[], today: Date): number =>
  cents(statements.filter((one) => one.month.key.startsWith(String(today.getFullYear()))).reduce((total, one) => total + one.total, 0))
