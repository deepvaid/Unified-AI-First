import { test } from 'node:test'
import assert from 'node:assert/strict'
import { revenuePeriod } from '../../src/davinci/revenuePeriod.ts'
import { getDateWindow } from '../../src/stores/dashboards/period.ts'
import { isoDate } from '../../src/segments/describedDates.ts'

// A Wednesday.
const NOW = new Date(2026, 11, 23, 15, 30)
const read = (text: string, now = NOW) => {
  const period = revenuePeriod(text, now)
  const window = getDateWindow(period.filters, now)
  return [period.phrase, isoDate(window.currentStart), isoDate(window.currentEnd)]
}

test('the dates a revenue question names are the ones it is answered for', () => {
  const table: Array<[string, string, string, string]> = [
    ['What was revenue last month?', 'last month', '2026-11-01', '2026-11-30'],
    ['How much did we make today?', 'today', '2026-12-23', '2026-12-23'],
    ['revenue yesterday', 'yesterday', '2026-12-22', '2026-12-22'],
    ['Revenue this month', 'this month so far', '2026-12-01', '2026-12-23'],
    ["What's revenue this quarter?", 'this quarter so far', '2026-10-01', '2026-12-23'],
    ['How are sales this year?', 'this year so far', '2026-01-01', '2026-12-23'],
    ['sales ytd', 'this year so far', '2026-01-01', '2026-12-23'],
    ['How much did we make last week?', 'last week', '2026-12-14', '2026-12-20'],
    ['What was revenue last quarter?', 'last quarter', '2026-07-01', '2026-09-30'],
    ['What was revenue last year?', 'last year', '2025-01-01', '2025-12-31'],
    ['What was revenue in November?', 'in November', '2026-11-01', '2026-11-30'],
    ['Revenue in the month of May', 'in May', '2026-05-01', '2026-05-31'],
    ['What is revenue in December?', 'in December so far', '2026-12-01', '2026-12-23'],
    ['What was revenue in 2026?', 'this year so far', '2026-01-01', '2026-12-23'],
    ['What was revenue in December 2025?', 'in December 2025', '2025-12-01', '2025-12-31'],
    ['Revenue in the last 30 days', 'in the last 30 days', '2026-11-24', '2026-12-23'],
    ['revenue for the past 3 months', 'in the last 90 days', '2026-09-25', '2026-12-23'],
    ['sales since 1 December', 'since Dec 1', '2026-12-01', '2026-12-23'],
    ['revenue between 1 October and 15 November', 'from Oct 1 to Nov 15', '2026-10-01', '2026-11-15'],
    ['How much did we make on 5 December?', 'on Dec 5', '2026-12-05', '2026-12-05'],
    ['What was revenue over Black Friday?', 'from Black Friday to Cyber Monday', '2026-11-27', '2026-11-30'],
    ['How does this month compare to last month?', 'this month so far', '2026-12-01', '2026-12-23'],
    ['How were sales last weekend?', 'last weekend', '2026-12-19', '2026-12-20'],
    ['What was revenue on Friday?', 'on Friday, Dec 18', '2026-12-18', '2026-12-18'],
    ['revenue last Wednesday', 'on Wednesday, Dec 16', '2026-12-16', '2026-12-16'],
    ['Sales on 12/10', 'on Dec 10', '2026-12-10', '2026-12-10'],
    ['Sales on 12/24', 'on Dec 24, 2025', '2025-12-24', '2025-12-24'],
    ['revenue in Q3', 'in Q3 2026', '2026-07-01', '2026-09-30'],
    ['revenue in q4', 'in Q4 2026', '2026-10-01', '2026-12-23'],
    ['sales on Christmas', 'on Dec 25, 2025', '2025-12-25', '2025-12-25'],
    ['Sales in the last 24 hours', 'today', '2026-12-23', '2026-12-23'],
    ['Sales since Monday', 'since Dec 21', '2026-12-21', '2026-12-23'],
    ['Revenue from Monday to Wednesday', 'from Dec 21 to Dec 23', '2026-12-21', '2026-12-23'],
    ['sales from Friday to Tuesday', 'from Dec 18 to Dec 22', '2026-12-18', '2026-12-22'],
    ['Sales from 12/1 to 12/7', 'from Dec 1 to Dec 7', '2026-12-01', '2026-12-07'],
    ['sales 12/1-12/7', 'from Dec 1 to Dec 7', '2026-12-01', '2026-12-07'],
    ['Sales in December last year', 'in December 2025', '2025-12-01', '2025-12-31'],
    ['revenue last December', 'in December 2025', '2025-12-01', '2025-12-31'],
    ['December 14 last year', 'on Dec 14, 2025', '2025-12-14', '2025-12-14'],
    ['sales on Monday of last week', 'on Dec 14', '2026-12-14', '2026-12-14'],
    ['Revenue for November', 'in November', '2026-11-01', '2026-11-30'],
    ['What were November sales?', 'in November', '2026-11-01', '2026-11-30'],
    ['revenue 3 days ago', 'on Dec 20', '2026-12-20', '2026-12-20'],
    ['Dec 10 sales', 'on Dec 10', '2026-12-10', '2026-12-10'],
    ['revenue 2025', 'in 2025', '2025-01-01', '2025-12-31'],
    ['revenue december 2025', 'in December 2025', '2025-12-01', '2025-12-31'],
  ]
  for (const [text, ...want] of table) assert.deepEqual(read(text), want, text)
})

