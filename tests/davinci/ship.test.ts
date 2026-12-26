// How "mark order 128874 as shipped" is read (src/davinci/jobs/ship.ts). The rule under test: a word is understood, or
// it is asked about. Most of these were tried by a reviewer who set out to get a wrong order onto the card.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shipAsked } from '../../src/davinci/jobs/ship.ts'

/** One line per reading: "128874 128873 · UPS · 1Z999AA1 · ?the helmet". */
function read(text: string, afterOrder = false): string | null {
  const ask = shipAsked(text, afterOrder)
  if (!ask) return null
  const { orders } = ask
  const which = !orders ? 'which' : orders.by === 'numbers' ? orders.numbers.join(' ')
    : orders.by === 'customer' ? `${orders.name}${orders.latest ? ' last' : ''}${orders.all ? ' all' : ''}`
      : orders.by === 'shown' ? `shown${orders.one ? ' one' : ''}${orders.first ? ` first ${orders.first}` : ''}${orders.nth ? ` nth ${orders.nth}` : ''}${orders.count ? ` ${orders.count}` : ''}` : orders.by
  return [which, ask.except && `not ${ask.except.join(' ')}`, ask.whose && `of ${ask.whose}`, ask.carrier, ask.noCarrier && `no ${ask.noCarrier}`, ask.tracking, ask.unclear && `?${ask.unclear}`, ...(ask.also ?? []).map((other) => `+${other}`)].filter(Boolean).join(' · ')
}
const reads = (cases: Record<string, string | null>) => { for (const [text, want] of Object.entries(cases)) assert.equal(read(text), want, text) }
/** Asked about: something in it is not understood, or no order is named. Never a card. */
const isAsked = (text: string) => { const ask = shipAsked(text); assert.ok(!ask || ask.unclear || ask.noCarrier || !ask.orders, `${text}: ${read(text)}`) }

test('orders are named one by one, in a list or as a span', () => reads({
  'Mark order 128874 as shipped': '128874', 'hey da vinci, mark 128874 as shipped': '128874', 'um, can you mark order #128874 as shipped please': '128874', 'pls mark 128874 as shipped thx': '128874',
  'mark 128874 as despatched': '128874', 'ship out order 128874': '128874', 'I’ve shipped order 128874': '128874', 'just shipped 128874 with ups': '128874 · UPS', 'send order 128874': '128874',
  'order 128874: mark as shipped': '128874', '128874 is ready, mark it as shipped': '128874', 'mark order 128874 as "shipped"': '128874', 'change the status of order 128874 to fulfilled': '128874', 'change order 128874 from unshipped to shipped': '128874',
  'mark orders 128874, 128873 and 128871 as shipped': '128874 128873 128871', 'mark 128874/128873 as shipped': '128874 128873', 'mark order 128874 as shipped and mark order 128873 as shipped': '128874 128873', 'mark these orders as shipped: 128874, 128873': '128874 128873',
  'ship orders 128869 to 128871': '128869 128870 128871', 'mark orders 128870-128872 as shipped': '128870 128871 128872', 'mark orders 128860 to 128862 and 128870 to 128871 as shipped': '128860 128861 128862 128870 128871',
}))

test('an order that is left out never ships, and is named', () => reads({
  'mark orders 128870 to 128874 except 128872 as shipped': '128870 128871 128873 128874 · not 128872', 'mark orders 128870 to 128874 except 128871-128873 as shipped': '128870 128874 · not 128871 128872 128873', 'mark orders 128870 to 128874 as shipped but don’t touch 128872': '128870 128871 128873 128874 · not 128872',
  'mark all orders as shipped except 128874 & 128873': 'all · not 128874 128873', 'mark all orders as shipped except 128873 to 128874': 'all · not 128873 128874', 'ship everything besides 128874': 'all · not 128874', 'mark all orders as shipped except order number 128874': 'all · not 128874',
  'mark 128874 as shipped, not 128873': '128874 · not 128873', 'mark orders 128870 to 128874 as shipped, not 128872 or 128873': '128870 128871 128874 · not 128872 128873', 'mark 128874, no wait, 128873 as shipped': '128873', 'mark 128874 - never mind, 128873 as shipped': '128873', 'mark order 128874 as shipped, it should be 128873': '128873',
  'Mark orders 128874, 128873 (not 128872) and 128871 as shipped': '128874 128873 128871 · not 128872', 'Mark orders 128870 to 128873 as shipped, not 128871, and 128874 as well': '128870 128872 128873 128874 · not 128871',
}))

