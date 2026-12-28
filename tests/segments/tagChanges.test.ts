import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isTagChanges, packIds, unpackIds, type TagChange } from '../../src/segments/tagChanges.ts'

test('contact numbers come back as they were packed, and take little room', () => {
  for (const ids of [[], [0], [1, 2, 3], [7, 8, 15, 16, 53999], Array.from({ length: 45_000 }, (_, at) => at + 1)]) assert.deepEqual(unpackIds(packIds(ids)), ids)
  assert.deepEqual(unpackIds(packIds([9, 3, 9])), [3, 9], 'each once, in order')
  assert.ok(packIds(Array.from({ length: 54_000 }, (_, at) => at)).length < 10_000)
  assert.deepEqual(unpackIds('not packed %%'), [])
})

test('what the browser kept is checked before it is used', () => {
  const change: TagChange = { id: 'a-0', account: '', tag: 'Gold', on: true, isNew: true, day: '2026-12-28', who: packIds([1, 2]), count: 2 }
  assert.ok(isTagChanges([]) && isTagChanges([change]))
  for (const wrong of [null, {}, 'x', [null], [{ ...change, tag: 7 }], [{ ...change, on: 'yes' }], [{ ...change, count: 1.5 }], [{ ...change, who: undefined }]]) assert.equal(isTagChanges(wrong), false, JSON.stringify(wrong))
})
