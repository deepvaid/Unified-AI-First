// Buying without tax (src/b2b/tax.ts): what a store adds, who pays none of it, and which certificate still has to be looked at.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { ApplicationDocument } from '../../src/b2b/applications.ts'
import { areTaxDecisions, certificateToCheck, exemptionProblems, taxAmount, taxLabel, taxLine, taxStanding } from '../../src/b2b/tax.ts'
import type { TaxDecision } from '../../src/b2b/tax.ts'
import { money } from '../../src/maropay/money.ts'

const OHIO = { label: 'Sales tax', ratePct: 7.5 }
const certificate = (id: string, addedAt: string, changes: Partial<ApplicationDocument> = {}): ApplicationDocument => ({ id, kind: 'resale-certificate', name: `${id}.pdf`, size: 1000, type: 'application/pdf', addedAt, ...changes })
const first = certificate('first', '2026-12-07T10:30:00Z')
const decided = (changes: Partial<TaxDecision> = {}): TaxDecision => ({ exempt: true, certificate: first, reason: 'resale', number: '25-118406', by: 'Dana Reyes', at: '2026-12-09T09:00:00Z', ...changes })

test('a store adds its tax to the goods, rounded to the cent; one without a tax adds none', () => {
  const line = taxLine(money(10399, 'USD'), OHIO, undefined)!
  assert.deepEqual([line.amount, taxLabel(line), taxAmount(line, 'USD').amount], ['7.80', 'Sales tax 7.5%', 780])
  assert.equal(taxLine(money(10399, 'USD'), undefined, undefined), undefined)
  assert.equal(taxLine(money(10399, 'USD'), { ...OHIO, ratePct: 0 }, decided()), undefined)
  assert.equal(taxAmount(undefined, 'USD').amount, 0)
})

test('a company that buys without tax pays none, and the order keeps by which certificate', () => {
  const line = taxLine(money(10399, 'USD'), OHIO, decided())!
  assert.deepEqual(line, { label: 'Sales tax', ratePct: 7.5, amount: '0.00', exempt: { certificate: 'first.pdf', number: '25-118406' } })
  assert.equal(taxLabel(line), 'Sales tax')
  assert.deepEqual(taxLine(money(100, 'USD'), OHIO, decided({ number: '' }))!.exempt, { certificate: 'first.pdf' })
  assert.equal(taxLine(money(10000, 'USD'), OHIO, decided({ exempt: false }))!.amount, '7.50', 'a certificate alone is not enough')
})

test('a certificate waits until somebody decides; a newer one waits again', () => {
  const newer = certificate('newer', '2027-01-01T08:00:00Z')
  const licence = certificate('licence', '2027-01-02T08:00:00Z', { kind: 'business-licence' })
  assert.equal(certificateToCheck([first, licence], undefined)?.id, 'first')
  assert.equal(certificateToCheck([first], decided()), undefined)
  assert.equal(certificateToCheck([first], decided({ exempt: false })), undefined, 'looked at, and they pay tax')
  assert.equal(certificateToCheck([first, newer], decided({ exempt: false }))?.id, 'newer')
  assert.equal(certificateToCheck([licence], undefined), undefined)
  assert.deepEqual([taxStanding([first], undefined), taxStanding([first], decided()), taxStanding([], undefined), taxStanding([first], decided({ exempt: false })), taxStanding([first, newer], decided())], ['check', 'exempt', 'pays', 'pays', 'exempt'])
})

test('without a certificate on file, or a look at it, nobody buys without tax', () => {
  assert.deepEqual(Object.keys(exemptionProblems({ certificate: undefined, checked: false })), ['certificate', 'checked'])
  assert.deepEqual(exemptionProblems({ certificate: first, checked: true }), {})
})

test('what the browser kept is checked', () => {
  assert.equal(areTaxDecisions(JSON.parse(JSON.stringify({ northside: decided() }))), true)
  for (const bad of [null, [], { a: null }, { a: { ...decided(), certificate: { id: 'x' } } }, { a: { ...decided(), reason: 'because' } }]) assert.equal(areTaxDecisions(bad), false)
})
