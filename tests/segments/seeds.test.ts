import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seedSegments } from '../../src/segments/seeds.ts'
import { isCriterionComplete, standardFieldType, summarizeCriterion } from '../../src/segments/model.ts'

test('every sample segment opens in the builder with complete rules', () => {
  const segments = seedSegments()
  assert.equal(segments.length, 12)
  for (const s of segments) {
    assert.ok(s.nextGen && s.nextGen.rules.length > 0, s.name)
    for (const rule of s.nextGen.rules) {
      for (const c of rule.criteria) assert.ok(isCriterionComplete(c, standardFieldType(c.field)), `${s.name}: ${c.field}`)
    }
  }
})

test('Repeat Buyers is two or more orders, as its description says', () => {
  const repeat = seedSegments().find((s) => s.name === 'Repeat Buyers')!
  assert.equal(repeat.count, 5621)
  const [c] = repeat.nextGen!.rules[0]!.criteria
  assert.equal(summarizeCriterion(c!, 'string'), 'Placed Orders · at least 2 times · at any time')
})

test('ids are unique and each call gives fresh objects', () => {
  const a = seedSegments()
  assert.equal(new Set(a.map((s) => s.id)).size, a.length)
  a[0]!.name = 'changed'
  assert.equal(seedSegments()[0]!.name, 'High Value Customers')
})
