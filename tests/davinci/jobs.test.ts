import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerJob, jobAsked, orderNamed } from '../../src/davinci/jobs/ask.ts'
import { dayToCome } from '../../src/davinci/jobs/when.ts'
import type { ShipAsk } from '../../src/davinci/jobs/ship.ts'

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
  for (const text of ['cancel this campaign', 'Cancel my campaign']) assert.equal(asked(text)?.job, 'pause-campaign', text)
  for (const text of ['Cancel it', 'Cancel the summer sale', 'How do I refund an order?', "How's revenue this week?", 'How many orders did we get today?', 'What is our refund policy?', 'Create a segment of customers who placed an order']) assert.equal(asked(text), null, text)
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

test('whose order it is does not hang on capitals, and only "the last order" is the shop’s', () => {
  const table: [string, object | null][] = [
    ["refund olivia murphy's last order", { by: 'customer', name: 'olivia murphy', latest: true }],
    ['refund Olivia Murphy last order', { by: 'customer', name: 'Olivia Murphy', latest: true }],
    ['refund the last order from olivia murphy', { by: 'customer', name: 'olivia murphy', latest: true }],
    ["cancel willa's last order", { by: 'customer', name: 'willa', latest: true }],
    ["where is olivia's latest order", { by: 'customer', name: 'olivia', latest: true }],
    ['refund my last order', { by: 'latest' }], ['find the latest order', { by: 'latest' }], ["what's the last order", { by: 'latest' }],
    ['refund the last amazon order', null], ['refund the last order over $50', null],
    ['where is order 128,873', { by: 'number', number: '128873' }], ['refund order 128 873', { by: 'number', number: '128873' }], ['refund 128873', { by: 'number', number: '128873' }],
  ]
  for (const [text, order] of table) assert.deepEqual((asked(text) as { order: unknown }).order, order, text)
})

test('how much goes back is what was said, and what is not understood is asked, never taken for all of it', () => {
  const table: [string, object][] = [
    ['refund order 128872 minus shipping', { part: 'not-shipping' }], ['refund everything except the shipping on order 128872', { part: 'not-shipping' }], ['refund order 128872 without the shipping', { part: 'not-shipping' }],
    ['refund 12.5% of order 128872', { part: 0.125 }], ['refund 20 on order 128872', { amount: 20 }], ['refund twenty dollars on order 128872', { amount: 20 }], ['refund order 128872 20 bucks', { amount: 20 }],
    ['refund the scooter on order 128872', { unclear: 'scooter' }], ['refund one item from order 128872', { unclear: 'item' }],
    ['refund order 128872 because it arrived broken', {}], ['refund order 128872 in full', {}], ['can u refund order 128872', {}], ['partial refund order 128872 $15', { amount: 15 }],
    ['give bianca $20 back on order 128872', { amount: 20 }], ['refund orders 128872 and 128873', { also: ['refund order 128873'] }],
  ]
  for (const [text, said] of table) assert.deepEqual(asked(text), { job: 'refund-order', order: { by: 'number', number: '128872' }, amount: null, ...said }, text)
  for (const text of ['cancell order 128872', 'void order 128872', 'stop order 128872 from shipping']) assert.deepEqual(asked(text), { job: 'cancel-order', order: { by: 'number', number: '128872' }, amount: null }, text)
  assert.deepEqual(asked('cancel and refund order 128872'), { job: 'cancel-order', order: { by: 'number', number: '128872' }, amount: null, also: ['refund order 128872'] })
  assert.equal(asked('order 128872 arrived broken'), null)
})

