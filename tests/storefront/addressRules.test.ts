// What an address needs, by country (src/storefront/addressRules.ts): one rule for the
// checkout, the address book, the business account application and a sub-company.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { subCompanyProblems } from '../../src/b2b/accounts.ts'
import { applicationErrors } from '../../src/b2b/applications.ts'
import { addressErrors } from '../../src/storefront/addressBook.ts'
import { addressProblems, countryName, regionRequired } from '../../src/storefront/addressRules.ts'
import { stepOfError } from '../../src/storefront/checkoutSettings.ts'

const austin = { line1: '1 A St', city: 'Austin', region: 'TX', postalCode: '78701', country: 'United States' }

test('a US address needs its state, and a ZIP code of 5 or 5+4 digits', () => {
  assert.deepEqual(addressProblems(austin), {})
  assert.deepEqual(addressProblems({ ...austin, postalCode: ' 78701-1234 ' }), {})
  assert.deepEqual(addressProblems({ ...austin, region: ' ' }), { region: 'Enter a state.' })
  for (const postalCode of ['', 'abc', '7870', '787011', '78701-12']) {
    assert.deepEqual(addressProblems({ ...austin, postalCode }), { postalCode: 'Enter a ZIP code like 94105.' }, postalCode)
  }
  assert.ok(regionRequired('United States') && !regionRequired('Canada'))
  // A country typed with a space after it is the same country.
  assert.deepEqual(Object.keys(addressProblems({ ...austin, region: '', postalCode: 'abc', country: 'United States ' })), ['region', 'postalCode'])
})

test('the United States is the same country however it was typed', () => {
  for (const country of ['USA', 'us', 'U.S.', 'U.S.A.', 'united states', 'United States of America ']) {
    assert.equal(countryName(country), 'United States', country)
    assert.deepEqual(Object.keys(addressProblems({ ...austin, region: '', postalCode: 'abc', country })), ['region', 'postalCode'], country)
  }
  assert.deepEqual(['Austria', ' Canada ', ''].map(countryName), ['Austria', 'Canada', ''])
})

test('any other country keeps what it needed: a street, a city and a postcode in its own form', () => {
  assert.deepEqual(addressProblems({ line1: '10 Downing Street', city: 'London', region: '', postalCode: 'SW1A 2AA', country: 'United Kingdom' }), {})
  assert.deepEqual(Object.keys(addressProblems({ line1: '', city: ' ', region: '', postalCode: '', country: 'Canada' })), ['line1', 'city', 'postalCode'])
})

test('the address book, the business account application and a sub-company ask the same', () => {
  const wrong = { ...austin, region: '', postalCode: 'abc' }
  assert.deepEqual(addressErrors({ name: 'Ana', ...wrong }, ['United States']), addressProblems(wrong))
  const errors = applicationErrors({
    applicant: { email: 'ana@example.com', firstName: 'Ana', lastName: 'Diaz', phone: '' },
    business: { legalName: 'Diaz Inc.', tradingName: '', type: 'retailer', industry: '', website: '', taxId: '' },
    address: wrong, termsAccepted: true, marketingConsent: false,
  }, { requiredFields: [] })
  assert.deepEqual({ region: errors.region, postalCode: errors.postalCode }, addressProblems(wrong))
  assert.deepEqual(subCompanyProblems('Diaz Austin', wrong), addressProblems(wrong))
  assert.deepEqual(Object.keys(subCompanyProblems(' ', { ...austin, country: '' })), ['name', 'country'])
})

test('a missing state belongs to the checkout’s first step', () => {
  assert.equal(stepOfError('region'), 'customer')
})
