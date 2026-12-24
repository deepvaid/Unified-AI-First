// What it costs to take a sale: the payment gateway's fee, or the marketplace's own selling fee.
// Pure, and imports nothing, so node:test can load it (tests/profit/).

/** How a sale was paid, as far as its fee goes. */
export type PaymentKind = GatewayKind | 'none' | 'marketplace'
/** The ways of paying a gateway charges for, each at its own rate. */
export type GatewayKind = 'card' | 'paypal' | 'klarna' | 'afterpay' | 'affirm' | 'zip'

export interface PaymentRate {
  /** The share of the amount charged. */
  percent: number
  /** Dollars per payment. */
  fixed: number
  label: string
}

/**
 * The gateway's rates. They are Maropay's own rates for each method (`METHOD_CATALOG` in
 * src/maropay/model.ts), and Zip's from its own connection (src/maropay/providers.ts);
 * tests/profit/rates.test.ts keeps them in step.
 */
export const PAYMENT_RATES: Record<GatewayKind, PaymentRate> = {
  card: { percent: 0.029, fixed: 0.3, label: '2.9% + 30¢' },
  paypal: { percent: 0.0349, fixed: 0.49, label: '3.49% + 49¢' },
  klarna: { percent: 0.0599, fixed: 0.3, label: '5.99% + 30¢' },
  afterpay: { percent: 0.06, fixed: 0.3, label: '6% + 30¢' },
  affirm: { percent: 0.0599, fixed: 0, label: '5.99%' },
  zip: { percent: 0.03, fixed: 0.3, label: '3% + 30¢' },
}

/** What each marketplace keeps of a sale made there: its selling fee, payment included. */
export const MARKETPLACE_FEES: Readonly<Record<string, number>> = {
  Amazon: 0.15,
  eBay: 0.13,
  'Instagram Shop': 0.05,
}

/** A marketplace not listed above. */
export const MARKETPLACE_FEE_OTHER = 0.12

/** "Visa •••• 4242", "Apple Pay", "Tap to Pay" and a split are card payments; cash and gift cards cost nothing to take. */
export function paymentKindOf(method: string): GatewayKind | 'none' {
  if (/paypal/i.test(method)) return 'paypal'
  if (/klarna/i.test(method)) return 'klarna'
  if (/afterpay|clearpay/i.test(method)) return 'afterpay'
  if (/affirm/i.test(method)) return 'affirm'
  if (/\bzip\b/i.test(method)) return 'zip'
  if (/cash|gift/i.test(method)) return 'none'
  return 'card'
}

/** The fee for taking `amount` dollars. A refund's fee is not given back, so the amount's size is what counts. */
export function paymentFee(kind: PaymentKind, amount: number): number {
  if (kind === 'none' || kind === 'marketplace' || amount === 0) return 0
  const rate = PAYMENT_RATES[kind]
  return Math.abs(amount) * rate.percent + rate.fixed
}

export function marketplaceRate(channel: string): number {
  return MARKETPLACE_FEES[channel] ?? MARKETPLACE_FEE_OTHER
}
