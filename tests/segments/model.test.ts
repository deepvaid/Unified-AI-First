import { test } from 'node:test'
import assert from 'node:assert/strict'
import { webOrderFacts } from '../../src/business/orders.ts'
import { BUSINESS } from '../../src/business/profile.ts'
import {
  blankCriterion, countForModel, criterionProblems, criterionShare, describeModel, emptyRules, estimateMatches, isCriterionComplete, modelKey, summarizeCriterion, toBuilderRules, toStoredRules,
  valueKind, type StoredCriterion,
} from '../../src/segments/model.ts'

const c = (patch: Partial<StoredCriterion>): StoredCriterion => ({ ...blankCriterion(), ...patch })

test('a relative date operator takes a number of days, not a date', () => {
  assert.equal(valueKind('datetime', 'In The Past'), 'days')
  assert.equal(valueKind('datetime', 'Before'), 'date')
  assert.equal(valueKind('datetime', 'Between'), 'dateRange')
  assert.equal(valueKind('integer', 'Is Between'), 'numberRange')
  assert.equal(valueKind('string', 'Is Null'), 'none')
  assert.equal(valueKind('enum', 'Champions'), 'none')
})

test('a count or a window that needs a value is not complete without it', () => {
  const clicks = c({ category: 'Campaign Activity', field: 'Clicked Emails', frequency: 'Greater Than' })
  assert.equal(isCriterionComplete(clicks, 'string'), false)
  assert.equal(isCriterionComplete({ ...clicks, frequencyValue: '10' }, 'string'), true)
  assert.equal(isCriterionComplete({ ...clicks, frequencyValue: '10', recency: 'In The Past' }, 'string'), false)
  assert.equal(isCriterionComplete({ ...clicks, frequencyValue: '10', recency: 'Between', recencyValue: '2026-05-01' }, 'string'), false)
})

test('Lifetime Value and the Monetary Value filter need an amount', () => {
  const ltv = c({ category: 'Purchase Activity', field: 'Lifetime Value' })
  assert.equal(isCriterionComplete(ltv, 'string'), false)
  assert.equal(summarizeCriterion({ ...ltv, monetaryValue: '1500' }, 'string'), 'Lifetime Value · greater than $1,500')
  const orders = c({ category: 'Purchase Activity', field: 'Placed Orders', optionalFilters: ['Monetary Value'] })
  assert.equal(isCriterionComplete(orders, 'string'), false)
  assert.equal(isCriterionComplete({ ...orders, monetaryValue: '50' }, 'string'), true)
})

test('summaries read as plain words', () => {
  assert.equal(summarizeCriterion(c({ field: 'created_at', operator: 'In The Past', value: '30' }), 'datetime'), 'created_at in the past 30 days')
  assert.equal(summarizeCriterion(c({ category: 'Purchase Activity', field: 'Placed Orders', frequency: 'At Least', frequencyValue: '2' }), 'string'), 'Placed Orders · at least 2 times · at any time')
  assert.equal(summarizeCriterion(c({ category: 'Campaign Activity', field: 'Opened Emails', frequency: 'Nothing', recency: 'More Than', recencyValue: '90' }), 'string'), 'Opened Emails · not at all · more than 90 days ago')
  assert.equal(summarizeCriterion(c({ category: 'Membership', field: 'Lists', subscriptionType: 'SMS' }), 'string'), 'Lists · subscribed to Any List by SMS')
})

test('rules go to the builder and back unchanged, ids and screen state left out', () => {
  let id = 0
  const stored = [{ connector: 'OR' as const, criteria: [c({ field: 'email', operator: 'Contains', value: 'x' }), c({ category: 'Site Visits', field: 'Visited Site' })] }]
  const builder = toBuilderRules(stored, () => ++id)
  assert.equal(builder[0]!.criteria[0]!.confirmed, true)
  assert.deepEqual(toStoredRules(builder), stored)
})

