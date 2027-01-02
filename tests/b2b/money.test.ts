// The money side of business accounts: part payments, credit over the limit, who is late, statements, reminders, ways to
// pay and the books. Run with `npm run test:b2b`.

import assert from 'node:assert/strict'
import test from 'node:test'
import { booksState, matched, runBooks } from '../../src/b2b/accounting.ts'
import { canCharge, companyCredit, invoiceStatus, issueInvoice, nextPaymentNumber, overBy, owedOn, paymentProblem, stoppedByLate, validInvoice, withPayment } from '../../src/b2b/invoices.ts'
import type { Invoice } from '../../src/b2b/invoices.ts'
import { payWayOf, payWaysProblem, waysHidden } from '../../src/b2b/payWays.ts'
import { comingReminders, defaultReminders, dueWords, filled, reminderProblems, sentReminders } from '../../src/b2b/reminders.ts'
import { statementMonths, statementOf, whoOwes } from '../../src/b2b/statements.ts'
import { payChoices } from '../../src/b2b/staffOrder.ts'
import { formatMoney, money } from '../../src/maropay/money.ts'

const usd = (amount: number) => money(amount, 'USD')
const bill = (over: Partial<Invoice> = {}): Invoice => ({ ...issueInvoice([], { channelId: 'shop', companyId: 'a', orderId: 1, amount: usd(50000), issued: '2026-12-01', terms: 'net15' }), ...over })
const paid = (amount: number, date = '2026-12-10') => ({ number: 'PAY-1001', date, method: 'Card' as const, amount: usd(amount), by: 'Nina' })

test('an invoice takes a part, then the rest, and never more than is owed', () => {
  const part = withPayment(bill(), paid(20000))
  assert.equal(part.receipt, undefined)
  assert.equal(owedOn(part).amount, 30000)
  assert.equal(invoiceStatus(part, '2026-12-12'), 'Partly paid')
  assert.equal(invoiceStatus(part, '2026-12-20'), 'Overdue')
  assert.equal(paymentProblem(part, usd(30001)), 'That is more than is owed.')
  assert.equal(paymentProblem(part, null), 'Enter an amount.')
  const all = withPayment(part, paid(30000, '2026-12-11'))
  assert.deepEqual(all.receipt, { date: '2026-12-11', method: 'Card' })
  assert.equal(owedOn(all).amount, 0)
  assert.ok(validInvoice(all))
  assert.equal(nextPaymentNumber([all]), 'PAY-1002')
})

test('credit counts what is left to pay, and the store says what happens over it', () => {
  const invoices = [withPayment(bill(), paid(20000))]
  const terms = { creditLimit: 500, paymentTerms: 'net15' as const }
  const stop = companyCredit(terms, invoices, 'USD', { overLimit: 'stop', stopLate: false }, '2026-12-20')
  assert.equal(stop.available.amount, 20000)
  assert.equal(stop.late.amount, 30000)
  assert.equal(overBy(stop, usd(25000))?.amount, 5000)
  assert.equal(canCharge(stop, usd(20000)), true)
  assert.equal(canCharge(stop, usd(25000)), false)
  const hold = companyCredit(terms, invoices, 'USD', { overLimit: 'hold', stopLate: false }, '2026-12-20')
  assert.equal(canCharge(hold, usd(25000)), true)
  const late = companyCredit(terms, invoices, 'USD', { overLimit: 'hold', stopLate: true }, '2026-12-20')
  assert.equal(stoppedByLate(late), true)
  assert.equal(canCharge(late, usd(100)), false)
  const [account] = payChoices({ credit: hold, bankTransfer: true, total: usd(25000), today: '2026-12-20', format: formatMoney })
  assert.match(account!.detail, /waits until somebody lets it go/)
  assert.deepEqual(payChoices({ credit: hold, bankTransfer: true, total: usd(100), today: '2026-12-20', format: formatMoney, hidden: ['account', 'bank'] }).map(({ id }) => id), ['link'])
})

test('who owes puts the most late money first and ages it', () => {
  const rows = whoOwes([bill(), bill({ companyId: 'b', orderId: 2, due: '2027-01-10' }), bill({ companyId: 'b', orderId: 3, due: '2026-10-20', amount: usd(70000) }), bill({ companyId: 'c', orderId: 4, receipt: { date: '2026-12-03', method: 'Card' } })], '2026-12-26', 'USD')
  assert.deepEqual(rows.map(({ companyId, oldest }) => [companyId, oldest]), [['b', 67], ['a', 10]])
  assert.equal(rows[0]!.ages.more.amount, 70000)
  assert.equal(rows[0]!.ages.soon.amount, 50000)
  assert.equal(rows[0]!.late.amount, 70000)
})

