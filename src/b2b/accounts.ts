import { applicantName, ownCompanyId } from './applications.ts'
import type { TradeAddress, TradeApplication } from './applications.ts'
import { companiesOf, companyBuyers } from './companies.ts'
import type { Company } from './companies.ts'
import { termsLabels, validInvoice } from './invoices.ts'
import { areTaxDecisions } from './tax.ts'
import type { TaxDecision } from './tax.ts'
import { isAccessRules } from './productAccess.ts'
import type { AccessRule } from './productAccess.ts'
import type { EmailedOrder } from './emailOrder.ts'
import { isOwnFields } from './ownFields.ts'
import type { OwnField } from './ownFields.ts'
import { isQuotes } from './quotes.ts'
import type { Quote } from './quotes.ts'
import { isRepeats } from './repeatOrders.ts'
import type { RepeatOrder } from './repeatOrders.ts'
import { isKeptLines } from './savedLists.ts'
import type { SavedList } from './savedLists.ts'
import type { CreditPolicy, Invoice, TradeTerms } from './invoices.ts'
import { isAccountingLink } from './accounting.ts'
import { isApprovals } from './approvals.ts'
import type { ApprovalRequest } from './approvals.ts'
import { isBuyerRules } from './buyerRules.ts'
import type { BuyerRules } from './buyerRules.ts'
import { isDepositRule } from './deposits.ts'
import type { DepositRule } from './deposits.ts'
import type { AccountingLink } from './accounting.ts'
import { isHiddenWays } from './payWays.ts'
import type { HiddenWays } from './payWays.ts'
import { isReminders } from './reminders.ts'
import type { ReminderRules } from './reminders.ts'
import { addressProblems, countryName } from '../storefront/addressRules.ts'

export interface AddedUser {
  id: string
  companyId: string
  name: string
  email: string
  addedBy: string
  source: 'storefront' | 'merchant'
  /** When they were emailed a link to sign in (ISO date-time). It works once, for INVITE_DAYS (companyImport.ts). */
  invitedAt?: string
}

export interface TradeBuyer {
  id: string
  name: string
  email: string
  companyId: string
  company: Company
  customerGroup: string
  isCompanyAdmin: boolean
  applicant: TradeApplication['applicant']
  application?: TradeApplication
  added?: AddedUser
}

export interface CompanyActivity {
  companyId: string
  by: string
  at: string
  text: string
}

export interface CompanyRecords {
  // Sub-companies and a copy of a parent if its original approval can be reopened.
  locations: Company[]
  terms: Record<string, TradeTerms>
  // Missing means founding applicant. Null is an explicit vacancy.
  admins: Record<string, string | null>
  users: AddedUser[]
  invoices: Invoice[]
  history: CompanyActivity[]
  /** By company: whether it buys without tax, and by which certificate (tax.ts). Absent for one nobody has decided about. */
  tax?: Record<string, TaxDecision>
  /** Which products only some companies see, or a company sees only (productAccess.ts). */
  access?: AccessRule[]
  /** What buyers saved to order again (savedLists.ts), asked a price for (quotes.ts) and order on a schedule (repeatOrders.ts). */
  lists?: SavedList[]
  quotes?: Quote[]
  repeats?: RepeatOrder[]
  /** The store's own fields (ownFields.ts), and what its companies have in them, by company and field. */
  fields?: OwnField[]
  own?: Record<string, Record<string, string>>
  /** Orders that came by email (emailOrder.ts), and the draft each became. */
  inbox?: InboxOrder[]
  /** What the store does over a credit limit (invoices.ts), which ways to pay a customer group is not shown (payWays.ts), its payment reminders (reminders.ts) and its books (accounting.ts). */
  credit?: CreditPolicy
  hiddenWays?: HiddenWays
  reminders?: ReminderRules
  books?: AccountingLink | null
  /** What a buyer may do by themselves, by buyer (buyerRules.ts), the orders that wait for somebody at their company (approvals.ts), who looks after each company, and when part of an order is paid up front (deposits.ts). */
  buyerRules?: BuyerRules
  approvals?: ApprovalRequest[]
  sales?: Record<string, Salesperson>
  deposit?: DepositRule
}
/** Somebody of the store's team who looks after a company. */
export interface Salesperson { id: string; name: string }
/** An order that came by email, and what became of it: a draft staff made from it, then the order; or nothing. */
export interface InboxOrder { email: EmailedOrder; draftId?: number; orderId?: number; setAside?: true }

