import { mock, test } from 'node:test'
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

// A Friday, Christmas Day. A follow-up asks the clock itself, so the clock says it too.
const NOW = new Date(2026, 11, 25, 11)
mock.timers.enable({ apis: ['Date'], now: NOW })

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

test('dictated and typed in a hurry: no apostrophe, a short day, the day before its month', () => all([
  ['what was last months revenue', NOVEMBER],
  ['how do this months sales compare to last months', `${THIS_MONTH} | vs ${NOVEMBER}`],
  ['show me the last 7 days of sales', '2026-12-19 2026-12-25'],
  ['how much did we make last week in store', '2026-12-14 2026-12-20 | in store'],
  ['sales on the 5th november', '2026-11-05 2026-11-05'],
  ['sales from the 1st to the 10th of november', '2026-11-01 2026-11-10'],
  ['revenue nov 1st through the 15th', '2026-11-01 2026-11-15'],
  ['sales from the 10th to the 20th of last month', '2026-11-10 2026-11-20'],
  ['how much did we make last thurs', '2026-12-24 2026-12-24'],
  ['how much did we make on 24th', '2026-12-24 2026-12-24'],
  ['how much did we make on the first of december', '2026-12-01 2026-12-01'],
  ['sales 1/11 to 30/11', NOVEMBER],
  ['how much have we made all year', '2026-01-01 2026-12-25'],
  ['how much have we made in the last year', '2025-12-26 2026-12-25'],
  ['how much did we make over black friday and cyber monday', '2026-11-27 2026-11-30'],
  ['how many orders came through today', '2026-12-25 2026-12-25'],
  ['how much money did we make yesterday', '2026-12-24 2026-12-24'],
  ['whats our turnover for last month', NOVEMBER],
]))

test('days and weeks beside a day, and since when', () => all([
  ['sales the day before christmas', '2026-12-24 2026-12-24'],
  ['sales the day after black friday', '2026-11-28 2026-11-28'],
  ['how much did we make in the two weeks before christmas', '2026-12-11 2026-12-24'],
  ['sales the week ending december 20', '2026-12-14 2026-12-20'],
  ['how much have we made since the weekend', '2026-12-19 2026-12-25'],
  ['sales since november last year', '2025-11-01 2026-12-25'],
]))

test('"the same day last week" and "the month before" are counted from the dates they are set beside', () => all([
  ['sales on monday compared to the same day last week', '2026-12-21 2026-12-21 | vs 2026-12-14 2026-12-14'],
  ['sales last week vs the previous week', '2026-12-14 2026-12-20 | vs 2026-12-07 2026-12-13'],
  ['sales last month compared to the previous month', `${NOVEMBER} | vs ${OCTOBER}`],
  ['sales in november vs the same time last year', `${NOVEMBER} | vs 2025-11-01 2025-11-30`],
  ['sales last weekend vs the weekend before', '2026-12-19 2026-12-20 | vs 2026-12-12 2026-12-13'],
  ['november this year vs november last year sales', `${NOVEMBER} | vs 2025-11-01 2025-11-30`],
]))

test('a time that is left over after a date was read is said, and no figure is given for the rest', () => {
  for (const [text, unread] of [
    ['sales in the first two weeks of december', 'the first two weeks of december'], ['sales the 2nd week of december', 'the 2nd week of december'], ['how much did we make yesterday morning', 'yesterday morning'],
    ['how much did we make on saturday night', 'on saturday night'], ['how much did we make between thanksgiving and christmas', 'thanksgiving'], ['sales in the days before christmas', 'the days before christmas'],
    ['helmet sales the first week of december', 'first week of december'], ['how much did we make on halloween', 'halloween'],
  ]) assert.equal(revenuePeriod(text!, NOW).unread, unread, text)
})

