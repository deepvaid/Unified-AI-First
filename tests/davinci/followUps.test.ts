import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advisorFollowUps, draftFollowUps, landingPrompts, pageGroupOf, revenueFollowUps, startSuggestions, type AskNeed, type PageGroup } from '../../src/davinci/followUps.ts'
import { routePrompt } from '../../src/davinci/promptRouting.ts'
import { todayRows } from '../../src/davinci/today.ts'
import { draftFromResolution, resolveWidgetRequest } from '../../src/davinci/widgetRequest.ts'
import { ALL_METRICS, ctx, MARKETING_ONLY_METRICS, SERVICE_ONLY_METRICS } from './fixtures.ts'

const drawn = (prompt: string, overrides = {}) => routePrompt(prompt, ctx(overrides)).lane === 'widget'

test('every landing chip is drawable on the account it is offered to', () => {
  for (const onDashboard of [true, false]) {
    for (const metrics of [ALL_METRICS, SERVICE_ONLY_METRICS, MARKETING_ONLY_METRICS]) {
      const c = ctx({ onDashboard, metrics })
      for (const prompt of landingPrompts(c)) assert.ok(drawn(prompt, { onDashboard, metrics }), prompt)
    }
  }
})

test('landing chips fit the account: no commerce prompts for service-only accounts', () => {
  const chips = landingPrompts(ctx({ onDashboard: false, metrics: SERVICE_ONLY_METRICS }))
  assert.deepEqual(chips, ['Show ticket volume over time', 'Show contact growth trend'])
  assert.equal(landingPrompts(ctx({ onDashboard: true })).length, 3)
  assert.equal(landingPrompts(ctx({ onDashboard: false })).length, 4)
})

test('follow-ups after a draft offer other views that the router draws exactly as asked', () => {
  const res = resolveWidgetRequest('Show open rate trend', ALL_METRICS)!
  const draft = { ...draftFromResolution(res, 'd1', 'Show open rate trend'), lastRefreshedAt: '' }
  const pills = draftFollowUps(draft, ctx())
  assert.equal(pills[0]?.text, 'Show open rate trend as a line chart')
  assert.ok(pills.length <= 3)
  for (const pill of pills) assert.ok(drawn(pill.text), pill.text)
})

test('a single-view metric offers related metrics, never a view it does not have', () => {
  const res = resolveWidgetRequest('Add a recent orders table', ALL_METRICS)!
  const draft = { ...draftFromResolution(res, 'd1', 'x'), lastRefreshedAt: '' }
  const pills = draftFollowUps(draft, ctx())
  assert.ok(pills.length > 0)
  assert.ok(pills.every((pill) => !/table|list/.test(pill.text) || pill.text !== 'Show recent orders as a table'))
  for (const pill of pills) assert.ok(drawn(pill.text), pill.text)
})

test('revenue follow-ups need Commerce', () => {
  assert.equal(revenueFollowUps(ctx()).length, 2)
  assert.deepEqual(revenueFollowUps(ctx({ metrics: SERVICE_ONLY_METRICS })), [])
})

const EVERYTHING = new Set<AskNeed>(['orders', 'refunds', 'shipping', 'drafts', 'products', 'catalog', 'stock', 'campaigns', 'segments', 'journeys', 'results', 'running', 'texts', 'export'])
const PAGES: PageGroup[] = ['orders', 'products', 'contacts', 'marketing', 'dashboard', 'other']
const TODAY = todayRows({ toSend: 168, returns: 8, paymentDue: 5, toAnswer: 9, low: 19 })
/** What answers each of them: its own skill, never the advisor's guess. */
const LANES: Record<string, string> = {
  'How’s revenue this week?': 'revenue', 'Where is my latest order?': 'find-order', 'Refund an order': 'refund-order', 'Mark an order as shipped': 'ship-orders', 'Which products are running low?': 'low-stock',
  'Draft a product description': 'product', 'Build a VIP customer segment': 'segment', 'Find customers who haven’t bought in 90 days': 'segment',
  'Run a campaign': 'campaign', 'Create an abandoned cart journey': 'journey', 'Create a win-back journey': 'journey', 'What needs my attention today?': 'today', 'Show me around': 'tour',
  'Change a price': 'set-price', 'Move some stock': 'move-stock', 'Make a draft order': 'new-draft',
  'Compare my last two campaigns': 'compare-campaigns', 'Pause a journey': 'pause-campaign', 'Draft a text message for my VIPs': 'new-text', 'Export my lapsed buyers': 'export-contacts',
}
function answeredBy(text: string, onDashboard: boolean): string {
  const route = routePrompt(text, ctx({ onDashboard }))
  return route.lane === 'intent' ? route.intent : route.lane === 'job' ? route.ask.job : route.lane
}

test('every page offers two to four suggestions, and each lands where it should', () => {
  for (const page of PAGES) {
    const onDashboard = page === 'dashboard'
    for (const today of [TODAY, []]) {
      const texts = startSuggestions(page, EVERYTHING, ctx({ onDashboard }), today)
      assert.ok(texts.length >= 2 && texts.length <= 4, `${page}: ${texts.length}`)
      for (const text of texts) assert.equal(answeredBy(text, onDashboard), LANES[text] ?? 'widget', `${page}: ${text}`)
    }
  }
})