test('the estimate is stable for the same rules, narrows with criteria and stays in bounds', () => {
  const key = modelKey({ includeAllActive: false, rules: [] }, 'all')
  const a = estimateMatches({ audience: 45_231, logic: 'all', criteria: 1, key })
  assert.equal(a, estimateMatches({ audience: 45_231, logic: 'all', criteria: 1, key }))
  assert.ok(estimateMatches({ audience: 45_231, logic: 'all', criteria: 3, key }) < a)
  assert.equal(estimateMatches({ audience: 45_231, logic: 'all', criteria: 40, key }), 25)
  assert.equal(estimateMatches({ audience: 45_231, logic: 'active', criteria: 2, key }), 45_231)
})

test('a description names the first two criteria, then how many more', () => {
  const orders = c({ category: 'Purchase Activity', field: 'Placed Orders', frequency: 'At Least', frequencyValue: '3' })
  const opened = c({ category: 'Campaign Activity', field: 'Opened Emails' })
  assert.equal(describeModel({ includeAllActive: false, rules: [{ connector: 'AND', criteria: [orders] }] }), 'Placed Orders · at least 3 times · at any time')
  assert.equal(
    describeModel({ includeAllActive: false, rules: [{ connector: 'AND', criteria: [orders, opened] }, { connector: 'AND', criteria: [opened, orders] }] }),
    'Placed Orders · at least 3 times · at any time; Opened Emails · at least once · at any time and 2 more',
  )
})

test('stricter values keep fewer contacts, looser ones more', () => {
  const orders = (n: string) => c({ category: 'Purchase Activity', field: 'Placed Orders', frequency: 'At Least', frequencyValue: n })
  assert.ok(criterionShare(orders('3')) < criterionShare(orders('2')))
  const lapsed = (d: string) => c({ category: 'Purchase Activity', field: 'Placed Orders', frequency: 'Nothing', recency: 'In The Past', recencyValue: d })
  assert.ok(criterionShare(lapsed('180')) < criterionShare(lapsed('90')))
  const opened = (d: string) => c({ category: 'Campaign Activity', field: 'Opened Emails', recency: 'In The Past', recencyValue: d })
  assert.ok(criterionShare(opened('60')) > criterionShare(opened('14')))
  const ltv = (v: string) => c({ category: 'Purchase Activity', field: 'Lifetime Value', monetaryValue: v })
  assert.ok(criterionShare(ltv('1000')) < criterionShare(ltv('500')))
})

test('an edit moves the segment’s own count the way the rules moved', () => {
  const model = (n: string) => ({ includeAllActive: false, rules: [{ connector: 'AND' as const, criteria: [c({ category: 'Purchase Activity', field: 'Placed Orders', frequency: 'At Least', frequencyValue: n })] }] })
  const previous = { count: 5621, model: model('2'), logic: 'all' as const }
  const tighter = countForModel({ audience: 45_231, model: model('3'), logic: 'all', previous })
  const looser = countForModel({ audience: 45_231, model: { includeAllActive: false, rules: [{ connector: 'AND', criteria: [c({ category: 'Purchase Activity', field: 'Placed Orders' })] }] }, logic: 'all', previous })
  assert.ok(tighter < 5621 && tighter > 25)
  assert.ok(looser > 5621)
  assert.equal(countForModel({ audience: 45_231, model: model('2'), logic: 'all', previous }), 5621)
})

test('a new segment’s count is a share of the audience, the same for the same rules', () => {
  const model = { includeAllActive: false, rules: [{ connector: 'AND' as const, criteria: [c({ category: 'Campaign Activity', field: 'Clicked Emails', frequency: 'Greater Than', frequencyValue: '10', recency: 'In The Past', recencyValue: '30' })] }] }
  const a = countForModel({ audience: 45_231, model, logic: 'all' })
  assert.equal(a, countForModel({ audience: 45_231, model, logic: 'all' }))
  assert.ok(a > 25 && a < 45_231 * 0.2, String(a))
  const anyOf = { includeAllActive: false, rules: [...model.rules, { connector: 'AND' as const, criteria: [c({ category: 'Site Visits', field: 'Visited Site' })] }] }
  assert.ok(countForModel({ audience: 45_231, model: anyOf, logic: 'any' }) > countForModel({ audience: 45_231, model: anyOf, logic: 'all' }))
})

