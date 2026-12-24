import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerJob, dayToCome, jobAsked, orderNamed } from '../../src/davinci/jobs/ask.ts'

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
    ["Refund Sarah's last order", { by: 'customer', name: 'Sarah', latest: true }],
    ['find the last order from Tom', { by: 'customer', name: 'Tom', latest: true }],
    ["What's the status of Olivia's order?", { by: 'customer', name: 'Olivia' }],
    ["Has Olivia's order shipped?", { by: 'customer', name: 'Olivia' }],
    ["Track Olivia Murphy's order", { by: 'customer', name: 'Olivia Murphy' }],
    ['show me sales order 128785', { by: 'number', number: '128785' }],
    ['Orders by status', null], ['orders by day', null], ["Show Monday's orders", null], ['check orders for fraud', null],
    ['Black Friday sale 2025 results', null], ['show me sales 2025 by month', null], ['orders 2025', null],
    ['customers with orders over 100', null], ['Is SKU-10442 low?', null], ['What is the price of the VX-500?', null],
    ['Order 200 more helmets from the supplier', null], ['call it RX-500', null], ['Promote our summer sale 2026', null],
  ]
  for (const [text, order] of table) assert.deepEqual(orderNamed(text), order, text)
})

test('finding, refunding and cancelling an order are told apart', () => {
  assert.deepEqual(asked('Where is order 1042?'), { job: 'find-order', order: { by: 'number', number: '1042' } })
  assert.deepEqual(asked('Refund order 1042'), { job: 'refund-order', order: { by: 'number', number: '1042' }, amount: null })
  assert.deepEqual(asked('Refund $25 on order 1042'), { job: 'refund-order', order: { by: 'number', number: '1042' }, amount: 25 })
  assert.deepEqual(asked('can you cancel my last order'), { job: 'cancel-order', order: { by: 'latest' }, amount: null })
  assert.deepEqual(asked('refund it'), { job: 'refund-order', order: null, amount: null })
  assert.deepEqual(asked('Refund half of order 128785'), { job: 'refund-order', order: { by: 'number', number: '128785' }, amount: null, part: 0.5 })
  assert.deepEqual(asked('refund the shipping on order 128785'), { job: 'refund-order', order: { by: 'number', number: '128785' }, amount: null, part: 'shipping' })
  for (const text of ['Cancel it', 'cancel this campaign', 'Cancel the summer sale', 'How do I refund an order?', "How's revenue this week?", 'Cancel my campaign', 'How many orders did we get today?', 'What is our refund policy?', 'Create a segment of customers who placed an order']) assert.equal(asked(text), null, text)
})

/** A coupon with nothing said beside what is given. */
const coupon = (said: object) => ({ job: 'new-coupon', off: null, code: null, starts: '2026-12-24', ends: null, unread: null, limit: null, freeShipping: false, unused: [], ...said })
const percent = (value: number) => ({ type: 'Percentage', value })
const dollars = (value: number) => ({ type: 'Fixed', value })

test('a coupon says what it takes off, its code and how long it runs', () => {
  const table: [string, object][] = [
    ['Create a coupon, 20% off until Sunday', { off: percent(20), ends: '2026-12-27' }],
    ['Make a discount code SUMMER15 for 15 percent off for two weeks', { off: percent(15), code: 'SUMMER15', ends: '2027-01-06' }],
    ['I need a $10 off voucher this weekend', { off: dollars(10), starts: '2026-12-26', ends: '2026-12-27' }],
    ['create a coupon', {}],
    ['Create a coupon SUMMER10 for 10% off', { off: percent(10), code: 'SUMMER10' }],
    ['Create a 10% coupon named welcome', { off: percent(10), code: 'WELCOME' }],
    ['Create a 15% coupon from Monday to Friday', { off: percent(15), starts: '2026-12-28', ends: '2027-01-01' }],
    ['Create a 15% coupon for next week', { off: percent(15), starts: '2026-12-28', ends: '2027-01-03' }],
    ['Create a 15% coupon for January', { off: percent(15), starts: '2027-01-01', ends: '2027-01-31' }],
    ['Create a 15% coupon for 48 hours', { off: percent(15), ends: '2026-12-25' }],
    ['Create a 15% off coupon, tonight only', { off: percent(15), ends: '2026-12-24' }],
    ['Create a coupon 10% off until the big party', { off: percent(10), unread: 'the big party' }],
  ]
  for (const [text, said] of table) assert.deepEqual(asked(text), coupon(said), text)
})

