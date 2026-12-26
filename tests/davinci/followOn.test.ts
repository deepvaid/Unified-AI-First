import assert from 'node:assert/strict'
import { test } from 'node:test'
import { followOn, splitRequests } from '../../src/davinci/followOn.ts'
import { moneyAsked } from '../../src/davinci/moneyAsked.ts'
import { classifyIntent, routePrompt } from '../../src/davinci/promptRouting.ts'
import { revenuePeriod } from '../../src/davinci/revenuePeriod.ts'
import { revenueSource } from '../../src/davinci/revenueSource.ts'
import { ctx } from './fixtures.ts'

const NOW = new Date(2026, 11, 24, 15)
const reads = (text: string) => [revenuePeriod(text, NOW).phrase, revenueSource(text).phrase]

test('after a revenue answer, dates or a channel alone ask for revenue again', () => {
  const table: [about: string, said: string, period: string, source: string][] = [
    ["How's revenue this week?", 'And last month?', 'last month', ''],
    ["How's revenue this week?", 'What about yesterday?', 'yesterday', ''],
    ["How's revenue this week?", 'last weekend', 'last weekend', ''],
    ['How are my Amazon sales last month?', 'and yesterday?', 'yesterday', 'from Amazon'],
    ['How are my Amazon sales last month?', 'what about eBay?', 'last month', 'from eBay'],
    ['Revenue last month', 'and in store?', 'last month', 'in store'],
  ]
  for (const [about, said, period, source] of table) {
    const request = followOn(said, about)
    assert.equal(routePrompt(request, ctx({ onDashboard: false })).lane, 'intent', `${said} -> ${request}`)
    assert.deepEqual(reads(request), [period, source], `${said} -> ${request}`)
  }
})

test('"compared to" sets dates beside the ones before, and a follow-up keeps what was counted', () => {
  const request = followOn('compared to November', "How's revenue this week?")
  const period = revenuePeriod(request, NOW)
  assert.deepEqual([period.phrase, period.against?.phrase], ['in the last 7 days', 'in November'], request)
  for (const [text, about, wanted] of [
    ['how many orders was that', 'sales on black friday', 'How many orders on Black Friday'], ['and this month?', 'average order value last month', 'Average order value this month'],
    ['and today?', 'How many orders did we get yesterday?', 'How many orders today'],
  ] as const) {
    assert.equal(followOn(text, about), wanted)
    assert.equal(classifyIntent(wanted), 'revenue', wanted)
  }
})

test('two figures of two reports: the first is answered and the second is offered', () => {
  const split = (text: string) => splitRequests(text, ctx({ onDashboard: false }))
  assert.deepEqual(split('sales and refunds last month'), { first: 'sales last month', next: 'Refunds last month' })
  assert.deepEqual(split('revenue and profit this month'), { first: 'revenue this month', next: 'Profit this month' })
  assert.equal(split('revenue and orders this week').next, null)
  assert.equal(moneyAsked('revenue after refunds last month'), 'net')
  assert.equal(moneyAsked('sales minus refunds last month'), 'net')
})

test('after a cost or a net figure, a follow-up asks for that figure again', () => {
  for (const [about, said, figure, period] of [
    ['How much did we spend on ads last month?', 'and this month?', 'marketing', 'this month so far'],
    ['How much did we refund last month?', 'what about November?', 'refunds', 'in November'],
    ["What's my net revenue this week?", 'and yesterday?', 'net', 'yesterday'],
    ['What was our cost of goods last month?', 'and this month?', 'cogs', 'this month so far'],
    ['How much do we spend on shipping?', 'last month?', 'shipping', 'last month'],
  ] as const) {
    const request = followOn(said, about)
    assert.equal(moneyAsked(request), figure, request)
    assert.equal(classifyIntent(request), 'revenue', request)
    assert.equal(revenuePeriod(request, NOW).phrase, period, request)
  }
})

