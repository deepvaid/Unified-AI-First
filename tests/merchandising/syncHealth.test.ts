import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lastSyncs, pipelineOf } from '../../src/merchandising/syncHealth.ts'

const NOW = new Date(2026, 11, 25, 15, 20).getTime()
const HOUR = 3_600_000
const store = (over = {}) => ({ channelId: 'a-store', works: true, recordedAt: new Date(NOW - 200 * 24 * HOUR).toISOString(), ...over })

test('a store whose syncs work synced within the hour, and in full last night', () => {
  const { last, full } = lastSyncs(store(), NOW)
  assert.ok(NOW - Date.parse(last!) >= 0 && NOW - Date.parse(last!) < HOUR)
  assert.equal(new Date(full!).getHours(), 2)
  assert.ok(NOW - Date.parse(full!) < 24 * HOUR)
  // Before two in the morning, the night before.
  const early = new Date(2026, 11, 25, 1, 0).getTime()
  assert.equal(new Date(lastSyncs(store(), early).full!).getDate(), 24)
})

test('a store connected or synced a moment ago says that moment', () => {
  const recordedAt = new Date(NOW - 1000).toISOString()
  assert.deepEqual(lastSyncs(store({ recordedAt }), NOW), { last: recordedAt, full: recordedAt })
})

test('a store whose sync fails keeps the last one that worked, and one never connected has none', () => {
  const failing = store({ works: false })
  assert.deepEqual(lastSyncs(failing, NOW), { last: failing.recordedAt, full: failing.recordedAt })
  assert.deepEqual(lastSyncs(store({ recordedAt: undefined }), NOW), {})
})

test('while syncs fail the pipeline says where, and search goes on', () => {
  assert.ok(pipelineOf(true).every(({ status }) => status === 'Active'))
  assert.deepEqual(Object.fromEntries(pipelineOf(false).map(({ stage, status }) => [stage, status])), { 'Feed pull': 'Error', Webhooks: 'Active', 'Active sync': 'Paused', 'Search engine': 'Active' })
})
