import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dayToCome, jobAsked, orderNamed } from '../../src/davinci/jobs/ask.ts'

const NOW = new Date(2026, 11, 24, 15) // a Thursday
const asked = (text: string) => jobAsked(text, NOW)

test('an order is named by its number, as the latest, or by its customer', () => {
  const table: [string, ReturnType<typeof orderNamed>][] = [
    ['Where is order 128785?', { by: 'number', number: '128785' }],
    ['find #128785', { by: 'number', number: '128785' }],
    ['order number 1042', { by: 'number', number: '1042' }],
    ['show me POS-1042', { by: 'number', number: 'POS-1042' }],
    ['refund my last order', { by: 'latest' }],
    ["Show me Sarah's orders", { by: 'customer', name: 'Sarah' }],
    ['orders from Olivia Murphy', { by: 'customer', name: 'Olivia Murphy' }],
    ['What did Tobias Peterson order?', { by: 'customer', name: 'Tobias Peterson' }],
    ['orders by olivia@example.com', { by: 'customer', name: 'olivia@example.com' }],
    ['orders from last month', null],
    ['orders from Amazon', null],
    ['order 2 more scooters', null],
    ["today's orders", null],
  ]
  for (const [text, order] of table) assert.deepEqual(orderNamed(text), order, text)
})

test('finding, refunding and cancelling an order are told apart', () => {
  assert.deepEqual(asked('Where is order 1042?'), { job: 'find-order', order: { by: 'number', number: '1042' } })
  assert.deepEqual(asked('Refund order 1042'), { job: 'refund-order', order: { by: 'number', number: '1042' }, amount: null })
  assert.deepEqual(asked('Refund $25 on order 1042'), { job: 'refund-order', order: { by: 'number', number: '1042' }, amount: 25 })
  assert.deepEqual(asked('can you cancel my last order'), { job: 'cancel-order', order: { by: 'latest' }, amount: null })
  assert.deepEqual(asked('refund it'), { job: 'refund-order', order: null, amount: null })
  for (const text of ['How do I refund an order?', "How's revenue this week?", 'Cancel my campaign', 'How many orders did we get today?', 'What is our refund policy?', 'Create a segment of customers who placed an order']) assert.equal(asked(text), null, text)
})

test('a coupon says what it takes off, its code and how long it runs', () => {
  assert.deepEqual(asked('Create a coupon, 20% off until Sunday'), { job: 'new-coupon', off: { type: 'Percentage', value: 20 }, code: null, starts: '2026-12-24', ends: '2026-12-27', unread: null })
  assert.deepEqual(asked('Make a discount code SUMMER15 for 15 percent off for two weeks'), { job: 'new-coupon', off: { type: 'Percentage', value: 15 }, code: 'SUMMER15', starts: '2026-12-24', ends: '2027-01-06', unread: null })
  assert.deepEqual(asked('I need a $10 off voucher this weekend'), { job: 'new-coupon', off: { type: 'Fixed', value: 10 }, code: null, starts: '2026-12-26', ends: '2026-12-27', unread: null })
  assert.deepEqual(asked('create a coupon'), { job: 'new-coupon', off: null, code: null, starts: '2026-12-24', ends: null, unread: null })
  assert.equal((asked('Create a coupon 10% off until the big party') as { unread: string }).unread, 'the big party')
  for (const text of ['How do I create a coupon?', 'What coupons are running?', 'Send a campaign about our coupon', 'Create a campaign with a 20% coupon', 'Create a segment of people who used a coupon']) assert.equal(asked(text), null, text)
})

test('a date to come is the next one, and one that does not exist is none', () => {
  const table: [string, string | null][] = [
    ['Sunday', '2026-12-27'], ['thursday', '2026-12-31'], ['31 December', '2026-12-31'], ['Jan 5', '2027-01-05'], ['12/31', '2026-12-31'],
    ['the end of the month', '2026-12-31'], ['tomorrow', '2026-12-25'], ['February 30', null], ['someday', null], ['Dec 24', '2026-12-24'],
  ]
  for (const [text, day] of table) assert.equal(dayToCome(text, NOW), day, text)
})

test('what is running low is listed, and what to do about it is a question', () => {
  for (const text of ['Which products are running low?', "What's low on stock?", 'show me low stock products', 'Are we running out of anything?', 'What is running low']) assert.deepEqual(asked(text), { job: 'low-stock' }, text)
  for (const text of ['What should I do about low stock?', 'How do I set a low stock alert?', 'Send an email about products running low', 'Which of those is low on stock?', 'How is my stock?']) assert.equal(asked(text), null, text)
})
