// Quotes: a buyer asks for a price on a list of products, the store answers, and the answer becomes an order. Pure
// rules: no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).

import { money, parseDecimal, subtract, sum, zero } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'

export interface QuoteLine {
  productId: number
  variantId?: number
  /** As it was when they asked. */
  name: string
  option?: string
  sku: string
  qty: number
  /** What one costs them without the quote. */
  price: string
  /** What the store offers for one. */
  offer?: string
}
export type QuoteStatus = 'Requested' | 'Sent' | 'Ordered' | 'Declined'
export interface Quote {
  id: string
  /** "Q-1003". */
  number: string
  channelId: string
  companyId: string
  buyer: { name: string; email: string }
  status: QuoteStatus
  lines: QuoteLine[]
  /** What they wrote with it. */
  note: string
  /** What the store wrote back. */
  reply?: string
  /** The last day the offer stands, "YYYY-MM-DD". */
  validUntil?: string
  /** ISO date-times, and who. */
  askedAt: string
  sentAt?: string
  sentBy?: string
  closedAt?: string
  /** Who said no, and why, when it was declined. */
  closedBy?: 'store' | 'buyer'
  reason?: string
  orderId?: number
  /** The store's own fields (ownFields.ts), by field. */
  own?: Record<string, string>
  /** The part that is paid when it is ordered, in percent (deposits.ts); 0 for none, absent for the store's own rule. */
  deposit?: number
}

/** Where a quote stands: a sent one whose last day is over has expired. */
export const quoteStanding = (quote: Pick<Quote, 'status' | 'validUntil'>, today: string): QuoteStatus | 'Expired' =>
  (quote.status === 'Sent' && !!quote.validUntil && quote.validUntil < today ? 'Expired' : quote.status)
export const nextQuoteNumber = (quotes: readonly Pick<Quote, 'number'>[]): string => `Q-${quotes.reduce((most, { number }) => Math.max(most, Number(number.slice(2)) || 0), 1000) + 1}`

const cost = (price: string, qty: number, currency: string): Money => { const one = parseDecimal(price, currency) ?? zero(currency); return money(one.amount * qty, currency) }
/** What it comes to at the prices offered, and how much less that is than theirs. */
export function quoteSums(lines: readonly Pick<QuoteLine, 'qty' | 'price' | 'offer'>[], currency: string): { usual: Money; total: Money; saved: Money } {
  const usual = sum(lines.map(({ price, qty }) => cost(price, qty, currency)), currency)
  const total = sum(lines.map(({ price, offer, qty }) => cost(offer ?? price, qty, currency)), currency)
  return { usual, total, saved: subtract(usual, total) }
}

export function offerProblems(lines: readonly Pick<QuoteLine, 'offer' | 'qty'>[], validUntil: string, today: string, currency: string): { lines: string[]; validUntil?: string } {
  return {
    lines: lines.map(({ offer, qty }) => (!Number.isInteger(qty) || qty < 1 ? 'Enter a whole number.' : offer !== undefined && !(parseDecimal(offer, currency)?.amount ?? 0) ? 'Enter a price, like 41.00.' : '')),
    ...(!validUntil ? { validUntil: 'Choose the last day it stands.' } : validUntil < today ? { validUntil: 'Choose today or later.' } : {}),
  }
}

/** Quotes as the store works through them: what waits for it first, the oldest of those on top. */
export const quotesInOrder = (quotes: readonly Quote[]): Quote[] => [...quotes].sort((a, b) => Number(b.status === 'Requested') - Number(a.status === 'Requested')
  || (a.status === 'Requested' ? a.askedAt.localeCompare(b.askedAt) : (b.sentAt ?? b.askedAt).localeCompare(a.sentAt ?? a.askedAt)))
export const isQuotes = (value: unknown): value is Quote[] => Array.isArray(value) && value.every((one: Partial<Quote> | null) => !!one && typeof one.id === 'string' && typeof one.number === 'string' && typeof one.companyId === 'string'
  && ['Requested', 'Sent', 'Ordered', 'Declined'].includes(one.status ?? '') && typeof one.buyer?.email === 'string' && Array.isArray(one.lines) && one.lines.every((line) => typeof line.sku === 'string' && Number.isInteger(line.qty)))
