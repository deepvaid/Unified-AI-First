// What one buyer of a company may do by themselves: how much they can order without asking, and which pages are theirs.
// The company's admin decides, in the store; the store's team can too. An admin has no rule: they may do everything.
// Pure rules: no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).

import { add, compare, fromDecimal } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'

export const BUYER_RIGHTS = [
  { key: 'account', title: 'Order on account', hint: 'Else they pay at checkout.' },
  { key: 'quotes', title: 'Ask for quotes, and accept them', hint: '' },
  { key: 'repeat', title: 'Set up repeat orders', hint: '' },
  { key: 'invoices', title: 'See and pay invoices', hint: '' },
  { key: 'approve', title: 'Approve what others order', hint: 'The company admin always can.' },
] as const
export type BuyerRight = (typeof BUYER_RIGHTS)[number]['key']
export const ASKS = [
  { value: 'never', title: 'Orders without asking' }, { value: 'over', title: 'Asks above an amount' }, { value: 'always', title: 'Always asks first' },
] as const
export interface BuyerRule {
  asks: (typeof ASKS)[number]['value']
  /** With 'over': the most one order, and all orders of a month, may come to. Whole units of the store's currency; null for no limit. */
  order: number | null
  month: number | null
  rights: BuyerRight[]
}
/** Somebody nobody made a rule for: as before there were any. */
export const openRule = (): BuyerRule => ({ asks: 'never', order: null, month: null, rights: ['account', 'quotes', 'repeat', 'invoices'] })
export type BuyerRules = Record<string, BuyerRule>

export const ruleOf = (rules: BuyerRules | undefined, buyer: { id: string; isCompanyAdmin: boolean }): BuyerRule | null => (buyer.isCompanyAdmin ? null : rules?.[buyer.id] ?? openRule())
export const may = (rule: BuyerRule | null, right: BuyerRight): boolean => !rule || rule.rights.includes(right)

/** Why an order has to be approved; null when it can be placed. `spent`: what the buyer ordered this month already. */
export function mustAsk(rule: BuyerRule | null, total: Money, spent: Money): { why: 'always' } | { why: 'order' | 'month'; limit: Money } | null {
  if (!rule || rule.asks === 'never' || total.amount <= 0) return null
  if (rule.asks === 'always') return { why: 'always' }
  const limit = (value: number | null) => (value === null ? null : fromDecimal(value, total.currency))
  const [order, month] = [limit(rule.order), limit(rule.month)]
  if (order && compare(total, order) > 0) return { why: 'order', limit: order }
  return month && compare(add(spent, total), month) > 0 ? { why: 'month', limit: month } : null
}
export function ruleProblems({ asks, order, month }: { asks: BuyerRule['asks']; order: string; month: string }): Partial<Record<'order' | 'month', string>> {
  if (asks !== 'over') return {}
  const wrong = (text: string) => !!text.trim() && !/^\d{1,9}$/.test(text.trim())
  return {
    ...(wrong(order) ? { order: 'Use a whole number.' } : !order.trim() && !month.trim() ? { order: 'Give one of the two amounts.' } : {}), ...(wrong(month) ? { month: 'Use a whole number.' } : {}),
  }
}
/** In a few words, for a list of people: "Asks above $1,000 an order". */
export function ruleText(rule: BuyerRule | null, format: (units: number) => string): string {
  if (!rule) return 'May do everything'
  const limits = [rule.order !== null && `${format(rule.order)} an order`, rule.month !== null && `${format(rule.month)} a month`].filter(Boolean).join(' or ')
  const orders = rule.asks === 'always' ? 'Always asks first' : rule.asks === 'over' && limits ? `Asks above ${limits}` : 'Orders without asking'
  const without = BUYER_RIGHTS.filter(({ key }) => key !== 'approve' && !rule.rights.includes(key)).map(({ key }) => ({ account: 'on account', quotes: 'quotes', repeat: 'repeat orders', invoices: 'invoices', approve: '' })[key])
  return [orders, ...(without.length ? [`no ${without.join(', ')}`] : []), ...(rule.rights.includes('approve') ? ['approves others'] : [])].join(' · ')
}
export const isBuyerRules = (value: unknown): value is BuyerRules => !!value && typeof value === 'object' && !Array.isArray(value) && Object.values(value).every((one: Partial<BuyerRule> | null) => !!one
  && ASKS.some(({ value: asks }) => asks === one.asks) && [one.order, one.month].every((limit) => limit === null || (Number.isSafeInteger(limit) && limit! >= 0)) && Array.isArray(one.rights) && one.rights.every((right) => BUYER_RIGHTS.some(({ key }) => key === right)))
