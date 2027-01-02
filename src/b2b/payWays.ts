// Which ways to pay a customer group is shown at checkout. Pure rules: no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).

import { CUSTOMER_GROUPS } from './settings.ts'

export const PAY_WAYS = [
  { key: 'card', title: 'Card', hint: 'Visa, Mastercard, Amex' }, { key: 'wallet', title: 'Wallets', hint: 'Apple Pay, Google Pay, PayPal' }, { key: 'later', title: 'Pay later', hint: 'Instalments' },
  { key: 'bank', title: 'Bank transfer', hint: 'The order waits for the money' }, { key: 'account', title: 'On account', hint: 'Companies with payment terms' },
] as const
export type PayWay = (typeof PAY_WAYS)[number]['key']
/** Everybody who is in no group: shoppers, and guests. */
export const NO_GROUP = 'Everyone else'
export const PAY_GROUPS: readonly string[] = [NO_GROUP, ...CUSTOMER_GROUPS]
/** By group: the ways it is not shown. A group that is not in it is shown all the store has. */
export type HiddenWays = Record<string, PayWay[]>

export function payWayOf({ id, category }: { id: string; category: string }): PayWay {
  if (id === 'on_account') return 'account'
  if (category === 'cards') return 'card'
  if (['apple_pay', 'google_pay', 'paypal', 'shop_pay', 'link'].includes(id) || category === 'wallets') return 'wallet'
  return ['bnpl', 'pay_later', 'instalments', 'installments'].includes(category) ? 'later' : 'bank'
}
export const waysHidden = (hidden: HiddenWays | undefined, group: string | null | undefined): PayWay[] => hidden?.[group || NO_GROUP] ?? []
/** The ways a group is left with. 'account' alone is not enough: not every company has terms. */
export const waysLeft = (hidden: readonly PayWay[], offered: readonly PayWay[]): PayWay[] => offered.filter((way) => !hidden.includes(way))
export const payWaysProblem = (hidden: readonly PayWay[], offered: readonly PayWay[]): string =>
  (waysLeft(hidden, offered).some((way) => way !== 'account') ? '' : waysLeft(hidden, offered).length ? 'Companies without payment terms cannot pay. Leave one more way.' : 'Leave at least one way to pay.')
export const isHiddenWays = (value: unknown): value is HiddenWays => !!value && typeof value === 'object' && !Array.isArray(value)
  && Object.values(value).every((ways) => Array.isArray(ways) && ways.every((way) => PAY_WAYS.some(({ key }) => key === way)))