test('an answer that says more, or something else, is read whole', () => {
  const answer = (said: string, slot: string, text: string) => answerJob(said, slot, text, NOW)
  const of = (job: string, more: object = {}) => ({ job, order: { by: 'number', number: '128873' }, amount: null, ...more })
  assert.deepEqual(answer('refund an order', 'order', 'cancel order 128873'), of('cancel-order'))
  assert.deepEqual(answer('cancel an order', 'order', 'refund $25 on order 128873'), of('refund-order', { amount: 25 }))
  assert.deepEqual(answer('refund an order', 'order', '128873, $20'), of('refund-order', { amount: 20 }))
  assert.deepEqual(answer('refund the scooter on order 128873', 'amount', 'All of it'), of('refund-order'))
  assert.deepEqual(answer('refund the scooter on order 128873', 'amount', 'everything but the shipping'), of('refund-order', { part: 'not-shipping' }))
  assert.deepEqual(answer('create a coupon', 'off', '15% until Sunday, code XMAS15'), coupon({ off: percent(15), code: 'XMAS15', ends: '2026-12-27' }))
  assert.deepEqual(answer('create a coupon', 'off', '$10 off orders over $50'), coupon({ off: dollars(10), unused: ['orders over $50'] }))
  assert.deepEqual(answer('create a coupon until Sunday', 'off', '15% off until January 5'), coupon({ off: percent(15), ends: '2027-01-05' }))
  assert.deepEqual(answer('create a coupon 10% off until the party', 'dates', 'January 31'), coupon({ off: percent(10), ends: '2027-01-31' }))
})

