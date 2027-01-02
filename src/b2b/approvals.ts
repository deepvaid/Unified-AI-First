// An order a buyer may not place by themselves: somebody at their company approves it, and it is placed, or says no and
// why. The store sees it once it is an order. Pure rules: no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).

import type { OwnValue } from './ownFields.ts'
import type { QuoteLine } from './quotes.ts'

export interface ApprovalRequest {
  id: string
  /** "REQ-1004". */
  number: string
  channelId: string
  companyId: string
  buyer: { id: string; name: string; email: string }
  /** As it was in the cart, at the prices of that day. */
  lines: QuoteLine[]
  poNumber: string
  own?: OwnValue[]
  note: string
  /** What made them ask, as they read it. */
  why: string
  status: 'Waiting' | 'Approved' | 'Declined'
  askedAt: string
  decidedAt?: string
  decidedBy?: string
  reason?: string
  /** Once it is placed: straight away on account, else when the buyer paid at checkout. */
  orderId?: number
}
export const nextRequestNumber = (requests: readonly Pick<ApprovalRequest, 'number'>[]): string => `REQ-${requests.reduce((most, { number }) => Math.max(most, Number(number.slice(4)) || 0), 1000) + 1}`
/** Where one stands, as both sides read it. */
export const requestSays = ({ status, orderId }: Pick<ApprovalRequest, 'status' | 'orderId'>): string => (status === 'Approved' && !orderId ? 'Approved, to pay' : status === 'Approved' ? 'Ordered' : status === 'Waiting' ? 'Waiting' : 'Declined')
/** Who decides: whoever manages the company, and those of it who may approve; never the one who asks. */
export const approversOf = <B extends { id: string; email: string; companyId: string }>(request: Pick<ApprovalRequest, 'companyId' | 'buyer'>, members: readonly B[], admin: B | undefined, mayApprove: (buyer: B) => boolean): B[] =>
  [...(admin ? [admin] : []), ...members.filter((one) => one.id !== admin?.id && one.companyId === request.companyId && mayApprove(one))].filter(({ id }) => id !== request.buyer.id)
export const isApprovals = (value: unknown): value is ApprovalRequest[] => Array.isArray(value) && value.every((one: Partial<ApprovalRequest> | null) => !!one && typeof one.id === 'string' && typeof one.number === 'string' && typeof one.companyId === 'string'
  && ['Waiting', 'Approved', 'Declined'].includes(one.status ?? '') && typeof one.buyer?.email === 'string' && Array.isArray(one.lines) && one.lines.every((line) => typeof line.sku === 'string' && Number.isInteger(line.qty)))
