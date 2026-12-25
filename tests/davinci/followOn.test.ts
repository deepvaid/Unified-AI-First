import assert from 'node:assert/strict'
import { test } from 'node:test'
import { followOn, splitRequests } from '../../src/davinci/followOn.ts'
import { routePrompt } from '../../src/davinci/promptRouting.ts'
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
