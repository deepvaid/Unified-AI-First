import { compare, fromDecimal, subtract, sum, zero } from '../maropay/money.ts'
import type { Money } from '../maropay/money.ts'

export const termsLabels = { none: 'Pay at checkout', net15: 'Net 15', net30: 'Net 30', net60: 'Net 60' }
export type PaymentTerms = keyof typeof termsLabels
export type NetTerms = Exclude<PaymentTerms, 'none'>
export interface TradeTerms {
  creditLimit: number | null
  paymentTerms: PaymentTerms
}
export const defaultTerms: TradeTerms = { creditLimit: null, paymentTerms: 'none' }
export const paymentMethods = ['Bank transfer', 'Cheque', 'Card'] as const
export interface Receipt {
  date: string
  method: typeof paymentMethods[number]
}
export interface Invoice {
  channelId: string
  companyId: string
  orderId: number
  orderNumber?: string
  number: string
  amount: Money
  issued: string
  due: string
  terms: NetTerms
  receipt?: Receipt
  /** The day its order was cancelled before it was paid: nothing is owed on it. */
  voidedOn?: string
}

/** `refunded`: its order was paid and the whole amount given back. */
export function invoiceStatus(invoice: Invoice, today: string, refunded = false): 'Paid' | 'Refunded' | 'Voided' | 'Overdue' | 'Open' {
  if (invoice.receipt) return refunded ? 'Refunded' : 'Paid'
  if (invoice.voidedOn) return 'Voided'
  return invoice.due < today ? 'Overdue' : 'Open'
}

/** An invoice's day as people read it: "Dec 18, 2026" for 2026-12-18. */
export function invoiceDate(date: string): string {
  return new Date(date.slice(0, 10) + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/** Where an invoice stands, in a few words: "Open · Due Jan 21, 2027", or "Voided" or "Refunded", when nothing is due. */
export function invoiceStanding(invoice: Invoice, today: string, refunded = false): string {
  const status = invoiceStatus(invoice, today, refunded)
  return status === 'Voided' || status === 'Refunded' ? status : `${status} · Due ${invoiceDate(invoice.due)}`
}

/** How an order on account is paid, to its buyer: "On account, Net 30". */
export function onAccount(invoice: Pick<Invoice, 'terms'>): string {
  return 'On account, ' + termsLabels[invoice.terms]
}

/** Whether an invoice still waits for its money. */
export function isUnpaid(invoice: Pick<Invoice, 'receipt' | 'voidedOn'>): boolean {
  return !invoice.receipt && !invoice.voidedOn
}

/** "YYYY-MM-DD" plus `days`, counted in UTC from the day's own numbers, so no time zone moves it. */
export function shiftDay(date: string, days: number): string {
  const day = new Date(date.slice(0, 10) + 'T00:00:00Z')
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

export function issueInvoice(invoices: readonly Invoice[], order: Omit<Invoice, 'number' | 'due' | 'receipt'>): Invoice {
  const store = invoices.filter(i => i.channelId === order.channelId)
  const existing = store.find(i => i.orderId === order.orderId)
  if (existing) return existing
  const last = store.reduce((n, i) => Math.max(n, Number(i.number.slice(4))), 1000)
  return { ...order, number: 'INV-' + (last + 1), due: shiftDay(order.issued, Number(order.terms.slice(3))) }
}

export function companyCredit(terms: TradeTerms, invoices: readonly Invoice[], currency: string) {
  const limit = fromDecimal(terms.creditLimit ?? 0, currency)
  const unpaid = invoices.filter(i => isUnpaid(i) && i.amount.currency === currency)
  const balance = sum(unpaid.map(i => i.amount), currency)
  const available = compare(limit, balance) > 0 ? subtract(limit, balance) : zero(currency)
  return { ...terms, limit, balance, available }
}

export function canCharge(credit: ReturnType<typeof companyCredit>, amount: Money): boolean {
  return credit.paymentTerms !== 'none' && amount.amount > 0 && amount.currency === credit.available.currency
    && compare(amount, credit.available) <= 0
}

export function validReceipt(invoice: Invoice, receipt: Receipt, today: string): boolean {
  return paymentMethods.includes(receipt.method) && isDay(receipt.date) && receipt.date >= invoice.issued && receipt.date <= today
}

function isDay(value: string): boolean {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value)) && shiftDay(value, 0) === value
}

export function validInvoice(i: Invoice): boolean {
  return !!i && typeof i.channelId === 'string' && typeof i.companyId === 'string' && Number.isSafeInteger(i.orderId)
    && /^INV-\d+$/.test(i.number) && Number.isSafeInteger(i.amount?.amount) && i.amount.amount > 0
    && /^[A-Z]{3}$/.test(i.amount.currency) && isDay(i.issued) && isDay(i.due)
    && ['net15', 'net30', 'net60'].includes(i.terms) && i.due === shiftDay(i.issued, Number(i.terms.slice(3)))
    && (i.receipt === undefined || (!!i.receipt && validReceipt(i, i.receipt, '9999-12-31')))
    && (i.voidedOn === undefined || (isDay(i.voidedOn) && !i.receipt))
}
