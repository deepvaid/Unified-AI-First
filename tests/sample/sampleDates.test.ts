import { test } from 'node:test'
import assert from 'node:assert/strict'
import { daysToNow, lastOccurrence, nextOccurrence, shiftDateKey, shiftDays } from '../../src/utils/sampleDates.ts'

const today = new Date(2026, 11, 1) // 1 Dec 2026, local

test('a seasonal send is this year’s once its day has passed, last year’s before, and today counts', () => {
  assert.equal(lastOccurrence('2025-11-22', today), '2026-11-22')
  assert.equal(lastOccurrence('2025-12-08', today), '2025-12-08')
  assert.equal(lastOccurrence('2026-07-28', today), '2026-07-28')
  assert.equal(lastOccurrence('2025-12-01', today), '2026-12-01')
})

test('something scheduled is always ahead of today', () => {
  assert.equal(nextOccurrence('2026-03-20', today), '2027-03-20')
  assert.equal(nextOccurrence('2026-12-24', today), '2026-12-24')
  assert.equal(nextOccurrence('2025-12-01', today), '2027-12-01')
})

test('the newest record of a set lands within a day before now, and the gaps between records stay', () => {
  const now = Date.parse('2026-12-01T10:00:00Z')
  const days = daysToNow('2026-08-31T08:25:00Z', now)
  assert.equal(days, 92)
  assert.equal(shiftDays('2026-08-31T08:25:00Z', days).toISOString(), '2026-12-01T08:25:00.000Z')
  assert.equal(shiftDays('2026-08-30T08:25:00Z', days).toISOString(), '2026-11-30T08:25:00.000Z')
  // A record later in the day than "now" stays in the past: it lands yesterday.
  assert.equal(shiftDays('2026-08-31T23:00:00Z', daysToNow('2026-08-31T23:00:00Z', now)).toISOString(), '2026-11-30T23:00:00.000Z')
})

test('a set whose newest record is already ahead of now is left where it is', () => {
  assert.equal(daysToNow('2027-01-01T00:00:00Z', Date.parse('2026-12-01T00:00:00Z')), 0)
})

test('a date key moves by whole days across a month end', () => {
  assert.equal(shiftDateKey('2026-07-10', 143), '2026-11-30')
  assert.equal(shiftDateKey('2026-05-29', 143), '2026-10-19')
})
