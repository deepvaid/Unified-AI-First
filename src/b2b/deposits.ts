// A part of an order that is paid when it is placed, the rest by invoice later: for made-to-order and costly goods.
// Pure rules: no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).

import { shiftDay, termsLabels } from './invoices.ts'
import type { CompanyCredit, NetTerms } from './invoices.ts'
import { fromDecimal, money, subtract, zero } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'

export interface DepositRule {
  on: boolean
  percent: number
  /** Only orders that come to this or more, in whole units; 0 for every order. */
  over: number
  /** Only orders with a product of one of these collections; empty for any product. */
  collections: string[]
  /** When the rest is due for a company without payment terms. One that has terms keeps its own. */
  rest: NetTerms
}
export const defaultDeposit: DepositRule = { on: false, percent: 30, over: 1000, collections: [], rest: 'net30' }
export const REST_TERMS = (['net15', 'net30', 'net60'] as const).map((value) => ({ value, title: `${termsLabels[value].slice(4)} days after the order` }))

export interface Deposit { percent: number; now: Money; rest: Money; terms: NetTerms; restDue: string }
/** What is paid now on an order; null when no deposit is asked. A quote can ask for its own (`quoted`, in percent; 0 for none). */
export function depositOn(rule: DepositRule, total: Money, collections: readonly string[], credit: Pick<CompanyCredit, 'paymentTerms'>, today: string, quoted?: number): Deposit | null {
  const asked = quoted ?? (rule.on && total.amount >= fromDecimal(rule.over, total.currency).amount && (!rule.collections.length || rule.collections.some((name) => collections.includes(name))) ? rule.percent : 0)
  if (!(asked > 0 && asked < 100) || total.amount <= 0) return null
  const now = money(Math.max(1, Math.round((total.amount * asked) / 100)), total.currency)
  const terms = credit.paymentTerms === 'none' ? rule.rest : credit.paymentTerms
  return { percent: asked, now, rest: subtract(total, now), terms, restDue: shiftDay(today, Number(terms.slice(3))) }
}
/** An order with a deposit goes on an invoice whatever the company's credit: part of it is paid, and the store asked for that instead. */
export const creditForDeposit = (credit: CompanyCredit, total: Money, terms: NetTerms): CompanyCredit => ({ ...credit, paymentTerms: terms, available: total, late: zero(total.currency) })
export function depositProblems({ percent, over }: { percent: number | string; over: number | string }): Partial<Record<'percent' | 'over', string>> {
  return {
    ...(Number(percent) >= 1 && Number(percent) <= 99 && Number.isInteger(Number(percent)) ? {} : { percent: 'Enter 1 to 99.' }),
    ...(/^\d{1,9}$/.test(String(over).trim()) ? {} : { over: 'Enter a whole amount, 0 for every order.' }),
  }
}
export const isDepositRule = (value: unknown): value is DepositRule => {
  const r = value as Partial<DepositRule> | null
  return !!r && typeof r.on === 'boolean' && Number.isInteger(r.percent) && Number.isSafeInteger(r.over) && Array.isArray(r.collections) && ['net15', 'net30', 'net60'].includes(r.rest ?? '')
}