test('a value no contact could match is refused, with the reason at its field', () => {
  const orders = (patch: Partial<StoredCriterion>) => c({ category: 'Purchase Activity', field: 'Placed Orders', ...patch })
  const ltv = (monetaryOperator: string, monetaryValue: string) => c({ category: 'Purchase Activity', field: 'Lifetime Value', monetaryOperator, monetaryValue })
  const joined = (patch: Partial<StoredCriterion>) => c({ field: 'created_at', ...patch })
  const refused: [string, StoredCriterion, string][] = [
    ['times the wrong way round', orders({ frequency: 'Between', frequencyValue: '10', frequencyValueTo: '2' }), 'frequencyValueTo'],
    ['dates the wrong way round', orders({ recency: 'Between', recencyValue: '2026-12-01', recencyValueTo: '2026-01-01' }), 'recencyValueTo'],
    ['days before today below 1', orders({ recency: 'In The Past', recencyValue: '-5' }), 'recencyValue'],
    ['no days', orders({ recency: 'More Than', recencyValue: '0' }), 'recencyValue'],
    ['fewer than no times', orders({ frequency: 'Less Than', frequencyValue: '0' }), 'frequencyValue'],
    ['a count below zero', orders({ frequency: 'At Least', frequencyValue: '-1' }), 'frequencyValue'],
    ['half an order', orders({ frequency: 'Equal To', frequencyValue: '1.5' }), 'frequencyValue'],
    ['an amount below zero', ltv('Greater Than', '-50'), 'monetaryValue'],
    ['less than nothing', ltv('Less Than', '0'), 'monetaryValue'],
    ['a filter amount below zero', orders({ optionalFilters: ['Monetary Value'], monetaryValue: '-1' }), 'monetaryValue'],
    ['joined, dates the wrong way round', joined({ operator: 'Between', value: '2026-12-01', valueTo: '2026-01-01' }), 'valueTo'],
    ['joined in the past 0 days', joined({ operator: 'In The Past', value: '0' }), 'value'],
  ]
  for (const [what, criterion, field] of refused) {
    const type = criterion.field === 'created_at' ? 'datetime' : 'string'
    assert.deepEqual(Object.keys(criterionProblems(criterion, type)), [field], what)
    assert.equal(isCriterionComplete(criterion, type), false, what)
  }
  assert.deepEqual(Object.keys(criterionProblems(c({ field: 'points', operator: 'Is Between', value: '10', valueTo: '2' }), 'integer')), ['valueTo'])
})

test('a value that is not there yet is not a mistake, and the edges are allowed', () => {
  const orders = (patch: Partial<StoredCriterion>) => c({ category: 'Purchase Activity', field: 'Placed Orders', ...patch })
  assert.deepEqual(criterionProblems(orders({ frequency: 'Between', frequencyValue: '10' }), 'string'), {})
  assert.deepEqual(criterionProblems(c({ field: 'points', operator: 'Is Less Than', value: '-3' }), 'integer'), {})
  for (const ok of [
    orders({ frequency: 'Between', frequencyValue: '2', frequencyValueTo: '2' }),
    orders({ frequency: 'Equal To', frequencyValue: '0', recency: 'In The Past', recencyValue: '1' }),
    orders({ recency: 'Between', recencyValue: '2026-12-01', recencyValueTo: '2026-12-01' }),
    c({ category: 'Purchase Activity', field: 'Lifetime Value', monetaryOperator: 'At Least', monetaryValue: '1,000' }),
  ]) {
    assert.deepEqual(criterionProblems(ok, 'string'), {})
    assert.equal(isCriterionComplete(ok, 'string'), true)
  }
})

test('a segment needs a criterion in every rule', () => {
  assert.equal(emptyRules({ includeAllActive: false, rules: [] }), 1)
  assert.equal(emptyRules({ includeAllActive: true, rules: [{ connector: 'AND', criteria: [] }, { connector: 'AND', criteria: [c({})] }] }), 1)
  assert.equal(emptyRules({ includeAllActive: false, rules: [{ connector: 'AND', criteria: [c({})] }] }), 0)
})

