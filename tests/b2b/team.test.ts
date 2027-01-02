// Who may do what at a company that buys: a buyer's rule, orders that wait for approval, and a deposit. Run with
// `npm run test:b2b`.

import assert from 'node:assert/strict'
import test from 'node:test'
import { approversOf, nextRequestNumber, requestSays } from '../../src/b2b/approvals.ts'
import { may, mustAsk, openRule, ruleOf, ruleProblems, ruleText } from '../../src/b2b/buyerRules.ts'
import type { BuyerRule } from '../../src/b2b/buyerRules.ts'
import { creditForDeposit, defaultDeposit, depositOn, depositProblems } from '../../src/b2b/deposits.ts'
import { canCharge, companyCredit } from '../../src/b2b/invoices.ts'
import { money } from '../../src/maropay/money.ts'

const usd = (amount: number) => money(amount, 'USD')
const over: BuyerRule = { ...openRule(), asks: 'over', order: 1000, month: 4000 }

test('an order is asked for when it, or the month, goes over what the buyer may spend', () => {
  assert.equal(mustAsk(over, usd(100000), usd(0)), null)
  assert.deepEqual(mustAsk(over, usd(100001), usd(0)), { why: 'order', limit: usd(100000) })
  assert.deepEqual(mustAsk(over, usd(50000), usd(360000)), { why: 'month', limit: usd(400000) })
  assert.equal(mustAsk({ ...over, order: null }, usd(390000), usd(0)), null)
  assert.deepEqual(mustAsk({ ...over, asks: 'always' }, usd(1), usd(0)), { why: 'always' })
  assert.equal(mustAsk(openRule(), usd(99999999), usd(0)), null)
})

test('a company admin has no rule, and a buyer without one is as free as before', () => {
  assert.equal(ruleOf({ a: over }, { id: 'a', isCompanyAdmin: true }), null)
  assert.equal(may(null, 'approve'), true)
  assert.equal(may(ruleOf({}, { id: 'b', isCompanyAdmin: false }), 'invoices'), true)
  assert.equal(may(ruleOf({}, { id: 'b', isCompanyAdmin: false }), 'approve'), false)
})

test('a rule reads in a few words, and says what is missing', () => {
  const format = (units: number) => `$${units.toLocaleString('en-US')}`
  assert.equal(ruleText(null, format), 'May do everything')
  assert.equal(ruleText({ ...over, rights: ['account', 'quotes', 'repeat'] }, format), 'Asks above $1,000 an order or $4,000 a month · no invoices')
  assert.equal(ruleText({ ...openRule(), rights: [...openRule().rights, 'approve'] }, format), 'Orders without asking · approves others')
  assert.equal(ruleProblems({ asks: 'over', order: '', month: '' }).order, 'Give one of the two amounts.')
  assert.equal(ruleProblems({ asks: 'over', order: '1.5', month: '10' }).order, 'Use a whole number.')
  assert.deepEqual(ruleProblems({ asks: 'never', order: 'x', month: '' }), {})
})

test('the admin and those who may approve decide, never the one who asks', () => {
  const [nina, luis, sam, eden] = [['nina', 'co'], ['luis', 'dublin'], ['sam', 'dublin'], ['eden', 'west']].map(([id, companyId]) => ({ id: id!, email: `${id}@example.com`, companyId: companyId! }))
  const request = { companyId: 'dublin', buyer: { id: 'luis', name: 'Luis', email: 'luis@example.com' } }
  assert.deepEqual(approversOf(request, [luis!, sam!, eden!], nina, () => true).map(({ id }) => id), ['nina', 'sam'])
  assert.deepEqual(approversOf(request, [luis!, sam!], undefined, ({ id }) => id === 'luis'), [])
  assert.equal(nextRequestNumber([{ number: 'REQ-1001' }]), 'REQ-1002')
  assert.equal(requestSays({ status: 'Approved' }), 'Approved, to pay')
})

test('a deposit is a part of the total, and the rest goes on an invoice whatever the credit', () => {
  const rule = { ...defaultDeposit, on: true }
  const none = { paymentTerms: 'none' as const }
  assert.equal(depositOn(defaultDeposit, usd(200000), [], none, '2027-01-02'), null)
  assert.equal(depositOn(rule, usd(99999), [], none, '2027-01-02'), null)
  const deposit = depositOn(rule, usd(200001), [], none, '2027-01-02')!
  assert.deepEqual([deposit.now.amount, deposit.rest.amount, deposit.terms, deposit.restDue], [60000, 140001, 'net30', '2027-02-01'])
  assert.equal(depositOn(rule, usd(200000), [], { paymentTerms: 'net15' }, '2027-01-02')!.terms, 'net15')
  assert.equal(depositOn({ ...rule, collections: ['Made to order'] }, usd(200000), ['Brakes'], none, '2027-01-02'), null)
  assert.equal(depositOn(defaultDeposit, usd(50000), [], none, '2027-01-02', 50)!.now.amount, 25000)
  assert.equal(depositOn(rule, usd(200000), [], none, '2027-01-02', 0), null)
  const credit = companyCredit({ creditLimit: null, paymentTerms: 'none' }, [], 'USD')
  assert.equal(canCharge(credit, usd(200000)), false)
  assert.equal(canCharge(creditForDeposit(credit, usd(200000), 'net30'), usd(200000)), true)
  assert.deepEqual(Object.keys(depositProblems({ percent: 100, over: 'x' })), ['percent', 'over'])
})
