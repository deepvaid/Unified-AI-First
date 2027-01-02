// What companies owe a store: who is late and by how long, and one company's account over a month. Pure rules: no Vue,
// no Pinia, no `@/` imports (`npm run test:b2b`).

import { isUnpaid, owedOn, paidOn, shiftDay } from './invoices.ts'
import type { Invoice } from './invoices.ts'
import { add, subtract, sum, zero } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'

/** How late money is: what people who chase it look at first. */
export const AGES = [
  { key: 'soon', title: 'Not due yet', from: -Infinity }, { key: 'd30', title: '1–30 days late', from: 1 }, { key: 'd60', title: '31–60 days late', from: 31 }, { key: 'more', title: 'Over 60 days late', from: 61 },
] as const
export type Age = (typeof AGES)[number]['key']
export const daysLate = ({ due }: Pick<Invoice, 'due'>, today: string): number => Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${due}T00:00:00Z`)) / 86_400_000)
const ageOf = (late: number): Age => [...AGES].reverse().find(({ from }) => late >= from)!.key

export interface Owes { companyId: string; total: Money; late: Money; ages: Record<Age, Money>; oldest: number; invoices: Invoice[] }
/** Each company that owes something, the most money that is late on top. */
export function whoOwes(invoices: readonly Invoice[], today: string, currency: string): Owes[] {
  const unpaid = invoices.filter((invoice) => isUnpaid(invoice) && invoice.amount.currency === currency)
  return [...new Set(unpaid.map(({ companyId }) => companyId))].map((companyId): Owes => {
    const theirs = unpaid.filter((invoice) => invoice.companyId === companyId).sort((a, b) => a.due.localeCompare(b.due))
    const of = (key: Age) => sum(theirs.filter((invoice) => ageOf(daysLate(invoice, today)) === key).map(owedOn), currency)
    const total = sum(theirs.map(owedOn), currency)
    const ages = { soon: of('soon'), d30: of('d30'), d60: of('d60'), more: of('more') }
    return { companyId, total, late: subtract(total, ages.soon), ages, oldest: Math.max(0, daysLate(theirs[0]!, today)), invoices: theirs }
  }).sort((a, b) => b.late.amount - a.late.amount || b.total.amount - a.total.amount)
}

export interface StatementLine { date: string; what: 'Invoice' | 'Payment' | 'Voided'; ref: string; detail: string; charge?: Money; paid?: Money; balance: Money }
export interface Statement { from: string; to: string; opening: Money; lines: StatementLine[]; charged: Money; paid: Money; closing: Money }
/** Everything that happened on a company's account from one day to another, with what it owed after each. */
export function statementOf(invoices: readonly Invoice[], from: string, to: string, currency: string): Statement {
  const all = invoices.filter(({ amount }) => amount.currency === currency).flatMap((invoice): Omit<StatementLine, 'balance'>[] => [
    { date: invoice.issued, what: 'Invoice', ref: invoice.number, detail: invoice.orderNumber ?? `#${invoice.orderId}`, charge: invoice.amount },
    ...(invoice.payments ?? (invoice.receipt ? [{ ...invoice.receipt, number: '', amount: invoice.amount }] : [])).map((payment) => ({ date: payment.date, what: 'Payment' as const, ref: payment.number || invoice.number, detail: `${payment.method}, for ${invoice.number}`, paid: payment.amount })),
    ...(invoice.voidedOn ? [{ date: invoice.voidedOn, what: 'Voided' as const, ref: invoice.number, detail: 'The order was cancelled', paid: subtract(invoice.amount, paidOn(invoice)) }] : []),
  ]).sort((a, b) => a.date.localeCompare(b.date) || Number(!!a.paid) - Number(!!b.paid) || a.ref.localeCompare(b.ref))
  const after = (balance: Money, { charge, paid }: Pick<StatementLine, 'charge' | 'paid'>) => subtract(add(balance, charge ?? zero(currency)), paid ?? zero(currency))
  const opening = all.filter(({ date }) => date < from).reduce(after, zero(currency))
  let balance = opening
  const lines = all.filter(({ date }) => date >= from && date <= to).map((line) => { balance = after(balance, line); return { ...line, balance } })
  return { from, to, opening, lines, charged: sum(lines.flatMap(({ charge }) => charge ?? []), currency), paid: sum(lines.flatMap(({ paid }) => paid ?? []), currency), closing: balance }
}
/** The spans a statement can be asked for: the last three months, then each month from today back to the first invoice. */
export function statementMonths(invoices: readonly Pick<Invoice, 'issued'>[], today: string): { value: string; title: string; from: string; to: string }[] {
  const first = invoices.reduce((least, { issued }) => (issued < least ? issued : least), today).slice(0, 7)
  const months = [{ value: 'recent', title: 'Last 3 months', from: `${shiftDay(`${shiftDay(`${today.slice(0, 7)}-01`, -1).slice(0, 7)}-01`, -1).slice(0, 7)}-01`, to: today }]
  for (let month = today.slice(0, 7); month >= first && months.length < 25; month = shiftDay(`${month}-01`, -1).slice(0, 7)) {
    const last = shiftDay(`${shiftDay(`${month}-01`, 31).slice(0, 7)}-01`, -1)
    months.push({ value: month, title: new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }), from: `${month}-01`, to: last })
  }
  return months
}
/** For a spreadsheet, as it reads on the page. */
export const statementRows = (statement: Statement, decimal: (amount: Money) => string) => [
  { date: statement.from, what: 'Balance before', number: '', details: '', charged: '', paid: '', balance: decimal(statement.opening) },
  ...statement.lines.map(({ date, what, ref, detail, charge, paid, balance }) => ({ date, what: what as string, number: ref, details: detail, charged: charge ? decimal(charge) : '', paid: paid ? decimal(paid) : '', balance: decimal(balance) })),
]
export const STATEMENT_COLUMNS = (['date', 'what', 'number', 'details', 'charged', 'paid', 'balance'] as const).map((value) => ({ value, title: value.charAt(0).toUpperCase() + value.slice(1) }))
