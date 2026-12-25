import { test } from 'node:test'
import assert from 'node:assert/strict'
import { asksForNewProduct, classifyIntent, isAside, isExplainQuestion, isQuestion, routePrompt, visualAsk, wantsVisual } from '../../src/davinci/promptRouting.ts'
import { allTours } from '../../src/tour/tour.ts'
import { ctx, SERVICE_ONLY_METRICS } from './fixtures.ts'

const lane = (prompt: string, overrides = {}) => routePrompt(prompt, ctx(overrides))

// ── Explicit chart asks land in the widget lane — even when a keyword intent also matches ──
const widgetPrompts: Array<[string, string]> = [
  ['Show open rate trend for last 30 days', 'marketing_open_rate_over_time'],
  ['Add a recent orders table', 'commerce_recent_orders'],
  ['Create a revenue by channel widget', 'commerce_revenue_by_channel'],
  ['Revenue by channel for last 90 days', 'commerce_revenue_by_channel'],
  ['Show me revenue by week as a bar chart', 'commerce_revenue_over_time'],
  ['Show revenue over time', 'commerce_revenue_over_time'],
  ["What's revenue by channel?", 'commerce_revenue_by_channel'],
  ['Add a line chart of orders for the last 30 days', 'commerce_orders'],
  ['Show top products as a pie chart', 'commerce_best_sellers'],
  ['Show contacts by domain as a donut', 'contacts_by_domain'],
  ['Add a deliverability gauge', 'marketing_deliverability_score'],
  ['Make a chart of email volume', 'marketing_email_volume'],
  ['Show audience growth chart', 'contacts_growth'],
  ['Show RFM heatmap', 'analytics_rfm_engagement'],
  ['Show ticket volume over time', 'service_ticket_volume'],
  ['Add a top campaigns table', 'marketing_top_campaigns'],
  // A bare metric phrase may carry filler, a range, a number, or "by <measure>" — nothing else.
  ['show my open rate', 'marketing_open_rate'],
  ['top 5 campaigns', 'marketing_top_campaigns'],
  ['orders last 30 days', 'commerce_orders'],
  ['Top campaigns by revenue', 'marketing_top_campaigns'],
  ['top products by revenue', 'commerce_best_sellers'],
  ['top campaigns by open rate', 'marketing_top_campaigns'],
  // …and the ways a request is put around the name: polite frames, discourse words, date qualifiers.
  ['Can you show me my open rate', 'marketing_open_rate'],
  ['Now show conversion rate', 'commerce_conversion_rate'],
  ['Give me orders', 'commerce_orders'],
  ['Let me see orders over time', 'commerce_orders'],
  ["today's orders", 'commerce_orders'],
  ['orders from last month', 'commerce_orders'],
  ['orders since Monday', 'commerce_orders'],
  ['show me orders now', 'commerce_orders'],
  ['orders summary', 'commerce_orders'],
  ['orders so far', 'commerce_orders'],
  ['open rate pls', 'marketing_open_rate'],
  // A read ask that names a campaign or segment is a chart, not a wizard or a card.
  ['I want to see campaign revenue by folder', 'marketing_campaign_revenue'],
  ['I need to see revenue by campaign', 'marketing_campaign_revenue'],
  ['I want to see contacts by segment', 'contacts_top_segments'],
  // "run" / "send" / "launch" without anything deliverable is not an errand.
  ['Run a report on revenue by channel', 'commerce_revenue_by_channel'],
  ['Can you run a report on revenue by channel?', 'commerce_revenue_by_channel'],
  ['Show revenue by day since launch', 'commerce_revenue_over_time'],
  ['Show me how many emails we send per day', 'marketing_email_volume'],
  ['Show revenue by channel during the campaign run', 'commerce_revenue_by_channel'],
  // A cadence word beside a chart ask is still a chart ask.
  ['Show sends per month', 'analytics_sends_over_time'],
]
for (const [prompt, metricId] of widgetPrompts) {
  test(`widget lane: "${prompt}"`, () => {
    const decision = lane(prompt)
    assert.equal(decision.lane, 'widget')
    if (decision.lane === 'widget') assert.equal(decision.resolution.metric.id, metricId)
  })
}

test('widget lane also works off a dashboard route when a dashboard exists', () => {
  assert.equal(lane('Create a revenue by channel widget', { onDashboard: false }).lane, 'widget')
})

