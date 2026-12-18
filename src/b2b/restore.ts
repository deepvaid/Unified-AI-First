import type { MaropayAccountState } from '../maropay/model.ts'
import { sum } from '../maropay/money.ts'

/** Work on a detached journal. Only the order's purchase identity determines scope.
 * Keep the shared sequences and recalculate a mixed payout from its remaining movements.
 */
export function resetTradeJournal(state: MaropayAccountState, channelId: string): number[] {
  const removed = state.sessions.filter(s => s.channelId === channelId && (s.companyId || s.trade))
  const orders = removed.flatMap(s => s.order ? [s.order.id] : [])
  const payments = new Set(removed.flatMap(s => s.paymentId ? [s.paymentId] : []))
  state.sessions = state.sessions.filter(s => !removed.includes(s))
  state.payments = state.payments.filter(p => !payments.has(p.id))
  const disputes = new Set(state.disputes.filter(d => payments.has(d.paymentId)).map(d => d.id))
  state.disputes = state.disputes.filter(d => !disputes.has(d.id))
  const movements = new Set(state.movements.filter(m => (m.paymentId && payments.has(m.paymentId))
    || (m.disputeId && disputes.has(m.disputeId))).map(m => m.id))
  state.movements = state.movements.filter(m => !movements.has(m.id))
  const payouts = new Set<string>()
  for (const p of state.payouts) {
    if (!p.movementIds.some(id => movements.has(id))) continue
    p.movementIds = p.movementIds.filter(id => !movements.has(id))
    if (!p.movementIds.length) payouts.add(p.id)
    else p.amount = sum(state.movements.filter(m => p.movementIds.includes(m.id)).map(m => m.net), p.amount.currency)
  }
  state.payouts = state.payouts.filter(p => !payouts.has(p.id))
  for (const p of state.payouts) {
    if (p.retryOf && payouts.has(p.retryOf)) p.retryOf = null
    if (p.retriedBy && payouts.has(p.retriedBy)) p.retriedBy = null
  }
  state.tasks = state.tasks.filter(t => !(t.disputeId && disputes.has(t.disputeId)) && !(t.payoutId && payouts.has(t.payoutId)))
  if (payments.has(state.milestones.firstPaymentId ?? '')) state.milestones.firstPaymentId = null
  if (payouts.has(state.milestones.firstPayoutId ?? '')) state.milestones.firstPayoutId = null
  return orders
}