export function emptyRecords(): CompanyRecords {
  return { locations: [], terms: {}, admins: {}, users: [], invoices: [], history: [] }
}

/**
 * The records a browser kept, with the sample orders' invoices for what those orders come to now
 * (`seeded`): the orders are made again on every start, and their price was once another.
 */
export function atSamplePrices(kept: CompanyRecords, seeded: CompanyRecords): CompanyRecords {
  return { ...kept, tax: kept.tax ?? seeded.tax, access: kept.access ?? seeded.access, lists: kept.lists ?? seeded.lists, quotes: kept.quotes ?? seeded.quotes, repeats: kept.repeats ?? seeded.repeats,
    fields: kept.fields ?? seeded.fields, own: kept.own ?? seeded.own, inbox: kept.inbox ?? seeded.inbox, reminders: kept.reminders ?? seeded.reminders,
    buyerRules: kept.buyerRules ?? seeded.buyerRules, approvals: kept.approvals ?? seeded.approvals, sales: kept.sales ?? seeded.sales,
    invoices: [...seeded.invoices.filter(s => !kept.invoices.some(i => i.orderId === s.orderId)), ...kept.invoices.map(i => ({ ...i, amount: seeded.invoices.find(s => s.orderId === i.orderId)?.amount ?? i.amount }))] }
}

export function companiesOn(channelId: string, apps: readonly TradeApplication[], records: CompanyRecords): Company[] {
  const derived = companiesOf(apps.filter(a => a.channelId === channelId))
  const saved = records.locations.filter(c => c.channelId === channelId)
  const byId = new Map(derived.map(c => [c.id, c]))
  // The country was once typed on the form: "USA" is the one the checkout delivers to.
  for (const location of saved) byId.set(location.id, { ...location, address: { ...location.address, country: countryName(location.address.country) } })
  const all = [...byId.values()]
  return all.filter(c => !c.parentId).flatMap(parent => [parent, ...all.filter(c => c.parentId === parent.id)])
}

export function subCompany(parent: Company, id: string, name: string, address: TradeAddress, taxId: string, createdAt: string): Company | undefined {
  if (parent.parentId || id === parent.id || Object.keys(subCompanyProblems(name, address)).length) return
  return {
    id, parentId: parent.id, channelId: parent.channelId, name: name.trim(), legalName: name.trim(), tradingName: '',
    type: 'company', industry: parent.industry, website: '', taxId: taxId.trim(),
    address: {
      line1: address.line1.trim(), city: address.city.trim(), region: address.region.trim(), postalCode: address.postalCode.trim(), country: countryName(address.country),
    },
    customerGroup: parent.customerGroup, createdAt,
  }
}

/** What a sub-company still needs, by field: a name, and an address the checkout would take. Empty when it can be saved. */
export function subCompanyProblems(name: string, address: TradeAddress): Partial<Record<'name' | keyof TradeAddress, string>> {
  return {
    ...(name.trim() ? {} : { name: 'Enter a name.' }),
    ...addressProblems(address),
    ...(address.country.trim() ? {} : { country: 'Choose a country.' }),
  }
}

export const emailKey = (email: string): string => email.trim().toLowerCase()
export const validEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())

/** The business a company is, or is a location of. */
export const businessOf = (company: Pick<Company, 'id' | 'parentId'>): string => company.parentId ?? company.id

/** What stops somebody from becoming a buyer of a company. */
export function userProblem(buyers: readonly TradeBuyer[], company: Pick<Company, 'id' | 'parentId'>, name: string, email: string): string | undefined {
  if (!name.trim()) return 'Enter a name.'
  if (!validEmail(email)) return 'Enter an email address like name@example.com.'
  // One login can buy for several businesses, and has one place in each: the business itself, or one of its locations.
  const existing = buyers.find(user => businessOf(user.company) === businessOf(company) && emailKey(user.email) === emailKey(email))
  if (existing) return 'This email already buys for ' + existing.company.name + '.'
}