test('a statement starts from what was owed before and ends at what is owed now', () => {
  const invoices = [withPayment(bill(), paid(20000, '2027-01-04')), bill({ orderId: 2, number: 'INV-1002', issued: '2027-01-02', amount: usd(10000) }), bill({ orderId: 3, number: 'INV-1003', issued: '2027-01-03', amount: usd(7000), voidedOn: '2027-01-05' })]
  const january = statementOf(invoices, '2027-01-01', '2027-01-31', 'USD')
  assert.equal(january.opening.amount, 50000)
  assert.deepEqual(january.lines.map(({ what, balance }) => [what, balance.amount]), [['Invoice', 60000], ['Invoice', 67000], ['Payment', 47000], ['Voided', 40000]])
  assert.equal(january.closing.amount, 40000)
  assert.equal(statementMonths(invoices, '2027-01-06')[0]!.from, '2026-11-01')
  assert.deepEqual(statementMonths(invoices, '2027-01-06').map(({ value, to }) => [value, to]), [['recent', '2027-01-06'], ['2027-01', '2027-01-31'], ['2026-12', '2026-12-31']])
})

test('reminders go out around the due date, and stop once it is paid', () => {
  const rules = { ...defaultReminders, on: true }
  const coming = comingReminders([bill()], rules, '2026-12-14')
  assert.deepEqual(coming.map(({ date, days }) => [date, days]), [['2026-12-17', 1], ['2026-12-23', 7]])
  assert.deepEqual(sentReminders(bill(), rules, '2026-12-14').map(({ date }) => date), ['2026-12-13'])
  assert.equal(comingReminders([bill({ receipt: { date: '2026-12-10', method: 'Card' } })], rules, '2026-12-01').length, 0)
  assert.equal(comingReminders([bill()], { ...rules, skip: ['a'] }, '2026-12-01').length, 0)
  assert.equal(comingReminders([bill()], defaultReminders, '2026-12-01').length, 0)
  assert.equal(filled('{{INVOICE}} {{WHEN}} {{NOPE}}', { COMPANY: '', INVOICE: 'INV-1', AMOUNT: '', DUE: '', WHEN: dueWords(-3) }), 'INV-1 is due in 3 days {{NOPE}}')
  assert.equal(reminderProblems({ days: [1, 1], subject: '', message: 'x' }).days, 'Two of them are on the same day.')
})

test('a customer group is shown fewer ways to pay, and always one it can use', () => {
  assert.equal(payWayOf({ id: 'on_account', category: 'manual' }), 'account')
  assert.equal(payWayOf({ id: 'klarna', category: 'bnpl' }), 'later')
  assert.equal(payWayOf({ id: 'paypal', category: 'wallets' }), 'wallet')
  assert.equal(payWayOf({ id: 'bank_deposit', category: 'manual' }), 'bank')
  assert.deepEqual(waysHidden({ Wholesale: ['later'] }, 'Wholesale'), ['later'])
  assert.deepEqual(waysHidden({ 'Everyone else': ['bank'] }, null), ['bank'])
  assert.equal(payWaysProblem(['card'], ['card']), 'Leave at least one way to pay.')
  assert.match(payWaysProblem(['card'], ['card', 'account']), /without payment terms/)
  assert.equal(payWaysProblem(['account'], ['card', 'account']), '')
})

test('the books take what has a contact, once', () => {
  const contacts = matched([{ id: 'a', name: 'Northside', legalName: 'Northside Tire & Brake Inc.' }, { id: 'b', name: 'Other', legalName: 'Other LLC' }], ['Northside Tire and Brake', 'Northside Tire & Brake'])
  assert.deepEqual(contacts, { a: 'Northside Tire & Brake' })
  const link = { provider: 'xero' as const, organisation: 'Shop', connectedAt: '', by: '', sales: '', money: '', tax: '', from: '2026-11-15', contacts, sent: {} }
  const other = bill({ companyId: 'b', number: 'INV-1002' })
  const run = runBooks([bill(), other], link, '2026-12-02T10:00:00Z')
  assert.equal(booksState(bill(), run), 'Sent')
  assert.equal(booksState(other, run), 'Needs a contact')
  assert.equal(booksState(bill({ number: 'INV-0900', issued: '2026-10-01' }), run), 'Not included')
})