test('a name or a town is no mistyped month, and is named as what it cannot be split by', () => all([
  ['how much did we sell to marc', '2026-12-19 2026-12-25 | part: marc'],
  ['how much did we sell in augusta', '2026-12-19 2026-12-25 | part: augusta'],
  ['sales in new york last month', `${NOVEMBER} | part: new york`],
  ['sales of full face helmets last month', `${NOVEMBER} | part: full face helmets`],
  ['how much did sarah make in sales yesterday', '2026-12-24 2026-12-24 | part: sarah'],
  ['how much did we make excluding helmets last month', `${NOVEMBER} | part: helmets`],
  ['toronto store sales last month', `${NOVEMBER} | in store | part: toronto store`],
  ['how are sales at the moment', '2026-12-19 2026-12-25'],
]))

test('after refunds is net, after costs is profit, and before either is the plain figure', () => all([
  ['how much did we make after refunds last month', `net | ${NOVEMBER}`],
  ['revenue excluding tax last month', `net | ${NOVEMBER}`],
  ['revenue after fees last month', `profit | ${NOVEMBER}`],
  ['revenue before refunds last month', NOVEMBER],
  ['sales including tax last month', NOVEMBER],
]))

test('the next question keeps the dates, and a part of the shop stays one', () => {
  for (const [text, about, expected] of [
    ['what was the profit', 'how much did we make last month', `profit | ${NOVEMBER}`],
    ['and how much did we refund', 'how much did we make last month', `refunds | ${NOVEMBER}`],
    ['how much did we make', 'how many orders last week', '2026-12-14 2026-12-20'],
    ['and october', 'revenue from helmets last month', `${OCTOBER} | part: helmets`],
  ]) assert.equal(read(followOn(text!, about!)), expected, `${about} >> ${text}`)
})

test('a day that was to be left out is never the answer, and "until today" is from the start of it', () => {
  for (const [text, unread] of [['sales in november excluding black friday', 'excluding black friday'], ['sales last week except sunday', 'except sunday'], ['sales this month excluding today', 'excluding today'], ['sales christmas week', 'christmas week'], ['sales dec 23, 24 and 25', 'dec 23, 24 and 25']]) {
    assert.equal(revenuePeriod(text!, NOW).unread, unread, text)
  }
  all([
    ['how much did we make from october to today', '2026-10-01 2026-12-25'],
    ['sales november to date', '2026-11-01 2026-12-25'],
    ["what's our revenue this month as of today", THIS_MONTH],
    ['sales for the last 30 days including today', '2026-11-26 2026-12-25'],
  ])
})

test('two spans are both read whole, and the same period is the same days', () => all([
  ['sales december 1-7 vs december 8-14', '2026-12-01 2026-12-07 | vs 2026-12-08 2026-12-14'],
  ['sales from december 1 to december 24 compared to november 1 to november 24', '2026-12-01 2026-12-24 | vs 2026-11-01 2026-11-24'],
  ['sales week of dec 7 vs week of dec 14', '2026-12-07 2026-12-13 | vs 2026-12-14 2026-12-20'],
  ['revenue this month vs the same period last month', `${THIS_MONTH} | vs 2026-11-01 2026-11-25`],
  ['sales last month compared to the one before', `${NOVEMBER} | vs ${OCTOBER}`],
]))

test('a weekday or a weekend beside a day, and a dictated date', () => all([
  ['sales the monday after black friday', '2026-11-30 2026-11-30'],
  ['sales the friday before christmas', '2026-12-18 2026-12-18'],
  ['sales on the last friday of november', '2026-11-27 2026-11-27'],
  ['sales the weekend after black friday', '2026-11-28 2026-11-29'],
  ['sales the weekend before last', '2026-12-12 2026-12-13'],
  ['sales on november fifteenth', '2026-11-15 2026-11-15'],
  ['sales december fifth to december tenth', '2026-12-05 2026-12-10'],
  ['sales at the till yesterday', '2026-12-24 2026-12-24 | in store'],
]))

test('a country is a part, all of them together is the whole, and a tax return is no question about tax', () => all([
  ['US sales last month', `${NOVEMBER} | part: the US`],
  ['how much did we sell to the US last month', `${NOVEMBER} | part: the US`],
  ['how much did we make on orders over $100 last month', `${NOVEMBER} | part: over $100`],
  ['sales at all locations yesterday', '2026-12-24 2026-12-24'],
  ["i need last month's sales for my tax return", NOVEMBER],
]))
