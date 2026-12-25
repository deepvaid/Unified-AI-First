import { test } from 'node:test'
import assert from 'node:assert/strict'
import { copiedFor, isAsStarted, withoutUntouched, withUntouched } from '../../src/merchandising/sampleRows.ts'

const row = (id: string, start: string) => ({ id, channelId: 'a', start })

test('only what someone changed is kept: an untouched row follows today’s sample', () => {
  const december = [row('gifts', '2026-12-09'), row('summer', '2026-06-01'), row('old', '2026-01-01')]
  const kept = withoutUntouched([december[0], row('summer', '2026-07-01'), row('mine', '2026-12-20'), december[2]], december)
  assert.deepEqual(kept, [{ id: 'gifts', channelId: 'a', sample: true }, row('summer', '2026-07-01'), row('mine', '2026-12-20'), { id: 'old', channelId: 'a', sample: true }])
  // In March the sample is dated from March, and one of its rows is gone.
  const march = [row('gifts', '2027-03-01'), row('summer', '2026-09-01')]
  assert.deepEqual(withUntouched(kept, march), [march[0], row('summer', '2026-07-01'), row('mine', '2026-12-20')])
  assert.ok(isAsStarted(december, december))
  assert.equal(isAsStarted(december.slice(1), december), false)
})

test('a copy for another store has ids of its own, wherever one row names another', () => {
  const copy = copiedFor('b', {
    collections: [{ id: 'c1', channelId: 'a' }],
    pinningRules: [{ id: 'pin1', channelId: 'a', collectionId: 'c1', pinnedProductIds: ['p1'] }],
    campaigns: [{ id: 'camp', channelId: 'a', rules: [{ id: 'r1', collectionIds: ['c1', 'made-later'] }] }],
  })
  assert.deepEqual(copy, {
    collections: [{ id: 'c1@b', channelId: 'b' }],
    pinningRules: [{ id: 'pin1@b', channelId: 'b', collectionId: 'c1@b', pinnedProductIds: ['p1'] }],
    campaigns: [{ id: 'camp@b', channelId: 'b', rules: [{ id: 'r1', collectionIds: ['c1@b', 'made-later'] }] }],
  })
})