test('a message with more in it, or with nothing before it, is left as it is', () => {
  const about = "How's revenue this week?"
  for (const said of ['Why did it drop yesterday?', 'Create a segment of customers who bought last month', 'thanks', 'And my top products last month?', 'Send a campaign on Friday', 'How do I grow?', 'ok']) {
    assert.equal(followOn(said, about), said)
  }
  assert.equal(followOn('And last month?', null), 'And last month?')
  assert.equal(followOn('And last month?', 'Show open rate over time'), 'And last month?')
})

test('"as a chart" draws what was just talked about', () => {
  assert.equal(followOn('Show it as a chart', "How's revenue this week?"), 'Show revenue over time in the last 7 days as a chart')
  for (const text of ['as a chart', 'and as a chart', 'can you chart that', 'show me that as a graph']) assert.match(followOn(text, 'What was our net revenue last month?'), /^Show net revenue last month as a (?:chart|graph)$/, text)
  assert.equal(followOn('by channel', 'Revenue last month'), 'Show revenue by channel last month')
  assert.equal(followOn('as a line chart please', 'Show open rate over time as a column chart'), 'Show open rate over time as a line chart')
})

test('two requests in one message: the first is answered, the second is offered', () => {
  const split = (text: string) => splitRequests(text, ctx({ onDashboard: false }))
  assert.deepEqual(split('Show me revenue and create a VIP segment'), { first: 'Show me revenue', next: 'Create a VIP segment' })
  assert.deepEqual(split('Revenue this week and my top products'), { first: 'Revenue this week', next: 'My top products' })
  assert.deepEqual(split('Take me to orders and then show me around'), { first: 'Take me to orders', next: 'Show me around' })
  for (const one of [
    'Revenue and orders this week',
    'Create a segment of customers who spent over $500 and opened an email',
    'Draft a campaign for my VIPs and lapsed customers',
    'How do I grow revenue and keep my customers?',
    'Create a journey called "Hello and create"',
  ]) assert.equal(split(one).next, null, one)
})

test('a segment and a description can be changed by a short message after them', () => {
  const spent = 'Create a segment of customers who spent over $500'
  for (const [text, about, request] of [
    ['make it over $1,000', spent, 'Create a segment of customers who spent over $1,000'],
    ['What about $750?', spent, 'Create a segment of customers who spent over $750'],
    ['in the last 60 days instead', "Create a segment of customers who haven't purchased in 90 days", "Create a segment of customers who haven't purchased in 60 days"],
    ['only in the last 30 days', 'Build a segment of repeat buyers', 'Build a segment of repeat buyers in the last 30 days'],
    ['make it funnier', 'Write a product description for a beeswax candle', 'Write a product description for a beeswax candle, in a playful tone'],
    ['shorter please', 'Write a product description for a beeswax candle, in a playful tone', 'Write a product description for a beeswax candle, in a short tone'],
  ] as const) assert.equal(followOn(text, about), request, text)
  for (const text of ['who spent the most?', "How's revenue this week?", 'thanks', 'Create a segment of people in Texas', 'save it']) assert.equal(followOn(text, spent), text, text)
})

test('after an order, or a customer’s orders, "it" and "the last one" are theirs', () => {
  for (const [text, about, request] of [
    ['refund it', 'Order #128873', 'refund it on order #128873'], ['refund $20', 'Order #128873', 'refund $20 on order #128873'], ['cancel it', 'Order #128873', 'cancel it on order #128873'],
    ['refund the last one', 'Orders from Olivia Murphy', "refund Olivia Murphy's last order"], ['cancel the last order', 'Orders from Olivia Murphy', "cancel Olivia Murphy's last order"],
  ] as const) assert.equal(followOn(text, about), request, text)
  for (const text of ['cancel my campaign', 'how do refunds work?', 'refund order 128872', 'thanks', "How's revenue this week?"]) assert.equal(followOn(text, 'Order #128873'), text, text)
})

