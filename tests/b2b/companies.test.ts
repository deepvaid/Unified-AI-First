import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  applicationErrors, applicationNumber, approve, documentProblem, fileSizeLabel, isApplicationList, nextApplicationNumber, ownCompanyId,
  reject, reopen, reply, requestInfo, revoke, submit,
} from '../../src/b2b/applications.ts'
import type { ApplicationDocument, ApplicationInput, TradeApplication } from '../../src/b2b/applications.ts'
import {
  companiesOf, companyBuyers, companyDocuments, companyHistory, companyIdOf, companyStatus, companyWaiting, matchCompany,
} from '../../src/b2b/companies.ts'
import { DEFAULT_TRADE_SETTINGS, copySettings, documentsAsked, isTradeSettings, savedSettings } from '../../src/b2b/settings.ts'
import type { TradeSettings } from '../../src/b2b/settings.ts'

// Documents sent with an application, the number an applicant quotes, and the
// companies approvals make.

const STORE = 'vitaheal-demo'
const MERCHANT = 'Maja Lindqvist'
const DAY1 = '2026-12-01T10:00:00.000Z'
const DAY2 = '2026-12-02T09:30:00.000Z'
const DAY3 = '2026-12-03T14:15:00.000Z'
const DAY4 = '2026-12-04T08:00:00.000Z'

const SETTINGS: TradeSettings = {
  ...copySettings(DEFAULT_TRADE_SETTINGS), enabled: true, terms: { text: 'Trade terms.', version: '2026-12' },
  documents: { 'resale-certificate': 'required', 'business-licence': 'optional' },
}

const certificate = (name = 'resale.pdf', changes: Partial<ApplicationDocument> = {}): ApplicationDocument =>
  ({ id: `doc-${name}`, kind: 'resale-certificate', name, size: 300_000, type: 'application/pdf', addedAt: DAY1, ...changes })

/** A clinic's form; `who` is the person applying for it. */
function form(who: { email: string; firstName: string; lastName: string }, changes: Partial<ApplicationInput> = {}): ApplicationInput {
  return {
    applicant: { ...who, phone: '+1 303 555 0164' },
    business: { legalName: 'Front Range Sports Medicine PLLC', tradingName: 'Front Range Sports Medicine', type: 'company', industry: 'Clinic', website: '', taxId: '84-5550164' },
    address: { line1: '1550 Wewatta Street', city: 'Denver', region: 'CO', postalCode: '80202', country: 'United States' },
    documents: [certificate()],
    termsAccepted: true,
    marketingConsent: false,
    ...changes,
  }
}
const HANNAH = { email: 'hannah.whitfield@example.com', firstName: 'Hannah', lastName: 'Whitfield' }
const OWEN = { email: 'owen.castillo@example.com', firstName: 'Owen', lastName: 'Castillo' }
const MARCUS = { email: 'marcus.reed@example.com', firstName: 'Marcus', lastName: 'Reed' }
const gymBusiness = { legalName: 'Riverbend Strength LLC', tradingName: '', type: 'company' as const, industry: 'Gym', website: '', taxId: '74-5550142' }

const applied = (id: string, input: ApplicationInput, now = DAY1, channelId = STORE): TradeApplication =>
  submit(input, { id, channelId, termsVersion: '2026-12', now })

// ── Documents ────────────────────────────────────────────────────────────────

test('a store asks for the documents it chose, in one order, and a required one must be attached', () => {
  assert.deepEqual(documentsAsked(DEFAULT_TRADE_SETTINGS), [])
  assert.deepEqual(documentsAsked(SETTINGS).map((asked) => [asked.kind, asked.required]), [['resale-certificate', true], ['business-licence', false]])
  assert.deepEqual(applicationErrors(form(HANNAH), SETTINGS), {})
  assert.deepEqual(applicationErrors(form(HANNAH, { documents: [] }), SETTINGS), { 'resale-certificate': 'Attach your resale or tax-exemption certificate.' })
  // A store that asks for none, or settings from before documents, check none.
  assert.deepEqual(applicationErrors(form(HANNAH, { documents: [] }), DEFAULT_TRADE_SETTINGS), {})
  assert.deepEqual(applicationErrors(form(HANNAH, { documents: [] }), { requiredFields: [] }), {})
})

