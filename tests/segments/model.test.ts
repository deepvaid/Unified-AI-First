import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  blankCriterion, countForModel, criterionShare, describeModel, estimateMatches, isCriterionComplete, modelKey, summarizeCriterion, toBuilderRules, toStoredRules,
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
