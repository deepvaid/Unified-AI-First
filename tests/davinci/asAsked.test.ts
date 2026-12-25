import { test } from 'node:test'
import assert from 'node:assert/strict'
import { followOn, inOwnDates } from '../../src/davinci/followOn.ts'
import { beyondTotal } from '../../src/davinci/figureScope.ts'
import { moneyAsked } from '../../src/davinci/moneyAsked.ts'
import { routePrompt } from '../../src/davinci/promptRouting.ts'
import { revenuePeriod, type RevenuePeriod } from '../../src/davinci/revenuePeriod.ts'
import { revenueSource } from '../../src/davinci/revenueSource.ts'
import { getDateWindow } from '../../src/stores/dashboards/period.ts'
import { isoDate } from '../../src/segments/describedDates.ts'
import { ctx } from './fixtures.ts'

// A Friday, Christmas Day.
const NOW = new Date(2026, 11, 25, 11)

const days = ({ filters }: RevenuePeriod) => {
  const { currentStart, currentEnd } = getDateWindow(filters, NOW)
  return `${isoDate(currentStart)} ${isoDate(currentEnd)}`
}
/** What a question is read as: the figure, its days, what it is set beside, the sales channel, and the part it cannot split. */
const read = (text: string): string => {
  const route = routePrompt(text, ctx({ onDashboard: false }))
  if (route.lane !== 'intent' || route.intent !== 'revenue') return route.lane === 'intent' ? route.intent : route.lane
  const period = revenuePeriod(text, NOW)
  const figure = moneyAsked(text)
  const beyond = figure ? null : beyondTotal(text, NOW)
  return [figure, period.unread ? `? ${period.unread}` : days(period), period.against && `vs ${days(period.against)}`, revenueSource(text).phrase, beyond && `${beyond.kind}: ${beyond.what}`].filter(Boolean).join(' | ')
}
const all = (table: Array<[string, string]>) => { for (const [text, expected] of table) assert.equal(read(text), expected, text) }

const NOVEMBER = '2026-11-01 2026-11-30'
const OCTOBER = '2026-10-01 2026-10-31'
const THIS_MONTH = '2026-12-01 2026-12-25'

test('the plainest ways to ask give the figure: a possessive, a filler word, the name of the shop', () => all([
  ["What's today's revenue?", '2026-12-25 2026-12-25'],
  ["what was last month's revenue", NOVEMBER],
  ["monday's sales", '2026-12-21 2026-12-21'],
  ["amazon's sales last month", `${NOVEMBER} | from Amazon`],
  ['have we made any sales today?', '2026-12-25 2026-12-25'],
  ['gimme sales for yesterday', '2026-12-24 2026-12-24'],
  ['i need to know revenue for last month', NOVEMBER],
  ['sales for the month of november', NOVEMBER],
  ['revenue for all products last month', NOVEMBER],
  ['Scooter Village sales last month', NOVEMBER],
  ['one last question, what were sales in november', NOVEMBER],
  ['my store sales today', '2026-12-25 2026-12-25'],
  ['how many orders came through yesterday', '2026-12-24 2026-12-24'],
  ['how did we do last week', '2026-12-14 2026-12-20'],
]))

test('what a total cannot be split by is named', () => all([
  ['how much did we make on merch in november', `${NOVEMBER} | part: merch`],
  ['how much did we sell to jane last month', `${NOVEMBER} | part: jane`],
  ['sales of sturdy boots last month', `${NOVEMBER} | part: sturdy boots`],
  ['how much did we make selling helmets last month', `${NOVEMBER} | part: helmets`],
  ['how many orders used a coupon last month', `${NOVEMBER} | part: used a coupon`],
  ['how many orders over $100 last month', `${NOVEMBER} | part: over $100`],
  ['how many orders did olivia murphy place this year', '2026-01-01 2026-12-25 | part: olivia murphy'],
]))

test('another subject is not answered with revenue', () => {
  for (const text of ['how did we do on tickets last week', 'how did we do on open rates last month', 'how did we do on ads last month', 'which channel had the most sales last month', 'which product had the most sales last month', 'profit in canada last month']) {
    assert.equal(read(text), 'gemini', text)
  }
  assert.equal(read('how did we do on profit last month'), `profit | ${NOVEMBER}`)
})

