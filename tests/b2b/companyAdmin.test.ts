import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buyersOn, companiesOn, companyOrders, emptyRecords, isCompanyRecords, subCompany, userProblem } from '../../src/b2b/accounts.ts'
import { companyStatus } from '../../src/b2b/companies.ts'
import { canCharge, companyCredit, invoiceStanding, invoiceStatus, issueInvoice, validInvoice } from '../../src/b2b/invoices.ts'
import { money } from '../../src/maropay/money.ts'
import { torqlineTradeApplications } from '../../src/storefront/torqlineDemo.ts'

const channelId = 'torqline-demo'
const apps = torqlineTradeApplications('2026-12-18')
const parent = companiesOn(channelId, apps, emptyRecords())[0]!

test('one location level, one admin, and membership independent of order ownership', () => {
  const records = emptyRecords()
  const shop = subCompany(parent, 'shop', 'Downtown', parent.address, parent.taxId, parent.createdAt)!
  assert.equal(subCompany(shop, 'nested', 'Other', parent.address, '', parent.createdAt), undefined)
  records.locations.push(shop)
  records.users.push({ id: 'sam', companyId: shop.id, name: 'Sam Webb', email: 'sam@example.com', addedBy: 'Nina', source: 'storefront' })
  const companies = companiesOn(channelId, apps, records)
  const buyers = () => buyersOn(companies, apps, records)
  const nina = buyers().find(b => b.isCompanyAdmin)!
  const sam = buyers().find(b => b.id === 'sam')!
  assert.equal(sam.customerGroup, parent.customerGroup)
  assert.equal(companyStatus(shop, apps, records.users), 'Active')
  assert.match(userProblem(buyers(), parent, 'Sam', ' SAM@EXAMPLE.COM ')!, /Downtown/)
  assert.equal(userProblem(buyers(), { id: 'another-company' }, 'Sam', 'sam@example.com'), undefined, 'one login can buy for several companies')
  assert.ok(userProblem(buyers(), parent, 'Sam', 'invalid'))
  const order = { channelId, companyId: shop.id, date: '2026-12-18', id: 42 }
  assert.deepEqual(companyOrders([order], sam, companies), [])
  records.admins[parent.id] = null
  assert.equal(buyers().some(b => b.isCompanyAdmin), false)
  records.admins[parent.id] = sam.id
  assert.deepEqual(buyers().filter(b => b.isCompanyAdmin).map(b => b.id), ['sam'])
  records.users = []
  assert.equal(buyers().some(b => b.id === sam.id), false)
  assert.deepEqual(companyOrders([order, { ...order, channelId: 'other' }, { ...order, companyId: undefined }], nina, companies), [order])
  assert.ok(isCompanyRecords(records))
  assert.equal(isCompanyRecords({ ...records, users: [null] }), false)
})

test('a sub-company needs the address a checkout would take; one saved before without a ZIP code still loads and buys', () => {
  const marion = { line1: '10 Main Street', city: 'Marion', region: '', postalCode: '', country: 'United States' }
  assert.equal(subCompany(parent, 'marion', 'Northside Marion', marion, '', parent.createdAt), undefined)
  const saved = subCompany(parent, 'marion', 'Northside Marion', { ...marion, region: ' OH ', postalCode: '43302 ', country: 'United States ' }, '', parent.createdAt)!
  assert.deepEqual(saved.address, { ...marion, region: 'OH', postalCode: '43302' })
  const records = emptyRecords()
  records.locations.push({ ...saved, address: marion })
  records.users.push({ id: 'dana', companyId: 'marion', name: 'Dana', email: 'dana@example.com', addedBy: 'Nina', source: 'storefront' })
  assert.ok(isCompanyRecords(records))
  const dana = buyersOn(companiesOn(channelId, apps, records), apps, records).find(b => b.id === 'dana')!
  assert.equal(dana.name, 'Dana')
  assert.deepEqual(dana.company.address, marion)
  // "USA", typed when the country was free text, is a country the checkout delivers to.
  assert.equal(subCompany(parent, 'marion', 'Northside Marion', { ...marion, country: 'USA' }, '', parent.createdAt), undefined)
  records.locations[0]!.address = { ...saved.address, country: 'USA' }
  assert.deepEqual(companiesOn(channelId, apps, records).find(c => c.id === 'marion')!.address, saved.address)
})

test('one invoice per order, due through month end, one payment releases credit', () => {
  const terms = { creditLimit: 10000, paymentTerms: 'net30' as const }
  const input = { channelId, companyId: parent.id, issued: '2026-12-18', amount: money(200000, 'USD'), orderId: 1, terms: terms.paymentTerms }
  const invoice = issueInvoice([], input)
  assert.equal(invoice.number, 'INV-1001')
  assert.equal(issueInvoice([invoice], input), invoice)
  assert.equal(issueInvoice([invoice], { ...input, orderId: 2 }).number, 'INV-1002')
  assert.equal(invoice.due, '2027-01-17')
  assert.equal(invoiceStatus(invoice, invoice.due), 'Open')
  assert.equal(invoiceStatus(invoice, '2027-01-18'), 'Overdue')
  const credit = companyCredit(terms, [invoice], 'USD')
  assert.ok(canCharge(credit, money(800000, 'USD')))
  assert.equal(canCharge(credit, money(800001, 'USD')), false)
  assert.equal(companyCredit({ ...terms, creditLimit: 100 }, [invoice], 'USD').available.amount, 0)
  // Its order was cancelled: nothing is owed, and no payment is taken for it.
  const voided = { ...invoice, voidedOn: '2026-12-20' }
  assert.equal(invoiceStatus(voided, '2027-01-18'), 'Voided')
  assert.equal(invoiceStanding(voided, '2027-01-18'), 'Voided')
  assert.equal(validInvoice(voided), true)
  assert.equal(validInvoice({ ...voided, voidedOn: 'soon' }), false)
  assert.equal(companyCredit(terms, [voided], 'USD').available.amount, 1000000)
  invoice.receipt = { method: 'Cheque', date: '2027-01-19' }
  assert.equal(invoiceStatus(invoice, '2027-01-19'), 'Paid')
  // Its order was refunded in full: the money went back, and nothing is due.
  assert.equal(invoiceStatus(invoice, '2027-01-19', true), 'Refunded')
  assert.equal(invoiceStanding(invoice, '2027-01-19', true), 'Refunded')
  assert.equal(companyCredit(terms, [invoice], 'USD').available.amount, 1000000)
  assert.equal(isCompanyRecords({ ...emptyRecords(), invoices: [{ ...invoice, due: 'invalid' }] }), false)
})