test('on a dashboard, a bare metric word is a request for that metric', () => {
  const decision = lane('orders')
  assert.equal(decision.lane, 'widget')
  assert.equal(lane('orders', { onDashboard: false }).lane, 'gemini')
})

// ── Status asks stay canned cards ──
for (const prompt of ["How's revenue this week?", 'What was revenue in November?', 'Revenue in November', 'What was revenue last month?', 'sales since 1 December', 'how much did we make', 'revenue today', 'Show me revenue this week', 'How much did we make last week?']) {
  test(`revenue card: "${prompt}"`, () => {
    assert.deepEqual(lane(prompt), { lane: 'intent', intent: 'revenue' })
  })
}

// ── Questions and analysis go to the advisor ──
const advisorPrompts = [
  'Explain this chart',
  'Why is my open rate chart flat?',
  'Which KPI should I focus on?',
  'Summarize my dashboard',
  'What does this revenue chart show?',
  'How can I increase sales?',
  'Which audience should I target?',
  'What needs my attention this morning?',
  'Which of my products should I put on sale this week and why?',
  'Draft a sales email for Black Friday',
  'Draft an email announcing our new product',
  'My orders dropped this week',
  'How do I run a campaign?',
  "What's the best time to send a newsletter?",
  "What's my cart abandonment rate?",
  'How many lapsed customers do I have?',
  'Was my last campaign any good?',
  'How do I add a chart?',
  'I want to review my welcome journey',
  'Review my journey "Abandoned Cart Recovery" and suggest improvements to timing and copy.',
  'Help me build my new journey "Win-back flow" — suggest a trigger, the email sequence and timing.',
  // Names in quotes are not part of the request: a journey called "Weekly Sales Report" is not a weekly chart.
  'Review my data journey "Weekly Sales Report" and suggest improvements to timing and copy.',
  'Review my storefront theme "Black Friday Chart" and suggest improvements to layout and colors.',
  'Review my journey "Sales by Channel" and suggest improvements.',
  // A cadence word beside an errand is not a chart.
  'Send a weekly digest to subscribers',
  // Questions and asks for ideas are not briefs for the campaign wizard or the product card.
  'What time should I send my campaign?',
  'Which day is best to send a newsletter?',
  "When's a good time to send my newsletter?",
  'Do I need a campaign for Black Friday?',
  'I need ideas for a campaign',
  'need a subject line for my newsletter',
  "Don't send the newsletter",
  "Why can't I add a product?",
  'Where do I add a new product?',
  "my new product isn't showing",
  'new product ideas',
  // A sentence that merely contains a metric is a conversation, not "show me that metric".
  'boost sales',
  'grow revenue',
  'increase orders',
  'sales strategy',
  'sales advice',
  'get more customers',
  'sales are slow',
  'sales down',
  'low sales',
  'my customers are angry',
  'thanks for the orders',
  // Forecasts and complaints around a metric name are still conversations.
  'orders next year',
  'forecast orders',
  'improve open rate',
  'orders are terrible',
  // Errands and asks FOR content: the advisor, not a chart.
  'Schedule a weekly email',
  'Draft a subject line for my newsletter',
  'Give me campaign ideas',
  'Send me some newsletter tips',
  'Send me campaign ideas',
  // A question stays a question with a greeting in front.
  'Hey Da Vinci, what time should I send a campaign?',
]
for (const prompt of advisorPrompts) {
  test(`advisor: "${prompt}"`, () => {
    assert.equal(lane(prompt).lane, 'gemini', JSON.stringify(lane(prompt)))
  })
}