/** Everybody who buys for a company, once for each business they buy for: one person, one login, a role in each. */
export function buyersOn(companies: readonly Company[], apps: readonly TradeApplication[], records: CompanyRecords): TradeBuyer[] {
  const buyers: TradeBuyer[] = []
  const places = new Set<string>()
  for (const company of companies) {
    const root = company.parentId ?? company.id
    const adminId = records.admins[root]
    const add = (id: string, applicant: TradeBuyer['applicant'], application?: TradeApplication, added?: AddedUser) => {
      const email = emailKey(applicant.email)
      const place = `${businessOf(company)} ${email}`
      if (places.has(place)) return
      places.add(place)
      const founder = application && !company.parentId && ownCompanyId(application) === root
      buyers.push({
        id, companyId: company.id, company, applicant, application, added, name: applicantName({ applicant }), email,
        customerGroup: company.customerGroup, isCompanyAdmin: adminId === undefined ? !!founder : adminId === id,
      })
    }
    for (const app of companyBuyers(company, apps)) {
      if (!app.revoked && app.channelId === company.channelId) add(app.id, app.applicant, app)
    }
    for (const user of records.users.filter(u => u.companyId === company.id)) {
      const [firstName = '', ...rest] = user.name.trim().split(/\s+/)
      add(user.id, { email: user.email, firstName, lastName: rest.join(' '), phone: '' }, undefined, user)
    }
  }
  return buyers
}

export function manages(buyer: TradeBuyer | undefined, company: Company): boolean {
  return !!buyer?.isCompanyAdmin && buyer.company.channelId === company.channelId
    && (buyer.company.parentId ?? buyer.companyId) === (company.parentId ?? company.id)
}

export function companyOrders<T extends { channelId?: string | null; companyId?: string; date: string; id: number }>(
  orders: readonly T[], buyer: TradeBuyer | undefined, companies: readonly Company[],
): T[] {
  if (!buyer?.isCompanyAdmin) return []
  const ids = new Set(companies.filter(company => manages(buyer, company)).map(company => company.id))
  return orders.filter(order => order.channelId === buyer.company.channelId && order.companyId && ids.has(order.companyId))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function strings(...values: unknown[]): boolean {
  return values.every(value => typeof value === 'string')
}

export function isCompanyRecords(value: unknown): value is CompanyRecords {
  if (!record(value) || !record(value.terms) || !record(value.admins)) return false
  const r = value as unknown as CompanyRecords
  return Array.isArray(r.locations) && r.locations.every(c => c && c.address
      && strings(c.id, c.name, c.channelId, c.customerGroup, c.taxId, c.legalName, c.tradingName, c.industry, c.website, c.createdAt,
        c.address.line1, c.address.city, c.address.country, c.address.region, c.address.postalCode)
      && (c.parentId === undefined || (typeof c.parentId === 'string' && c.parentId !== c.id)))
    && Object.values(r.terms).every(t => t && Object.prototype.hasOwnProperty.call(termsLabels, t.paymentTerms)
      && (t.creditLimit === null || (Number.isSafeInteger(t.creditLimit) && t.creditLimit >= 0)))
    && Object.values(r.admins).every(id => id === null || typeof id === 'string')
    && Array.isArray(r.users) && r.users.every(u => u && strings(u.id, u.companyId, u.name, u.email, u.addedBy)
      && validEmail(u.email) && ['merchant', 'storefront'].includes(u.source))
    && Array.isArray(r.invoices) && r.invoices.every(validInvoice)
    && Array.isArray(r.history) && r.history.every(e => e && strings(e.companyId, e.at, e.by, e.text))
    && (r.tax === undefined || areTaxDecisions(r.tax))
    && (r.access === undefined || isAccessRules(r.access))
    && (r.lists === undefined || (Array.isArray(r.lists) && r.lists.every(l => l && strings(l.id, l.companyId, l.name, l.by) && isKeptLines(l.lines))))
    && (r.quotes === undefined || isQuotes(r.quotes))
    && (r.repeats === undefined || isRepeats(r.repeats))
    && (r.fields === undefined || isOwnFields(r.fields))
    && (r.own === undefined || (record(r.own) && Object.values(r.own).every(values => record(values) && strings(...Object.values(values)))))
    && (r.credit === undefined || (record(r.credit) && ['stop', 'hold'].includes(r.credit.overLimit) && typeof r.credit.stopLate === 'boolean'))
    && (r.hiddenWays === undefined || isHiddenWays(r.hiddenWays))
    && (r.reminders === undefined || isReminders(r.reminders))
    && (!r.books || isAccountingLink(r.books))
    && (r.buyerRules === undefined || isBuyerRules(r.buyerRules))
    && (r.approvals === undefined || isApprovals(r.approvals))
    && (r.sales === undefined || (record(r.sales) && Object.values(r.sales).every(one => one && strings(one.id, one.name))))
    && (r.deposit === undefined || isDepositRule(r.deposit))
    && (r.inbox === undefined || (Array.isArray(r.inbox) && r.inbox.every(one => one && record(one.email) && strings(one.email.id, one.email.body))))
}