test('suggestions fit the page, and do not repeat what Today lists above them', () => {
  assert.deepEqual(startSuggestions('orders', EVERYTHING, ctx({ onDashboard: false }), TODAY), ['Where is my latest order?', 'Refund an order', 'Make a draft order'])
  assert.deepEqual(startSuggestions('products', EVERYTHING, ctx({ onDashboard: false }), TODAY), ['Change a price', 'Move some stock', 'Draft a product description'])
  assert.ok(startSuggestions('products', EVERYTHING, ctx({ onDashboard: false })).includes('Which products are running low?'))
  assert.ok(!startSuggestions('other', EVERYTHING, ctx({ onDashboard: false }), TODAY).includes('What needs my attention today?'))
  assert.deepEqual(startSuggestions('dashboard', EVERYTHING, ctx()), landingPrompts(ctx()))
})

test('an account or a role that cannot do it is not offered it', () => {
  const service = startSuggestions('orders', new Set(), ctx({ onDashboard: false, metrics: SERVICE_ONLY_METRICS }))
  assert.deepEqual(service, ['Show me around', 'Show ticket volume over time', 'Show contact growth trend'])
  assert.ok(!startSuggestions('orders', new Set<AskNeed>(['orders']), ctx({ onDashboard: false })).includes('Refund an order'))
  assert.deepEqual(startSuggestions('other', new Set(), ctx({ onDashboard: false, hasDashboard: false, metrics: [] })), ['Show me around'])
})

test('a page is told by its address', () => {
  const cases: Record<string, PageGroup> = {
    '/commerce/2000290/orders': 'orders', '/commerce/2000290/orders/128785': 'orders', '/commerce/2000290/fulfillments': 'orders',
    '/commerce/2000290/products': 'products', '/commerce/2000290/inventory': 'products',
    '/accounts/2000290/contacts': 'contacts', '/accounts/2000290/segments/next-gen': 'contacts',
    '/accounts/2000290/campaigns': 'marketing', '/accounts/2000290/journeys/1/journey-builder': 'marketing',
    '/accounts/2000290/dashboard': 'dashboard', '/accounts/2000290/dashboards': 'dashboard',
    '/accounts/2000290/da-vinci/copilot': 'other', '/accounts/2000290/settings': 'other',
  }
  for (const [path, group] of Object.entries(cases)) assert.equal(pageGroupOf(path), group, path)
})

test('the row of Today that asks a question gets the products', () => {
  for (const row of todayRows({ toSend: 1, returns: 1, paymentDue: 1, toAnswer: 1, low: 1 })) if (row.ask) assert.equal(routePrompt(row.ask, ctx()).lane, 'job')
})

test('an account without orders or products is offered what it has', () => {
  const marketing: ReadonlySet<AskNeed> = new Set(['campaigns', 'segments', 'journeys'])
  assert.deepEqual(advisorFollowUps('Which products should I promote?', marketing), ['Run a campaign', 'Build a VIP customer segment', 'Show me around'])
})

test('after an advisor’s answer: what fits the question, never the question again', () => {
  const after = (question: string, can: ReadonlySet<AskNeed> = EVERYTHING) => advisorFollowUps(question, can)
  assert.deepEqual(after('How do I get more repeat customers?'), ['Create a win-back journey', 'Find customers who haven’t bought in 90 days', 'Run a campaign'])
  assert.deepEqual(after('What are my top selling products?'), ['Which products are running low?', 'Change a price', 'Draft a product description'])
  assert.deepEqual(after('Should I lower my prices?'), ['Change a price', 'Which products are running low?', 'How’s revenue this week?'])
  assert.deepEqual(after('What needs my attention today?'), ['Mark an order as shipped', 'Where is my latest order?', 'How’s revenue this week?'])
  assert.deepEqual(after('How did my last campaign perform?'), ['Compare my last two campaigns', 'Run a campaign', 'Build a VIP customer segment'])
  assert.deepEqual(after('Which journeys do I have?'), ['Pause a journey', 'Create an abandoned cart journey', 'Create a win-back journey'])
  // One campaign has nothing to stand beside; without running journeys there is none to pause.
  assert.deepEqual(after('How did my last campaign perform?', new Set(['campaigns', 'segments', 'journeys'])), ['Run a campaign', 'Build a VIP customer segment', 'Create an abandoned cart journey'])
  assert.deepEqual(after('Tell me a joke'), ['How’s revenue this week?', 'What needs my attention today?', 'Show me around'])
  assert.deepEqual(after('Tell me a joke', new Set()), ['Show me around'])
  assert.deepEqual(after('What needs my attention?', new Set()), ['Show me around'])
  assert.equal(after('What can you do?'), null)
  assert.equal(after('Help!'), null)
  for (const question of ['repeat customers', 'products', 'orders', 'campaign', 'journeys', 'sales', 'segments', 'x']) {
    for (const text of after(question)!) assert.equal(answeredBy(text, false), LANES[text], text)
  }
})
