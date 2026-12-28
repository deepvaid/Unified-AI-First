// Suggestions Da Vinci offers: at the start of a conversation, and as pills under an answer.
//
// Every suggestion is checked against the router before it is offered — a chip must never
// send a prompt that then lands somewhere else ("Segment by region" used to return an
// unrelated canned segment; "Compare to YoY" did nothing). Pure — see tests/davinci/followUps.test.ts.

import type { DashboardWidgetDraft } from '../stores/dashboards/types.ts'
import { routePrompt, type RouteContext } from './promptRouting.ts'
import type { TodayRow } from './today.ts'
import { optionFor, optionsForMetric } from './widgetRequest.ts'

export interface Suggestion {
  text: string
  icon: string
}

// Candidate pools, most useful first. Anything the account can't draw drops out at routing time.
const LANDING_ON_DASHBOARD = [
  'Show campaign revenue by folder',
  'Show revenue by channel',
  'Top campaigns by revenue',
  'Show ticket volume over time',
  'Show contact growth trend',
]

const LANDING_ELSEWHERE = [
  'Show open rate trend',
  'Create a revenue by channel widget',
  'Add a recent orders table',
  'Show ticket volume over time',
  'Add a top campaigns table',
  'Show contact growth trend',
]

const RELATED_BY_SOURCE: Record<string, string[]> = {
  commerce: ['Show revenue over time', 'Show revenue by channel', 'Add a best sellers widget'],
  marketing: ['Show open rate trend', 'Add a top campaigns table', 'Show email volume as a column chart'],
  contacts: ['Show contact growth trend', 'Show contacts by domain as a donut'],
  service: ['Show ticket volume over time', 'Show tickets by type as a column chart'],
  analytics: ['Show sessions by device as a donut', 'Show RFM heatmap'],
}

const article = (noun: string) => (/^[aeiou]/i.test(noun) ? `an ${noun}` : `a ${noun}`)

/** The metric a prompt would draft, or null when it wouldn't reach the widget lane. */
function widgetTarget(prompt: string, ctx: RouteContext) {
  const decision = routePrompt(prompt, ctx)
  return decision.lane === 'widget' ? decision.resolution : null
}

/** Charts to ask for: drawable right now, on this account. */
export function landingPrompts(ctx: RouteContext): string[] {
  const pool = ctx.onDashboard ? LANDING_ON_DASHBOARD : LANDING_ELSEWHERE
  return pool.filter((prompt) => widgetTarget(prompt, ctx)).slice(0, ctx.onDashboard ? 3 : 4)
}

/** After a widget draft: the other views of the same metric, then related metrics. */
export function draftFollowUps(draft: DashboardWidgetDraft, ctx: RouteContext): Suggestion[] {
  const metric = ctx.metrics.find((m) => m.id === draft.metricId)
  if (!metric) return []
  const current = optionFor(draft.type, draft.chartVariant).key

  const otherViews: Suggestion[] = []
  for (const option of optionsForMetric(metric)) {
    if (option.key === current) continue
    const text = `Show ${metric.defaultTitle.toLowerCase()} as ${article(option.noun)}`
    const resolved = widgetTarget(text, ctx)
    // Only offer a view the router will really draw as asked.
    if (resolved?.metric.id === metric.id && resolved.option.key === option.key) otherViews.push({ text, icon: option.icon })
  }

  const related: Suggestion[] = (RELATED_BY_SOURCE[metric.dataSource] ?? [])
    .filter((text) => {
      const resolved = widgetTarget(text, ctx)
      return !!resolved && resolved.metric.id !== metric.id
    })
    .map((text) => ({ text, icon: 'sparkles' }))

  return [...otherViews.slice(0, 2), ...related].slice(0, 3)
}

/** After the revenue card: longer-range views of the same money. */
export function revenueFollowUps(ctx: RouteContext): Suggestion[] {
  return ['Show revenue over time', 'Show revenue by channel']
    .filter((text) => !!widgetTarget(text, ctx))
    .map((text) => ({ text, icon: 'trending-up' }))
}

// ── What to ask Da Vinci, by page and by subject ─────────────────────────────

/** What a request needs of the account and of the person asking: a figure to report, an order to find, a page they may open. */
export type AskNeed = 'orders' | 'refunds' | 'shipping' | 'drafts' | 'products' | 'catalog' | 'stock' | 'campaigns' | 'segments' | 'journeys' | 'results' | 'running' | 'texts' | 'export' | 'tickets' | 'answers' | 'openTicket' | 'answerHere' | 'subscriptions' | 'subscribed' | 'openSubscription' | 'applications' | 'invoices' | 'invites'
export type AskCan = ReadonlySet<AskNeed>

