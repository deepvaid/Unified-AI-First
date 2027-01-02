// A store's books in Xero, MYOB or QuickBooks: invoices go there, payments recorded there come back. Simulated here: the
// rules say what would be sent and what is in the way. Pure: no Vue, no Pinia, no `@/` imports (`npm run test:b2b`).

import type { Invoice } from './invoices.ts'
import type { AccountingProvider } from '../profit/inputs.ts'

/** What each calls the places money is put, as somebody who keeps those books knows them. */
export const LEDGERS: Record<AccountingProvider, { organisation: string; sales: string[]; money: string[]; tax: string[] }> = {
  xero: { organisation: 'Organisation', sales: ['200 Sales', '210 Trade sales', '260 Other revenue'], money: ['090 Business bank account', '091 Savings'], tax: ['Tax on sales', 'Tax exempt', 'No tax'] },
  quickbooks: { organisation: 'Company', sales: ['Sales of product income', 'Wholesale income', 'Services'], money: ['Undeposited funds', 'Checking'], tax: ['Automatic sales tax', 'Exempt', 'Out of scope'] },
  myob: { organisation: 'Company file', sales: ['4-1000 Sales', '4-1100 Trade sales'], money: ['1-1110 Business bank account', '1-1180 Undeposited funds'], tax: ['GST', 'FRE, GST free', 'N-T, not reportable'] },
}
export interface AccountingLink {
  provider: AccountingProvider
  organisation: string
  connectedAt: string
  by: string
  sales: string
  money: string
  tax: string
  /** Only invoices from this day on: the older ones may be there already. */
  from: string
  /** By company: its name among their contacts. A company without one is not sent. */
  contacts: Record<string, string>
  /** By invoice number: when it was sent. */
  sent: Record<string, string>
  lastRun?: string
}
export type BooksState = 'Sent' | 'To send' | 'Needs a contact' | 'Not included'
export function booksState(invoice: Pick<Invoice, 'number' | 'companyId' | 'issued' | 'voidedOn'>, link: AccountingLink): BooksState {
  if (link.sent[invoice.number]) return 'Sent'
  if (invoice.issued < link.from || invoice.voidedOn) return 'Not included'
  return link.contacts[invoice.companyId] ? 'To send' : 'Needs a contact'
}
/** Everything that can go is sent. */
export function runBooks(invoices: readonly Invoice[], link: AccountingLink, at: string): AccountingLink {
  return { ...link, lastRun: at, sent: { ...link.sent, ...Object.fromEntries(invoices.filter((invoice) => booksState(invoice, link) === 'To send').map(({ number }) => [number, at])) } }
}
const plain = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(inc|llc|ltd|pty|co)$/g, '')
/** The contacts already in the books, as the demo has them: most companies under their legal name, one not there. */
export const sampleContacts = (companies: readonly { legalName: string; name: string; parentId?: string }[]): string[] =>
  [...new Set([...companies.filter(({ parentId }) => !parentId).slice(0, 1).map(({ legalName, name }) => legalName || name), ...companies.filter(({ parentId }) => parentId).slice(0, 1).map(({ name }) => name), 'Walk-in customer', 'Columbus Fleet Services'])]
/** Companies matched to contacts by name. */
export const matched = (companies: readonly { id: string; name: string; legalName: string }[], contacts: readonly string[]): Record<string, string> =>
  Object.fromEntries(companies.flatMap(({ id, name, legalName }) => { const there = contacts.find((contact) => [name, legalName].some((one) => plain(one) === plain(contact))); return there ? [[id, there]] : [] }))
export const isAccountingLink = (value: unknown): value is AccountingLink => {
  const l = value as Partial<AccountingLink> | null
  return !!l && typeof l.provider === 'string' && l.provider in LEDGERS && [l.organisation, l.connectedAt, l.by, l.sales, l.money, l.tax, l.from].every((text) => typeof text === 'string') && !!l.contacts && !!l.sent
}