// ── Action intents ──
const intentPrompts: Array<[string, string]> = [
  ["I want to win back customers who haven't bought in 90 days", 'journey'],
  ['Build a VIP segment', 'segment'],
  ['Build a VIP customer segment', 'segment'],
  ['Run a campaign to VIP customers', 'campaign'],
  ['Run a campaign', 'campaign'],
  ['Can you run a campaign to lapsed buyers?', 'campaign'],
  ['Draft a product description', 'product'],
  ['Which recommendation engine should I use on my home page?', 'engine'],
  ['Create a welcome series', 'journey'],
  // Cadence and "by <dimension>" words don't turn an action into a chart.
  ['Send a weekly newsletter to VIP customers', 'campaign'],
  ['Send a monthly newsletter', 'campaign'],
  ['Create a weekly email campaign', 'campaign'],
  ['Send a newsletter by region', 'campaign'],
  ['Build a segment by country', 'segment'],
  ['Create a welcome series by segment', 'journey'],
  // An audience that mentions a negation is still a brief.
  ["Create a campaign to customers who haven't ordered in 60 days", 'campaign'],
  ['Make a campaign for lapsed buyers', 'campaign'],
  ['Add a new product', 'product'],
  // A brief that merely CONTAINS ideas, a subject line, a negation or a quoted name is still a brief.
  ['Send a newsletter with holiday gift ideas', 'campaign'],
  ['Create a campaign with the subject line "Summer sale"', 'campaign'],
  ["Don't forget to send a newsletter to VIPs", 'campaign'],
  ['Send "Summer Newsletter" to VIP customers', 'campaign'],
  ['Launch "Cyber Monday Blast" to all subscribers', 'campaign'],
  ['I want to send a campaign', 'campaign'],
  ['I need a campaign for Black Friday', 'campaign'],
  ['I want a campaign for lapsed buyers', 'campaign'],
  ['I want a segment by country', 'segment'],
  // A greeting or the assistant's name in front doesn't turn a polite request into a question.
  ['Hey Da Vinci, can you create a campaign?', 'campaign'],
  ['Da Vinci, can you send a newsletter to VIP customers?', 'campaign'],
  ['Hi, could you write a product description?', 'product'],
]
for (const [prompt, intent] of intentPrompts) {
  test(`intent ${intent}: "${prompt}"`, () => {
    assert.deepEqual(lane(prompt), { lane: 'intent', intent })
  })
}

// ── Hints and missing dashboards ──
test('a chart word with no matching metric gets the widget hint, not a made-up draft', () => {
  assert.deepEqual(lane('Show me a pie chart of unicorns'), { lane: 'widget-hint' })
  assert.deepEqual(lane('Add a products table'), { lane: 'widget-hint' })
})

test('with no dashboard to add to, chart prompts do not draft widgets', () => {
  const noDashboard = { hasDashboard: false }
  assert.deepEqual(lane('Show open rate trend', noDashboard), { lane: 'widget-hint' })
  assert.deepEqual(lane("How's revenue this week?", noDashboard), { lane: 'intent', intent: 'revenue' })
})

test('service-only accounts', () => {
  const service = { metrics: SERVICE_ONLY_METRICS }
  assert.equal(lane('Show ticket volume over time', service).lane, 'widget')
  assert.deepEqual(lane('Show open rate trend', service), { lane: 'widget-hint' })
})

// ── The pieces ──
test('classifyIntent: explain guard sits inside it, so answer() cannot fall back to a canned card', () => {
  assert.equal(classifyIntent('What does this revenue chart show?'), 'fallback')
  assert.equal(classifyIntent('How can I increase sales?'), 'fallback')
  assert.equal(classifyIntent('Which audience should I target?'), 'fallback')
  assert.equal(classifyIntent("How's revenue this week?"), 'revenue')
})

test('isExplainQuestion / wantsVisual', () => {
  assert.equal(isExplainQuestion('explain this chart'), true)
  assert.equal(isExplainQuestion('show me a chart of revenue'), false)
  assert.equal(wantsVisual('Show me revenue'), false)
  assert.equal(wantsVisual('Show me revenue over time'), true)
  assert.equal(wantsVisual('Revenue by channel'), true)
  assert.equal(wantsVisual('How do I add a chart?'), false)
})

test('visualAsk: an explicit chart ask, a breakdown alone, or nothing', () => {
  assert.equal(visualAsk('Show revenue as a line chart'), 'chart')
  assert.equal(visualAsk('Add revenue to my dashboard'), 'chart')
  assert.equal(visualAsk('Show revenue over time'), 'chart')
  assert.equal(visualAsk('Revenue by channel'), 'breakdown')
  assert.equal(visualAsk('Show sends per month'), 'breakdown')
  assert.equal(visualAsk('Send a weekly digest to subscribers'), 'none')
  assert.equal(visualAsk('Review my data journey "Weekly Sales Report"'), 'none')
  // A prompt that is little more than a quote keeps it — there is nothing else to route on.
  assert.equal(visualAsk('Show "revenue by channel"'), 'breakdown')
})

test('a breakdown ask yields to an action intent, but not to a status ask or a read-only segment ask', () => {
  assert.deepEqual(lane('Build a segment by country'), { lane: 'intent', intent: 'segment' })
  assert.equal(lane("What's revenue by channel?").lane, 'widget')
  assert.equal(lane('Show contacts by segment').lane, 'widget')
})

