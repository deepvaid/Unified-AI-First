// Importing companies and their buyers from a file (src/b2b/companyImport.ts): columns by their names, why a row fails, and what goes in.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { matchColumns, missingColumns, planImport, readRows, whyNot } from '../../src/b2b/companyImport.ts'
import type { ImportStore } from '../../src/b2b/companyImport.ts'
import type { Company } from '../../src/b2b/companies.ts'
import type { TradeBuyer } from '../../src/b2b/accounts.ts'
import { parseCsv } from '../../src/utils/parseCsv.ts'
import { SAMPLE_COMPANIES_CSV } from '../../src/views/Contacts/companyImportSample.ts'

const northside = { id: 'co-1', name: 'Northside Tire & Brake', legalName: 'Northside Tire & Brake Inc.', taxId: '31-5550192', channelId: 'tq' } as Company
const store: ImportStore = {
  companies: [northside, { ...northside, id: 'co-2', parentId: 'co-1', name: 'Northside Dublin' }],
  buyers: [{ id: 'nina', email: 'nina.kowalski@example.com', companyId: 'co-1', company: northside } as TradeBuyer],
  groups: ['VIP', 'Wholesale', 'Staff'], defaultGroup: 'Wholesale', country: 'United States',
}
const plan = (csv: string) => { const [head, ...rows] = parseCsv(csv); return planImport(readRows(rows, matchColumns(head!)), store) }

test('columns are matched by the names shops use, each once, and the ones still needed are named', () => {
  const match = matchColumns(['Business name', 'ABN', 'Address', 'Suburb', 'State', 'Postcode', 'Contact_Name', 'E-mail', 'Notes'])
  assert.deepEqual([match.company, match.taxId, match.line1, match.city, match.postalCode, match.name, match.email, match.admin], [0, 1, 2, 3, 5, 6, 7, -1])
  assert.deepEqual(missingColumns(match), [])
  assert.deepEqual(missingColumns(matchColumns(['Company', 'Email'])), ['line1', 'city', 'postalCode', 'name'])
})

test('the sample file: who goes in, and why each other row does not', () => {
  const { companies, toFix, there } = plan(SAMPLE_COMPANIES_CSV)
  assert.deepEqual(companies.map(({ name, buyers }) => `${name}: ${buyers.map(({ name: who, admin }) => who + (admin ? '*' : '')).join(', ')}`), [
    'Bexley Motor Works: Dana Ortiz*, Theo Lang', 'Grandview Tire: Ruth Adeyemi*', 'Easton Auto Glass: Omar Haddad*', 'Worthington Repair: Priya Raman*, Joel Stern', 'Northside Tire & Brake: Rosa Mendes',
  ])
  assert.deepEqual(toFix.map((row) => `${row.line} ${whyNot(row)}`), [
    '5 Email: This is not an email address.',
    '6 Customer group: There is no group called “Whole sale”. Choose VIP, Wholesale or Staff.',
    '7 Fix row 6 first: it has the company’s details.',
    '8 Postal code: Enter a ZIP code like 94105.',
    '10 Email: Row 9 has this buyer already.',
  ])
  assert.deepEqual(there.map(({ line, there: why }) => [line, why]), [[13, 'Buys for Northside Tire & Brake already.']])
  assert.deepEqual([companies[0]!.terms, companies[0]!.group, companies[0]!.address.country], [{ paymentTerms: 'net30', creditLimit: 6000 }, 'Wholesale', 'United States'])
  assert.equal(companies[4]!.existing?.id, 'co-1', 'a company the store has keeps its details')
})

const HEAD = 'Company,Tax ID,Address,City,State,Zip,Terms,Credit limit,Name,Email,Admin\n'
const ok = '1 Main Street,Columbus,OH,43215'
test('one admin for a company, one tax ID, and limits and terms somebody can read', () => {
  const two = plan(`${HEAD}A,1,${ok},Net 30,5000,Ann,ann@example.com,yes\nA,1,,,,,,,Ben,ben@example.com,yes\nA,2,,,,,,,Cy,cy@example.com,no`)
  assert.deepEqual(two.toFix.map((row) => `${row.line} ${whyNot(row)}`), ['2 Fix row 4 first: it has the company’s details.', '3 Company admin: Row 2 is the admin. A company has one.', '4 Tax ID: Row 2 has another tax ID for this company.'])
  const bad = plan(`${HEAD}B,,${ok},Soon,five,,x,maybe\n,,${ok},,,Dee,dee@example.com,`)
  assert.deepEqual(Object.keys(bad.toFix[0]!.problems).sort(), ['admin', 'email', 'limit', 'name', 'terms'])
  assert.deepEqual(bad.toFix[1]!.problems, { company: 'Enter the company’s name.' })
  assert.equal(bad.companies.length, 0)
})