test('who bought in the last days is about as many as the shop’s own orders say', () => {
  const orders = webOrderFacts()
  const buyers = (days: number, over = 0) => new Set(orders.filter((o) => o.daysAgo < days && o.total > over).map((o) => o.customer ?? `store ${o.id}`)).size
  const placed = (patch: Partial<StoredCriterion>) => c({ category: 'Purchase Activity', field: 'Placed Orders', recency: 'In The Past', ...patch })
  const over = { optionalFilters: ['Monetary Value'], monetaryValue: '250' }
  const near = (criterion: StoredCriterion, real: number) => {
    const count = criterionShare(criterion) * BUSINESS.contacts
    assert.ok(count > real * 0.6 && count < real * 1.6, `${summarizeCriterion(criterion, 'string')}: ${Math.round(count)}, and the orders say ${real}`)
  }
  for (const days of [14, 30, 60]) near(placed({ recencyValue: String(days) }), buyers(days))
  near(placed({ recencyValue: '60', ...over }), buyers(60, 250))
  // Those who did not buy are the others.
  const share = (patch: Partial<StoredCriterion>) => criterionShare(placed({ recencyValue: '60', ...patch }))
  assert.ok(Math.abs(share({}) + share({ frequency: 'Nothing' }) - 1) < 1e-9)
  assert.ok(share({ frequency: 'At Least', frequencyValue: '2' }) < share({}))
  // Counts that say the same, or the opposite, agree.
  const times = (frequency: string, n: number, to = 0) =>
    criterionShare(c({ category: 'Purchase Activity', field: 'Placed Orders', frequency, frequencyValue: String(n), frequencyValueTo: String(to) }))
  const same = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a} and ${b}`)
  for (const n of [0, 1, 2, 5]) same(times('Equal To', n) + times('Not Equal To', n), 1, `equal to ${n} or not`)
  same(times('Equal To', 0), times('Nothing', 0), 'none')
  same(times('Between', 0, 2), times('At Most', 2), 'up to 2')
  same(times('Equal To', 1) + times('At Least', 2), times('At Least Once', 0), 'once, or more often')
  assert.ok(times('Between', 2, 3) < times('Between', 2, 100))
  assert.ok(share({ frequency: 'Not Equal To', frequencyValue: '5' }) > 0.9)
  // The same days in other words.
  assert.equal(share({ recency: 'Less Than', recencyValue: '30' }), share({ recencyValue: '30' }))
  assert.equal(share({ recency: 'Between', recencyValue: '2026-11-01', recencyValueTo: '2026-11-30' }), share({ recencyValue: '30' }))
  const day = (ahead: number) => new Date(Date.now() + ahead * 86_400_000).toISOString().slice(0, 10)
  assert.equal(share({ recency: 'Between', recencyValue: day(-30), recencyValueTo: day(300) }), share({ recency: 'After', recencyValue: day(-30) }))
  assert.equal(share({ frequency: 'At Least', frequencyValue: '2', recencyValue: '1000' }), times('At Least', 2))
  assert.equal(share({ recency: 'On', recencyValue: '2026-11-01' }), share({ recency: 'Today' }))
})

test('small orders have their buyers too, and a higher amount moves the count the right way', () => {
  const orders = webOrderFacts()
  const rule = (monetaryOperator: string, monetaryValue: string) =>
    criterionShare(c({ category: 'Purchase Activity', field: 'Placed Orders', optionalFilters: ['Monetary Value'], monetaryOperator, monetaryValue }))
  const all = criterionShare(c({ category: 'Purchase Activity', field: 'Placed Orders' }))
  for (const amount of [50, 100, 250]) {
    const real = orders.filter((o) => o.total > amount).length / orders.length
    assert.ok(Math.abs(rule('Greater Than', String(amount)) / all - real) < 0.1, `over $${amount}: the orders say ${real}`)
  }
  assert.ok(rule('Not Equal To', '5000') > all * 0.9 && rule('At Most', '0') < rule('At Most', '1') + 1e-9)
  assert.ok(rule('Less Than', '25') < rule('Less Than', '50') && rule('Less Than', '50') < rule('Less Than', '500'))
})