test('a generic "chart" of a KPI-only metric says it drafted a tile', () => {
  for (const prompt of ['Make a chart of orders', 'Show me a graph of my orders over time', 'Plot my orders by week']) {
    const decision = lane(prompt)
    assert.equal(decision.lane, 'widget', prompt)
    if (decision.lane === 'widget') assert.match(decision.resolution.note ?? '', /only be shown as a KPI tile.*instead of a chart/, prompt)
  }
})

test('isQuestion ignores casing, and a greeting or the assistant\'s name in front', () => {
  assert.equal(isQuestion('How many carts were abandoned'), true)
  assert.equal(isQuestion('What is my abandoned cart rate'), true)
  assert.equal(isQuestion('Hey Da Vinci, what time should I send a campaign?'), true)
  assert.equal(isQuestion('Hey Da Vinci, can you create a campaign?'), false)
  assert.equal(isQuestion('Da Vinci, can you send a newsletter?'), false)
  assert.equal(isQuestion('Recover abandoned carts'), false)
})

test('a quoted name is ignored only where a cue says it is a name', () => {
  // The journey/theme hand-offs quote a merchant-authored name after a cue word…
  assert.equal(visualAsk('Review my data journey "Weekly Sales Report" and suggest improvements'), 'none')
  assert.equal(visualAsk('Review "Weekly Deals" journey'), 'none')
  assert.equal(visualAsk('Review my storefront theme "Black Friday Chart"'), 'none')
  // …but a quote that is the thing to send stays part of the request.
  assert.deepEqual(lane('Send "Summer Newsletter" to VIP customers'), { lane: 'intent', intent: 'campaign' })
})

test('a request to make a segment is a segment, whatever goal it describes', () => {
  // The segment is the thing asked for — these used to come back as a win-back journey.
  for (const prompt of [
    'Build a segment of lapsed customers',
    'Create an audience of dormant subscribers',
    'Make a segment of customers who stopped buying',
    'Create a segment for cart abandoners to re-engage',
  ]) assert.equal(classifyIntent(prompt), 'segment', prompt)
  // Goal language with no segment asked for is still a journey…
  for (const prompt of [
    "Win back customers who haven't bought in 90 days",
    'Re-engage my dormant audience',
    'Recover abandoned carts',
  ]) assert.equal(classifyIntent(prompt), 'journey', prompt)
  // …and so is a journey that merely targets a segment.
  assert.equal(classifyIntent('Create a win-back journey for my lapsed segment'), 'journey')
})

// ── The way to a page ────────────────────────────────────────────────────────
// Asked for in so many words, the page is offered whatever else the words could mean.
const wayPrompts: Array<[string, string[]]> = [
  ['take me to orders', ['commerce/orders/sales-orders']],
  ['Go to the profit report', ['analytics/profit']],
  ['Where is the audit log?', ['settings/audit-log']],
  ['Open the price lists', ['commerce/b2b/price-lists']],
  ['where are the trade applications', ['commerce/b2b/business-applications']],
  ['How do I get to billing?', ['settings/account-billing']],
  ['take me to the dashboard', ['dashboards/home']],
  ['where is Amazon', ['commerce/sales-channels/marketplaces']],
  ['where are my orders', ['commerce/orders/sales-orders']],
  // Two pages fit as well as each other: both are offered.
  ['Take me to subscriptions', ['commerce/subscriptions/subscribers', 'commerce/subscriptions/plans']],
]
for (const [prompt, places] of wayPrompts) {
  test(`the way to a page: "${prompt}"`, () => {
    assert.deepEqual(lane(prompt), { lane: 'navigate', places })
    assert.deepEqual(lane(prompt, { onDashboard: false }), { lane: 'navigate', places })
  })
}

const storePrompts = [
  'Open a new store', 'I want to open a store for handmade candles', 'Can you create an online shop for my pottery?', 'help me set up a small web store', 'build me a webshop',
  'How do I start a store?', 'I want to start selling candles', 'Hey Da Vinci, make another store', 'help me sell my mugs online',
]
for (const prompt of storePrompts) {
  test(`a new store: "${prompt}"`, () => {
    assert.deepEqual(lane(prompt), { lane: 'navigate', places: ['da-vinci/store-maker'] })
  })
}

test('what only mentions a store is not a request for a new one', () => {
  for (const prompt of [
    'Create a segment of store shoppers', 'Send an email about our new store', 'Should I open a second store?', 'What does it cost to open a shop?', 'open my store', 'Where are my stores',
    'Create a campaign for my store', 'I want to sell more', 'Give this customer a store credit', 'make a coupon for the shop', 'How do I start selling on Amazon?', 'Create a journey for store visitors',
  ]) assert.notDeepEqual(lane(prompt), { lane: 'navigate', places: ['da-vinci/store-maker'] }, prompt)
})

