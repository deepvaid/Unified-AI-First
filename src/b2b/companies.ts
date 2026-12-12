// Companies: the businesses a store has given a trade account, and the buyers each
// one has. Pure rules: no Vue, no Pinia, no `@/` imports, so `npm run test:b2b` runs
// them in Node.
//
// A company is not kept on its own: it is read from the store's approved
// applications. The first approval starts the company, with the business details
// that application gave; a later applicant from the same business is approved as
// another buyer of it (approve, with `company`). So a rejected application makes no
// company and no buyer, and an approval put back in the queue takes its buyer out
// again. Nothing here can be edited: buyer roles, invitations, credit and payment
// terms are not built.

import { applicantName, businessName, isOpen, lettersAndDigits, namesOf, ownCompanyId } from './applications.ts'
import type { ApplicationDocument, ApplicationEvent, BusinessType, TradeAddress, TradeApplication } from './applications.ts'

export interface Company {
  id: string
  /** The store it trades with. */
  channelId: string
  /** What it goes by: its trading name, else its legal name. */
  name: string
  legalName: string
  tradingName: string
  taxId: string
  type: BusinessType
  industry: string
  website: string
  address: TradeAddress
  /** The customer group its buyers are in: the one its first approval gave. */
  customerGroup: string
  /** When its first buyer was approved (ISO date-time). */
  createdAt: string
  /** The application that started it. */
  applicationId: string
}

export type CompanyStatus = 'Active' | 'Inactive'

/** The company an approved application belongs to; undefined for one that is not approved. */
export function companyIdOf(app: Pick<TradeApplication, 'id' | 'status' | 'companyId'>): string | undefined {
  return app.status === 'Approved' ? app.companyId ?? ownCompanyId(app) : undefined
}

const approvedAt = (app: TradeApplication): string => app.decision?.at ?? app.submittedAt

/** A company's approved applications, the first approved first: its buyers, with any whose access was revoked. */
export function companyBuyers(company: Pick<Company, 'id'>, apps: readonly TradeApplication[]): TradeApplication[] {
  return apps.filter((app) => companyIdOf(app) === company.id).sort((a, b) => approvedAt(a).localeCompare(approvedAt(b)))
}

/** The companies the applications make, newest first. Each takes its details from its first approved buyer. */
export function companiesOf(apps: readonly TradeApplication[]): Company[] {
  const founders = new Map<string, TradeApplication>()
  for (const app of apps) {
    const id = companyIdOf(app)
    if (!id) continue
    const founder = founders.get(id)
    // The application that started the company, while it is still a buyer; else the earliest one left.
    if (!founder || ownCompanyId(app) === id || (ownCompanyId(founder) !== id && approvedAt(app) < approvedAt(founder))) founders.set(id, app)
  }
  return [...founders].map(([id, app]): Company => ({
    id,
    channelId: app.channelId,
    name: businessName(app),
    legalName: app.business.legalName,
    tradingName: app.business.tradingName,
    taxId: app.business.taxId,
    type: app.business.type,
    industry: app.business.industry,
    website: app.business.website,
    address: app.address,
    customerGroup: app.customerGroup ?? '',
    createdAt: approvedAt(app),
    applicationId: app.id,
  })).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Active while one of its buyers still has trade access. */
export function companyStatus(company: Pick<Company, 'id'>, apps: readonly TradeApplication[]): CompanyStatus {
  return companyBuyers(company, apps).some((app) => !app.revoked) ? 'Active' : 'Inactive'
}

export type CompanyMatch = 'taxId' | 'name'

/**
 * The company on the same store that an application looks to be from: the same tax
 * ID, else the same legal or trading name. A hint for the reviewer, who decides
 * whether the applicant joins it. Never the company the application is already in.
 */
export function matchCompany(app: TradeApplication, companies: readonly Company[]): { company: Company; on: CompanyMatch } | undefined {
  const candidates = companies.filter((company) => company.channelId === app.channelId && company.id !== companyIdOf(app))
  const taxId = lettersAndDigits(app.business.taxId)
  const byTaxId = taxId ? candidates.find((company) => lettersAndDigits(company.taxId) === taxId) : undefined
  if (byTaxId) return { company: byTaxId, on: 'taxId' }
  const names = namesOf(app)
  const byName = candidates.find((company) => namesOf({ business: company }).some((name) => names.includes(name)))
  return byName ? { company: byName, on: 'name' } : undefined
}

/** The open applications that look to be from a company: people waiting to join it. Newest first. */
export function companyWaiting(company: Company, apps: readonly TradeApplication[]): TradeApplication[] {
  return apps
    .filter((app) => isOpen(app) && matchCompany(app, [company]))
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
}

/** The documents a company's buyers sent with their applications, the first buyer's first. */
export function companyDocuments(company: Pick<Company, 'id'>, apps: readonly TradeApplication[]): { document: ApplicationDocument; application: TradeApplication }[] {
  return companyBuyers(company, apps).flatMap((application) => (application.documents ?? []).map((document) => ({ document, application })))
}

export interface CompanyEvent extends ApplicationEvent {
  applicationId: string
  /** The buyer whose application it happened on. */
  buyer: string
}

/** Everything that happened on a company's applications, newest first. */
export function companyHistory(company: Pick<Company, 'id'>, apps: readonly TradeApplication[]): CompanyEvent[] {
  return companyBuyers(company, apps)
    .flatMap((app) => app.timeline.map((event): CompanyEvent => ({ ...event, applicationId: app.id, buyer: applicantName(app) })))
    .sort((a, b) => b.at.localeCompare(a.at))
}
