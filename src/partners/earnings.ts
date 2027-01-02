// What a partner earns: its part of what stores pay for its apps, and a commission on the customers it
// referred, month by month, with the day each month is paid out. Every figure on the portal is worked
// out here from the same apps and referrals, at the rates of its tier (rates.ts), so no two screens can disagree.
// Pure, see model.ts.

import { localDateKey, parseLocalDateKey } from '../utils/localDate.ts'
import type { PartnerApp } from './apps.ts'
import { appSalesAt, payingText, storesAt } from './apps.ts'
import type { CompanyDetails } from './office.ts'
import { payoutGaps } from './office.ts'
import type { Terms } from './rates.ts'
import { APP_SHARE, percent } from './rates.ts'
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
  /** The day it is paid out, as yyyy-mm-dd: its own, or a later one after it was on hold. */
  paidOn: string
  status: PayoutStatus
}

/** The day a month's earnings are paid out. */
export function payoutDay(month: Month): string {
  const first = parseLocalDateKey(`${month.key}-01`)
  return localDateKey(new Date(first.getFullYear(), first.getMonth() + 1, PAYOUT_DAY))
}

/** The first payout day from a day on. */
function payoutDayFrom(day: string): string {
  const date = parseLocalDateKey(day)
  return localDateKey(new Date(date.getFullYear(), date.getMonth() + (date.getDate() > PAYOUT_DAY ? 1 : 0), PAYOUT_DAY))
}

/** When nothing can be paid: from the day something a payout needs is missing, and while the partner is suspended. `until` is '' while that lasts. */
const holdsOf = ({ details, suspended, paused = [] }: Pick<Earner, 'details' | 'suspended' | 'paused'>): { from: string; until: string }[] => [
  ...(details && payoutGaps(details).length ? [{ from: details.missingSince ?? '', until: '' }] : []),
  ...(suspended ? [{ from: suspended.on, until: '' }] : []),
  ...paused,
]
/** When a month goes out: on its own day, or on the first payout day after what held it then. */
function payoutOf(month: Month, earner: Pick<Earner, 'details' | 'suspended' | 'paused'>): { paidOn: string; held: boolean } {
  const holds = holdsOf(earner)
  const from = (paidOn: string): { paidOn: string; held: boolean } => {
    const hold = holds.find((one) => paidOn >= one.from && (!one.until || paidOn < one.until))
    return hold?.until ? from(payoutDayFrom(hold.until)) : { paidOn, held: !!hold }
  }
  return from(payoutDay(month))
}

function payoutStatus({ paidOn, held }: ReturnType<typeof payoutOf>, today: Date): PayoutStatus {
  if (held) return 'On hold'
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
  /** What stores paid for its apps before the months the apps know, all together. */
  soldEarlier?: number
  referrals: readonly Referral[]
  /** The customers it brought before this portal, all together. */
  earlier?: Earlier
  /** What a payout needs. */
  details?: CompanyDetails
  /** Since when it is suspended, and when payouts waited before, for that or for a missing detail. */
  suspended?: { on: string }
  paused?: readonly { from: string; until: string }[]
}

/** How many months an app knows. */
const KNOWN = 12
const salesIn = (apps: readonly PartnerApp[], ago: number): number => cents(apps.reduce((total, app) => total + appSalesAt(app, ago), 0))
/** What stores have paid for all of a partner's apps by the end of a month; the running one counts as far as it is. */
export const soldBy = ({ apps, soldEarlier = 0 }: Pick<Earner, 'apps' | 'soldEarlier'>, ago = 0): number =>
  cents(Array.from({ length: Math.max(0, KNOWN - ago) }, (_, index) => salesIn(apps, KNOWN - 1 - index)).reduce((total, sales) => total + sales, soldEarlier))
/** What of a month's app sales came after the first million: nothing, a part of it in the month that is reached, then all. */
const aboveFirst = (earner: Pick<Earner, 'apps' | 'soldEarlier'>, ago: number): number => {
  const above = (sold: number) => Math.max(0, sold - APP_SHARE.free)
  return cents(above(soldBy(earner, ago)) - above(soldBy(earner, ago + 1)))
}
/** Under what Maropost kept of a month: "Under $1 million", "10% above $1 million" in the month it is reached, "10%". */
export function shareLine(earner: Pick<Earner, 'apps' | 'soldEarlier'>, ago: number, { share }: Pick<Terms, 'share'>): string {
  const above = aboveFirst(earner, ago)
  if (!above) return 'Under $1 million'
  return `${percent(share)}${above < salesIn(earner.apps, ago) ? ' above $1 million' : ''}`
}