test('a range is read whole, with the year it names', () => all([
  ['sales from dec 1 to dec 10, 2025', '2025-12-01 2025-12-10'],
  ['sales between december 1 2026 and december 10 2026', '2026-12-01 2026-12-10'],
  ['sales from december 20 to january 5', '2025-12-20 2026-01-05'],
  ['sales since the 1st', THIS_MONTH],
  ['refunds since the 1st', `refunds | ${THIS_MONTH}`],
  ['sales between the 1st and the 15th', '2026-12-01 2026-12-15'],
  ['sales on the 24th and 25th', '2026-12-24 2026-12-25'],
  ['sales on the 24th and 25th of december', '2026-12-24 2026-12-25'],
  ['sales since the beginning of november', '2026-11-01 2026-12-25'],
  ['sales since the beginning of the year', '2026-01-01 2026-12-25'],
  ['sales jan to mar', '2026-01-01 2026-03-31'],
  ['sales june-august', '2026-06-01 2026-08-31'],
  ['sales in december until yesterday', '2026-12-01 2026-12-24'],
  ['sales from november to yesterday', '2026-11-01 2026-12-24'],
  ['sales this month until today', THIS_MONTH],
  ['sales before november', '2026-01-01 2026-10-31'],
  ['sales since last week', '2026-12-14 2026-12-25'],
  ['sales in the last 30 days from Amazon', '2026-11-26 2026-12-25 | from Amazon'],
]))

test('one day is one day, however it is written', () => all([
  ['sales on Monday, December 21', '2026-12-21 2026-12-21'],
  ['sales on friday december 18', '2026-12-18 2026-12-18'],
  ['sales on 13/12/2026', '2026-12-13 2026-12-13'],
  ['sales on 12/13/2026', '2026-12-13 2026-12-13'],
  ['sales on 10.12.2026', '2026-12-10 2026-12-10'],
  ['sales 2026-12-10', '2026-12-10 2026-12-10'],
  ['sales Nov. 27', '2026-11-27 2026-11-27'],
  ['how did Cyber Monday go?', '2026-11-30 2026-11-30'],
  ['sales on black friday last year', '2025-11-28 2025-11-28'],
  ['sales this time last week', '2026-12-18 2026-12-18'],
]))

test('two periods are set side by side when they are compared, and only then', () => all([
  ['which was better for sales, october or november', `${OCTOBER} | vs ${NOVEMBER}`],
  ['which month was better for sales october or november', `${OCTOBER} | vs ${NOVEMBER}`],
  ["what's the difference between october and november sales", `${OCTOBER} | vs ${NOVEMBER}`],
  ['is revenue up on last month', `${THIS_MONTH} | vs ${NOVEMBER}`],
  ['has revenue gone up since last month', `${THIS_MONTH} | vs ${NOVEMBER}`],
  ['sales yesterday vs a week earlier', '2026-12-24 2026-12-24 | vs 2026-12-17 2026-12-17'],
  ['refunds vs sales last month', `refunds | ${NOVEMBER}`],
]))

test('a channel is left out when it is, and dates that cannot be placed are said', () => all([
  ['sales not including amazon last month', `${NOVEMBER} | without Amazon`],
  ['sales outside amazon last month', `${NOVEMBER} | without Amazon`],
  ['non-amazon sales last month', `${NOVEMBER} | without Amazon`],
  ['how much did we make a week ago', '? a week ago'],
]))

test('a follow-up keeps the figure, the channel and the way it was asked', () => {
  for (const [text, about, expected] of [
    ['compared to october', 'net revenue last month', `net | ${NOVEMBER} | vs ${OCTOBER}`],
    ['compared to october', 'how much did we refund last month', `refunds | ${NOVEMBER} | vs ${OCTOBER}`],
    ['vs october', 'revenue last month', `${NOVEMBER} | vs ${OCTOBER}`],
    ['on amazon', 'sales december 1 to 10 last year', '2025-12-01 2025-12-10 | from Amazon'],
    ['and last month', 'what was our best sales day this month', `${NOVEMBER} | best: best sales day`],
  ]) assert.equal(read(followOn(text!, about!)), expected, `${about} >> ${text}`)
  assert.match(followOn('can you chart that', 'how many orders last month'), /\borders\b.*\blast month\b.*\bchart\b/)
  assert.match(followOn('as a chart', 'amazon sales last month'), /from Amazon last month as a chart$/)
  assert.equal(followOn('how many orders was that', 'net revenue last month'), 'How many orders last month')
})

test('a request the advisor wrote out keeps the merchant’s own dates, and everything else it says', () => {
  assert.equal(inOwnDates('Revenue from helmets in the last 30 days', 'how much did we mke from helmts last month', NOW), 'revenue from helmets last month')
  assert.equal(inOwnDates('What was my average order value in the last 30 days?', 'wat was are avrage ordr value last month', NOW), 'what was my average order value last month?')
  assert.equal(inOwnDates('How many orders last month', 'hw many ordrs last month', NOW), 'How many orders last month')
  // No dates of their own, or a comparison: the advisor's words stand.
  assert.equal(inOwnDates('Revenue in the last 30 days', 'how is it going', NOW), 'Revenue in the last 30 days')
})
