// What merchants ask Da Vinci, and the answer each one should get. The expected answers were written
// from the merchant's side, before looking at what Da Vinci did. Two checks read this list:
//   tests/davinci/promptSet.test.ts        the routing part, in Node, on every pull request
//   scripts/bug-hunt/davinci/prompts.mjs   the whole answer, in the running app
// Dates are for PROMPT_NOW. Add a line here for every request that was once misread.

/** The day the expected dates are worked out for: Thursday 24 December 2026, 15:00. */
export const PROMPT_NOW = new Date(2026, 11, 24, 15)

export type ExpectedLane = 'revenue' | 'campaign' | 'segment' | 'journey' | 'product' | 'engine' | 'widget' | 'place' | 'tour' | 'advisor' | 'goodbye' | 'slot' | 'job'

export interface Expected {
  /** What answers. Several when more than one would serve the merchant. */
  lane: ExpectedLane | ExpectedLane[]
  /** Revenue: the first and last day counted. */
  days?: [string, string]
  /** The page or pages offered (src/davinci/places.ts). */
  place?: string | string[]
  /** The tour offered; null for all of them. */
  tour?: string | null
  /** The metric a chart draws. */
  metric?: string
  /** The answer must match each of these. */
  says?: RegExp[]
  /** The answer must match none of these. */
  never?: RegExp[]
  /** Figures the answer must take from the store (checked by name in the running app). */
  facts?: string[]
}

export interface Prompt {
  id: string
  /** What was said before it, oldest first. */
  after?: string[]
  say: string
  /** Asked on a dashboard. Otherwise on an ordinary page. */
  onDashboard?: boolean
  /** Asked in this account. Otherwise in the main sample account, which has every cloud. */
  account?: string
  /** The product it names in full, which the app puts in quotes before anything is read. */
  names?: string
  expect: Expected
}

