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
    ["How's revenue this week?", 'compared to November', 'in November', ''],
  ]
  for (const [about, said, period, source] of table) {
    const request = followOn(said, about)
    assert.equal(routePrompt(request, ctx({ onDashboard: false })).lane, 'intent', `${said} -> ${request}`)
    assert.deepEqual(reads(request), [period, source], `${said} -> ${request}`)
  }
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
  assert.equal(followOn('Show it as a chart', "How's revenue this week?"), 'Show revenue over time as a chart')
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
