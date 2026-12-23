/**
 * A sale paid in more than one way: what is left to pay, what a payment may take, cash rounding,
 * change, and where a refund goes back. Pure, so it can be proven to add up (tests/pos/splitPayment.test.ts).
 */
import { cashRound, changeDue } from './saleModel.ts'

export const PAY_METHODS = ['card', 'tap_to_pay', 'cash', 'gift_card'] as const
export type PayMethod = typeof PAY_METHODS[number]

export interface Payment {
  type: PayMethod
  /** What it pays: for cash, what stays in the till. */
  amount: number
  /** Cash: what was handed over, when that was more. */
  tendered?: number
  /** Card surcharge taken on top of `amount`. */
  surcharge?: number
  /** Tip taken on top of `amount`, on a finished sale (tillCharges.ts). */
  tip?: number
}

const cents = (n: number) => Math.round(n * 100)
const dollars = (c: number) => c / 100
const paidCents = (payments: readonly Payment[]) => payments.reduce((sum, p) => sum + cents(p.amount), 0)

export const totalPaid = (payments: readonly Payment[]): number => dollars(paidCents(payments))

/** What is left to pay to the cent, as a card would pay it. Below zero when more was taken. */
export function leftToPay(total: number, payments: readonly Payment[]): number {
  return dollars(cents(total) - paidCents(payments))
}

/** What cash would settle the sale: what is left, rounded to 5c where the 1c coin is gone. */
export function cashLeft(total: number, payments: readonly Payment[], rounds: boolean): number {
  const left = leftToPay(total, payments)
  return rounds ? cashRound(left) : left
}

/** Paid to the cent, or, with cash in it, to the nearest 5c: only the cash part is ever rounded. */
export function isCovered(total: number, payments: readonly Payment[], rounds: boolean): boolean {
  if (!payments.length) return false
  const byCash = payments.some((p) => p.type === 'cash')
  return cents(byCash ? cashLeft(total, payments, rounds) : leftToPay(total, payments)) === 0
}

/** What cash rounding added to the sale, or took off it. */
export function roundingOf(total: number, payments: readonly Payment[]): number {
  return dollars(paidCents(payments) - cents(total))
}

export type PaymentResult =
  | { ok: true; payment: Payment }
  /** `amount`: nothing typed · `over`: more than is left, which only cash can be · `coins`: not payable in 5c steps · `card`: too little left for a coin */
  | { ok: false; reason: 'amount' | 'over' | 'coins' | 'card' }

/** One more payment of `entered`. Cash may be more than is left (the rest is change); nothing else can. */
export function takePayment(total: number, payments: readonly Payment[], type: PayMethod, entered: number, rounds: boolean): PaymentResult {
  if (!Number.isFinite(entered) || cents(entered) <= 0) return { ok: false, reason: 'amount' }
  const amount = dollars(cents(entered))
  if (type !== 'cash') {
    return cents(amount) > cents(leftToPay(total, payments)) ? { ok: false, reason: 'over' } : { ok: true, payment: { type, amount } }
  }
  const due = cashLeft(total, payments, rounds)
  if (cents(due) <= 0) return { ok: false, reason: 'card' }
  if (rounds && cents(amount) % 5) return { ok: false, reason: 'coins' }
  return { ok: true, payment: amount > due ? { type, amount: due, tendered: amount } : { type, amount } }
}

/** Cash to hand back at the end of the sale. */
export function changeOf(payments: readonly { amount: number; tendered?: number; tip?: number }[]): number {
  return dollars(payments.reduce((sum, p) => sum + (p.tendered ? cents(changeDue(p.tendered, p.amount + (p.tip ?? 0))) : 0), 0))
}

/**
 * How `amount` of a refund goes back when `already` has been given back: cards and gift cards first, up
 * to what each paid, then cash. A refund in full gives each way of paying its own money back.
 */
export function refundRoute<T extends { type: string; amount: number }>(payments: readonly T[], already: number, amount: number): { type: T['type']; amount: number }[] {
  const order = [...payments.filter((p) => p.type !== 'cash'), ...payments.filter((p) => p.type === 'cash')]
  let skip = cents(already)
  let left = cents(amount)
  const route: { type: T['type']; amount: number }[] = []
  for (const payment of order) {
    const gone = Math.min(skip, cents(payment.amount))
    skip -= gone
    const back = Math.min(left, cents(payment.amount) - gone)
    left -= back
    if (back > 0) route.push({ type: payment.type, amount: dollars(back) })
  }
  return route
}