test('a coupon’s decimals, its limit for each shopper and its days are read as said', () => {
  const table: [string, object][] = [
    ['create a coupon for 12.75% off', { off: percent(12.75) }], ['create a coupon 12,5% off', { off: percent(12.5) }],
    ['create a 20% off coupon, max 5 uses per customer', { off: percent(20), unused: ['max 5 uses per customer'] }], ['create a 20% off coupon one per customer', { off: percent(20), unused: ['one per customer'] }],
    ['create a 10% off coupon tomorrow', { off: percent(10), starts: '2026-12-25' }], ['create a 10% off coupon starting next week', { off: percent(10), starts: '2026-12-28' }],
    ['create a 10% off coupon for a year', { off: percent(10), ends: '2027-12-23' }], ['create a 10% off coupon for new years eve', { off: percent(10), starts: '2026-12-31', ends: '2026-12-31' }],
    ['create a 10% coupon from Dec 30 until Dec 28', { off: percent(10), starts: '2026-12-30', ends: '2026-12-28' }], ['create a coupon 10% off through the end of January', { off: percent(10), ends: '2027-01-31' }],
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

test('a word beside "the last order" is a name only where a name stands', () => {
  const latest = { by: 'latest' }
  for (const [text, order] of [
    ['show me the last order details', latest], ['has the last order been delivered', latest], ['show me the last order again', latest], ['refund the last order right away', latest], ['refund the last order, it arrived damaged', latest], ['cancel the last order immediately', latest],
    ["check if olivia's order shipped", { by: 'customer', name: 'olivia' }], ["refund half of olivia murphy's last order", { by: 'customer', name: 'olivia murphy', latest: true }], ["show me Jack Black's order", { by: 'customer', name: 'Jack Black' }], ["show me Theresa May's order", { by: 'customer', name: 'Theresa May' }],
    ['refund her last order', null],
  ] as const) assert.deepEqual((asked(text) as { order: unknown }).order, order, text)
  for (const text of ['how did our last sale do', "show me last night's orders", 'how did the last order dates campaign do', "today's orders", 'stop order confirmation emails']) assert.equal(asked(text), null, text)
})

test('an order’s number is a look-up however it is asked for, unless something is to be done with it', () => {
  for (const text of ['order 128873 please', 'view order 128873', 'order 128873 details', 'tell me about order 128873', 'who placed order 128873', "what's in order 128873", 'when will order 128873 arrive', 'was order 128873 refunded', 'take me to order 128873']) assert.equal(asked(text)?.job, 'find-order', text)
  for (const text of ['hi, please refund order 128873', 'need to refund order 128873']) assert.equal(asked(text)?.job, 'refund-order', text)
  for (const text of ['i need you to cancel order 128873', 'actually cancel order 128873']) assert.equal(asked(text)?.job, 'cancel-order', text)
  assert.equal(asked('mark order 128873 as shipped')?.job, 'ship-orders')
  for (const text of ['order 128873 arrived broken', 'print order 128873', 'why was order 128873 cancelled']) assert.equal(asked(text), null, text)
})

test('a reason is no amount, and what stays is never what goes back', () => {
  const much = (text: string) => { const { job: _job, order: _order, amount, ...rest } = asked(text) as unknown as Record<string, unknown>; return amount === null ? rest : { amount, ...rest } }
  for (const [text, want] of [
    ['refund order 128872 for late delivery', {}], ['refund order 128872 because the shipping was late', {}], ['refund order 128872, wrong size', {}], ['refund order 128872 including shipping', {}],
    ['refund order 128872 not including shipping', { part: 'not-shipping' }], ['refund order 128872 and keep the shipping', { part: 'not-shipping' }], ['refund just the shipping on order 128872', { part: 'shipping' }],
    ['partial refund for order 128872', { unclear: 'partial' }], ['refund order 128872 minus $20', { unclear: 'minus $20' }], ['refund all but $20 of order 128872', { unclear: 'all but $20' }], ['refund 2 of the 3 helmets on order 128872', { unclear: 'helmets' }], ['refund half of the shipping on order 128872', { unclear: 'part of the shipping' }],
    ['refund $20 on orders 128872 and 128873', { amount: 20, also: ['refund $20 on order 128873'] }], ['refund order 128872 20$', { amount: 20 }], ['refund order 128872 for 50', { amount: 50 }],
  ] as const) assert.deepEqual(much(text), want, text)
  for (const text of ['give me a list of customers that came back this month', 'give me the products that are back in stock', 'give customers cash back on orders over $50']) assert.equal(asked(text), null, text)
})

test('a coupon’s dates are whole months and spans, and a name is no month', () => {
  for (const [text, said] of [
    ['create a coupon for January 20% off', { off: percent(20), starts: '2027-01-01', ends: '2027-01-31' }], ['create a coupon for Maya 10% off', { off: percent(10), unused: ['Maya'] }], ['create a coupon for marketing 20% off', { off: percent(20), unused: ['marketing'] }],
    ['create a 10% coupon for january 1 to january 5', { off: percent(10), starts: '2027-01-01', ends: '2027-01-05' }], ['create a 10% coupon with no end date', { off: percent(10) }], ['create a 10% coupon until 31/12', { off: percent(10), ends: '2026-12-31' }],
    ['create a discount code called SUMMER for 20% off', { off: percent(20), code: 'SUMMER' }], ['create a promo code using LAUNCH 20% off', { off: percent(20), code: 'LAUNCH' }], ['create a coupon worth $25', { off: dollars(25) }], ['create a coupon for 10 bucks off', { off: dollars(10) }],
  ] as const) assert.deepEqual(asked(text), coupon(said), text)
  const dates = (text: string) => { const { starts, ends } = answerJob('create a coupon 10% off until the party', 'dates', text, NOW) as { starts: string; ends: string | null }; return [starts, ends] }
  assert.deepEqual(dates('dec 28 to dec 30'), ['2026-12-28', '2026-12-30'])
  assert.deepEqual(dates('jan 5 - jan 10'), ['2027-01-05', '2027-01-10'])
  assert.deepEqual(dates('no end date'), ['2026-12-24', null])
})

// ── What people said that prepared the wrong thing ───────────────────────────

const refund = (text: string) => {
  const ask = jobAsked(text, NOW)
  if (ask?.job !== 'refund-order' && ask?.job !== 'cancel-order') return ask?.job ?? null
  const { order, amount, part, unclear, beside, also } = ask
  const whose = !order ? 'which?' : order.by === 'number' ? `#${order.number}` : order.by === 'latest' ? 'the last' : `${order.name.toLowerCase()}${order.latest ? ', last' : ''}`
  return [ask.job === 'cancel-order' ? 'cancel' : 'refund', whose, amount ?? part ?? (unclear ? `? ${unclear}` : 'all'), beside && order && `beside ${beside}`, ...(also ?? []).map((next) => `then ${next}`)].filter(Boolean).join(' | ')
}
const reads = (table: Array<[string, string | null]>) => { for (const [text, expected] of table) assert.equal(refund(text), expected, text) }

test('the customer who is named is the one whose order it is, never the shop’s last', () => reads([
  ["refund Chloe Rogers' last order", 'refund | chloe rogers, last | all'],
  ["refund ravi woods' last order", 'refund | ravi woods, last | all'],
  ['refund the last order from chloe rogers please', 'refund | chloe rogers, last | all'],
  ['refund the last order from chloe rogers because it was late', 'refund | chloe rogers, last | all'],
  ['refund the last order chloe placed', 'refund | chloe, last | all'],
  ['refund the last order from jack wilson, he changed his mind', 'refund | jack wilson, last | all'],
  ["refund willa evans's order from last month", 'refund | willa evans | ? last month'],
  ['refund his last order', 'refund | which? | all'],
]))

test('"the last order" of something else is asked about, not taken for the shop’s last', () => reads([
  ['refund the last order', 'refund | the last | all'],
  ['refund the last order that came in', 'refund | the last | all'],
  ['refund the last order from yesterday', 'refund | which? | all'],
  ['refund the last order on ebay', 'refund | which? | all'],
  ['refund the last order for a scooter', 'refund | which? | ? scooter'],
  ["refund this morning's order", 'refund | which? | all'],
]))

test('how much goes back is what was said, in digits or words, however long', () => reads([
  ['refund $99999 on order 128785', 'refund | #128785 | 99999'],
  ['refund 99999 on order 128785', 'refund | #128785 | 99999'],
  ['refund seventy five dollars on order 128867', 'refund | #128867 | 75'],
  ['refund one hundred and twenty dollars on order 128867', 'refund | #128867 | 120'],
  ['refund twenty percent of order 128870', 'refund | #128870 | 0.2'],
  ['refund 4.99 shipping on order 128870', 'refund | #128870 | 4.99'],
  ['refund order 128870 shipping only', 'refund | #128870 | shipping'],
  ['refund order 128872 including shipping', 'refund | #128872 | all'],
]))

test('a word beside the order that is not understood is asked about, never taken for all of it', () => reads([
  ['refund order 128873 but only the wrist guards', 'refund | #128873 | ? only the wrist guards'],
  ['refund part of order 128870', 'refund | #128870 | ? part'],
  ['refund 3/4 of order 128870', 'refund | #128870 | ? 3/4'],
  ['refund order 128867 minus a restocking fee', 'refund | #128867 | ? minus a restocking fee'],
  ['cancel the wrist guards on order 128873', 'cancel | #128873 | ? the wrist guards'],
  ['cancel half of order 128867', 'cancel | #128867 | ? part of it'],
]))

test('a reason, a coupon for next time or a courtesy is no part of it', () => reads([
  ['refund order 128870 and email her a 10% coupon', 'refund | #128870 | all'],
  ['refund order 128870 she used a 20% coupon', 'refund | #128870 | all'],
  ['refund order 128870, the scooter only charges to 80%', 'refund | #128870 | all'],
  ['refund order 128870 because there was no delivery', 'refund | #128870 | all'],
  ["refund order 128872 to the customer's card please", 'refund | #128872 | all'],
]))

test('each order has its own amount, and what is left for later is named', () => reads([
  ['refund order 128870 and $20 on order 128869', 'refund | #128870 | all | then refund $20 on order 128869'],
  ['refund order 128870 and cancel order 128869', 'refund | #128870 | all | then cancel order 128869'],
  ['refund 10% on orders 128870 and 128869', 'refund | #128870 | 0.1 | then refund 10% of order 128869'],
  ['cancel order 128867 and issue a refund', 'cancel | #128867 | all | then refund order 128867'],
]))

test('a question about how it works, about people in general or about one product is no job', () => {
  for (const text of ['can i refund an order after 30 days', 'can we cancel an order once it has shipped', 'what did customers buy last week', 'what did people order today', 'customers whose last order was cancelled', 'show me the last order from yesterday', 'are helmets running low', "what's low on stock in berlin", 'cancel the draft for order emails', 'create a gift voucher for $50', 'show me how to create a coupon', "don't create a coupon", 'the new coupon isn’t working', 'create a banner for the coupon', 'make the welcome20 coupon 30%']) assert.equal(jobAsked(text, NOW), null, text)
  // One order, by its number, is looked up whatever is asked about it.
  for (const text of ['did order 128870 ship', "why hasn't order 128870 shipped", "what's the email for order 128870", 'how much was order 128870']) assert.equal(jobAsked(text, NOW)?.job, 'find-order', text)
})

test('a coupon has the code, the dates and the conditions that were said', () => {
  const coupon = (text: string) => { const ask = jobAsked(text, NOW); assert.equal(ask?.job, 'new-coupon', text); return ask as Extract<NonNullable<typeof ask>, { job: 'new-coupon' }> }
  for (const [text, code] of [['create a coupon with the code save 20 for 20% off', 'SAVE20'], ['create a coupon with the code winter sale 20% off', 'WINTERSALE'], ['create a coupon for 15% off, code should be FRIENDS', 'FRIENDS'], ['create a coupon for 15% off, the code is FRIENDS', 'FRIENDS'], ['create a coupon for 15% off and call it FRIENDS', 'FRIENDS']]) assert.equal(coupon(text!).code, code, text)
  for (const [text, starts, ends] of [
    ['create a 10% coupon jan 1 to jan 7', '2027-01-01', '2027-01-07'], ['create a 10% coupon from jan 1 - jan 7', '2027-01-01', '2027-01-07'], ['create a 10% off coupon from january 1 to 7', '2027-01-01', '2027-01-07'],
    ['create a 10% off coupon between jan 1 and jan 7', '2027-01-01', '2027-01-07'], ['create a 10% coupon from the 1st to the 5th', '2027-01-01', '2027-01-05'],
  ]) assert.deepEqual([coupon(text!).starts, coupon(text!).ends, coupon(text!).unused], [starts, ends, []], text)
  assert.deepEqual(coupon('create a coupon for $10 off $50').unused, ['on orders of $50'])
  assert.deepEqual(coupon('make a coupon for 10% off up to $20').unused, ['up to $20'])
  assert.equal(coupon('make a 10% off coupon that can be used 50 times').limit, 50)
})

test('an amount in the reason is what goes back when it is asked for, and a story when it is not', () => reads([
  ['refund order 128870, she only wants $20 back', 'refund | #128870 | 20'],
  ['refund order 128870 because the pump was broken, $25', 'refund | #128870 | 25'],
  ['refund order 128870, she was overcharged $20', 'refund | #128870 | 20'],
  ['refund order 128870 she found it for $40 on amazon', 'refund | #128870 | all'],
  ['refund order 128870 she paid $10 for express and it was late', 'refund | #128870 | all'],
]))

test('the order that is left alone, the shipping that stays and the fee that is held back are not what goes back', () => reads([
  ['cancel order 128872 instead of order 128870', 'cancel | #128872 | all'],
  ['refund order 128872 not 128870', 'refund | #128872 | all'],
  ["refund order 128870 but don't refund the shipping", 'refund | #128870 | not-shipping'],
  ["refund order 128870, don't refund the shipping", 'refund | #128870 | not-shipping'],
  ['refund order 128870 with a 10% restocking fee', 'refund | #128870 | ? with a 10% restocking fee'],
  ['refund order 128870 and hold back $10', 'refund | #128870 | ? hold back $10'],
]))

test('a bare number after the order is an amount, and another order is not', () => reads([
  ['refund order 128870 20', 'refund | #128870 | 20'],
  ['refund order 128870, 20', 'refund | #128870 | 20'],
  ['refund 1,200 on order 128860', 'refund | #128860 | 1200'],
  ['refund 5,50 on order 128870', 'refund | #128870 | 5.5'],
  ['refund orders 128873, 128872', 'refund | #128873 | all | then refund order 128872'],
]))

test('a whole order is cancelled whatever is said about why', () => reads([
  ['cancel order 128872 out of stock', 'cancel | #128872 | all'],
  ['cancel order 128872 before it ships', 'cancel | #128872 | all'],
  ['cancel order 128872, payment failed', 'cancel | #128872 | all'],
  ['cancel order 128872 for bianca', 'cancel | #128872 | all | beside bianca'],
]))

test('the answer to "Which order?" can be a customer’s last, and names them', () => {
  const answer = (text: string) => { const ask = answerJob('refund an order', 'order', text, NOW); return ask && 'order' in ask ? ask.order : null }
  for (const text of ['chloe rogers, the last one', 'the last one, chloe rogers', "chloe rogers' last order"]) assert.deepEqual(answer(text), { by: 'customer', name: 'chloe rogers', latest: true }, text)
  assert.deepEqual(answer("emma bryant's"), { by: 'customer', name: 'emma bryant' })
  assert.equal(answer("i don't know"), null)
})

test('a code is what was named as one, not the words after it', () => {
  const code = (text: string) => { const ask = jobAsked(text, NOW); return ask?.job === 'new-coupon' ? ask.code : null }
  for (const text of ['create a 20% coupon with code HOLIDAY20 please', 'create a 20% coupon with code HOLIDAY20 ends sunday', 'create a 20% coupon with code HOLIDAY20 limit 100', 'make a coupon 20% off code HOLIDAY20 january 5 to january 10']) assert.equal(code(text), 'HOLIDAY20', text)
  assert.equal(code('create a coupon with code VIP get 20% off'), 'VIP')
  assert.equal(code('create a coupon with code 20OFF for 20% off'), '20OFF')
  assert.equal(code('create a coupon with code NEW YEAR for 20% off'), 'NEWYEAR')
})

test('restocking is no part of what is cancelled, and a space is enough between two orders', () => reads([
  ['cancel order 128873 and restock the items', 'cancel | #128873 | all'],
  ['refund order 128872 and put the items back in stock', 'refund | #128872 | all'],
  ['refund orders 128873 128872', 'refund | #128873 | all | then refund order 128872'],
]))

test('new dates for a coupon keep the start that was given', () => {
  const dates = (said: string, answer: string) => { const ask = answerJob(said, 'dates', answer, NOW); return ask?.job === 'new-coupon' ? [ask.starts, ask.ends] : null }
  assert.deepEqual(dates('create a 10% coupon from Dec 30 until Dec 28', 'until January 31'), ['2026-12-30', '2027-01-31'])
  assert.deepEqual(dates('create a 10% coupon from Dec 30 until Dec 28', 'from today until January 31'), ['2026-12-24', '2027-01-31'])
})

test('the answer to "Which orders?" keeps the carrier that was said', () => {
  const answer = (said: string, text: string) => answerJob(said, 'order', text, NOW) as ShipAsk | null
  assert.deepEqual(answer('mark an order as shipped with UPS', '128874 and 128873'), { job: 'ship-orders', orders: { by: 'numbers', numbers: ['128874', '128873'] }, carrier: 'UPS', tracking: null })
  assert.deepEqual(answer('mark an order as shipped', 'Olivia Murphy'), { job: 'ship-orders', orders: { by: 'customer', name: 'Olivia Murphy' }, carrier: null, tracking: null })
  assert.equal(answer('mark an order as shipped', 'never mind'), null)
  assert.deepEqual(answer('mark an order as shipped', 'it’s 128874')?.orders, { by: 'numbers', numbers: ['128874'] })
  assert.equal(answer('mark an order as shipped with royal mail', '128874')?.noCarrier, 'royal mail')
  const carrier = (text: string) => { const ask = answerJob('Mark order 128874 as shipped with royal mail, tracking 1Z999AA10123456784', 'carrier', text, NOW) as ShipAsk | null; return ask && [ask.carrier, ask.noCarrier, ask.tracking] }
  for (const text of ['UPS', 'use UPS', 'with ups please', 'U P S']) assert.deepEqual(carrier(text), ['UPS', undefined, '1Z999AA10123456784'], text)
  assert.equal(carrier('evri')?.[1], 'evri')
  // What else is said with the carrier counts, and what was said before stays.
  const two = (text: string) => answerJob('Mark orders 128874, 128873 as shipped and refund order 128870', 'carrier', text, NOW) as ShipAsk | null
  assert.deepEqual([two('DHL but not 128873')?.carrier, two('DHL but not 128873')?.except, two('DHL')?.also], ['DHL', ['128873'], ['refund order 128870']])
  assert.deepEqual(two('UPS, and refund 128873')?.also, ['refund 128873', 'refund order 128870'])
  // "All of them" is all that were listed.
  const listed = (text: string) => (answerJob('Mark an order as shipped with DHL', 'order', text, NOW, ['128832', '128785']) as ShipAsk | null)
  for (const text of ['all of them', 'both', 'both of them', 'everything']) assert.deepEqual([listed(text)?.orders, listed(text)?.carrier], [{ by: 'numbers', numbers: ['128832', '128785'] }, 'DHL'], text)
  assert.deepEqual(listed('the last one')?.orders, { by: 'latest', one: 'last' })
  assert.deepEqual([listed('everything except 128785')?.orders, listed('all of them with UPS')?.carrier, listed('all of them with UPS')?.orders], [{ by: 'numbers', numbers: ['128832'] }, 'UPS', { by: 'numbers', numbers: ['128832', '128785'] }])
  assert.ok(listed('both and 128874')?.unclear)
  // The button under "which carrier?" is a whole request, and so is another one.
  assert.deepEqual(two('Mark orders #128874, #128873 as shipped with DHL')?.carrier, 'DHL')
  assert.equal(two('mark order 128870 as shipped with UPS'), null)
  // The tracking number is for one of them: the other comes next.
  const forOne = (text: string) => answerJob('Mark an order as shipped with DHL, tracking 1234567890', 'tracking', text, NOW, ['128874', '128873']) as ShipAsk | null
  for (const text of ['128873', 'the second one', 'Mark order #128873 as shipped with DHL, tracking 1234567890']) assert.deepEqual([forOne(text)?.orders, forOne(text)?.tracking, forOne(text)?.also], [{ by: 'numbers', numbers: ['128873'] }, '1234567890', ['mark order 128874 as shipped with DHL']], text)
  assert.deepEqual(listed('the newest one')?.orders, { by: 'latest', one: 'newest' })
  assert.equal(carrier('how’s revenue'), null)
  // A request of its own is one, and whose "her" is, nobody here knows.
  for (const text of ['refund 128873', 'actually, cancel order 128873', 'her last order', '128874 or 128873']) assert.ok(!answer('mark an order as shipped', text)?.orders || answer('mark an order as shipped', text)?.unclear, text)
})

test('a second request is not read into the first', () => {
  assert.deepEqual(asked('refund it and mark order 128873 as shipped'), { job: 'refund-order', order: null, amount: null, also: ['mark order 128873 as shipped'] })
  assert.equal((asked('Refund Mark Chen’s last order') as { order: { name: string } }).order.name, 'Mark Chen')
})

test('a refund and a shipment in one message are both kept', () => {
  assert.deepEqual((asked('Refund $20 on order 128874 and ship it with DHL') as { amount: number; also: string[] }).also, ['ship order 128874 with DHL'])
  assert.equal((asked('Refund $20 on order 128874 and mark it as shipped') as { amount: number }).amount, 20)
})

test('what is waiting today is counted by the app', () => {
  for (const text of ['What needs my attention today?', 'what needs attention', 'what should we do today', 'what do I need to do first today', 'anything urgent?', 'what’s on my plate', 'whats urgent', 'to do list', 'today’s tasks', 'good morning, what needs doing', 'give me my morning briefing', 'what are my priorities today']) assert.equal(asked(text)?.job, 'today', text)
  // "What should I do?" is about what was just said.
  for (const text of ['what should I do', 'what do I do now', 'what should I do about my low open rate', 'what needs attention in my last campaign', 'what should I do to grow my sales', 'anything new?']) assert.equal(asked(text)?.job ?? null, null, text)
})
