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
export const paymentMethods = ['Bank transfer', 'Cheque', 'Card', 'Cash', 'Other'] as const
export interface Receipt {
  date: string
  method: typeof paymentMethods[number]
}
/** Money that came in for an invoice: all of it, or a part. */
export interface InvoicePayment extends Receipt {
  /** One payment can settle several invoices: they share its number, "PAY-1004". */
  number: string
  amount: Money
  /** Who recorded it, or paid it in the store. */
  by: string
  reference?: string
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
  /** Set once all of it is paid: by the payment that did it. */
  receipt?: Receipt
  /** What came in, oldest first. Absent on one paid in one go before payments were kept. */
  payments?: InvoicePayment[]
  /** The day its order was cancelled before it was paid: nothing is owed on it. */
  voidedOn?: string
}

/** `refunded`: its order was paid and the whole amount given back. */
export function invoiceStatus(invoice: Invoice, today: string, refunded = false): 'Paid' | 'Refunded' | 'Voided' | 'Overdue' | 'Partly paid' | 'Open' {
  if (invoice.receipt) return refunded ? 'Refunded' : 'Paid'
  if (invoice.voidedOn) return 'Voided'
  return invoice.due < today ? 'Overdue' : invoice.payments?.length ? 'Partly paid' : 'Open'
}

/** What came in for it so far. */
export const paidOn = (invoice: Pick<Invoice, 'amount' | 'receipt' | 'payments'>): Money =>
  (invoice.receipt ? invoice.amount : sum((invoice.payments ?? []).map(({ amount }) => amount), invoice.amount.currency))
/** What is still owed on it. */
export const owedOn = (invoice: Pick<Invoice, 'amount' | 'receipt' | 'voidedOn' | 'payments'>): Money =>
  (isUnpaid(invoice) ? subtract(invoice.amount, paidOn(invoice)) : zero(invoice.amount.currency))
/** What an invoice comes to for whoever asks now: what is left while it is unpaid, else all of it. */
export const amountNow = (invoice: Pick<Invoice, 'amount' | 'receipt' | 'voidedOn' | 'payments'>): Money => (isUnpaid(invoice) ? owedOn(invoice) : invoice.amount)
/** Why this much cannot be paid on it; '' when it can. Nobody pays more than is owed. */
export function paymentProblem(invoice: Invoice, amount: Money | null): string {
  if (!amount || amount.amount <= 0) return 'Enter an amount.'
  return compare(amount, owedOn(invoice)) > 0 ? 'That is more than is owed.' : ''
}
/** The invoice with one more payment on it; paid once nothing is left. */
export function withPayment(invoice: Invoice, payment: InvoicePayment): Invoice {
  const paid = { ...invoice, payments: [...(invoice.payments ?? []), payment] }
  return owedOn(paid).amount > 0 ? paid : { ...paid, receipt: { date: payment.date, method: payment.method } }
}
export const nextPaymentNumber = (invoices: readonly Pick<Invoice, 'payments'>[]): string =>
  `PAY-${invoices.flatMap(({ payments }) => payments ?? []).reduce((most, { number }) => Math.max(most, Number(number.slice(4)) || 0), 1000) + 1}`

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

/** What a store does when an order goes over a company's credit, or the company is late with an invoice. */
export interface CreditPolicy {
  /** 'stop': it has to be paid another way. 'hold': it is placed and waits for the store's team. */
  overLimit: 'stop' | 'hold'
  /** Nothing goes on account while an invoice is overdue. */
  stopLate: boolean
}
export const defaultCreditPolicy: CreditPolicy = { overLimit: 'stop', stopLate: false }

export function companyCredit(terms: TradeTerms, invoices: readonly Invoice[], currency: string, policy: CreditPolicy = defaultCreditPolicy, today = '') {
  const limit = fromDecimal(terms.creditLimit ?? 0, currency)
  const unpaid = invoices.filter(i => isUnpaid(i) && i.amount.currency === currency)
  const balance = sum(unpaid.map(owedOn), currency)
  const late = sum(unpaid.filter(i => i.due < today).map(owedOn), currency)
  const available = compare(limit, balance) > 0 ? subtract(limit, balance) : zero(currency)
  return { ...terms, limit, balance, available, late, policy }
}

export type CompanyCredit = ReturnType<typeof companyCredit>
/** Late with an invoice, on a store that then puts nothing more on account. */
export const stoppedByLate = ({ late, policy }: CompanyCredit): boolean => policy.stopLate && late.amount > 0
/** How much an order goes over what is left; null when it fits. */
export const overBy = (credit: CompanyCredit, amount: Money): Money | null => (amount.currency === credit.available.currency && compare(amount, credit.available) > 0 ? subtract(amount, credit.available) : null)
/** Whether it may be placed on account: it fits, or it goes over and the store looks at those itself. */
export function canCharge(credit: CompanyCredit, amount: Money): boolean {
  return credit.paymentTerms !== 'none' && amount.amount > 0 && amount.currency === credit.available.currency
    && !stoppedByLate(credit) && (!overBy(credit, amount) || credit.policy.overLimit === 'hold')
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
    && (i.payments === undefined || (Array.isArray(i.payments) && i.payments.every(p => !!p && typeof p.number === 'string' && validReceipt(i, p, '9999-12-31') && Number.isSafeInteger(p.amount?.amount) && p.amount.amount > 0 && p.amount.currency === i.amount.currency)))
    && (i.voidedOn === undefined || (isDay(i.voidedOn) && !i.receipt))
}