test('a softer ask for a page lets a chart or a figure answer first, and is offered the page when they cannot', () => {
  // No profit metric to chart: the page it is on.
  assert.deepEqual(lane('Where do I see profit by channel?'), { lane: 'navigate', places: ['analytics/profit'] })
  assert.deepEqual(lane('where can I see the campaign reports'), { lane: 'navigate', places: ['analytics/campaign-reports'] })
  assert.deepEqual(lane('show me the orders page'), { lane: 'navigate', places: ['commerce/orders/sales-orders'] })
  // A chart that can be drawn is drawn.
  const drawn = lane('where can I see revenue by channel')
  assert.equal(drawn.lane, 'widget')
  // "open orders" on a dashboard is the orders metric, as before; anywhere else it is the Orders page.
  assert.equal(lane('open orders').lane, 'widget')
  assert.deepEqual(lane('open orders', { onDashboard: false }), { lane: 'navigate', places: ['commerce/orders/sales-orders'] })
})

test('what only looks like asking the way is answered as before', () => {
  assert.deepEqual(lane("How's revenue this week?"), { lane: 'intent', intent: 'revenue' })
  assert.equal(lane('Show me orders').lane, 'widget')
  assert.equal(lane('Show me orders', { onDashboard: false }).lane, 'gemini')
  assert.deepEqual(lane('How do I run a campaign?'), { lane: 'gemini' })
  assert.deepEqual(lane('Draft a flash sale campaign for my VIPs'), { lane: 'intent', intent: 'campaign' })
  assert.deepEqual(lane('show me my segments'), { lane: 'intent', intent: 'segment' })
  assert.equal(lane('go to sales by channel report').lane, 'widget')
  // A page is asked for but none is named: the advisor answers (and may name a place itself).
  assert.deepEqual(lane('Where do I change who my emails come from?'), { lane: 'gemini' })
  assert.deepEqual(lane('How do I connect Amazon?'), { lane: 'gemini' })
  assert.deepEqual(lane('Where is my order?'), { lane: 'navigate', places: ['commerce/orders/sales-orders'] })
  assert.deepEqual(lane('take me to the moon'), { lane: 'gemini' })
})

// ── Guided tours ─────────────────────────────────────────────────────────────
test('asking to be shown around offers the tours; asking how one thing works offers its tour', () => {
  assert.deepEqual(lane('Show me around'), { lane: 'tour', tour: null })
  assert.deepEqual(lane('Give me a tour'), { lane: 'tour', tour: null })
  assert.deepEqual(lane('How does B2B ordering work?'), { lane: 'tour', tour: 'b2b' })
  assert.deepEqual(lane('walk me through subscriptions'), { lane: 'tour', tour: 'subscriptions' })
  assert.deepEqual(lane('Show me how marketplaces work'), { lane: 'tour', tour: 'marketplaces' })
  assert.deepEqual(lane('take the tour of profit'), { lane: 'tour', tour: 'profit' })
})

test('a tour asked for by its name is that tour', () => {
  for (const tour of allTours()) {
    for (const ask of [`Show me the ${tour.name}`, `Start the ${tour.name}`, tour.name, `Can I take the ${tour.name.toLowerCase()}?`, `open the ${tour.name}`]) {
      assert.deepEqual(lane(ask), { lane: 'tour', tour: tour.id }, ask)
    }
  }
  assert.deepEqual(lane('Take the subscription tour'), { lane: 'tour', tour: 'subscriptions' })
  assert.deepEqual(lane('Is there an Amazon tour?'), { lane: 'tour', tour: 'marketplaces' })
  // A tour in something to be written or sent is not one of these.
  assert.deepEqual(lane('Send a campaign about our wholesale factory tour'), { lane: 'intent', intent: 'campaign' })
  assert.notEqual(lane('Write an email to subscribers about our winery tour').lane, 'tour')
  // How something else works stays a question for the advisor.
  assert.deepEqual(lane('How does segmentation work?'), { lane: 'gemini' })
})