export function statementFor(month: Month, { apps, soldEarlier, referrals, earlier, ...earner }: Earner, today: Date, terms: Terms): Statement {
  // In the month the first million is reached, every app gives the same part of its sales.
  const all = salesIn(apps, month.ago)
  const part = all ? (aboveFirst({ apps, soldEarlier }, month.ago) * terms.share) / all : 0
  const appLines = apps.flatMap((app): StatementLine[] => {
    const sales = appSalesAt(app, month.ago)
    if (!storesAt(app, month.ago)) return []
    return [{
      id: app.id,
      kind: 'app',
      name: app.name,
      detail: payingText(app, month.ago),
      sales,
      earned: cents(sales * (1 - part)),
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
  const payout = payoutOf(month, earner)
  return {
    month,
    lines: [...appLines, ...referralLines],
    sales,
    maropostShare: cents(sales - appPart),
    apps: appPart,
    commission,
    total: cents(appPart + commission),
    paidOn: payout.paidOn,
    status: payoutStatus(payout, today),
  }
}

/** The last 12 months, oldest first, each at the terms the partner had then. */
export const statementsFor = (earner: Earner, today: Date, termsIn: (month: string) => Terms): Statement[] =>
  monthsTo(today).map((month) => statementFor(month, earner, today, termsIn(month.key)))

/** What a month comes to over several partners, in one line. */
export const sumOf = (statements: readonly Statement[], part: 'sales' | 'maropostShare' | 'apps' | 'commission' | 'total'): number =>
  cents(statements.reduce((total, one) => total + one[part], 0))

/** An amount of a month, and what it was the month before; `before` is 0 for something new. */
export interface Source extends StatementLine {
  before: number
}
/** What a month's earnings came from, and what stopped since the month before, the biggest first. The customers from before the portal are last: they are many in one line. */
export function sourcesOf({ lines }: Statement, last?: Statement): Source[] {
  const same = (a: StatementLine) => (b: StatementLine) => a.kind === b.kind && a.id === b.id
  const gone = (last?.lines ?? []).filter((was) => was.earned && !lines.some(same(was)))
  return [
    ...lines.map((line) => ({ ...line, before: last?.lines.find(same(line))?.earned ?? 0 })),
    ...gone.map((was) => ({ ...was, earned: 0, before: was.earned, ...(was.sales !== null && { sales: 0, detail: 'No store pays now' }) })),
  ].sort((a, b) => Number(a.id === EARLIER) - Number(b.id === EARLIER) || Math.max(b.earned, b.before) - Math.max(a.earned, a.before))
}

/** The next payout: the earliest month that has earnings and is not paid out yet. */
export const nextPayout = (statements: readonly Statement[]): Statement | undefined => statements.find((one) => one.total > 0 && one.status !== 'Sent to bank')
/** The months that go out with it: those that waited go out on one day. None when everything is paid. */
export function payoutMonths(statements: readonly Statement[]): Statement[] {
  const next = nextPayout(statements)
  return next ? statements.filter((one) => one.total > 0 && one.paidOn === next.paidOn) : []
}

export interface NextPayouts {
  /** The day they go out. */
  on: string
  total: number
  partners: number
  /** The months in it, the last one last. */
  months: Month[]
  /** They went out, and are not at the bank yet. */
  sent: boolean
}
/** What goes out next over several partners, on one day. What is on hold is not in it. Null when nobody has anything coming. */
export function nextPayouts(all: readonly { statements: readonly Statement[] }[]): NextPayouts | null {
  const coming = all.map(({ statements }) => statements.filter(({ total, status }) => total > 0 && (status === 'Upcoming' || status === 'In transit')))
  const on = coming.flat().map((one) => one.paidOn).sort()[0]
  if (!on) return null
  const that = coming.map((statements) => statements.filter((one) => one.paidOn === on)).filter((statements) => statements.length)
  const months = new Map(that.flat().map(({ month }) => [month.key, month]))
  return { on, total: sumOf(that.flat(), 'total'), partners: that.length, months: [...months.values()].sort((a, b) => a.key.localeCompare(b.key)), sent: that.flat().some((one) => one.status === 'In transit') }
}

/** What months that are over come to and is not on its way yet; `held`: only what is on hold. The running month is not due. */
export const dueOf = (statements: readonly Statement[], held = false): number => sumOf(dueMonths(statements, held), 'total')
const dueMonths = (statements: readonly Statement[], held: boolean): Statement[] =>
  statements.filter(({ month, status, total }) => total > 0 && month.ago > 0 && (status === 'On hold' || (!held && status === 'Upcoming')))
/** Which months that is, as the running one can be on hold beside them: "for December 2026", or "up to December 2026" for several. */
export function dueFor(statements: readonly Statement[], held = false): string {
  const due = dueMonths(statements, held)
  return due.length ? `${due.length > 1 ? 'up to' : 'for'} ${due[due.length - 1]!.month.label}` : ''
}
/** The next day payouts go out, from a day on. */
export const nextPayoutDay = (today: string): string => payoutDayFrom(today)

/** What was earned in the calendar year `today` is in. */
export const earnedThisYear = (statements: readonly Statement[], today: Date): number =>
  cents(statements.filter((one) => one.month.key.startsWith(String(today.getFullYear()))).reduce((total, one) => total + one.total, 0))
