// The reports for Maropost's partner team (src/partners/reports.ts): each comes to what App billing shows for the same month.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { monthsTo, statementsFor, sumOf } from '../../src/partners/earnings.ts'
import { referralFunnel } from '../../src/partners/maropost.ts'
import { termsOf } from '../../src/partners/rates.ts'
import { customersSent, salesByApp, salesOf, totalsOf } from '../../src/partners/reports.ts'
import { ALL_PARTNERS, seedRecord } from '../../src/partners/seeds.ts'

const TODAY = new Date(2027, 0, 2, 10)
const accounts = ALL_PARTNERS.map((company) => {
  const record = seedRecord(company.id, TODAY)
  return { company, apps: record.apps, referrals: record.referrals, statements: statementsFor(record, TODAY, () => termsOf(company)) }
})
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 0.05, `${what}: ${a} and ${b}`)
const add = (numbers: readonly number[]) => numbers.reduce((total, one) => total + one, 0)

test('sales by app come to App billing’s month, for every one of the 12', () => {
  for (const { key, label } of monthsTo(TODAY)) {
    const month = accounts.map((one) => one.statements.find((statement) => statement.month.key === key)!)
    const rows = salesByApp(accounts, key)
    near(add(rows.map((row) => row.sales)), sumOf(month, 'sales'), `${label}, stores paid`)
    near(add(rows.map((row) => row.share)), sumOf(month, 'maropostShare'), `${label}, our share`)
    assert.deepEqual(rows.map((row) => row.sales), rows.map((row) => row.sales).sort((a, b) => b - a), 'most sales first')
  }
})

test('an app’s months come to its year, and a partner’s apps to the partner’s', () => {
  for (const { company, apps, statements } of accounts) {
    for (const app of apps) near(add(statements.map((one) => salesOf(app.id, [one]).sales)), salesOf(app.id, statements).sales, app.name)
    near(add(apps.map((app) => salesOf(app.id, statements).sales)), totalsOf(statements).sales, company.name)
    near(totalsOf(statements).sales - totalsOf(statements).share, totalsOf(statements).apps, company.name)
  }
})

test('customers won are the funnel’s, as a share of all that were sent', () => {
  for (const { company, referrals } of accounts) {
    const { sent, won, share } = customersSent(referrals)
    const [first, , third] = referralFunnel(referrals)
    assert.deepEqual([sent, won], [first!.count, third!.count], company.name)
    assert.equal(share, sent ? Math.round((won / sent) * 100) : null)
  }
})