/** The requests offered, each with what it needs. The test sends every one through the router. */
const ASKS = {
  revenue: { text: 'How’s revenue this week?', needs: 'orders' },
  latestOrder: { text: 'Where is my latest order?', needs: 'orders' },
  refund: { text: 'Refund an order', needs: 'refunds' },
  ship: { text: 'Mark an order as shipped', needs: 'shipping' },
  low: { text: 'Which products are running low?', needs: 'products' },
  describe: { text: 'Draft a product description', needs: 'catalog' },
  price: { text: 'Change a price', needs: 'catalog' },
  move: { text: 'Move some stock', needs: 'stock' },
  draft: { text: 'Make a draft order', needs: 'drafts' },
  segment: { text: 'Build a VIP customer segment', needs: 'segments' },
  lapsed: { text: 'Find customers who haven’t bought in 90 days', needs: 'segments' },
  campaign: { text: 'Run a campaign', needs: 'campaigns' },
  cart: { text: 'Create an abandoned cart journey', needs: 'journeys' },
  winBack: { text: 'Create a win-back journey', needs: 'journeys' },
  compare: { text: 'Compare my last two campaigns', needs: 'results' },
  pause: { text: 'Pause a journey', needs: 'running' },
  text: { text: 'Draft a text message for my VIPs', needs: 'texts' },
  exportLapsed: { text: 'Export my lapsed buyers', needs: 'export' },
  waiting: { text: 'Which tickets are waiting for an answer?', needs: 'tickets' },
  unassigned: { text: 'Show the unassigned tickets', needs: 'tickets' },
  reply: { text: 'Draft a reply to a ticket', needs: 'answers' },
  sumUp: { text: 'Summarize this ticket', needs: 'openTicket' },
  replyHere: { text: 'Draft a reply to this ticket', needs: 'answerHere' },
  onHold: { text: 'Which renewals failed?', needs: 'subscriptions' },
  renews: { text: 'Which subscriptions renew this week?', needs: 'subscriptions' },
  skip: { text: 'Skip a delivery', needs: 'subscribed' },
  skipHere: { text: 'Skip the next delivery', needs: 'openSubscription' },
  pauseHere: { text: 'Pause this subscription', needs: 'openSubscription' },
  applied: { text: 'Any applications waiting?', needs: 'applications' },
  owed: { text: 'Who owes us money?', needs: 'invoices' },
  overdue: { text: 'Which invoices are overdue?', needs: 'invoices' },
  invite: { text: 'Invite a new user', needs: 'invites' },
  attention: { text: 'What needs my attention today?', needs: 'orders' },
  around: { text: 'Show me around', needs: null },
} as const satisfies Record<string, { text: string; needs: AskNeed | null }>
type Ask = keyof typeof ASKS

const offered = (asks: readonly Ask[], can: AskCan): string[] =>
  asks.filter((ask) => { const { needs } = ASKS[ask]; return !needs || can.has(needs) }).map((ask) => ASKS[ask].text)

export type PageGroup = 'orders' | 'products' | 'contacts' | 'marketing' | 'service' | 'subscriptions' | 'b2b' | 'users' | 'dashboard' | 'other'

/** What the page on screen is about, from its address. */
export function pageGroupOf(path: string): PageGroup {
  if (/^\/service\/[^/]+\/tickets(?:\/|$)/.test(path)) return 'service'
  const page = path.replace(/^\/(?:accounts|commerce)\/[^/]+\/?/, '')
  if (/^dashboards?(?:\/|$)/.test(page)) return 'dashboard'
  if (/^subscriptions(?:\/|$)/.test(page)) return 'subscriptions'
  if (/^(?:wholesale_applications|companies|b2b)(?:\/|$)/.test(page)) return 'b2b'
  if (/^settings\/(?:users-permissions|roles)/.test(page)) return 'users'
  if (/^(?:orders|fulfillments|analytics\/(?:orders|dispatched_orders|refunds))(?:\/|$)/.test(page)) return 'orders'
  if (/^(?:products|inventory|price-lists)(?:\/|$)/.test(page)) return 'products'
  if (/^(?:contacts|lists|segments|contact_fields|tags)(?:\/|$)/.test(page)) return 'contacts'
  if (/^(?:marketing|contents?|campaigns|journeys|sms_campaigns|transactional_campaigns|transactional_sms|campaign_tags)(?:\/|$)/.test(page)) return 'marketing'
  return 'other'
}