test('with no period named, or "this week", it is the last 7 days', () => {
  for (const text of ["How's revenue?", "How's revenue this week?", 'how much did we make', 'may I see revenue?']) {
    assert.deepEqual(read(text), ['in the last 7 days', '2026-12-17', '2026-12-23'], text)
  }
})

test('last month in January is December of the year before', () => {
  assert.deepEqual(read('revenue last month', new Date(2027, 0, 5)), ['last month', '2026-12-01', '2026-12-31'])
  assert.deepEqual(read('revenue last quarter', new Date(2027, 0, 5)), ['last quarter', '2026-10-01', '2026-12-31'])
})

test('on a weekend, "this weekend" is the one under way and "last weekend" the one before', () => {
  const sunday = new Date(2026, 11, 20, 11)
  assert.deepEqual(read('sales this weekend', sunday), ['this weekend', '2026-12-19', '2026-12-20'])
  assert.deepEqual(read('sales last weekend', sunday), ['last weekend', '2026-12-12', '2026-12-13'])
  const saturday = new Date(2026, 11, 19, 11)
  assert.deepEqual(read('sales this weekend', saturday), ['this weekend', '2026-12-19', '2026-12-19'])
})

test('a time of the year it does not know is named, not quietly answered for another', () => {
  assert.equal(revenuePeriod('revenue last summer', NOW).unread, 'last summer')
  assert.equal(revenuePeriod('sales over Easter', NOW).unread, 'over easter')
  assert.equal(revenuePeriod('revenue in the first week of December', NOW).unread, 'first week of december')
  assert.equal(revenuePeriod('revenue 2 weeks ago', NOW).unread, '2 weeks ago')
  assert.equal(revenuePeriod('revenue this week', NOW).unread, undefined)
  assert.equal(revenuePeriod('sales in 13/45', NOW).unread, undefined)
})

test('a comparison names both of its periods, and the first one is this week when it says so', () => {
  const pair = (text: string) => { const period = revenuePeriod(text, NOW); return [period.phrase, period.against?.phrase ?? null] }
  assert.deepEqual(pair("How's revenue this week compared to last week?"), ['in the last 7 days', null])
  assert.deepEqual(pair('Compare sales in October and November'), ['in October', 'in November'])
  assert.deepEqual(pair('revenue this month vs last month'), ['this month so far', 'last month'])
  assert.deepEqual(pair('Compare revenue on Black Friday with last weekend'), ['from Black Friday to Cyber Monday', 'last weekend'])
  // Two dates without a comparison are one period, or the first of them.
  assert.deepEqual(pair('Revenue between December 1 and December 10'), ['from Dec 1 to Dec 10', null])
  assert.deepEqual(pair("How's revenue this week?"), ['in the last 7 days', null])
})
