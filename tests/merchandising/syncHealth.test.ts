import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SAMPLE_INCIDENTS, countHistory, lastSyncs, lossText, lostNow, pipelineOf, syncStateOf } from '../../src/merchandising/syncHealth.ts'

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

test('a store’s state: failed before late, late before missing, and a few missing products are no alarm', () => {
  const last = new Date(NOW - HOUR).toISOString(), old = new Date(NOW - 25 * HOUR).toISOString()
  const state = (over = {}) => syncStateOf({ works: true, last, indexed: 24, expected: 24, ...over }, NOW)
  assert.equal(state(), 'healthy')
  assert.equal(state({ indexed: 22 }), 'healthy')
  assert.equal(state({ indexed: 21 }), 'missing')
  assert.equal(state({ indexed: 17, last: old }), 'late')
  assert.equal(state({ works: false, last: old, indexed: 17 }), 'failed')
  assert.equal(state({ indexed: 0, expected: 0 }), 'healthy')
})

test('a sync brings back what only the store’s silence kept out; the rest says what to do', () => {
  const incident = SAMPLE_INCIDENTS['shopify-fashion']
  assert.equal(lostNow(incident, false).length, 7)
  assert.deepEqual(lostNow(incident, true).map(({ reason }) => reason), ['no_image', 'no_price'])
  assert.deepEqual(lostNow(undefined, false), [])
  for (const { reason } of incident!.lost) assert.match(Object.values(lossText(reason, 'Shopify')).join(' '), /Shopify/)
})

test('two weeks of products in search: whole until the day it broke, then what is there now', () => {
  const counts = countHistory({ total: 24, lostThen: 7, indexed: 22 }, NOW)
  assert.deepEqual(counts.map(({ count }) => count), [...Array(12).fill(24), 17, 22])
  assert.equal(counts[13]!.date.getDate(), 25)
})