const ON_PAGE: Record<Exclude<PageGroup, 'dashboard'>, readonly Ask[]> = {
  orders: ['latestOrder', 'refund', 'draft'],
  products: ['low', 'price', 'move', 'describe'],
  contacts: ['segment', 'exportLapsed', 'campaign', 'lapsed'],
  marketing: ['compare', 'campaign', 'text', 'cart', 'winBack'],
  service: ['sumUp', 'replyHere', 'waiting', 'unassigned', 'reply'],
  subscriptions: ['skipHere', 'pauseHere', 'onHold', 'renews', 'skip'],
  b2b: ['applied', 'overdue', 'owed'],
  users: ['invite', 'attention', 'around'],
  other: ['revenue', 'attention', 'campaign', 'around'],
}

/**
 * What to ask from the page on screen, two to four of them. `today` is what the start panel lists above them:
 * the same thing is not offered twice. A page with nothing for this account gets the general ones, then charts.
 */
export function startSuggestions(page: PageGroup, can: AskCan, ctx: RouteContext, today: readonly TodayRow[] = []): string[] {
  const listed = new Set<string>(today.length ? [ASKS.attention.text, ...(today.some((row) => row.id === 'low') ? [ASKS.low.text] : [])] : [])
  const charts = landingPrompts(ctx)
  const own = page === 'dashboard' ? charts : offered(ON_PAGE[page], can)
  const texts = [...own, ...(own.length < 2 ? [...offered(ON_PAGE.other, can), ...charts] : [])]
  return [...new Set(texts)].filter((text) => !listed.has(text)).slice(0, page === 'other' || own.length < 2 ? 4 : 3)
}

/** What an advisor's answer was about, read off the question; the first that fits. */
const ABOUT: Array<[RegExp, readonly Ask[]]> = [
  [/\b(?:subscriptions?|renewals?)\b/i, ['onHold', 'renews', 'skip']],
  [/\b(?:invoices?|owes?|owed|business accounts?|wholesale|b2b|trade)\b/i, ['owed', 'overdue', 'applied']],
  [/\b(?:campaigns?|e-?mails?|newsletters?|subject lines?|open rates?|click rates?|sms|unsubscrib\w*)\b/i, ['compare', 'campaign', 'segment', 'cart']],
  [/\b(?:repeat|loyal\w*|win back|churn\w*|lapsed|come back|retention|abandon\w*)\b/i, ['winBack', 'lapsed', 'campaign']],
  [/\b(?:customers?|contacts?|subscribers?|shoppers?|segments?|audiences?)\b/i, ['segment', 'lapsed', 'campaign']],
  [/\b(?:prices?|pricing|margins?)\b/i, ['price', 'low', 'revenue']],
  [/\b(?:products?|stock|inventory|catalog(?:ue)?|sell(?:ing|ers?)|collections?)\b/i, ['low', 'price', 'describe']],
  [/\b(?:ship\w*|attention|urgent|fulfill?\w*)\b/i, ['ship', 'latestOrder', 'revenue']],
  [/\b(?:tickets?|support|complain\w*|agents?)\b/i, ['waiting', 'unassigned', 'reply']],
  [/\b(?:orders?|returns?|refunds?|deliver\w*)\b/i, ['refund', 'latestOrder', 'revenue']],
  [/\b(?:sales|revenue|profit|money|grow\w*|conversion|orders? value|discounts?)\b/i, ['revenue', 'winBack', 'campaign']],
  [/\b(?:journeys?|automations?)\b/i, ['pause', 'cart', 'winBack', 'campaign']],
]
/** "What can you do?", which every kind of request answers. */
const ASKS_WHAT_IT_DOES = /\bwhat (?:can|do|could) (?:you|da ?vinci)\b|\bhow (?:can|do) you help\b|\bwho are you\b|^help\W*$/i

/**
 * What to ask next after an answer in the advisor's own words: at most three, about the same thing, and never
 * the question just asked. Null when it asked what Da Vinci does: then one of each kind is offered.
 */
export function advisorFollowUps(question: string, can: AskCan): string[] | null {
  if (ASKS_WHAT_IT_DOES.test(question)) return null
  const asks = ABOUT.find(([words]) => words.test(question))?.[1] ?? ['revenue', 'attention', 'around']
  const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim()
  const next = (list: readonly Ask[]) => offered(list, can).filter((text) => plain(text) !== plain(question)).slice(0, 3)
  const fitting = next(asks)
  // An account without the subject (orders, without Commerce) is offered what it does have.
  return fitting.length ? fitting : next(['campaign', 'segment', 'around'])
}