test('a document is a PDF, JPG or PNG of 10 MB or less', () => {
  assert.equal(documentProblem({ size: 300_000, type: 'application/pdf' }), null)
  assert.equal(documentProblem({ size: 300_000, type: 'image/png' }), null)
  assert.equal(documentProblem({ size: 300_000, type: 'application/zip' }), 'Choose a PDF, JPG or PNG file.')
  assert.equal(documentProblem({ size: 11 * 1024 * 1024, type: 'application/pdf' }), 'Choose a file of 10.0 MB or less.')
  assert.equal(documentProblem({ size: 0, type: 'application/pdf' }), 'This file is empty. Choose another.')
  assert.deepEqual(applicationErrors(form(HANNAH, { documents: [certificate('notes.zip', { type: 'application/zip' })] }), SETTINGS),
    { 'resale-certificate': 'Choose a PDF, JPG or PNG file.' })
  assert.deepEqual([fileSizeLabel(300), fileSizeLabel(412_300), fileSizeLabel(1_258_291)], ['1 KB', '403 KB', '1.2 MB'])
})

test('an application keeps one document of each kind, and what it keeps reads back from the browser', () => {
  const app = applied('ta-1', form(HANNAH, { documents: [certificate('old.pdf'), certificate('new.pdf')] }))
  assert.deepEqual(app.documents?.map((document) => document.name), ['new.pdf'])
  assert.ok(isApplicationList(JSON.parse(JSON.stringify([app]))))
  assert.equal(isApplicationList([{ ...app, documents: [{ id: 'x', name: 'x.pdf', size: 1, kind: 'passport' }] }]), false)
  assert.equal('documents' in applied('ta-2', form(HANNAH, { documents: [] })), false)
})

test('the applicant can answer a question with a new document, which takes the place of the one sent before', () => {
  const asked = requestInfo(applied('ta-1', form(HANNAH)), 'This certificate has expired. Please send the current one.', MERCHANT, DAY2)
  const replaced = reply(asked, '', DAY3, [certificate('resale-2027.pdf', { addedAt: DAY3 })])
  assert.equal(replaced.status, 'Pending')
  assert.deepEqual(replaced.documents?.map((document) => document.name), ['resale-2027.pdf'])
  assert.equal(replaced.infoRequests[0]?.reply, 'Sent a new resale or tax-exemption certificate: resale-2027.pdf')
  assert.equal(replaced.timeline[0]?.text, 'Sent a new resale or tax-exemption certificate: resale-2027.pdf')
  // With words as well, both are in the timeline; the answer is the words.
  const both = reply(asked, 'Here it is.', DAY3, [certificate('resale-2027.pdf')])
  assert.equal(both.infoRequests[0]?.reply, 'Here it is.')
  assert.equal(both.timeline[0]?.text, 'Sent a new resale or tax-exemption certificate: resale-2027.pdf. Replied: Here it is.')
  // Neither words nor a usable file: nothing is sent.
  assert.equal(reply(asked, ' ', DAY3, [certificate('notes.zip', { type: 'application/zip' })]), asked)
  // A licence sent later is added beside the certificate.
  const added = reply(asked, '', DAY3, [certificate('licence.png', { kind: 'business-licence', type: 'image/png' })])
  assert.deepEqual(added.documents?.map((document) => document.kind), ['resale-certificate', 'business-licence'])
})

