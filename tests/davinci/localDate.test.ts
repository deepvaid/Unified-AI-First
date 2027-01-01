// West-of-UTC is where `new Date('YYYY-MM-DD')` puts an order on the previous day.
process.env.TZ = 'America/Los_Angeles'

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { localDateKey, localDayOf, parseLocalDateKey } from '../../src/utils/localDate.ts'
import { calendarDay, shortDate } from '../../src/utils/displayDate.ts'
import { escapeHtml } from '../../src/utils/escapeHtml.ts'

test('a date-only key is local midnight of that day, not the previous evening', () => {
  assert.equal(new Date('2026-09-29').getDate(), 28, 'the bug: date-only strings parse as UTC')
  const parsed = parseLocalDateKey('2026-09-29')
  assert.equal(parsed.getDate(), 29)
  assert.equal(parsed.getHours(), 0)
})

test('full timestamps pass through untouched; empty input is an invalid date', () => {
  assert.equal(parseLocalDateKey('2026-08-31T08:25:00Z').getTime(), new Date('2026-08-31T08:25:00Z').getTime())
  assert.ok(Number.isNaN(parseLocalDateKey('').getTime()))
  assert.ok(Number.isNaN(parseLocalDateKey(undefined).getTime()))
})

test('the day of a stored date: a day as it is, a full timestamp by the clock here', () => {
  assert.equal(localDayOf('2026-09-29'), '2026-09-29')
  assert.equal(localDayOf('2026-09-29T06:30:00.000Z'), '2026-09-28', 'still the evening before in Los Angeles')
  assert.equal(localDayOf('2026-09-29T07:30:00.000Z'), '2026-09-29')
  assert.equal(localDayOf(''), '')
})

test('keys round-trip, including across the DST changes', () => {
  for (const key of ['2026-01-01', '2026-03-08', '2026-03-09', '2026-11-01', '2026-11-02', '2026-12-31']) {
    assert.equal(localDateKey(parseLocalDateKey(key)), key)
  }
})

test('escapeHtml neutralises markup that chart tooltips build from user-authored names', () => {
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;')
  assert.equal(escapeHtml(`Bob's "Q3" & co`), 'Bob&#39;s &quot;Q3&quot; &amp; co')
  assert.equal(escapeHtml(undefined), '')
  assert.equal(escapeHtml(42), '42')
})

test('a short date is the day as written, in every time zone', () => {
  assert.equal(shortDate('2026-12-22'), 'Dec 22, 2026')
  assert.equal(shortDate('2026-01-05T12:00:00'), 'Jan 05, 2026')
  assert.equal(shortDate('not sent'), 'not sent')
})

test('an order or contact keeps its day in every time zone', () => {
  assert.equal(calendarDay('2026-12-22'), 'Dec 22, 2026')
  assert.equal(calendarDay('2026-01-05'), 'Jan 5, 2026')
  assert.equal(calendarDay(undefined), '—')
  assert.equal(calendarDay(null), '—')
})