test('what a coupon cannot do is not taken for its discount, and is named', () => {
  const table: [string, object][] = [
    ['For orders over $50, create a coupon for $10 off', { off: dollars(10), unused: ['orders over $50'] }],
    ['Create a coupon: spend $100 and get $20 off', { off: dollars(20), unused: ['spend $100'] }],
    ['Create a free shipping coupon for orders over $75', { freeShipping: true, unused: ['orders over $75'] }],
    ['Create a coupon to give VIPs 20% off until Friday', { off: percent(20), ends: '2026-12-25', unused: ['VIPs'] }],
    ['Create a 20% coupon for the Boltline Glide', { off: percent(20), unused: ['Boltline Glide'] }],
    ['Create a 20% off coupon limited to 100 uses', { off: percent(20), limit: 100 }],
    ['Create a 20% off coupon for the first 50 customers', { off: percent(20), limit: 50 }],
  ]
  for (const [text, said] of table) assert.deepEqual(asked(text), coupon(said), text)
})

test('a question about a coupon, or one that is there, makes no new one', () => {
  for (const text of [
    'How do I create a coupon?', 'What coupons are running?', 'Send a campaign about our coupon', 'Create a campaign with a 20% coupon', 'Create a segment of people who used a coupon',
    'I need to delete a coupon', 'I want to see my coupons', 'where do I create a coupon', 'is the new coupon working', 'make the WELCOME10 coupon 20%',
  ]) assert.equal(asked(text), null, text)
})

test('the answer to the one question a job waits on completes it, and anything else does not', () => {
  const answer = (said: string, slot: string, text: string) => answerJob(said, slot, text, NOW)
  const order = (named: object) => ({ job: 'refund-order', order: named, amount: null })
  const refunds: [string, object | null][] = [
    ['128785', order({ by: 'number', number: '128785' })],
    ['order number 128785', order({ by: 'number', number: '128785' })],
    ['pos-1042', order({ by: 'number', number: 'POS-1042' })],
    ['Olivia Murphy', order({ by: 'customer', name: 'Olivia Murphy' })],
    ['the last one', order({ by: 'latest' })],
    ["Sarah's last one", order({ by: 'customer', name: 'Sarah', latest: true })],
    ['yes', null], ['help', null], ['refund policy', null], ['why did revenue fall 20%', null],
  ]
  for (const [text, want] of refunds) assert.deepEqual(answer('I want to refund an order', 'order', text), want, text)
  assert.deepEqual(answer('refund order 1042', 'amount', '$25'), { job: 'refund-order', order: { by: 'number', number: '1042' }, amount: 25 })
  assert.deepEqual(answer('refund order 1042', 'amount', 'half'), { job: 'refund-order', order: { by: 'number', number: '1042' }, amount: null, part: 0.5 })
  assert.deepEqual(answer('Create a coupon until Sunday', 'off', '20'), coupon({ off: percent(20), ends: '2026-12-27' }))
  assert.equal(answer('Create a coupon', 'off', 'why did revenue fall 20%'), null)
  assert.equal(answer('Create a coupon', 'off', 'thanks'), null)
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
  for (const text of ['What should I do about low stock?', 'How do I set a low stock alert?', 'Send an email about products running low', 'Which of those is low on stock?', 'How is my stock?', 'Is my plan running out?', 'Are we running out of credits?', 'show me customers running out of supplements']) assert.equal(asked(text), null, text)
})