test('only something new to sell is a new product; a text about one is not', () => {
  for (const text of ['Add a product called Trail Lamp', 'Create a new product', 'I want to add a new item to my store', 'Create a product: linen shirt, $45']) assert.equal(asksForNewProduct(text), true, text)
  for (const text of ['Write a product description for the Boltline Commuter Max', 'Draft a product description', 'Write a description for the Halocap Kids Helmet', "How's revenue this week?"]) assert.equal(asksForNewProduct(text), false, text)
})

test('orders are counted with the revenue, unless a state of them is asked for', () => {
  for (const text of ['How many orders did we get today?', 'number of orders last month']) assert.deepEqual(lane(text), { lane: 'intent', intent: 'revenue' }, text)
  for (const text of ['How many orders are waiting to be shipped?', 'How many return requests are open?', 'how many orders were cancelled this week']) assert.deepEqual(lane(text), { lane: 'gemini' }, text)
})

test('taking a widget off a dashboard is not asking for one more', () => {
  for (const text of ['Remove the revenue chart from my dashboard', 'Delete the tickets widget', 'Take the orders tile off the dashboard', 'please hide this chart']) {
    const route = lane(text, { hasDashboard: true })
    assert.ok(route.lane === 'navigate' && /can’t take a widget off/.test(route.cannot ?? ''), text)
  }
  for (const text of ['Add a revenue chart to my dashboard', 'Take me to my dashboard', 'Show revenue as a chart']) {
    const route = lane(text, { hasDashboard: true })
    assert.ok(!(route.lane === 'navigate' && route.cannot), text)
  }
})

test('while a product is drafted, a question or the way to a page is not a change to the draft', () => {
  for (const text of ['What are my top selling products?', 'Take me to orders', 'How do I import products?', 'thanks', 'show me around', 'Goodbye']) assert.ok(isAside(text), text)
  for (const text of ['make it shorter', 'Can you make it shorter?', 'How about a funnier tone?', 'Set the price to $129', 'Leather wallet, $45', 'in black']) assert.ok(!isAside(text), text)
})

test('a page asked for as a page is that page, whatever else its name means', () => {
  for (const [text, place] of [
    ['Show me the Sales Orders page', 'commerce/orders/sales-orders'], ['Show me the Segments page', 'cdp/segments'], ['Show me the segment list', 'cdp/segments'],
    ['Show me the Sales Summary page', 'analytics/sales-summary'], ['Open sales report', 'analytics/sales-summary'],
  ] as const) assert.deepEqual(lane(text), { lane: 'navigate', places: [place] }, text)
})

test('several pages in one sentence are all offered', () => {
  const places = (text: string) => { const route = lane(text); return route.lane === 'navigate' ? route.places : route.lane }
  assert.deepEqual(places('Take me to orders, campaigns and tickets'), ['commerce/orders/sales-orders', 'marketing/campaigns/email-campaigns', 'service/tickets'])
  assert.deepEqual(places('Take me to orders and the profit report'), ['commerce/orders/sales-orders', 'analytics/profit'])
  assert.deepEqual(places('Take me to the profit report'), ['analytics/profit'])
})

test('a photo, a sale or the shop itself is not a product to add or describe', () => {
  for (const text of [
    'Add the new jacket to the Summer collection', 'Create a shoe sale for the weekend', 'Create a t-shirt giveaway', 'add a photo to the mug', 'Add a gift bag option at checkout',
    'Create a survey about our jackets', 'Write a description for my store', 'Write a description for the About page', 'Write a job description for a warehouse manager',
  ]) assert.notEqual(classifyIntent(text), 'product', text)
  for (const text of ["Add a men's trail running shoe", 'Add a linen shirt for $45 in S to L', 'Add a red jacket to my store', 'Create a product description for the Boltline Glide', 'Write a description for a ceramic mug', 'Add a mug called Photo Finish']) assert.equal(classifyIntent(text), 'product', text)
})

test('a size chart is a page of the shop, not a chart on a dashboard', () => {
  for (const text of ['Take me to size charts', 'delete the size chart for helmets', 'hide the size chart on my store']) {
    const route = routePrompt(text, ctx({ onDashboard: false }))
    assert.deepEqual(route, { lane: 'navigate', places: ['products/size-charts'] }, text)
  }
})

test('an average a day is one figure, and "by day" is a chart', () => {
  for (const text of ['average daily revenue last month', 'what is the average daily revenue in november', 'average revenue per day last month']) assert.deepEqual(routePrompt(text, ctx({ onDashboard: false })), { lane: 'intent', intent: 'revenue' }, text)
  assert.equal(routePrompt('show me revenue by day', ctx({ onDashboard: false })).lane, 'widget')
})