test('"only" and "just" narrow it down, and "too" adds one', () => {
  reads({ 'mark just 128874 as shipped': '128874', 'mark only order 128874 as shipped': '128874', 'Mark order 128874 as shipped. Oh and 128873 too': '128874 128873', 'mark order 128874 as shipped, actually 128873 as well': '128874 128873', 'Mark orders 128874 and 128873 as shipped, but 128872 as well': '128874 128873 128872' })
  for (const text of ['Mark orders 128870 to 128874 as shipped, but only 128872', 'Mark orders 128874 and 128873 as shipped, just 128873', 'mark them as shipped, but just order 128873', 'mark orders 128874, 128873 as shipped, not 128872, 128871']) isAsked(text)
})

test('each order keeps the carrier that was said of it, and another request is another request', () => reads({
  'Mark order 128874 as shipped. Mark order 128873 as shipped with DHL.': '128874 · +Mark order 128873 as shipped with DHL', 'Mark order 128874 as shipped with USPS, then mark order 128873 as shipped': '128874 · USPS · +mark order 128873 as shipped',
  'mark order 128874 as shipped and refund order 128873': '128874 · +refund order 128873', 'Mark as shipped with UPS: 128874 128873 128872': '128874 128873 128872 · UPS', 'Mark as shipped with UPS:\n128874\n128873': '128874 128873 · UPS',
}))

test('by customer, as the last one, all of them, or the ones on screen', () => reads({
  'Mark Henry Davis’s order as shipped': 'Henry Davis', 'mark the order for olivia murphy as shipped please': 'olivia murphy', 'mark Mark Chen’s order as shipped': 'Mark Chen', 'mark olivia’s last order as shipped': 'olivia last', 'mark all of Emma’s orders as shipped': 'Emma all', 'mark all orders from Olivia Murphy as shipped': 'Olivia Murphy all',
  'mark Olivia Murphy’s order 128874 as shipped': '128874 · of Olivia Murphy', 'mark order 128874 for Olivia Murphy as shipped': '128874 · of Olivia Murphy',
  'mark the last order as shipped': 'latest', 'mark all orders as shipped': 'all', 'mark all unshipped orders as shipped': 'all', 'ship everything that’s ready': 'all',
  'mark it as shipped': 'shown one', 'mark the order as shipped': 'shown one', 'mark these as shipped': 'shown', 'mark these three as shipped': 'shown 3', 'mark both as shipped': 'shown 2', 'mark the first two as shipped': 'shown first 2', 'mark the second one as shipped': 'shown nth 2',
  'mark an order as shipped': 'which', 'mark his last order as shipped': 'which', 'mark as shipped': 'which',
}))

test('the digits of a tracking number are no order, and the words after it no part of it', () => reads({
  'Mark 128874 as shipped with UPS, tracking 1Z999AA10123456784': '128874 · UPS · 1Z999AA10123456784', 'mark order 128874 as shipped, tracking 1Z999AA10123456784 via UPS': '128874 · UPS · 1Z999AA10123456784', 'mark 128874 as shipped with ups 1Z999AA10123456784': '128874 · UPS · 1Z999AA10123456784',
  'mark as shipped with ups tracking 1Z999AA10123456784 for 128874': '128874 · UPS · 1Z999AA10123456784', 'mark 128874 as shipped tracking 794612345678 and 128873': '128874 128873 · 794612345678',
  'mark 128874 as shipped with fedex 7946 1234 5678': '128874 · FedEx · 794612345678', 'mark 128874 as shipped 794612345678 with fedex': '128874 · FedEx · 794612345678', 'mark order 128874 as shipped, tracking is 1Z 999 AA1 01 2345 6784': '128874 · 1Z999AA10123456784', 'mark order 128874 as shipped with UPS tracking 1Z 999 AA1 0123456784': '128874 · UPS · 1Z999AA10123456784', 'mark order 128874 as shipped with USPS, tracking 94001 00000 00000 00000 00': '128874 · USPS · 9400100000000000000000', 'mark 128874 as shipped tracking 794612345678 now': '128874 · 794612345678',
  'mark 128874 as shipped and add tracking number 1Z999AA10123456784': '128874 · 1Z999AA10123456784', 'mark 128874 as shipped and send it with ups': '128874 · UPS', 'mark order 128874 as shipped without tracking': '128874', 'mark order 128874 as shipped, it went with royal mail': '128874 · no royal mail',
}))

