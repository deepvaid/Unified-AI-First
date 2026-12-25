import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blankCriterion, type StoredCriterion } from '../../src/segments/model.ts'
import { whoIsIn } from '../../src/segments/plainWords.ts'
import { seedSegments } from '../../src/segments/seeds.ts'

const c = (patch: Partial<StoredCriterion>): StoredCriterion => ({ ...blankCriterion(), ...patch })
const model = (connector: 'AND' | 'OR', ...criteria: StoredCriterion[]) => ({ includeAllActive: false, rules: [{ connector, criteria }] })
const orders = (patch: Partial<StoredCriterion>) => c({ category: 'Purchase Activity', field: 'Placed Orders', ...patch })
const opened = (patch: Partial<StoredCriterion>) => c({ category: 'Campaign Activity', field: 'Opened Emails', ...patch })

test('the sample segments say who is in them', () => {
  assert.deepEqual(Object.fromEntries(seedSegments().map((s) => [s.name, whoIsIn(s.nextGen!, s.matchLogic)])), {
    'High Value Customers': 'Lifetime value over $500',
    'Lapsed 90 Days': 'Placed no order, opened no email and clicked no email in the past 90 days',
    'Newsletter Subscribers': 'Subscribed to Newsletter Subscribers by email',
    'Abandoned Cart - 7 Days': 'Entered a funnel and placed no order in the past 7 days',
    'VIP Members': 'Subscribed to VIP Customer Circle or RFM group is Loyal',
    'New Signups - 30 Days': 'Joined in the past 30 days',
    'Repeat Buyers': 'Ordered at least twice',
    'SMS Opted-In': 'Subscribed to any list by SMS',
    'Bounced Emails': 'Was sent an email and received no email',
    'Re-Engagement Targets': 'Opened no email and clicked no email in the past 120 days',
    'Flash Sale Buyers': 'Bought from a campaign',
    'Referral Program': 'Signed up through a form',
  })
})

test('a time is said once only when every criterion has it', () => {
  const past = (days: string) => ({ recency: 'In The Past', recencyValue: days })
  assert.equal(whoIsIn(model('OR', orders(past('30')), opened(past('30')))), 'Ordered or opened an email in the past 30 days')
  assert.equal(whoIsIn(model('AND', orders(past('30')), opened(past('7')))), 'Ordered in the past 30 days and opened an email in the past 7 days')
})

test('counts, amounts and fields read as words', () => {
  assert.equal(whoIsIn(model('AND', orders({ frequency: 'Greater Than', frequencyValue: '1' }))), 'Ordered more than once')
  assert.equal(whoIsIn(model('AND', orders({ optionalFilters: ['Monetary Value'], monetaryValue: '1000' }))), 'Ordered for over $1,000')
  const fields = { typeOf: () => 'integer' as const, labelOf: () => 'Loyalty points' }
  assert.equal(whoIsIn(model('AND', c({ field: 'loyalty_pts', operator: 'Is At Least', value: '50' })), 'all', fields), 'Loyalty points is at least 50')
  assert.equal(whoIsIn(model('AND', c({ field: 'Phone Number', operator: 'Is Null' }))), 'Phone number is empty')
  assert.equal(whoIsIn(model('AND', c({ field: 'domain name', operator: 'Equals', value: 'gmail.com' }))), 'Email domain is “gmail.com”')
})

test('a date reads as the page writes dates, after a verb', () => {
  const joined = (operator: string, value: string, valueTo = '') => whoIsIn(model('AND', c({ field: 'created_at', operator, value, valueTo })))
  assert.equal(joined('After', '2026-01-01'), 'Joined after Jan 1, 2026')
  assert.equal(joined('Is Not', '2026-01-01'), 'Joined on any day except Jan 1, 2026')
  assert.equal(joined('Between', '2026-01-01', '2026-03-07'), 'Joined between Jan 1, 2026 and Mar 7, 2026')
  assert.equal(whoIsIn(model('AND', orders({ recency: 'Before', recencyValue: '2026-03-07' }))), 'Ordered before Mar 7, 2026')
  const fields = { typeOf: () => 'datetime' as const, labelOf: () => 'Date of Birth' }
  const birth = (operator: string, value: string) => whoIsIn(model('AND', c({ field: 'dob', operator, value })), 'all', fields)
  assert.equal(birth('Before', '2000-12-31'), 'Date of Birth is before Dec 31, 2000')
  assert.equal(birth('Anniversary Of', '2026-01-01'), 'Date of Birth is on the anniversary of Jan 1, 2026')
  assert.equal(birth('In The Next', '30'), 'Date of Birth is in the next 30 days')
  assert.equal(birth('Is', 'spring'), 'Date of Birth is on spring')
})

test('a custom field keeps its name, and other words go lower case, in the middle of a sentence', () => {
  const fields = { labelOf: () => 'Favorite Color' }
  const color = c({ field: 'fav_color', operator: 'Equals', value: 'red' })
  const first = c({ field: 'first_name', operator: 'Equals', value: 'Ana' })
  assert.equal(whoIsIn(model('AND', orders({}), color), 'all', fields), 'Ordered and Favorite Color is “red”')
  const rules = [[orders({})], [color], [first]].map((criteria) => ({ connector: 'AND' as const, criteria }))
  assert.equal(whoIsIn({ includeAllActive: false, rules }, 'all', { labelOf: (field) => (field === 'fav_color' ? 'Favorite Color' : undefined) }),
    'Ordered; and Favorite Color is “red”; and first name is “Ana”')
})

test('any count but one', () => {
  assert.equal(whoIsIn(model('AND', orders({ frequency: 'Not Equal To', frequencyValue: '3' }))), 'Ordered any number of times except 3')
})

test('rules are joined by how the segment matches them, and no rules say nothing', () => {
  const rules = [{ connector: 'AND' as const, criteria: [orders({})] }, { connector: 'AND' as const, criteria: [c({ field: 'RFM Group', operator: 'Loyal' })] }]
  assert.equal(whoIsIn({ includeAllActive: false, rules }, 'any'), 'Ordered; or RFM group is Loyal')
  assert.equal(whoIsIn({ includeAllActive: false, rules }, 'all'), 'Ordered; and RFM group is Loyal')
  assert.equal(whoIsIn({ includeAllActive: true, rules: [] }), '')
  assert.equal(whoIsIn({ includeAllActive: true, rules: [rules[0]!] }), 'Ordered. Includes contacts not subscribed to a list')
})