test('the order on screen goes before the reason, and "cancel that" after a refund is the refund', () => {
  assert.equal(followOn('refund it because it arrived damaged', 'Order #128870'), 'refund it on order #128870 because it arrived damaged')
  assert.equal(followOn('refund it, wrong size', 'Order #128870'), 'refund it on order #128870, wrong size')
  for (const text of ['refund another order', 'refund the order from yesterday', 'cancel the promotion']) assert.equal(followOn(text, 'Order #128870'), text)
  assert.equal(followOn('cancel that', 'Order #128870 (refund)'), 'cancel that')
})

test('"mark it as shipped" after an order is that order, and "them" is what the list showed', () => {
  const ORDER = 'Order #128785'
  assert.equal(followOn('mark it as shipped', ORDER), 'Mark order #128785 as shipped')
  assert.equal(followOn('ship it with DHL, tracking 123456789', ORDER), 'Mark order #128785 as shipped with DHL, tracking 123456789')
  assert.equal(followOn('mark as shipped', ORDER), 'Mark order #128785 as shipped')
  for (const text of ['mark them as shipped', 'mark order 128700 as shipped', 'mark an order as shipped', 'mark the second one as shipped']) assert.equal(followOn(text, ORDER), text)
  assert.equal(followOn('mark her last order as shipped', 'Orders from Sarah Chen'), "mark Sarah Chen's last order as shipped")
  assert.equal(followOn('mark both as shipped', 'Orders from Sarah Chen'), 'mark both as shipped')
})

test('under a card that waits to mark orders as shipped, a carrier or a tracking number is for those orders', () => {
  const ONE = 'Order #128785 (shipping)'
  const TWO = 'Orders #128785, #128784 (shipping)'
  for (const [text, want] of [
    ['with UPS, tracking 1Z999AA10123456784', 'Mark order #128785 as shipped with UPS, tracking 1Z999AA10123456784'], ['tracking 1Z999AA10123456784', 'Mark order #128785 as shipped, tracking 1Z999AA10123456784'], ['the tracking number is 1Z999AA10123456784', 'Mark order #128785 as shipped, tracking 1Z999AA10123456784'],
    ['use DHL', 'Mark order #128785 as shipped with DHL'], ['no, with FedEx please', 'Mark order #128785 as shipped with FedEx'], ['Royal Mail', 'Mark order #128785 as shipped with Royal Mail'],
  ] as const) assert.equal(followOn(text, ONE), want)
  assert.equal(followOn('use DHL', TWO), 'Mark orders #128785, #128784 as shipped with DHL')
  // Dropping the card is never cancelling the order, and another question is another question.
  for (const text of ['cancel that', 'no, cancel it', 'can you cancel that', 'cancel the shipping', 'cancel all', 'what is the weather', 'How’s revenue this week?', 'with love']) for (const about of [ONE, TWO]) assert.equal(followOn(text, about), text)
  assert.equal(followOn('cancel the order', ONE), 'cancel the order on order #128785')
  assert.equal(followOn('1Z999AA10123456784', ONE), 'Mark order #128785 as shipped, tracking 1Z999AA10123456784')
  assert.equal(followOn('mark his last one as shipped', 'Order #128785'), 'mark his last one as shipped')
})

test('what changes a request to ship is asked about with it, and never put off as the next request', () => {
  for (const text of ['Mark order 128874 as shipped and the customer cancelled it', 'Ship orders 128870 to 128874 and take 128872 out', 'Ship order 128874 and the gloves come later']) assert.deepEqual(splitRequests(text, ctx()), { first: text, next: null }, text)
  assert.deepEqual(splitRequests('Mark order 128874 as shipped and show me the revenue chart', ctx()), { first: 'Mark order 128874 as shipped', next: 'Show me the revenue chart' })
})

test('"it" is of the first request, and "the last one" of several is never the shop’s last', () => {
  assert.equal(followOn('refund it and mark order 128873 as shipped', 'Order #128870'), 'refund it on order #128870 and mark order 128873 as shipped')
  assert.equal(followOn('refund $20 and ship it', 'Order #128870 (shipping)'), 'refund $20 on order #128870 and ship it')
  for (const text of ['cancel the last one', 'refund the latest one']) assert.match(followOn(text, 'Orders #128870, #128869 (shipping)'), /an order$/)
})