test('a word that is not understood is asked about, whatever stands before it', () => {
  reads({
    'ship the wrist guards on order 128873': '128873 · ?the wrist guards', 'ship half of order 128874': '128874 · ?part of an order', 'ship one item from order 128874': '128874 · ?part of an order', 'ship order 128874 tomorrow': '128874 · ?tomorrow', 'ship order 128874 to her new address': '128874 · ?to her new address',
    'mark today’s orders as shipped': 'which · ?today\'s orders', 'mark the last 5 orders as shipped': 'which · ?the last 5 orders', 'mark order 128874 as shipped with ups and order 128873 with fedex': '128874 128873 · FedEx · ?two carriers',
  })
  for (const text of [
    'mark order 128874 as shipped, it was only the helmet', 'mark order 128874 as shipped, she asked for it to go to her work address', 'mark order 128874 as shipped but don’t notify the customer', 'mark order 128874 as shipped, it needs to be paid first', 'mark 128874 and 128873 as shipped, she cancelled 128873',
    'mark order 128874 as shipped if it’s paid', 'mark order 128874 as shipped yesterday', 'ship order 128874 again', 'ship order 128874 back', 'mark order 128874 as sent back', 'send order 128874 their money back', 'mark order 128874 to be shipped', 'mark order 128874 as shipped and delivered',
    'mark one of 128874 and 128873 as shipped', 'mark one of Olivia’s orders as shipped', 'mark one of them as shipped', 'mark some of them as shipped', 'mark it and 128873 as shipped', 'mark 128874 or 128873 as shipped',
    'mark order 128874 $1200 as shipped', 'mark order 128874 for customer 45012 as shipped', 'mark order 128874 as shipped by 1700', 'ship every order from today', 'mark orders over $100 as shipped', 'ship all vip orders', 'mark orders 128874 to 128870 as shipped', 'mark the other two as shipped', 'mark the rest as shipped',
    'mark order 128874 as shipped tracking 1Z999AA10123456784 and tracking 794612345678',
    'mark HLM-1001-BLK on order 128874 as shipped', 'mark order 128874 as shipped, SKU-1001-RED', 'mark order 128874 as shipped INV-20261224', 'mark 128874 as shipped not 128873 but 128872', 'mark orders 128870 to 128874 as shipped but 128872 now', 'mark 128874 as shipped without 128873 and also 128872',
    'Mark order 128874 shipped 2026-12-24', 'mark order 128874 as shipped 415-555-0142', 'Mark order 128874 as shipped, tracking 1Z999AA10123456784 3kg', 'Mark order 128874 as shipped and open order 128873', 'mark order 128874 as shipped and send 128873 the tracking number', 'mark order 128874 as shipped and flag order 128873', 'mark order 128874 as shipped and add order 128873 tracking', 'mark order 128874 as shipped, cancel that',
  ]) isAsked(text)
})

test('marking the whole order is offered only when nothing said against it', () => {
  assert.equal(shipAsked('ship half of order 128874')?.whole ?? shipAsked('ship order 128874 tomorrow')?.whole, '128874')
  for (const text of ['mark order 128874 as shipped, she cancelled it', 'mark 128874 and 128873 as shipped tomorrow', 'mark all orders as shipped except the last one']) assert.equal(shipAsked(text)?.whole, undefined, text)
})