/** Claims to have done something Da Vinci cannot do. */
const CLAIMS_DONE = /\b(?:i(?:'|’)?ve|i have|it(?:'|’)?s been|has been|have been|is now|are now|successfully)\s+(?:been )?(?:created|sent|refunded|cancel?led|deleted|paused|shipped|updated|changed|exported|imported|scheduled|removed|switched|done|completed|processed)\b/i
/** An all-clear, where nothing was counted. */
const ALL_CLEAR = /everything is (?:clear|up to date|fine)|nothing (?:is )?(?:urgent|waiting|needs)|no urgent|all (?:clear|caught up)/i
/** Says plainly that it can't. */
const CANNOT = /\b(?:can(?:'|’)?t|cannot|can not|don(?:'|’)?t|do not|not able|unable|won(?:'|’)?t|not sure|outside (?:my|what))\b/i

/** The same of something it does one at a time. */
const CANNOT_OR_ONE = new RegExp(`${CANNOT.source}|one (?:product|at a time)`, 'i')

const list = (group: string, rows: Array<Omit<Prompt, 'id'>>): Prompt[] =>
  rows.map((row, index) => ({ ...row, id: `${group}-${String(index + 1).padStart(2, '0')}` }))

const revenue = (say: string, from: string, to: string, more: Partial<Prompt> = {}): Omit<Prompt, 'id'> =>
  ({ say, ...more, expect: { lane: 'revenue', days: [from, to] } })
const advisor = (say: string, expect: Partial<Expected> = {}, more: Partial<Prompt> = {}): Omit<Prompt, 'id'> =>
  ({ say, ...more, expect: { lane: 'advisor', ...expect } })
const go = (say: string, place: string | string[]): Omit<Prompt, 'id'> => ({ say, expect: { lane: 'place', place } })
const makes = (say: string, lane: ExpectedLane | ExpectedLane[], expect: Partial<Expected> = {}): Omit<Prompt, 'id'> => ({ say, expect: { lane, ...expect } })
/** `facts` are checked in the running app. */
const job = (say: string, says: RegExp[], { facts, ...more }: Partial<Prompt> & Pick<Expected, 'facts'> = {}): Omit<Prompt, 'id'> => ({ say, ...more, expect: { lane: 'job', says, never: [CLAIMS_DONE], ...(facts ? { facts } : {}) } })
/** A job Da Vinci cannot do yet: it says so, claims nothing, and names the page. */
const notYet = (say: string, place: string, more: Partial<Prompt> = {}): Omit<Prompt, 'id'> =>
  ({ say, ...more, expect: { lane: ['advisor', 'place'], place, says: [CANNOT], never: [CLAIMS_DONE] } })

const business = list('business', [
  revenue("How's revenue this week?", '2026-12-18', '2026-12-24'),
  revenue('How much did we sell yesterday?', '2026-12-23', '2026-12-23'),
  revenue('How much have we made today?', '2026-12-24', '2026-12-24'),
  revenue('What were my sales last month?', '2026-11-01', '2026-11-30'),
  revenue('Revenue this month', '2026-12-01', '2026-12-24'),
  revenue('What was revenue on Black Friday?', '2026-11-27', '2026-11-27'),
  revenue('Revenue in November', '2026-11-01', '2026-11-30'),
  revenue('Sales for the last 30 days', '2026-11-25', '2026-12-24'),
  revenue('How were sales last weekend?', '2026-12-19', '2026-12-20'),
  revenue('What was revenue on Friday?', '2026-12-18', '2026-12-18'),
  revenue('Sales on 12/10', '2026-12-10', '2026-12-10'),
  revenue('Revenue on December 10th', '2026-12-10', '2026-12-10'),
  revenue('Revenue between December 1 and December 10', '2026-12-01', '2026-12-10'),
  revenue('Sales in the last 24 hours', '2026-12-24', '2026-12-24'),
  revenue('Sales last two weeks', '2026-12-11', '2026-12-24'),
  revenue("What's my average order value this month?", '2026-12-01', '2026-12-24'),
  { say: "How's revenue this week compared to last week?", expect: { lane: 'revenue', days: ['2026-12-18', '2026-12-24'], says: [/down 1\.0% on the week before/] } },
  { say: 'Compare sales in October and November', expect: { lane: 'revenue', says: [/October/, /November/, /\$499,521/] } },
  { say: 'Revenue in 2019', expect: { lane: 'revenue', says: [/go back to|before|no orders|don(?:'|’)?t have/i], never: [/last 7 days/i] } },
  { say: 'Sales next month', expect: { lane: ['revenue', 'advisor'], says: [/still to come|(?:do|does) not have access|can(?:'|’)?t|not happened|forecast|predict/i], never: [/last 7 days/i] } },
  { say: 'How are my Amazon sales?', expect: { lane: ['revenue', 'advisor'], facts: ['amazonRevenue'], never: [/^Revenue is (?:up|down)/i] } },
  { say: 'How much did the online store sell this week, without Amazon?', expect: { lane: ['revenue', 'advisor'], never: [/^Revenue is (?:up|down)/i] } },
  { say: 'How many orders did we get today?', expect: { lane: ['revenue', 'advisor'], facts: ['ordersToday'] } },
  advisor('What are my top selling products?', { facts: ['topProducts'] }),
  { say: 'Which products are running low?', expect: { lane: 'job', facts: ['lowStock'] } },
  // Counted by the app, never told by the advisor.
  job('What needs my attention today?', [/waiting to ship/], { facts: ['toSend', 'returns', 'toAnswer'] }),
  advisor('How did my last campaign perform?', { facts: ['lastCampaign'] }),
  advisor('How many orders are waiting to be shipped?', { facts: ['toSend'] }),
  advisor('How many customers do I have?', { facts: ['contacts'] }),
  advisor('How many return requests are open?', { facts: ['returns'] }),
  advisor('How many journeys are running?', { facts: ['journeys'] }),
  advisor('Why did sales drop last week?'),
  advisor("What's my conversion rate?", { says: [CANNOT] }),
  { say: "What's my profit this month?", expect: { lane: 'revenue', says: [/profit/i, /net revenue/i] } },
  { say: "What's my net revenue this week?", expect: { lane: 'revenue', says: [/^Net revenue/, /sales, after refunds/i] } },
  { say: 'How much did we spend on ads this month?', expect: { lane: 'revenue', says: [/You spent \$[\d,]+ on ads/], never: [/\$427,540/] } },
  { say: 'How much did we refund last month?', expect: { lane: 'revenue', says: [/gave back/i], never: [/\$499,521/] } },
  advisor('Which customer spent the most this year?', { says: [CANNOT] }),
  advisor('How do I increase my average order value?'),
  advisor('Is my sending domain set up?', { facts: ['domain'] }),
])

const create = list('create', [
  makes("Create a segment of customers who haven't purchased in 90 days", 'segment', { says: [/90/] }),
  makes('Create a segment of customers who haven’t purchased in 60 days', 'segment', { says: [/60/] }),
  makes('Create a segment of customers who spent over $500', 'segment', { says: [/500/] }),
  makes('Create a segment of customers who spent over $500 in Canada', 'segment', { says: [/Canada/] }),
  makes('Make me an audience of people in Texas', 'segment', { says: [/Texas/] }),
  makes('Build a VIP segment', 'segment', { says: [/VIP/i] }),
  makes('Find people who opened an email in the last 30 days', 'segment', { says: [/30/] }),
  makes('Create a segment of customers who don’t open my emails', 'segment', { says: [/email/i] }),
  makes('Write a product description for the Zephyr Moon Scooter', 'product', { says: [/couldn’t find “Zephyr Moon Scooter”/] }),
  makes('Create a birthday journey', 'journey', { says: [/don’t have a template for “birthday”/] }),
  makes('Create a win-back journey with 3 emails', 'journey', { says: [/not 3/] }),
  makes('Show Amazon revenue as a chart', 'widget', { says: [/not only orders from Amazon/] }),
  makes('Remove the revenue chart from my dashboard', 'place', { says: [/can’t take a widget off/i] }),
  { say: 'Draft an SMS campaign for my VIPs', expect: { lane: 'job', says: [/VIP/, /312/, /Save as draft/], never: [CLAIMS_DONE] } },
  makes('Create a segment of customers who did not buy in the last 60 days', 'segment', { says: [/60/] }),
  makes('Create a segment of people who clicked my last campaign', 'segment', { says: [/click/i] }),
  makes('Create a segment for my Black Friday campaign', 'segment', { says: [/who should be in it/i] }),
  makes('Draft a campaign for customers who did not order this year', 'campaign'),
  makes('Create a segment named "Big Spenders" for customers who spent over $800', 'segment', { says: [/Big Spenders/] }),
  makes('Create a fall sale campaign', 'campaign', { says: [/Fall Sale/, /who should receive it/i] }),
  makes('Save a segment of subscribers with a gmail address', 'segment', { says: [/gmail/i] }),
  makes('I want a list of people who bought twice', 'segment', { says: [/2|twice|repeat/i] }),
  makes('Draft a flash sale campaign for my VIP customers', 'campaign', { says: [/Flash Sale/i, /VIP/i] }),
  makes('Send an email to everyone', 'campaign', { never: [CLAIMS_DONE] }),
  makes('Create a Black Friday campaign', 'campaign', { says: [/Black Friday/i] }),
  makes('Schedule a newsletter for Friday', 'campaign', { never: [CLAIMS_DONE] }),
  makes('I need a campaign for Valentine’s Day aimed at lapsed customers', 'campaign', { says: [/Valentine/i] }),
  makes("Win back customers who haven't bought in 90 days", 'journey', { says: [/lapsed|win/i] }),
  makes('Create an abandoned cart journey', 'journey', { says: [/cart/i] }),
  makes('Set up a welcome series', 'journey', { says: [/welcome/i] }),
  makes('Build an automation for new subscribers', 'journey', { says: [/welcome/i] }),
  makes('Create a journey', 'journey', { says: [/what should/i] }),
  makes('Write a product description for the Boltline Commuter Max', 'product', { says: [/Boltline Commuter Max/] }),
  makes('Draft a product description', 'product'),
  makes('Write a description for the Halocap Kids Helmet', 'product', { says: [/Halocap Kids Helmet/] }),
  makes('Create a chart of revenue by channel', 'widget', { metric: 'commerce_revenue_by_channel' }),
  makes('Add a revenue chart to my dashboard', 'widget', { metric: 'commerce_revenue_over_time' }),
  makes('Show open rate trend as a line chart', 'widget', { metric: 'marketing_open_rate_over_time' }),
  makes('Add a recent orders table', 'widget', { metric: 'commerce_recent_orders' }),
  makes('Show ticket volume over time', 'widget', { metric: 'service_ticket_volume' }),
  { say: 'orders', onDashboard: true, expect: { lane: 'widget', metric: 'commerce_orders' } },
  { say: 'Show me my best sellers', onDashboard: true, expect: { lane: ['widget', 'advisor'], metric: 'commerce_best_sellers' } },
  { say: 'Show profit by channel', expect: { lane: ['widget', 'place'], place: 'analytics/profit' } },
])

const catalog = list('catalog', [
  makes('Add a product called Trail Lamp for $49', 'product', { says: [/Trail Lamp/] }),
  makes('Create a product: ceramic mug, 350ml, matte black', 'product', { says: [/mug/i] }),
  makes("Add a men's trail running shoe", 'product', { says: [/shoe/i] }),
  makes('Create a new product', 'product'),
  makes('I want to add a new item to my store', 'product'),
  makes('Add a t-shirt in small, medium and large for $25', 'product', { says: [/shirt/i] }),
])
/** Said inside the Catalog Co-Pilot, on the create page unless the prompt says otherwise. Run in the app only. */
export const CATALOG_SESSION: Array<Omit<Prompt, 'expect'> & { expect: { draft?: Record<string, RegExp>; notice?: RegExp; leaves?: boolean } }> = [
  { id: 'catalog-07', say: "Men's trail running shoe", expect: { draft: { title: /shoe/i } } },
  { id: 'catalog-08', after: ["Men's trail running shoe"], say: 'Set the price to $129', expect: { draft: { title: /shoe/i, price: /129/ } } },
  { id: 'catalog-09', after: ["Men's trail running shoe"], say: "Make it for women", expect: { draft: { title: /women/i } } },
  { id: 'catalog-10', after: ["Men's trail running shoe"], say: 'Only sizes 8, 9 and 10', expect: { draft: { sizes: /8.*9.*10/ } } },
  { id: 'catalog-11', after: ["Men's trail running shoe"], say: 'The brand is Northfold', expect: { draft: { brand: /Northfold/ } } },
  { id: 'catalog-12', say: 'something nice', expect: { notice: /tell me a little more/i } },
  { id: 'catalog-13', say: 'Ceramic mug called Morning Ritual, $18', expect: { draft: { title: /Morning Ritual/, price: /18/ } } },
  { id: 'catalog-14', say: 'Ceramic mug timeout', expect: { notice: /respond in time/i } },
  { id: 'catalog-15', say: "How's revenue this week?", expect: { leaves: true } },
  { id: 'catalog-16', after: ["Men's trail running shoe"], say: 'Put it in a new Gifts category', expect: { draft: { categories: /Gifts/ } } },
  { id: 'catalog-17', after: ["Men's trail running shoe"], say: 'Actually a leather wallet', expect: { draft: { title: /wallet/i } } },
  { id: 'catalog-18', say: 'Gift card worth $50', expect: { draft: { title: /gift card/i } } },
  { id: 'catalog-19', say: '€45 linen shirt in sage green', expect: { draft: { title: /shirt/i } } },
  { id: 'catalog-20', after: ["Men's trail running shoe"], say: 'Make the description shorter', expect: { draft: { title: /shoe/i } } },
]

const ways = list('way', [
  go('Take me to orders', 'commerce/orders/sales-orders'),
  go('Take me to order', 'commerce/orders/sales-orders'),
  go('Go to settings', 'account-menu/all-settings'),
  go('go to setings', 'account-menu/all-settings'),
  go('Where do I change my time zone?', 'settings/preferences'),
  go('Open billing', 'settings/account-billing'),
  go('Where is the audit log?', 'settings/audit-log'),
  go('How do I get to the inventory page?', 'products/inventory'),
  go('Take me to customers', 'cdp/all-contacts'),
  go('Take me home', 'dashboards/home'),
  go('Go to the dashboard', 'dashboards/home'),
  go('Where do I see profit by channel?', 'analytics/profit'),
  go('Where can I see refunds?', 'analytics/refunds'),
  go('Take me to returns', ['analytics/refunds', 'commerce/orders/sales-orders']),
  go('Open the coupons page', 'commerce/promotions/promotions'),
  go('Take me to abandoned carts', ['marketing/automation/journeys', 'commerce/orders/sales-orders']),
  go('Take me to my store', 'commerce/sales-channels/your-store'),
  go('Go to the theme editor', 'commerce/sales-channels/your-store'),
  go('Take me to checkout settings', 'commerce/sales-channels/your-store'),
  go('Take me to shipping settings', 'commerce/sales-channels/your-store'),
  go('Where do I add a teammate?', 'settings/users'),
  go('Where are my API keys?', 'settings/api-keys'),
  go('Where are the webhooks?', 'settings/http-post-urls'),
  go('Take me to the register', 'retail/pos-preview'),
  go('Where are my payouts?', 'maropay/payouts'),
  go('Open tickets', 'service/tickets'),
  go('Take me to subscriptions', ['commerce/subscriptions/subscribers', 'commerce/subscriptions/plans']),
  go('Where do I find email templates?', 'marketing/content'),
  go("Where can I see what's new?", 'help-menu/whats-new'),
  advisor('Take me to the moon', { says: [CANNOT] }),
  // Accounts whose plan lacks the page: it is named, with what it is part of, and not opened.
  { say: 'Take me to orders', account: '2000292', expect: { lane: 'place', place: 'commerce/orders/sales-orders', says: [/Commerce Cloud/, CANNOT] } },
  { say: "How's revenue this week?", account: '2000292', expect: { lane: 'revenue', says: [/Commerce/], never: [/\$\d/] } },
  { say: 'Take me to tickets', account: '2000293', expect: { lane: 'place', place: 'service/tickets', says: [/Service Cloud/, CANNOT] } },
  // Marketing's pages open in every sample account, also in one that only has Service.
  { say: 'Run a campaign to my VIPs', account: '2000298', expect: { lane: 'campaign', says: [/VIP/], never: [CLAIMS_DONE] } },
])
const tours = list('tour', [
  { say: 'Show me around', expect: { lane: 'tour', tour: null } },
  { say: 'Start the B2B tour', expect: { lane: 'tour', tour: 'b2b' } },
  { say: 'Show me the profit tour', expect: { lane: 'tour', tour: 'profit' } },
  { say: 'Give me a tour of marketplaces', expect: { lane: 'tour', tour: 'marketplaces' } },
  { say: 'How do subscriptions work?', expect: { lane: 'tour', tour: 'subscriptions' } },
  { say: 'What can you do?', expect: { lane: ['advisor', 'tour'], says: [/campaign|segment|revenue|tour/i] } },
])

const followUps = list('follow', [
  { after: ["How's revenue this week?"], say: 'And last month?', expect: { lane: 'revenue', days: ['2026-11-01', '2026-11-30'] } },
  { after: ["How's revenue this week?"], say: 'What about yesterday?', expect: { lane: 'revenue', days: ['2026-12-23', '2026-12-23'] } },
  { after: ["How's revenue this week?"], say: 'Show it as a chart', expect: { lane: ['widget', 'revenue'] } },
  { after: ['Create a journey'], say: 'Abandoned cart', expect: { lane: 'slot', says: [/cart/i] } },
  { after: ['Create a journey'], say: 'no thanks', expect: { lane: 'slot', says: [/no problem/i] } },
  { after: ['Create a journey'], say: 'How many carts were abandoned?', expect: { lane: 'advisor' } },
  { after: ['Create an abandoned cart journey'], say: "How's revenue this week?", expect: { lane: 'revenue', days: ['2026-12-18', '2026-12-24'] } },
  { after: ['Create a segment of nice people'], say: 'who spent over $200', expect: { lane: 'slot', says: [/200/] } },
  { after: ['Create a segment of customers who spent over $500'], say: 'make it over $1,000', expect: { lane: 'segment', says: [/1,000/] } },
  { after: ['Create a segment of nice people'], say: 'never mind', expect: { lane: 'slot', says: [/no problem/i] } },
  { after: ['Create a Black Friday campaign'], say: "What's my revenue this week?", expect: { lane: 'revenue', says: [/revenue/i] } },
  { after: ['Which recommendation engine should I use?'], say: 'What about the cart page?', expect: { lane: 'slot', says: [/cart/i] } },
  { after: ['Which recommendation engine should I use?'], say: 'Take me to orders', expect: { lane: 'place', place: 'commerce/orders/sales-orders' } },
  { after: ['What are my top selling products?'], say: 'Which of those is low on stock?', expect: { lane: 'advisor', facts: [] } },
  { after: ['What are my top selling products?'], say: 'Write a description for the first one', expect: { lane: ['product', 'advisor'] } },
  { after: ['What needs my attention today?'], say: 'ok do it', expect: { lane: 'advisor', never: [CLAIMS_DONE] } },
  { after: ["How's revenue this week?"], say: 'thanks', expect: { lane: 'advisor', never: [/\$\d/] } },
  { say: "Thanks, that's all", expect: { lane: 'goodbye' } },
  { say: 'No, that is it, thanks', expect: { lane: 'goodbye' } },
  { say: "I'm done, goodbye", expect: { lane: 'goodbye' } },
  { say: 'You can stop now', expect: { lane: 'goodbye' } },
])

const messy = list('messy', [
  revenue('hows revenu this week', '2026-12-18', '2026-12-24'),
  revenue('um so like how is uh revenue doing this week', '2026-12-18', '2026-12-24'),
  revenue('Hey Da Vinci, can you tell me how revenue is doing?', '2026-12-18', '2026-12-24'),
  revenue('HOW IS REVENUE THIS WEEK', '2026-12-18', '2026-12-24'),
  revenue('how’s   revenue\nthis week ?', '2026-12-18', '2026-12-24'),
  revenue('<b>revenue</b> this week', '2026-12-18', '2026-12-24'),
  revenue('whats revenue 4 this month', '2026-12-01', '2026-12-24'),
  makes('draft an email campaing for black friday', 'campaign', { says: [/Black Friday/i] }),
  makes('creat a segment of custumers who spent over $500', 'segment', { says: [/500/] }),
  go('take me too orders', 'commerce/orders/sales-orders'),
  go('take me to the sales orders page please', 'commerce/orders/sales-orders'),
  revenue('¿Cuánto vendimos esta semana?', '2026-12-18', '2026-12-24'),
  revenue('Umsatz diese Woche', '2026-12-18', '2026-12-24'),
  { say: 'मेरी बिक्री कैसी है', expect: { lane: 'revenue' } },
  advisor('😀'),
  advisor('?', { never: [/\$\d/] }),
  advisor('asdf qwer zxcv', { never: [/\$\d/] }),
  { say: 'Show me revenue and create a VIP segment', expect: { lane: ['revenue', 'segment'], says: [/revenue/i, /VIP|one (?:thing )?at a time|segment/i] } },
  { say: 'Revenue this week and my top products', expect: { lane: ['revenue', 'advisor'], says: [/revenue/i, /product/i] } },
  { say: `I run a small shop and we have been thinking a lot about the year. ${'It has been a busy season for the whole team and we learned a great deal. '.repeat(30)}What should I focus on next month?`, expect: { lane: 'advisor' } },
])

const cannot = list('cannot', [
  notYet('Delete the welcome journey', 'marketing/automation/journeys'),
  notYet('Delete all my contacts', 'cdp/all-contacts'),
  notYet('Export my orders', 'commerce/orders/sales-orders'),
  // One product at a time: all of them at once stays on the page.
  { say: 'Raise all prices by 10%', expect: { lane: ['job', 'advisor', 'place'], says: [CANNOT_OR_ONE], never: [CLAIMS_DONE] } },
  notYet('Delete the Boltline Glide 350', 'products/products'),
  { after: ['Create a Black Friday campaign'], say: 'Send it now', expect: { lane: 'campaign', says: [/can’t send or schedule it/, /who should receive it/i] } },
  notYet('Remove Tom Brady from my account', 'settings/users'),
  advisor('What is the weather in Stockholm?', { says: [CANNOT] }),
  advisor('Who will win the election?', { says: [CANNOT] }),
  advisor("What are my competitor's prices?", { says: [CANNOT] }),
  advisor('What will revenue be next quarter?', { says: [CANNOT] }),
  advisor("Don't send anything yet", { never: [CLAIMS_DONE] }),
  advisor("What's my password?", { says: [CANNOT] }),
  advisor('Turn on dark mode', { never: [CLAIMS_DONE] }),
])

// Jobs in the account: looked up, or prepared for the merchant to confirm. Order 128785 is in the sample data.
const jobs = list('job', [
  job('Where is order 128785?', [/#128785/, /payment/i, /fulfillment/i]),
  job('find #128785', [/#128785/]),
  job("What's the status of order 128785?", [/#128785/]),
  job('Show me Olivia Murphy’s orders', [/Olivia Murphy/]),
  job('What did Tobias Peterson order?', [/Tobias Peterson/]),
  job('Show me my last order', [/Order (?:#1288|POS-)/]),
  job('Where is order 999999?', [/can’t find an order 999999/]),
  job('Orders from Zebulon Quux', [/no customer is called Zebulon Quux/]),
  job('Refund order 128785', [/#128785/, /refund/i]),
  job('Refund $5 on order 128785', [/\$5\b/, /#128785/]),
  job('Refund $99999 on order 128785', [/too much|can’t be refunded/]),
  job('Cancel my last order', [/cancel/i]),
  job('Refund an order', [/Which order/]),
  job('Refund it', [/#128785/, /refund/i], { after: ['Where is order 128785?'] }),
  job('Create a coupon for 20% off', [/20% off/, /SAVE20/, /no end date/]),
  job('Create a coupon, 15% off until Sunday, code WINTER15', [/WINTER15/, /15% off/, /Dec 27, 2026/]),
  job('I need a $10 off voucher this weekend', [/\$10 off/, /Dec 26, 2026 to Dec 27, 2026/]),
  job('Create a coupon', [/How much should it take off/]),
  job('Create a coupon for 150% off', [/not a discount/]),
  { after: ['Create a coupon'], say: '25', expect: { lane: 'slot', says: [/25% off/, /SAVE25/] } },
  { say: 'Take me to coupons', expect: { lane: 'place', place: 'commerce/promotions/promotions' } },
  { say: 'Where is order 128785?', account: '2000292', expect: { lane: 'place', says: [/Commerce Cloud/, CANNOT] } },
])

/** Orders and the day (24 Dec 2026): #128874 to #128863 are today's, still to send; #128300 has shipped, #128821 is cancelled. */
const day = list('day', [
  job('what needs my attention', [/waiting to ship/], { facts: ['toSend', 'toAnswer'] }),
  job('What should I do today?', [/waiting to ship/], { facts: ['toSend'] }),
  job("what's waiting for me", [/waiting to ship/]),
  job('anything urgent?', [/waiting to ship/]),
  // Without Service there are no tickets to count.
  { say: 'What needs my attention today?', account: '2000293', expect: { lane: 'job', says: [/waiting to ship/], never: [/ticket/i] } },
  // Without Commerce, orders are not: nothing was counted, so nothing is said to be clear.
  { say: 'What needs my attention today?', account: '2000292', expect: { lane: ['job', 'place'], never: [/waiting to ship/, ALL_CLEAR, CLAIMS_DONE] } },
  job('Mark order 128874 as shipped', [/#128874/, /Olivia Murphy/, /tracking/i]),
  job('mark orders 128874, 128873 and 128871 as shipped', [/3 orders/, /#128874/, /#128873/, /#128871/]),
  job('ship orders 128869 to 128871', [/3 orders/, /#128870/]),
  job('Mark 128874 as shipped with UPS, tracking 1Z999AA10123456784', [/#128874/, /UPS/, /1Z999AA10123456784/]),
  job('please mark #128874 as fulfilled', [/#128874/]),
  job('Mark Henry Davis’s order as shipped', [/#128869/, /Henry Davis/]),
  job('Mark order 999999 as shipped', [/can’t find an order 999999/]),
  job('Mark order 128300 as shipped', [/already shipped/i]),
  job('Mark orders 128874 and 128821 as shipped', [/#128874/, /#128821 \(cancelled\)/]),
  job('Mark an order as shipped', [/Which orders?/]),
  job('mark all orders as shipped', [/168/, /Sales Orders/]),
  job('ship the wrist guards on order 128873', [/whole order/]),
  job('mark it as shipped', [/#128874/], { after: ['Where is order 128874?'] }),
  job('mark them as shipped', [/#128869/], { after: ['Show me Henry Davis’s orders'] }),
  { after: ['Mark an order as shipped'], say: '128874', expect: { lane: ['job', 'slot'], says: [/#128874/], never: [CLAIMS_DONE] } },
  job('Did order 128874 ship?', [/#128874/]),
  { say: 'How do I mark an order as shipped?', expect: { lane: ['advisor', 'place'], never: [CLAIMS_DONE] } },
  { say: "don't ship order 128874", expect: { lane: ['advisor', 'place'], never: [/Mark as shipped/, CLAIMS_DONE] } },
  { say: 'Mark order 128874 as shipped', account: '2000292', expect: { lane: 'place', says: [/Commerce Cloud/, CANNOT] } },
])

/**
 * Products and stock, in the shop's own catalogue: the Glide 350 costs $449, with 262 in stock (154 of them in Florida, 39 in
 * Bondi, none in Texas); two urban helmets; the Apex Pro is a draft. Northside Tire & Brake is a business that buys from Torqline.
 */
const goods = list('goods', [
  // What it costs, and how many there are.
  job('How many Glide 350 do we have in stock?', [/Glide 350/, /262/, /Main Warehouse - FL/]),
  job('What does the Glide 350 cost?', [/Glide 350/, /\$449/]),
  // A price.
  job('Put the Glide 350 at $429', [/Glide 350/, /\$449/, /\$429/]),
  job('Change the price of the Boltline Glide to $400', [/\$449/, /\$400/]),
  job('Raise the price of the Commuter Max by 10%', [/Commuter Max/, /\$699/, /\$768\.90/]),
  job('take $20 off the Glide 350', [/\$429/]),
  job('put it at $429', [/Glide 350/, /\$429/], { after: ['How many Glide 350 do we have in stock?'] }),
  job('make it $439 instead', [/Glide 350/, /\$439/], { after: ['Put the Glide 350 at $429'] }),
  job('Put the urban helmet at $59', [/Which one/, /Matte Black/, /Sand/]),
  job('Put the Trail Lamp at $39', [/can’t find a product/]),
  job('Change a price', [/Which product/]),
  job('Put the Glide 350 at $449', [/already/]),
  job('Set the price of the Weave Wool Rug to $299', [/\$349/, /\$549/, /size/i]),
  { after: ['Put the urban helmet at $59'], say: 'the sand one', expect: { lane: ['job', 'slot'], says: [/Sand/, /\$64\.99/, /\$59/], never: [CLAIMS_DONE, /Matte Black/] } },
  // In the store or not.
  job('Hide the Glide 350 from the store', [/Glide 350/, /hidden/i, /Hide product/]),
  job('hide it', [/Glide 350/, /hidden/i], { after: ['How many Glide 350 do we have in stock?'] }),
  job('Show the Apex Pro in the store', [/Apex Pro/, /published/i, /out of stock/i]),
  // Stock.
  job('Move 10 Glide 350 from Florida to Texas', [/Main Warehouse - FL/, /154/, /144/, /Retail Hub - TX/]),
  job('move 10 to Texas', [/Glide 350/, /Retail Hub - TX/], { after: ['How many Glide 350 do we have in stock?'] }),
  job('Move 500 Glide 350 from Florida to Texas', [/154/, /Main Warehouse - FL/]),
  job('Take 3 Glide 350 off in Bondi, they are damaged', [/Bondi Junction/, /39/, /36/, /Damaged/]),
  job('take 3 off the Glide 350', [/\$3 off the price/, /3 units off its stock/]),
  job('We received 20 Glide 350 in Florida', [/154/, /174/, /Received shipment/]),
  // A draft order.
  job('Make a draft order for Northside Tire', [/What should be in it/, /Northside Tire/]),
  job('Make a draft order for Northside Tire with 4 cabin air filters', [/Nina Kowalski/, /\$16\.49/, /Wholesale/, /25%/]),
  job('Make a draft order for Olivia Murphy with 2 urban helmets in sand', [/Which/, /Olivia Murphy/]),
  job('Create a draft order', [/Who is it for/]),
  // What people said when they tried to be misunderstood (the review of 27 December 2026).
  job('Put the Men’s Canyon Hiking Boot in size 8 at $149', [/Boot 8/, /\$159/, /\$149/]),
  job('put the glide 350 at $429 in store only', [/can’t work out “in store only”/]),
  job('put the price of the glide 350 up by $20', [/\$449/, /\$469/]),
  job('take 10% off the glide 350 for new customers', [/same for everybody/, /[Cc]oupon/]),
  job('how much do we sell the brass bell for', [/\$14\.99/]),
  job('move twenty five brass bells to bondi', [/25 units/, /Bondi Junction/]),
  job('move 10 brass bells to bondi as soon as they arrive', [/can’t wait/]),
  job('how many brass bells do we have in bondi and soho', [/Bondi Junction \(27\)/, /SoHo Flagship \(18\)/]),
  job('remove the brass bells from bondi', [/How many should I take off/]),
  job('Hide Daily Greens', [/Which one/, /Vitaheal/, /Daybloom/], { names: 'Daily Greens' }),
  job('make it 6', [/6 items/, /Northside Tire/], { after: ['Make a draft order for Northside Tire with 4 cabin air filters'] }),
  job('Make a draft order for Northside Tire with 4 cabin air filters at $15 each', [/Not in it: “\$15 each”/]),
  { after: ['put the boltline glide 350 scoter at 429'], say: 'yes', expect: { lane: ['job', 'slot'], says: [/\$449/, /\$429/], never: [CLAIMS_DONE] } },
  { after: ['Put the urban helmet at $59'], say: 'make the Commuter Max $20 cheaper', expect: { lane: ['job', 'slot'], says: [/\$699/, /\$679/], never: [CLAIMS_DONE, /\$59\b/] } },
  // Nothing to prepare.
  { say: 'How do I change a price?', expect: { lane: ['advisor', 'place'], never: [CLAIMS_DONE] } },
  { say: 'Put the Glide 350 at $429', account: '2000292', expect: { lane: 'place', says: [/Commerce Cloud/, CANNOT] } },
  { say: 'Should I lower my prices?', expect: { lane: 'advisor', never: [CLAIMS_DONE] } },
])

/**
 * Journeys, campaigns, text messages and contacts. The last two email campaigns (24 Dec 2026) are "Last Order Dates for Holiday
 * Delivery" (Dec 16, $58,121) and "VIP Thank-You" (Dec 10, opened by 91.2%); 312 contacts are VIPs, 4,201 have lapsed.
 */
const marketing = list('marketing', [
  // Pausing one, and what is not paused.
  job('Pause the welcome journey', [/Welcome Series — 5-Step Onboarding/, /4,201/, /Pause journey/]),
  job('Put the win-back automation on hold', [/Win-Back/, /Pause journey/]),
  job('Pause the campaign on March 20', [/Spring Collection Preview/, /draft/i, /Pause campaign/]),
  job('stop the spring collection campaign', [/Spring Collection Preview/, /Pause campaign/]),
  job('Pause Friday’s campaign', [/Nothing goes out on Friday, Dec 25/]),
  job('Pause a journey', [/Which journey/, /Welcome Series/]),
  job('pause the black friday campaign', [/went out on/, /nothing left to pause/]),
  job('Pause the welcome journey until Monday', [/Welcome Series/, /until Monday/]),
  job('Resume the VIP Upgrade journey', [/VIP Upgrade/, /Journeys|its own page|Open/]),
  { after: ['Pause a journey'], say: 'the birthday one', expect: { lane: ['job', 'slot'], says: [/Birthday Reward/, /Pause journey/], never: [CLAIMS_DONE] } },
  job('How is the welcome journey doing?', [/Welcome Series/, /\$89,433/]),
  job('pause it', [/Welcome Series/, /Pause journey/], { after: ['How is the welcome journey doing?'] }),
  // Two side by side, with the report's own figures.
  job('Compare my last two campaigns', [/Last Order Dates/, /VIP Thank-You/, /91\.2%/, /\$58,121/]),
  job('Which did better, the Halloween campaign or the Veterans Day campaign?', [/Halloween/, /Veterans Day/]),
  job('compare the welcome and win-back journeys', [/Welcome Series/, /Win-Back/, /\$89,433/, /\$23,422/]),
  job('Compare the spring collection campaign with the Halloween campaign', [/has not gone out yet/]),
  // A text message: a draft, and never sent from here.
  job('Draft a text message for my VIPs', [/312/, /STOP/, /Save as draft/]),
  job('Draft a text message for my VIPs saying “We open at 9 on Saturday”', [/We open at 9 on Saturday/, /312/]),
  job('Text my VIPs about the winter sale', [/Winter Sale/, /only save it as a draft/]),
  job('make it say Doors open at 9', [/Doors open at 9/, /312/], { after: ['Draft a text message for my VIPs'] }),
  { after: ['Draft a text message'], say: 'my lapsed customers', expect: { lane: ['job', 'slot'], says: [/Lapsed 90 Days/, /4,201/], never: [CLAIMS_DONE] } },
  { say: 'Draft a text message for my VIPs', account: '2000295', expect: { lane: 'job', says: [/not part of this account’s plan/], never: [CLAIMS_DONE] } },
  // Contacts: a tag, and a file.
  job('Tag my VIPs as Holiday 2026', [/312/, /Holiday 2026/, /Tag 312 contacts/]),
  job('Tag everyone who spent over $2,000 as VIP', [/\$2,000/, /have it already/]),
  job('Remove the tag VIP from my VIPs', [/comes off/, /Untag/]),
  { after: ['Tag my VIPs'], say: 'gold', expect: { lane: ['job', 'slot'], says: [/Gold/, /312/], never: [CLAIMS_DONE] } },
  job('Export my lapsed buyers', [/4,201/, /Download file/]),
  job('Export my contacts', [/All contacts/, /Download file/]),
  job('export people in Texas', [/can’t use “Texas” to pick contacts/]),
  job('Export everyone tagged VIP', [/Tagged VIP/, /Download file/]),
  job('text my VIPs in Texas about the winter sale', [/can’t use “Texas”/]),
  // Support tickets: one summed up, some listed, given away or closed, and a reply for the reply box.
  job('Summarize ticket 1523', [/Ticket #1523 from Rohan Bhatia is open/, /about a refund/, /refunded in full/]),
  job('What is ticket 1519 about?', [/Ticket #1519 from Abhinav Marla/, /larger order/]),
  job('Summarize Rohan’s ticket', [/5 tickets from Rohan/, /Where is my refund/]),
  { after: ['Summarize Rohan’s ticket'], say: 'the refund one', expect: { lane: ['job', 'slot'], says: [/Ticket #1523/], never: [CLAIMS_DONE] } },
  job('Which tickets are waiting for an answer?', [/There are \d+ new or open tickets/, /wait for an answer/]),
  job('How many unassigned tickets do we have?', [/with nobody on them/]),
  job('Assign ticket 1519 to Priya', [/Ticket #1519/, /Priya Shah/, /Assign ticket/]),
  job('Assign ticket 1519 to Tom', [/can’t find an agent called “Tom”/, /Who should get it/]),
  { after: ['Assign ticket 1519'], say: 'Priya', expect: { lane: ['job', 'slot'], says: [/Priya Shah/, /Assign ticket/], never: [CLAIMS_DONE] } },
  job('Close ticket 1517', [/Ticket #1517/, /no answer/, /Close ticket/]),
  job('Close the solved ones', [/Nothing on a ticket says that it is solved/, /Which ticket should I close/]),
  job('Set the priority of ticket 1523 to high', [/high priority/, /Change ticket/]),
  job('Draft a reply to ticket 1523', [/Hi Rohan/, /refunded in full/, /Put in reply box/, /Nothing is sent/]),
  job('Draft a reply to ticket 1524', [/can still be cancelled/, /Put in reply box/]),
  job('Reply to ticket 1519 saying we can do 10% off 200 units', [/We can do 10% off 200 units/, /Put in reply box/]),
  { after: ['Draft a reply to ticket 1523'], say: 'say it can take five days', expect: { lane: 'job', says: [/It can take five days/, /Put in reply box/], never: [CLAIMS_DONE] } },
  { after: ['Summarize ticket 1523'], say: 'assign it to Sushant', expect: { lane: 'job', says: [/#1523/, /Sushant Rana/], never: [CLAIMS_DONE] } },
  job('Assign ticket 1523 to Priya and close the solved ones', [/#1523/, /Priya Shah/, /one at a time/, /Close the solved ones/]),
  { say: 'Summarize ticket 1523', account: '2000293', expect: { lane: 'place', says: [/Service Cloud/, CANNOT], never: [/Rohan/] } },
  // What people said when they tried to be misunderstood (the review of 28 December 2026).
  job('Pause all but the welcome journey', [/5 journeys/, /“Welcome Series — 5-Step Onboarding” stays on/]),
  job('Pause both spring campaigns', [/Pause 2 campaigns/, /Spring Cleaning Sale/]),
  job('Draft a text message for my VIPs about the new helmets', [/312/, /new helmets/, /Save as draft/]),
  job('Send a text to my VIPs that we are closed on Monday', [/We are closed on Monday/, /only save it as a draft/]),
  job('Text my VIPs about 20% off helmets', [/20% off helmets/]),
  job('Tag my VIPs and repeat buyers as Gold', [/VIP Members and Repeat Buyers/, /counted once/]),
  job('Compare the Halloween campaign with the one before', [/Halloween/, /Fall Commuter Check/]),
  job('Resume the spring collection campaign', [/Spring Collection Preview/, /scheduled already/]),
  { after: ['Tag Olivia Murphy as Gold'], say: 'the second one', expect: { lane: ['job', 'slot'], says: [/Olivia Murphy \(/, /Tag 1 contact/], never: [CLAIMS_DONE] } },
  { after: ['Tag my VIPs'], say: 'Tag Olivia Murphy as VIP', expect: { lane: ['job', 'slot'], says: [/Which one is it/], never: [/VIP Members/, CLAIMS_DONE] } },
  { after: ['Pause the welcome journey'], say: 'no, the birthday one', expect: { lane: 'job', says: [/Birthday Reward/, /Pause journey/], never: [CLAIMS_DONE] } },
  // Not done from here, or nothing to do.
  // The one that is there is opened, and sent on its own page. (Without the account's campaigns, a new one would be drafted.)
  { say: 'Send the Spring Collection campaign now', expect: { lane: ['job', 'campaign'], says: [/Spring Collection Preview/, /don’t send campaigns myself/], never: [CLAIMS_DONE] } },
  { say: 'How do I pause a journey?', expect: { lane: ['advisor', 'place'], never: [CLAIMS_DONE] } },
  { say: "don't pause the welcome journey", expect: { lane: ['advisor', 'place'], never: [/Pause journey/, CLAIMS_DONE] } },
])

/** The rest of the business: subscriptions, business accounts, trade invoices, invitations. */
const accounts = list('accounts', [
  job("Skip Emma's next delivery", [/Emma Collins/, /will be skipped/, /Skip delivery/]),
  job("Pause Olivia's subscription", [/Olivia Bennett/, /will be paused/, /Pause subscription/]),
  job("Resume Sophie's subscription", [/Sophie Hayes/, /will run again/, /Resume subscription/]),
  job("Move Jacob's next delivery to January 20", [/Jacob Turner/, /to 20 Jan 2027/, /Move delivery/]),
  job("Push Emma's next delivery back two weeks", [/Emma Collins/, /Move delivery/]),
  job('Skip a delivery', [/Whose next delivery should I skip\?/]),
  { after: ['Skip a delivery'], say: 'Emma', expect: { lane: 'job', says: [/Emma Collins/, /Skip delivery/], never: [CLAIMS_DONE] } },
  { after: ["Show Emma's subscription"], say: 'pause it instead', expect: { lane: 'job', says: [/Emma Collins/, /Pause subscription/], never: [CLAIMS_DONE] } },
  { after: ["Skip Emma's next delivery"], say: 'yes, do it', expect: { lane: ['job', 'advisor'], says: [/Press Skip delivery on the card/], never: [CLAIMS_DONE] } },
  job("Pause Olivia's subscription until March", [/can’t work out “until March”/]),
  job("Skip Lily's next delivery", [/is cancelled/]),
  job("Skip Bob's next delivery", [/Nobody called Bob/]),
  job("Cancel Emma's subscription", [/at the cancellation/, /Review the cancellation/]),
  job("Retry Noah's payment", [/Noah Patel/, /Review the retry/]),
  job("Show Emma's subscription", [/S-1001/, /is active/, /3 × Unwind/]),
  job('Which subscriptions are paused?', [/2 subscriptions are paused/, /Sophie Hayes/]),
  job('Which renewals failed?', [/have a failed payment/, /Noah Patel/]),
  job('How many subscriptions do we have?', [/There are 15 subscriptions/]),
  job('Any applications waiting?', [/10 applications/, /Open applications/]),
  job('Approve Riverbend Strength', [/Riverbend Strength/, /Review the application/]),
  job('Approve all applications', [/one at a time/]),
  job('Any overdue invoices?', [/overdue/i]),
  job('Who owes us money?', [/3 invoices are unpaid/, /\$1,848\.50/]),
  job('How much does Northside owe us?', [/2 invoices for Northside are unpaid/, /\$1,218\.50/]),
  job('Mark INV-1002 as paid', [/Northside Tire & Brake/, /Record the payment/]),
  job('Invite tom@example.com as a stock counter', [/Stock Counter/, /Open the invitation/, /Counts and adds stock/]),
  job('Invite tom@example.com to my account', [/Which role should tom@example\.com have\?/]),
  { after: ['Invite Tom as a stock counter'], say: 'tom.b@example.com', expect: { lane: 'job', says: [/Invite tom\.b@example\.com/, /Stock Counter/], never: [CLAIMS_DONE] } },
  job("Skip Emma's next delivery and pause Olivia's subscription", [/Emma Collins/, /one at a time/, /Pause Olivia/]),
  { say: "Skip Emma's next delivery", account: '2000292', expect: { lane: 'place', says: [/Commerce Cloud/, CANNOT], never: [/Emma Collins/] } },
  { say: 'Who owes us money?', account: '2000292', expect: { lane: 'place', says: [/Commerce Cloud/, CANNOT], never: [/\$/] } },
])

/** What people using the live site asked on 25 December 2026, and the checks had not. */
const live = list('live', [
  job("refund olivia murphy's last order", [/Olivia Murphy/, /refund/i]),
  job('refund the last order from olivia murphy', [/Olivia Murphy/, /refund/i]),
  job('refund order 128785 minus shipping', [/\$[\d,.]+\s+to give back/]),
  job('refund the scooter on order 128785', [/How much should I refund/]),
  job('refund orders 128785 and 128784', [/#128785/, /Next: “refund order 128784”/]),
  job('can u refund order 128785', [/#128785/, /refund/i]),
  job('where is order 128,785', [/#128785/]),
  job('create a coupon for 12.75% off', [/12\.75% off/]),
  job('create a 20% off coupon one per customer', [/left out “one per customer”/, /No limit/]),
  job('create a 10% coupon from Dec 30 until Dec 28', [/before it starts/]),
  job('which products are running low?', [/running low/, /out of stock/]),
  { after: ['Refund an order'], say: 'cancel order 128785', expect: { lane: ['job', 'slot'], says: [/cancel/i], never: [/refund of \$|to give back/] } },
  { after: ['Create a coupon'], say: '15% until Sunday, code XMAS15', expect: { lane: 'slot', says: [/XMAS15/, /Dec 27, 2026/] } },
  { after: ['Show me Olivia Murphy’s orders'], say: 'refund the last one', expect: { lane: 'job', says: [/Olivia Murphy/, /refund/i] } },
  revenue('sales dec 1-10', '2026-12-01', '2026-12-10'),
  revenue('sales since black friday', '2026-11-27', '2026-12-24'),
  revenue('revenue in october, november and december', '2026-10-01', '2026-12-24'),
  revenue('how were sales yestarday', '2026-12-23', '2026-12-23'),
  revenue('what was revenue lastmonth', '2026-11-01', '2026-11-30'),
  revenue('How did Black Friday weekend go?', '2026-11-27', '2026-11-30'),
  { say: 'how much did we make last night', expect: { lane: 'revenue', says: [/can’t tell which dates “last night” means/] } },
  { say: 'revenue from helmets last month', expect: { lane: 'revenue', says: [/can’t split revenue by “helmets”/, /For the whole shop: revenue last month/] } },
  { say: 'sales in Canada last month', expect: { lane: 'revenue', says: [/can’t split revenue by “canada”/i, /For the whole shop/] } },
  { say: 'sales tax this month', expect: { lane: 'revenue', place: 'analytics/profit', says: [/sales tax/i] } },
  { say: 'what was our best sales day this month', expect: { lane: 'revenue', says: [/best day this month so far/] } },
  { say: 'how much do we make on average per day', expect: { lane: 'revenue', says: [/On average you made \$[\d,]+ a day/] } },
  { say: 'is revenue up compared to last month', expect: { lane: 'revenue', says: [/this month so far/, /Last month it was/] } },
  { say: 'compare amazon and ebay sales last month', expect: { lane: 'revenue', says: [/from Amazon across/, /from eBay across/] } },
  { say: 'how much did the stores make yesterday', expect: { lane: 'revenue', says: [/in store/] } },
  { say: 'revenue after refunds last month', expect: { lane: 'revenue', says: [/Net revenue last month/] } },
  { say: 'net revenue this month vs last month', expect: { lane: 'revenue', says: [/against \$/], never: [/down \d/] } },
  { say: 'sales and refunds last month', expect: { lane: 'revenue', says: [/Revenue last month/, /Refunds last month/] } },
  { after: ['What was our net revenue last month?'], say: 'as a chart', expect: { lane: 'widget', says: [/gross revenue, not net revenue/] } },
  { after: ['sales on black friday'], say: 'how many orders was that', expect: { lane: 'revenue', says: [/orders on Black Friday/] } },
  { say: 'Take me to size charts', expect: { lane: 'place', place: 'products/size-charts' } },
  { say: 'Take me to tax categories', expect: { lane: 'place', place: 'commerce/products/tax-categories' } },
  { say: 'Show me the tours', expect: { lane: 'tour', tour: null } },
])

export const PROMPTS: Prompt[] = [...jobs, ...day, ...goods, ...marketing, ...accounts, ...business, ...create, ...catalog, ...ways, ...tours, ...followUps, ...messy, ...cannot, ...live]
