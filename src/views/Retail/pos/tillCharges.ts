/**
 * What the till adds to a sale at payment: a card surcharge and a tip. Pure (tests/pos/tillCharges.test.ts).
 * The surcharge is part of the sale. A tip is paid on top of it and is not a sale: it is kept apart in
 * the sale's totals and in what each way of paying took.
 */
import type { SaleTotals } from './saleModel.ts'
import type { Payment } from './splitPayment.ts'

const cents = (n: number) => Math.round(n * 100)
const dollars = (c: number) => c / 100

/** Paid by card, at the terminal or on the phone. */
export const isCardPayment = (type: string): boolean => type === 'card' || type === 'tap_to_pay'

export function surchargeOn(type: string, amount: number, percent: number): number {
  return isCardPayment(type) ? dollars(Math.round(cents(amount) * percent / 100)) : 0
}

/** A tip goes in steps of 5c, so it can be paid in cash too. */
export function tipOf(total: number, percent: number): number {
  return dollars(Math.round(cents(total) * percent / 100 / 5) * 5)
}

/** The sale's taxes with the surcharge in: where prices include the tax, the surcharge does too. */
export function withSurcharge(totals: SaleTotals, surcharge: number): SaleTotals {
  if (!surcharge || totals.taxMode === 'exclusive') return totals
  return { ...totals, taxes: totals.taxes.map((t) => ({ ...t, amount: dollars(cents(t.amount) + Math.round(cents(surcharge) * t.rate / (1 + t.rate))) })) }
}

/** What a payment took from the shopper, its surcharge in. */
export const taken = (p: Payment): number => dollars(cents(p.amount) + cents(p.surcharge ?? 0))

/**
 * The payments as the sale keeps them: each with its surcharge in `amount` and its part of the tip beside
 * it. The tip comes off the largest payment (the next one too, should it be smaller than the tip).
 */
export function tendersOf(payments: readonly Payment[], tip: number): Payment[] {
  const tenders = payments.map(({ type, tendered, ...p }): Payment => ({ type, amount: taken({ type, ...p }), ...(tendered === undefined ? {} : { tendered }) }))
  let left = cents(tip)
  for (const tender of [...tenders].sort((a, b) => b.amount - a.amount)) {
    const part = Math.min(left, cents(tender.amount))
    if (part <= 0) break
    tender.amount = dollars(cents(tender.amount) - part)
    tender.tip = dollars(part)
    left -= part
  }
  return tenders
}
