// What may still be done to an order: cancel it, refund it, mark it fulfilled, and
// what each leaves behind. Every screen and bulk action asks here, so they agree.
// Pure rules: no Vue, no Pinia, no `@/` imports, so `npm run test:commerce` runs
// them in Node. A payment Maropay tracks has its own refund rules (src/maropay/).
import { isManualKind } from '../maropay/providers.ts'
import type { ProviderKind } from '../maropay/providers.ts'

/** The fields these rules read. A commerce `Order` satisfies it. */
export interface OrderFacts {
  status: string
  /** As the order shows it (`shownFulfillment`): its fulfillment's status where it has one. */
  fulfillmentStatus: string
  paymentStatus: string
  total: string
  /** What has been given back so far, in the order's currency. Absent: nothing recorded. */
  refunded?: string
  /** Set on a sale rung up at a register. */
  pos?: unknown
}

export interface ActionState {
  allowed: boolean
  /** Why not: "Already shipped — refund it instead". */
  reason: string
}

const yes: ActionState = { allowed: true, reason: '' }
const no = (reason: string): ActionState => ({ allowed: false, reason })

const cents = (amount: string | number): number => Math.round(Number(amount) * 100) || 0
/** Whether an order has left the warehouse, by the status it shows. */
export const hasLeft = (fulfillmentStatus: string): boolean => /^(shipped|delivered|fulfilled)$/i.test(fulfillmentStatus)

/**
 * What an order's status reads as, on every page, filter and report: Refunded once all its money is
 * back. The order itself keeps where it had got to (`status`), so one refunded before it shipped can
 * still be cancelled, which puts its stock back, and a refund the bank returns leaves it as it was.
 */
export const orderStatusOf = (order: Pick<OrderFacts, 'status' | 'paymentStatus'>): string =>
  order.paymentStatus === 'Refunded' && order.status !== 'Cancelled' ? 'Refunded' : order.status

// ── Refunds ──────────────────────────────────────────────────────────────────

/** Whether an order's money arrived outside the store: a bank deposit, cheque or cash on delivery, an invoice, a draft marked as paid. Its refund is only recorded here; the merchant sends the money. */
export const refundedByHand = (order: { paidOutside?: boolean; paymentProvider?: ProviderKind }): boolean =>
  !!order.paidOutside || (!!order.paymentProvider && isManualKind(order.paymentProvider))

/** What has been given back on an order: all of it once its payment is Refunded. */
export function amountRefunded(order: Pick<OrderFacts, 'paymentStatus' | 'total' | 'refunded'>): number {
  if (order.paymentStatus === 'Refunded') return Math.abs(cents(order.total)) / 100
  return order.paymentStatus === 'Partially Refunded' ? cents(order.refunded ?? 0) / 100 : 0
}

/** What can still be given back: nothing unless money was taken. */
export function leftToRefund(order: Pick<OrderFacts, 'paymentStatus' | 'total' | 'refunded'>): number {
  if (order.paymentStatus !== 'Paid' && order.paymentStatus !== 'Partially Refunded') return 0
  return Math.max(0, cents(order.total) - cents(amountRefunded(order))) / 100
}

/** Only money that was taken, and not given back yet, can go back. */
export function refundState(order: Pick<OrderFacts, 'paymentStatus' | 'total' | 'refunded'>): ActionState {
  if (order.paymentStatus === 'Refunded') return no('Already refunded')
  if (leftToRefund(order) <= 0) return no(`Nothing to refund — payment ${order.paymentStatus.toLowerCase()}`)
  return yes
}

/** An order after a refund: what has been given back in all, and the payment status that follows. `null` for an amount that cannot be refunded. */
export function afterRefund(order: Pick<OrderFacts, 'paymentStatus' | 'total' | 'refunded'>, amount: string | number): { refunded: string; paymentStatus: 'Partially Refunded' | 'Refunded' } | null {
  const left = cents(leftToRefund(order))
  const back = cents(amount)
  if (back <= 0 || back > left) return null
  return { refunded: ((cents(amountRefunded(order)) + back) / 100).toFixed(2), paymentStatus: back === left ? 'Refunded' : 'Partially Refunded' }
}

// ── Cancelling and fulfilling ────────────────────────────────────────────────

/**
 * Cancelling stops an order before it ships; anything later is a refund. A register
 * sale left with the customer, so cancelling one voids the sale, as the register does.
 */
export function cancelState(order: OrderFacts): ActionState {
  if (order.status === 'Cancelled') return no('Already cancelled')
  if (order.status === 'Refunded') return no('Already refunded')
  if (order.pos) {
    if (order.paymentStatus === 'Refunded') return no('Already refunded')
    return order.paymentStatus === 'Partially Refunded' ? no('Partly refunded — refund the rest instead') : yes
  }
  const instead = leftToRefund(order) > 0 ? ' — refund it instead' : ''
  if (hasLeft(order.fulfillmentStatus)) return no(`Already shipped${instead}`)
  if (order.status === 'Completed') return no(`Completed${instead}`)
  return yes
}

/** Whether an order can be marked fulfilled (shipped): it is still to be sent, and has not left yet. */
export function fulfillState(order: Pick<OrderFacts, 'status' | 'fulfillmentStatus' | 'paymentStatus'>): ActionState {
  if (order.status === 'Cancelled' || order.fulfillmentStatus === 'Cancelled') return no('Cancelled')
  if (order.status === 'Refunded' || order.paymentStatus === 'Refunded') return no('Refunded')
  if (hasLeft(order.fulfillmentStatus)) return no('Already shipped')
  if (order.fulfillmentStatus === 'Return Requested') return no('Return requested')
  return yes
}

/** Whether an order is waiting to be sent, as the Not Fulfilled tab and Da Vinci count them. A sale parked at a register is not. */
export const stillToSend = (order: Pick<OrderFacts, 'status' | 'fulfillmentStatus' | 'paymentStatus' | 'pos'>): boolean => !order.pos && fulfillState(order).allowed

// ── Several orders at once ───────────────────────────────────────────────────

export interface SkippedOrder {
  /** What the row goes by: "#128821", "FF-0003". */
  name: string
  reason: string
}

/** The rows an action can be taken on, and the ones it leaves alone with the reason for each. */
export function splitByState<T>(rows: readonly T[], stateOf: (row: T) => ActionState, nameOf: (row: T) => string): { allowed: T[]; skipped: SkippedOrder[] } {
  const allowed: T[] = []
  const skipped: SkippedOrder[] = []
  for (const row of rows) {
    const state = stateOf(row)
    if (state.allowed) allowed.push(row)
    else skipped.push({ name: nameOf(row), reason: state.reason })
  }
  return { allowed, skipped }
}

/** "Left out: #128821, #128790, #128777 and 12 more (cancelled), #128700 (already shipped)." Empty when nothing was left out. */
export function skippedText(skipped: readonly SkippedOrder[], shown = 3): string {
  if (!skipped.length) return ''
  const byReason = new Map<string, string[]>()
  for (const { name, reason } of skipped) {
    // What to do instead ("— refund it instead") is for one order's own menu.
    const why = reason.split(' — ')[0]!.toLowerCase()
    byReason.set(why, [...(byReason.get(why) ?? []), name])
  }
  const groups = [...byReason].map(([why, names]) =>
    `${names.slice(0, shown).join(', ')}${names.length > shown ? ` and ${names.length - shown} more` : ''} (${why})`)
  return `Left out: ${groups.join(', ')}.`
}