test('a question, another thing, a story or the opposite marks nothing', () => {
  for (const text of [
    'How do I mark an order as shipped?', 'don’t ship order 128874', 'should I ship order 128874', 'can we ship to Canada', 'can you ship orders internationally', 'can you ship this to Norway', 'did order 128874 ship?', 'which orders are shipped', 'ship status of order 128874',
    'mark order 128874 as not shipped', 'mark order 128874 as unshipped', 'update order 128874, it hasn’t been shipped', 'mark order 128874 as paid', 'mark order 128874 as delivered',
    'mark the campaign as sent', 'mark them as sent', 'mark ticket 128874 as sent', 'mark the payment for order 128874 as sent', 'send order 128874 a reminder', 'send order 128874 the tracking number', 'send 5000 to him',
    'update customers when their order has shipped', 'update me when order 128874 is shipped', 'set up a rule to mark orders as shipped', 'record how many orders we shipped last week', 'set a goal of 50 shipped orders', 'change the date range to orders shipped this month',
    'need to ship order 128874?', 'no have to ship order 128874', 'No need to ship order 128874', 'Actually no need to mark orders 128874 and 128873 as shipped', 'Order 128874 is with UPS now, mark 128873 as shipped', '128874 is packed. Mark 128873 as shipped',
    'I shipped order 128874, she never got it', 'we shipped order 128874 to the wrong address', 'i shipped order 128874 by mistake',
  ]) assert.equal(read(text), null, text)
})

test('after an answer about one order, "sent" and "send it" are that order', () => {
  assert.equal(read('mark it as sent', true), 'shown one')
  assert.equal(read('send it out with dhl', true), 'shown one · DHL')
  assert.equal(read('mark it as sent'), null)
})

test('long or hostile input is read in time', () => {
  const started = performance.now()
  for (const text of ['mark '.repeat(1000), `mark ${'128874, '.repeat(800)}as shipped`, `mark ${'a '.repeat(2500)}as shipped`, `mark order 128874 as shipped tracking ${'1Z '.repeat(1600)}`, `ship ${'the '.repeat(1200)}order`, `mark ${','.repeat(5000)} as shipped`, `mark ${"Olivia's ".repeat(550)}order as shipped`]) shipAsked(text)
  assert.ok(performance.now() - started < 3000, `${Math.round(performance.now() - started)} ms`)
})

test('"also" and "too" never bring back an order that was left out', () => {
  reads({
    'Mark orders 128870 to 128874 as shipped except 128872, also with UPS': '128870 128871 128873 128874 · not 128872 · UPS', 'Mark order 128874 as shipped but not 128873, also with DHL': '128874 · not 128873 · DHL',
    'Mark orders 128870 to 128874 as shipped, but not 128872, also not 128871': '128870 128873 128874 · not 128872 128871', 'Mark orders 128870 to 128874 as shipped except 128872 and 128873 as well': '128870 128871 128874 · not 128872 128873',
    'Mark order 128874 as shipped, I mean 128873, also with DHL': '128873 · DHL', 'Mark order 128874 as shipped, never mind 128873': '128874 · not 128873',
  })
  for (const text of ['Mark order 128874 as shipped, not 128873, also 128872', 'Mark orders 128874 and 128873 as shipped, 128873 only', 'Mark order 128874 as shipped, 128873 is already shipped', 'Mark order 128874 as shipped, 128873 has already been shipped']) isAsked(text)
})

test('more than the orders on screen is asked about, and a carrier said of one of several too', () => {
  for (const text of ['mark these and 128872 as shipped', 'mark both and 128872 as shipped', 'mark them and 128872 as shipped', 'mark this and 128869 as shipped', 'Mark orders 128874 and 128873 as shipped, 128873 with DHL', 'Mark order 128874 as shipped and order 128873 as shipped with DHL', 'Mark order 128874 as shipped, 128873 with DHL']) isAsked(text)
  reads({ 'Mark order 128874 as shipped with DHL. Mark order 128873 as shipped.': '128874 · DHL · +Mark order 128873 as shipped' })
})

test('what a label calls its number is no part of it, and a date is no number', () => {
  reads({ 'Mark order 128874 as shipped with DHL, AWB 1234567890': '128874 · DHL · 1234567890', 'Mark order 128874 as shipped with FedEx, TRK 7712 3456 7890': '128874 · FedEx · 771234567890', 'mark order 128874 as shipped with UPS TN 1Z999AA10123456784': '128874 · UPS · 1Z999AA10123456784', 'mark order 128874 as shipped, tracking RR 123 456 785 SE': '128874 · RR123456785SE' })
  isAsked('MARK ORDER 128874 AS SHIPPED WITH UPS DEC 25 2026')
})