test('settings saved before a store could ask for documents ask for what the store is seeded with', () => {
  const { documents: _, reviewDays: _days, ...before } = SETTINGS
  assert.ok(isTradeSettings(JSON.parse(JSON.stringify(before))))
  assert.deepEqual(savedSettings(before).documents, DEFAULT_TRADE_SETTINGS.documents)
  assert.deepEqual(savedSettings(before, SETTINGS).documents, SETTINGS.documents)
  assert.equal(savedSettings(before, { ...SETTINGS, reviewDays: 3 }).reviewDays, 3)
  // What the merchant chose since is kept.
  const chosen = { ...before, documents: { 'resale-certificate': 'off' as const, 'business-licence': 'off' as const }, reviewDays: 5 }
  assert.deepEqual(savedSettings(chosen, SETTINGS).documents, chosen.documents)
  assert.equal(savedSettings(chosen, SETTINGS).reviewDays, 5)
  assert.equal(isTradeSettings({ ...SETTINGS, documents: { 'resale-certificate': 'always', 'business-licence': 'off' } }), false)
})

// ── The application number ───────────────────────────────────────────────────

test('each application on a store gets the next number, from 1001, and every re-application a new one', () => {
  assert.equal(nextApplicationNumber([], STORE), 1001)
  const first = submit(form(HANNAH), { id: 'ta-abc-1', number: 1001, channelId: STORE, termsVersion: '2026-12', now: DAY1 })
  assert.equal(applicationNumber(first), 'TA-1001')
  assert.equal(nextApplicationNumber([first], STORE), 1002)
  assert.equal(nextApplicationNumber([first], 'torqline-demo'), 1001, 'each store counts its own')
  // Seeded applications carry their number in their id.
  const seeded = applied('ta-4005', form(OWEN), DAY1, 'torqline-demo')
  assert.equal(applicationNumber(seeded), 'TA-4005')
  assert.equal(nextApplicationNumber([seeded], 'torqline-demo'), 4006)
})

// ── Companies ────────────────────────────────────────────────────────────────

test('an approval starts a company with the business the application gave; a rejection makes none', () => {
  const pending = applied('ta-1', form(HANNAH))
  assert.equal(companyIdOf(pending), undefined)
  assert.deepEqual(companiesOf([pending]), [])
  assert.deepEqual(companiesOf([reject(pending, { reason: 'Could not verify the business', shareReason: false }, MERCHANT, DAY2)]), [])

  const approved = approve(pending, { group: 'Wholesale' }, MERCHANT, DAY2)
  assert.equal(approved.companyId, 'co-ta-1')
  assert.equal(approved.timeline[0]?.text, 'Approved. Customer group: Wholesale')
  const [company] = companiesOf([approved])
  assert.deepEqual(
    [company!.id, company!.channelId, company!.name, company!.legalName, company!.taxId, company!.customerGroup, company!.createdAt, company!.applicationId],
    ['co-ta-1', STORE, 'Front Range Sports Medicine', 'Front Range Sports Medicine PLLC', '84-5550164', 'Wholesale', DAY2, 'ta-1'],
  )
  assert.equal(company!.address.city, 'Denver')
  assert.equal(companyStatus(company!, [approved]), 'Active')
  // An approval saved before companies existed started its own.
  const { companyId: _, ...old } = approved
  assert.equal(companyIdOf(old), ownCompanyId(old))
  assert.deepEqual(companiesOf([old]).map((c) => c.id), ['co-ta-1'])
})

test('a second applicant from the same business is matched to its company: by tax ID first, else by name', () => {
  const founder = approve(applied('ta-1', form(HANNAH)), { group: 'Wholesale' }, MERCHANT, DAY2)
  const companies = companiesOf([founder])
  const sameTaxId = applied('ta-2', form(OWEN, { business: { ...form(OWEN).business, legalName: 'FRSM Boulder', tradingName: '', taxId: '84 555 0164' } }), DAY3)
  assert.deepEqual([matchCompany(sameTaxId, companies)?.company.id, matchCompany(sameTaxId, companies)?.on], ['co-ta-1', 'taxId'])
  const sameName = applied('ta-3', form(OWEN, { business: { ...form(OWEN).business, legalName: 'front range sports medicine, pllc', tradingName: '', taxId: '' } }), DAY3)
  assert.deepEqual([matchCompany(sameName, companies)?.company.id, matchCompany(sameName, companies)?.on], ['co-ta-1', 'name'])
  // Another business, or the same one on another store, matches nothing.
  assert.equal(matchCompany(applied('ta-4', form(MARCUS, { business: gymBusiness }), DAY3), companies), undefined)
  assert.equal(matchCompany(applied('ta-5', form(OWEN), DAY3, 'torqline-demo'), companies), undefined)
  // The founder is not matched to its own company.
  assert.equal(matchCompany(founder, companies), undefined)
  // People waiting to join show on the company.
  assert.deepEqual(companyWaiting(companies[0]!, [founder, sameTaxId, sameName]).map((app) => app.id).sort(), ['ta-2', 'ta-3'])
})

