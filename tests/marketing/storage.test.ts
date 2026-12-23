import { test } from 'node:test'
import assert from 'node:assert/strict'
import { changedRows, isCampaign, marketingKey, readKept, withKeptRows, writeKept } from '../../src/marketing/storage.ts'
import type { Campaign } from '../../src/stores/useCampaigns.ts'

const metrics = { sent: 0, opens: 0, clicks: 0, unsubscribes: 0, revenue: 0 }
const row = (id: number, over: Partial<Campaign> = {}): Campaign =>
  ({ id, name: `Campaign ${id}`, folderId: null, status: 'Scheduled', sentDate: '2027-03-20', listName: 'VIP', metrics, ...over })
const through = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

test('samples nobody touched are not kept', () => {
  assert.deepEqual(changedRows([row(1), row(2)], [row(1), row(2)]), { rows: [], removed: [] })
})

test('a sample moved to a folder follows today; one scheduled again keeps its date', () => {
  const kept = through(changedRows([row(1, { folderId: 'f' }), row(2, { sentDate: '2026-12-30' })], [row(1), row(2)]))
  assert.deepEqual(kept.rows, [{ id: 1, folderId: 'f' }, { id: 2, sentDate: '2026-12-30' }])
  const aYearOn = [row(1, { sentDate: '2028-03-20' }), row(2, { sentDate: '2028-03-20' })]
  assert.deepEqual(withKeptRows(aYearOn, kept, isCampaign), [
    row(1, { folderId: 'f', sentDate: '2028-03-20' }), row(2, { sentDate: '2026-12-30' }),
  ])
})

test('a new campaign comes back first and whole, a deleted sample stays away', () => {
  const kept = through(changedRows([row(1), row(40)], [row(1), row(2)]))
  assert.deepEqual(kept, { rows: [{ ...row(40) }], removed: [2] })
  assert.deepEqual(withKeptRows([row(1), row(2)], kept, isCampaign), [row(40), row(1)])
})

test('odd values: an unreadable row is left out, an unreadable change leaves the sample as it came', () => {
  const kept = { rows: [{ id: 40, name: 'half a row' }, { id: 1, status: 'Nonsense' }, { id: 2, config: { name: 7 } }], removed: [] }
  assert.deepEqual(withKeptRows([row(1), row(2)], kept, isCampaign), [row(1), row(2)])
  for (const saved of ['', 'null', '[]', '7', '{', '{"rows":{},"removed":"x"}', '{"rows":[null,3,{"id":"1"}],"removed":["1"]}']) {
    assert.deepEqual(readKept({ getItem: () => saved, setItem: () => {} }, 'campaigns', '1'), { rows: [], removed: [] }, saved)
  }
})

test('each account and kind has its own record; blocked or full storage is told, not thrown', () => {
  const memory = new Map<string, string>()
  const storage = { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => { memory.set(k, v) } }
  assert.equal(writeKept(storage, 'journeys', '2000290', { rows: [], removed: [3] }), true)
  assert.deepEqual([...memory.keys()], [marketingKey('journeys', '2000290')])
  assert.deepEqual(readKept(storage, 'journeys', '2000290').removed, [3])
  assert.deepEqual(readKept(storage, 'journeys', '2000291').removed, [])
  const full = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('full') } }
  assert.equal(writeKept(full, 'journeys', '1', { rows: [], removed: [] }), false)
  assert.equal(writeKept(undefined, 'journeys', '1', { rows: [], removed: [] }), false)
  assert.deepEqual(readKept(full, 'journeys', '1'), { rows: [], removed: [] })
})
