import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaultColorGroups, productColors, unmappedColors, withColor, withoutColor } from '../../src/merchandising/colorMapping.ts'

const colors = productColors([
  { color: 'Heather Grey' }, { color: 'charcoal grey' }, { color: '', colors: ['Sand', 'Navy', 'Heather grey'] }, { color: 'Moonbeam' },
])

test('every colour name once, A–Z', () => {
  assert.deepEqual(colors, ['charcoal grey', 'Heather Grey', 'Moonbeam', 'Navy', 'Sand'])
})

test('groups to start from: one per family, a name with no colour left unmapped', () => {
  const groups = defaultColorGroups(colors, 's1')
  assert.deepEqual(groups.map((g) => [g.name, g.colors]), [['Grey', ['charcoal grey', 'Heather Grey']], ['Navy', ['Navy']], ['Sand', ['Sand']]])
  assert.equal(groups[0]!.hex, '#8a8d91')
  assert.deepEqual(unmappedColors(colors, groups), ['Moonbeam'])
})

test('a colour lives in one group: adding it moves it', () => {
  const groups = defaultColorGroups(colors, 's1')
  const moved = withColor(groups, 'cg-navy', 'heather grey')
  assert.deepEqual(moved.find((g) => g.id === 'cg-grey')!.colors, ['charcoal grey'])
  assert.deepEqual(moved.find((g) => g.id === 'cg-navy')!.colors, ['Navy', 'heather grey'])
  const removed = withoutColor(moved, 'cg-navy', 'Navy')
  assert.deepEqual(removed.find((g) => g.id === 'cg-navy')!.colors, ['heather grey'])
  assert.deepEqual(unmappedColors(colors, removed), ['Moonbeam', 'Navy'])
})