test('approving into a company adds a buyer to it and makes no second company', () => {
  const founder = approve(applied('ta-1', form(HANNAH)), { group: 'Wholesale' }, MERCHANT, DAY2)
  const [company] = companiesOf([founder])
  const joined = approve(applied('ta-2', form(OWEN, { documents: [certificate('boulder.pdf')] }), DAY3), {
    group: company!.customerGroup, company: { id: company!.id, name: company!.name },
  }, MERCHANT, DAY4)
  assert.equal(joined.companyId, 'co-ta-1')
  assert.equal(joined.timeline[0]?.text, 'Approved as a buyer of Front Range Sports Medicine. Customer group: Wholesale')
  const apps = [joined, founder]
  assert.deepEqual(companiesOf(apps).map((c) => [c.id, c.applicationId, c.address.city]), [['co-ta-1', 'ta-1', 'Denver']])
  assert.deepEqual(companyBuyers(company!, apps).map((app) => app.applicant.firstName), ['Hannah', 'Owen'])
  assert.deepEqual(companyDocuments(company!, apps).map((entry) => [entry.document.name, entry.application.id]), [['resale.pdf', 'ta-1'], ['boulder.pdf', 'ta-2']])
  const history = companyHistory(company!, apps)
  assert.deepEqual(history.map((event) => event.at), [...history.map((event) => event.at)].sort().reverse(), 'newest first')
  assert.deepEqual(history.map((event) => event.buyer), ['Owen Castillo', 'Owen Castillo', 'Hannah Whitfield', 'Hannah Whitfield'])
  // Approved on their own instead, the two would be two companies.
  const apart = approve(applied('ta-2', form(OWEN), DAY3), { group: 'Wholesale' }, MERCHANT, DAY4)
  assert.deepEqual(companiesOf([apart, founder]).map((c) => c.id), ['co-ta-2', 'co-ta-1'])
})

test('a company stays while a buyer is left: revoked buyers keep their place, a reopened one leaves', () => {
  const founder = approve(applied('ta-1', form(HANNAH)), { group: 'Wholesale' }, MERCHANT, DAY2)
  const [company] = companiesOf([founder])
  const joined = approve(applied('ta-2', form(OWEN), DAY3), { group: 'Wholesale', company: { id: company!.id, name: company!.name } }, MERCHANT, DAY4)

  const founderRevoked = revoke(founder, 'Left the business', MERCHANT, DAY4)
  assert.equal(founderRevoked.companyId, 'co-ta-1')
  assert.equal(companyStatus(company!, [founderRevoked, joined]), 'Active', 'Owen still buys')
  assert.equal(companyStatus(company!, [founderRevoked, revoke(joined, '', MERCHANT, DAY4)]), 'Inactive')
  assert.equal(companyBuyers(company!, [founderRevoked, joined]).length, 2)

  // Reopened, the founder is an applicant again: the company goes on with Owen, under his details.
  const founderReopened = reopen(founderRevoked, MERCHANT, DAY4)
  assert.equal(founderReopened.companyId, undefined)
  const left = companiesOf([founderReopened, joined])
  assert.deepEqual(left.map((c) => [c.id, c.applicationId]), [['co-ta-1', 'ta-2']])
  assert.deepEqual(companyBuyers(left[0]!, [founderReopened, joined]).map((app) => app.id), ['ta-2'])
  // And the reopened application is matched to it again.
  assert.equal(matchCompany(founderReopened, left)?.company.id, 'co-ta-1')
  // With nobody left there is no company.
  assert.deepEqual(companiesOf([founderReopened]), [])
})
