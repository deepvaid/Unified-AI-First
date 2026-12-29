// The dashboard's sample figures (docs/current-app/specs/dashboard-*.md). Email, SMS and contact
// figures are sized from the demo business (src/business/: 45,231 subscribers, its contacts' email
// domains, its web revenue); Retail reads the business's in-store sales; tickets are a small local seed.
// Deterministic: the same figures on every load. Never a figure from the live account.
import { contactFacts, type ContactFact } from '@/business/contacts'
import { BUSINESS, webRevenueTarget } from '@/business/profile'
import { seeded } from '@/business/random'
import { STORES, saleTotal, storeSalesSoFar } from '@/business/storeSales'
import { SAMPLE_TODAY, liveDateTime } from '../../../kit/seed'

// ── Marketing's widgets ─────────────────────────────────────────────────────
/** Live's sixteen widgets and their titles, in the order the dashboard starts with. */
export const MARKETING_WIDGETS = {
  lists: 'Recent Updated Lists',
  deliverability: 'Deliverability Score',
  usage: 'Email Usage',
  subscribers: 'Subscriber Summary',
  lifecycle: 'Average Contact Lifecycle',
  opens: 'Opens and Clicks Source',
  search: 'Contact Search',
  revenue: 'Total Campaign Revenue',
  rfm: 'RFM & Engagement Insights',
  performance: 'Performance Summary',
  isp: 'ISP Report',
  domains: 'Email Address by Domain',
  campaigns: 'Recent Sent Campaigns',
  emailVolume: 'Email Volume',
  smsVolume: 'SMS Volume',
  calendar: 'Calendar',
}
export type MarketingWidget = keyof typeof MARKETING_WIDGETS
export const MARKETING_WIDGET_KEYS = Object.keys(MARKETING_WIDGETS) as MarketingWidget[]

// ── Dates ───────────────────────────────────────────────────────────────────
const DAY_MS = 86_400_000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const pad = (n: number) => String(n).padStart(2, '0')

/** Midnight of the sample today (15 Dec 2026). */
export const TODAY = new Date(SAMPLE_TODAY.getFullYear(), SAMPLE_TODAY.getMonth(), SAMPLE_TODAY.getDate())

export function dateAgo(daysAgo: number): Date {
  return new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - daysAgo)
}

/** Whole days from `date` to the sample today (negative in the future). */
export function daysAgoOf(date: Date): number {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.round((TODAY.getTime() - day.getTime()) / DAY_MS)
}

/** The date formats live writes under its charts. */
export const ddMon = (d: Date) => `${pad(d.getDate())} ${MONTHS[d.getMonth()]}` // "09 Dec"
export const monDd = (d: Date) => `${MONTHS[d.getMonth()]} ${pad(d.getDate())}` // "Dec 09"
export const monD = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}` // "Dec 9"
/** The Retail date button: "15 Dec 2026". */
export const dMonYyyy = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
/** The Calendar widget's day heading: "15 December, 2026". */
export const longDay = (d: Date) => `${d.getDate()} ${LONG_MONTHS[d.getMonth()]}, ${d.getFullYear()}`

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)
const count = (n: number) => n.toLocaleString('en-US')
/** Marketing's money: "$18,420". */
export const dollars = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
/** Retail's money: "$111.20". */
export const cents = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// ── Date ranges ─────────────────────────────────────────────────────────────
export const RANGES = ['Last 7 Days', 'Last 30 Days', 'Last 90 Days', 'Year To Date'] as const
export type Range = (typeof RANGES)[number]

interface Bucket {
  date: Date
  /** The days (days ago) the bucket adds up. */
  days: number[]
  month: boolean
}

const YTD_DAYS = daysAgoOf(new Date(TODAY.getFullYear(), 0, 1)) + 1

export function rangeDays(range: Range): number {
  return range === 'Last 7 Days' ? 7 : range === 'Last 30 Days' ? 30 : range === 'Last 90 Days' ? 90 : YTD_DAYS
}

/** A chart's x axis for a range: one bucket a day, or one a month for Year To Date. */
function buckets(range: Range): Bucket[] {
  if (range === 'Year To Date') {
    return Array.from({ length: TODAY.getMonth() + 1 }, (_, month) => {
      const days: number[] = []
      for (let d = 0; d < YTD_DAYS; d++) if (dateAgo(d).getMonth() === month) days.push(d)
      return { date: new Date(TODAY.getFullYear(), month, 1), days, month: true }
    })
  }
  const n = rangeDays(range)
  return Array.from({ length: n }, (_, i) => ({ date: dateAgo(n - 1 - i), days: [n - 1 - i], month: false }))
}

const labelsOf = (list: Bucket[], format: (d: Date) => string) => list.map((b) => (b.month ? `${MONTHS[b.date.getMonth()]} ${b.date.getFullYear()}` : format(b.date)))
const daysOf = (range: Range) => Array.from({ length: rangeDays(range) }, (_, d) => d)

// ── Email ───────────────────────────────────────────────────────────────────
interface EmailDay {
  /** Contacts a campaign went to that day (0 when none was sent). */
  audience: number
  sent: number
  delivered: number
  opened: number
  clicked: number
  bounced: number
  complaints: number
  revenue: number
}

/** Campaigns go out on two days a week (days ago 1 and 5 of every 7); a day in the future counts as scheduled. */
export function campaignsOn(daysAgo: number): number {
  const slot = ((daysAgo % 7) + 7) % 7
  return slot === 1 || slot === 5 ? 1 : 0
}

const emailDays = new Map<number, EmailDay>()
function emailDay(daysAgo: number): EmailDay {
  const held = emailDays.get(daysAgo)
  if (held) return held
  const next = seeded(daysAgo * 7919 + 4243)
  next()
  const journeys = 700 + Math.round(next() * 600)
  const audience = campaignsOn(daysAgo) ? Math.round(BUSINESS.subscribers * (next() < 0.5 ? 0.97 : 0.28 + next() * 0.2)) : 0
  const sent = journeys + audience
  const bounced = Math.round(sent * (0.012 + next() * 0.01))
  const delivered = sent - bounced
  const opened = Math.round(delivered * (0.27 + next() * 0.09))
  const clicked = Math.round(opened * (0.08 + next() * 0.05))
  const complaints = Math.round(delivered * (0.0001 + next() * 0.0002))
  // What email brings: a share of the web revenue the business takes that day, more after a campaign.
  const revenue = Math.round(webRevenueTarget(Math.max(0, daysAgo)) * (audience ? 0.3 : 0.14) * (0.85 + next() * 0.3))
  const day = { audience, sent, delivered, opened, clicked, bounced, complaints, revenue }
  emailDays.set(daysAgo, day)
  return day
}

const emailTotal = (days: number[], key: keyof EmailDay) => sum(days.map((d) => emailDay(d)[key]))

export interface SeriesData {
  kind: 'series'
  unit: 'currency' | 'count' | 'percent'
  labels: string[]
  series: Array<{ name: string; data: number[] }>
}

function emailSeries(range: Range, format: (d: Date) => string, lines: [name: string, key: keyof EmailDay, share?: number][], unit: SeriesData['unit'] = 'count'): SeriesData {
  const list = buckets(range)
  return {
    kind: 'series',
    unit,
    labels: labelsOf(list, format),
    series: lines.map(([name, key, share = 1]) => ({ name, data: list.map((b) => Math.round(emailTotal(b.days, key) * share)) })),
  }
}

/** Email Volume: Sent and Delivered. */
export const emailVolume = (range: Range) => emailSeries(range, ddMon, [['Sent', 'sent'], ['Delivered', 'delivered']])

/** Total Campaign Revenue: the range's total, its change on the same number of days before, and the line. */
export function campaignRevenue(range: Range) {
  const n = rangeDays(range)
  const total = emailTotal(daysOf(range), 'revenue')
  const before = emailTotal(Array.from({ length: n }, (_, d) => n + d), 'revenue')
  const change = Math.round(((total - before) / before) * 100)
  return {
    total: dollars(total),
    change: `${change >= 0 ? '+' : ''}${change}%`,
    chart: emailSeries(range, ddMon, [['Revenue', 'revenue']], 'currency'),
  }
}

/** Performance Summary: six totals with their share, and the six bars per day. */
export function performance(range: Range) {
  const days = daysOf(range)
  const sent = emailTotal(days, 'sent')
  const delivered = emailTotal(days, 'delivered')
  const share = (n: number, of: number) => `(${((n / of) * 100).toFixed(2)}%)`
  const totals = [
    { label: 'Sent', value: count(sent), share: '(100%)' },
    { label: 'Delivered', value: count(delivered), share: share(delivered, sent) },
    { label: 'Opened', value: count(emailTotal(days, 'opened')), share: share(emailTotal(days, 'opened'), delivered) },
    { label: 'Clicked', value: count(emailTotal(days, 'clicked')), share: share(emailTotal(days, 'clicked'), delivered) },
    { label: 'Bounced', value: count(emailTotal(days, 'bounced')), share: share(emailTotal(days, 'bounced'), sent) },
    { label: 'Complaints', value: count(emailTotal(days, 'complaints')), share: share(emailTotal(days, 'complaints'), delivered) },
  ]
  const chart = emailSeries(range, monDd, [
    ['Sent', 'sent'], ['Delivered', 'delivered'], ['Opened', 'opened'], ['Clicked', 'clicked'], ['Bounced', 'bounced'], ['Complaints', 'complaints'],
  ])
  return { totals, chart }
}

/** Opens and Clicks Source: how many came from a data centre (machine opens and clicks) and how many from people. */
export function opensSource(range: Range, kind: 'opens' | 'clicks') {
  const total = emailTotal(daysOf(range), kind === 'opens' ? 'opened' : 'clicked')
  const next = seeded(rangeDays(range) * 31 + (kind === 'opens' ? 1 : 2))
  next()
  const centre = kind === 'opens' ? 0.52 + next() * 0.1 : 0.18 + next() * 0.08
  const fromCentre = Math.round(total * centre)
  return {
    kind: 'donut' as const,
    variant: 'pie' as const,
    segments: [
      { label: 'Data Center', value: fromCentre, formattedValue: count(fromCentre) },
      { label: 'Other', value: total - fromCentre, formattedValue: count(total - fromCentre) },
    ],
    centerValue: `${Math.round(centre * 100)}%`,
    centerCaption: 'Data Center',
    footer: [
      { label: kind === 'opens' ? 'Total opens' : 'Total clicks', value: count(total) },
      { label: 'From data centers', value: count(fromCentre) },
      { label: 'From people', value: count(total - fromCentre) },
    ],
  }
}

/** Email Usage: what has been sent against the plan's allowance. */
export function emailUsage(period: 'month' | 'annual') {
  const days = period === 'month' ? TODAY.getDate() : 365
  const used = emailTotal(Array.from({ length: days }, (_, d) => d), 'sent')
  const cap = period === 'month' ? 1_500_000 : 18_000_000
  return { kind: 'gauge' as const, pct: (used / cap) * 100, centerValue: count(used), centerCaption: `of ${count(cap)} Emails`, rest: { value: count(cap - used), caption: 'Remaining' } }
}

export const deliverability = { kind: 'gauge' as const, pct: 90, centerValue: '9', centerCaption: '/ 10' }

// ── SMS ─────────────────────────────────────────────────────────────────────
function smsDay(daysAgo: number) {
  const next = seeded(daysAgo * 6151 + 977)
  next()
  // Order and shipping texts every day; a text campaign on one day a week.
  const outbound = 40 + Math.round(next() * 50) + (((daysAgo % 7) + 7) % 7 === 3 ? 1800 + Math.round(next() * 600) : 0)
  return { outbound, inbound: Math.round(outbound * (0.02 + next() * 0.02)) }
}

export function smsVolume(range: Range) {
  const list = buckets(range)
  const line = (key: 'outbound' | 'inbound') => list.map((b) => sum(b.days.map((d) => smsDay(d)[key])))
  const outbound = line('outbound')
  const inbound = line('inbound')
  return {
    totals: { outbound: count(sum(outbound)), inbound: count(sum(inbound)) },
    chart: { kind: 'series', unit: 'count', labels: labelsOf(list, ddMon), series: [{ name: 'Outbound', data: outbound }, { name: 'Inbound', data: inbound }] } as SeriesData,
  }
}

// ── Contacts ────────────────────────────────────────────────────────────────
let contacts: readonly ContactFact[] | null = null
const allContacts = () => (contacts ??= contactFacts())

/** Email Address by Domain: the five domains most contacts use, then everyone else. */
let domainList: { label: string; count: number }[] | null = null
export function domains() {
  if (domainList) return domainList
  const counts = new Map<string, number>()
  for (const contact of allContacts()) {
    const domain = contact.email.split('@')[1] ?? ''
    counts.set(domain, (counts.get(domain) ?? 0) + 1)
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1])
  const top = sorted.slice(0, 5).map(([label, n]) => ({ label, count: n }))
  domainList = [...top, { label: 'Other', count: sum(sorted.slice(5).map(([, n]) => n)) }]
  return domainList
}

export function domainDonut() {
  const list = domains()
  const total = sum(list.map((d) => d.count))
  const share = (n: number) => `${((n / total) * 100).toFixed(1)}%`
  return {
    kind: 'donut' as const,
    // The legend goes beside the ring: six rows under it made the card taller than any it shares a row with.
    variant: 'pie' as const,
    segments: list.map((d) => ({ label: d.label, value: d.count, formattedValue: share(d.count) })),
    centerValue: share(list[0]!.count),
    centerCaption: list[0]!.label,
  }
}

/** ISP Report: the email figures of one domain's share of the list. */
export function ispReport(range: Range, domain: string) {
  const list = domains()
  const share = (list.find((d) => d.label === domain)?.count ?? 0) / sum(list.map((d) => d.count))
  return emailSeries(range, monD, [
    ['Bounces', 'bounced', share], ['Sends', 'sent', share], ['Clicks', 'clicked', share],
    ['Deliveries', 'delivered', share], ['Opens', 'opened', share], ['Complaints', 'complaints', share],
  ])
}

/** Subscriber Summary: who joined and who left in the range, and the lifetime totals. */
export function subscriberSummary(range: Range) {
  const n = rangeDays(range)
  const joined = allContacts().filter((c) => c.status === 'Subscribed' && c.createdDaysAgo < n).length
  const next = seeded(n * 53 + 7)
  next()
  const left = Math.round(n * 5.4 + next() * 12)
  return { joined: count(joined), left: count(left), net: joined - left }
}

export function lifetimeTotals() {
  const subscribed = allContacts().filter((c) => c.status === 'Subscribed').length
  const unsubscribed = allContacts().filter((c) => c.status === 'Unsubscribed').length
  return [
    { label: 'Ever subscribed', value: count(subscribed + unsubscribed) },
    { label: 'Unsubscribed', value: count(unsubscribed) },
    { label: 'Subscribed now', value: count(subscribed) },
  ]
}

/** Average Contact Lifecycle: days from joining to the last open, click or purchase. */
export function contactLifecycle(): string {
  const list = allContacts()
  return count(Math.round(sum(list.map((c) => c.createdDaysAgo - c.lastActiveDaysAgo)) / list.length))
}

// ── RFM & Engagement Insights ───────────────────────────────────────────────
export const RFM_ROWS = ['Champions', 'Loyal', 'Recent', 'Need Attention', 'Inactive'] as const
export const ENGAGEMENT_COLUMNS = ['Most Engaged', 'Highly Engaged', 'Engaged', 'Lightly Engaged', 'Not Engaged'] as const

function rfmOf(c: ContactFact): number {
  if (c.orders >= 4 && c.lastActiveDaysAgo <= 60) return 0
  if (c.orders >= 2) return 1
  if (c.createdDaysAgo <= 90) return 2
  if (c.orders >= 1 || c.lastActiveDaysAgo <= 180) return 3
  return 4
}

function engagementOf(c: ContactFact): number {
  return c.score >= 80 ? 0 : c.score >= 60 ? 1 : c.score >= 40 ? 2 : c.score >= 20 ? 3 : 4
}

let matrix: { counts: number[][]; revenue: number[][] } | null = null
function rfmMatrix() {
  if (matrix) return matrix
  const counts = RFM_ROWS.map(() => ENGAGEMENT_COLUMNS.map(() => 0))
  const revenue = RFM_ROWS.map(() => ENGAGEMENT_COLUMNS.map(() => 0))
  for (const contact of allContacts()) {
    const r = rfmOf(contact)
    const e = engagementOf(contact)
    counts[r]![e]! += 1
    revenue[r]![e]! += contact.revenue
  }
  matrix = { counts, revenue }
  return matrix
}

export interface RfmCell {
  value: string
  /** Percent change on the period before; 0 is "(0.0%)". */
  change: number
}

export interface RfmRow {
  segment: string
  cells: RfmCell[]
}

/** The matrix, a Total column and a Total row, by contacts or by revenue, with each cell's change. */
export function rfmRows(range: Range, byRevenue: boolean): RfmRow[] {
  const source = byRevenue ? rfmMatrix().revenue : rfmMatrix().counts
  const show = (n: number) => (byRevenue ? dollars(n) : count(Math.round(n)))
  const rangeSeed = RANGES.indexOf(range) + 1
  const before = source.map((row, r) => row.map((value, c) => {
    const next = seeded(rangeSeed * 1009 + r * 31 + c * 7)
    next()
    const change = next() < 0.45 ? 0 : Math.round((next() - 0.45) * 44)
    return value / (1 + change / 100)
  }))
  const changeOf = (now: number, was: number) => (was > 0 ? Math.round(((now - was) / was) * 100) : 0)
  const rows: RfmRow[] = RFM_ROWS.map((segment, r) => {
    const row = source[r]!
    const cells = row.map((value, c) => ({ value: show(value), change: changeOf(value, before[r]![c]!) }))
    cells.push({ value: show(sum(row)), change: changeOf(sum(row), sum(before[r]!)) })
    return { segment, cells }
  })
  const columnNow = ENGAGEMENT_COLUMNS.map((_, c) => sum(source.map((row) => row[c]!)))
  const columnWas = ENGAGEMENT_COLUMNS.map((_, c) => sum(before.map((row) => row[c]!)))
  const totals = columnNow.map((value, c) => ({ value: show(value), change: changeOf(value, columnWas[c]!) }))
  totals.push({ value: show(sum(columnNow)), change: changeOf(sum(columnNow), sum(columnWas)) })
  rows.push({ segment: 'Total', cells: totals })
  return rows
}

// ── Recent Sent Campaigns ───────────────────────────────────────────────────
const CAMPAIGN_NAMES = [
  'Holiday Gift Guide', 'Last Order Day for Christmas', 'Winter Riding Tips', 'Gift Cards for Riders', 'Helmet Safety Week',
  'Members Early Access', 'Black Friday Preview', 'Commuter Kit Bundle', 'Service Season Reminder', 'New E-Bike Arrivals',
]

/** Report addresses start here, clear of the transactional campaigns' ids (campaigns/[campaignId]). */
const FIRST_REPORT_ID = 5000

export type SentCampaign = {
  id: number
  /** Its id in the campaign report's address. */
  reportId: number
  name: string
  status: string
  sentAt: string
  sent: string
  delivered: string
  opened: string
  clicked: string
  revenue: string
}

/** The campaigns sent before today, newest first, in numbers: the rows below and each one's report read these. */
export function sentCampaigns(limit: number) {
  const rows: { daysAgo: number; reportId: number; name: string; at: Date; sent: number; delivered: number; opened: number; clicked: number; revenue: number }[] = []
  for (let d = 1; rows.length < limit; d++) {
    const day = emailDay(d)
    if (!day.audience) continue
    const part = day.audience / day.sent
    const at = dateAgo(d)
    at.setHours(10, 0)
    rows.push({
      daysAgo: d,
      reportId: FIRST_REPORT_ID + d,
      name: CAMPAIGN_NAMES[rows.length % CAMPAIGN_NAMES.length]!,
      at,
      sent: day.audience,
      delivered: Math.round(day.delivered * part),
      opened: Math.round(day.opened * part),
      clicked: Math.round(day.clicked * part),
      revenue: Math.round(day.revenue * 0.8 * 100) / 100,
    })
  }
  return rows
}

export const recentCampaigns = (limit = 5): SentCampaign[] =>
  sentCampaigns(limit).map((c) => ({
    id: c.daysAgo,
    reportId: c.reportId,
    name: c.name,
    status: 'Sent',
    sentAt: liveDateTime(c.at),
    sent: count(c.sent),
    delivered: count(c.delivered),
    opened: count(c.opened),
    clicked: count(c.clicked),
    revenue: cents(c.revenue),
  }))

/** The campaigns sent before today, by how many days ago they went out (their `id`). */
let pastCampaigns: Map<number, SentCampaign> | null = null
/** What goes out on the next campaign days, in order. */
const SCHEDULED_NAMES = ['Last Shipping Day Reminder', 'Holiday Hours', 'New Year Ride Challenge', 'Winter Clearance', 'January Service Deals']

export interface CalendarCampaign {
  name: string
  status: 'Sent' | 'Scheduled'
  time: string
  /** "43,874 sent · 11,823 opened", or "About 43,874 contacts" for one not yet sent. */
  detail: string
}

/** Calendar: the campaigns of one day (sent before today, scheduled from today on). */
export function calendarCampaigns(daysAgo: number): CalendarCampaign[] {
  if (!campaignsOn(daysAgo)) return []
  if (daysAgo >= 1) {
    pastCampaigns ??= new Map(recentCampaigns(40).map((c) => [c.id, c]))
    const sent = pastCampaigns.get(daysAgo)
    return sent ? [{ name: sent.name, status: 'Sent', time: '10:00 AM', detail: `${sent.sent} sent · ${sent.opened} opened` }] : []
  }
  // The coming campaign days, counted from today: the first is the first scheduled name.
  let order = 0
  for (let d = 0; d > daysAgo; d--) if (campaignsOn(d)) order++
  const audience = Math.round(BUSINESS.subscribers * 0.97)
  return [{ name: SCHEDULED_NAMES[order % SCHEDULED_NAMES.length]!, status: 'Scheduled', time: '10:00 AM', detail: `About ${count(audience)} contacts` }]
}

// ── Service (tickets: a local seed) ─────────────────────────────────────────
export const TICKET_RANGES = ['Today', '7 Days', '30 Days', '90 Days'] as const
export type TicketRange = (typeof TICKET_RANGES)[number]

export type TileKey = 'new' | 'open' | 'pending' | 'unresolved'
export const TICKET_TILES: { key: TileKey; title: string; values: Record<TicketRange, number> }[] = [
  { key: 'new', title: 'New tickets', values: { Today: 6, '7 Days': 41, '30 Days': 176, '90 Days': 518 } },
  { key: 'open', title: 'Open tickets', values: { Today: 4, '7 Days': 17, '30 Days': 26, '90 Days': 29 } },
  { key: 'pending', title: 'Pending & on-hold tickets', values: { Today: 1, '7 Days': 6, '30 Days': 9, '90 Days': 11 } },
  { key: 'unresolved', title: 'Unresolved Tickets', values: { Today: 5, '7 Days': 23, '30 Days': 35, '90 Days': 40 } },
]

const ticketDays: Record<TicketRange, number> = { Today: 1, '7 Days': 7, '30 Days': 30, '90 Days': 90 }

/** Tickets Summary: received and resolved by hour (Today) or by day, and the three averages. */
export function ticketsSummary(range: TicketRange) {
  const hourly = range === 'Today'
  const size = hourly ? 24 : ticketDays[range]
  const labels = hourly ? Array.from({ length: 24 }, (_, h) => pad(h)) : Array.from({ length: size }, (_, i) => ddMon(dateAgo(size - 1 - i)))
  const received = labels.map((_, i) => {
    const next = seeded((hourly ? 500 : 900) + i * 37 + size)
    next()
    if (hourly) return i >= 8 && i <= 17 && i <= SAMPLE_TODAY.getHours() ? Math.round(next() * 1.6) : 0
    return Math.round(3 + next() * 5)
  })
  const resolved = received.map((n, i) => {
    const next = seeded(1300 + i * 41 + size)
    next()
    return Math.max(0, n - Math.round(next() * 1.4))
  })
  const averages: Record<TicketRange, [string, string, string]> = {
    Today: ['03:12 min', '00:24 min', '00:41 min'],
    '7 Days': ['05:48 min', '00:31 min', '00:52 min'],
    '30 Days': ['06:20 min', '00:35 min', '00:58 min'],
    '90 Days': ['06:05 min', '00:33 min', '00:55 min'],
  }
  return {
    received: count(sum(received)),
    resolved: count(sum(resolved)),
    averages: averages[range],
    chart: { kind: 'series', unit: 'count', labels, series: [{ name: 'Received Tickets', data: received }, { name: 'Resolved Tickets', data: resolved }] } as SeriesData,
  }
}

/** A bar list: each row's label, count and bar against the largest. */
function barList(labels: readonly string[], values: readonly number[]) {
  const top = Math.max(1, ...values)
  return { kind: 'bar_list' as const, rows: labels.map((label, i) => ({ label, value: count(values[i]!), pct: (values[i]! / top) * 100 })) }
}

const CHANNELS: Record<TicketRange, [number, number, number]> = { Today: [4, 1, 1], '7 Days': [27, 10, 4], '30 Days': [112, 46, 18], '90 Days': [331, 134, 53] }
export const ticketsByChannel = (range: TicketRange) => barList(['Email', 'Inbound call', 'Walk in'], CHANNELS[range])

const PRIORITIES: Record<TicketRange, [number, number, number]> = { Today: [1, 3, 2], '7 Days': [7, 22, 12], '30 Days': [29, 93, 54], '90 Days': [84, 276, 158] }
export function ticketsByPriority(range: TicketRange) {
  const [high, medium, low] = PRIORITIES[range]
  return {
    kind: 'donut' as const,
    variant: 'ring' as const,
    segments: [
      { label: 'High', value: high, formattedValue: count(high) },
      { label: 'Medium', value: medium, formattedValue: count(medium) },
      { label: 'Low', value: low, formattedValue: count(low) },
    ],
  }
}

export const ticketsByType = barList(
  ['Incident', 'Payment', 'Pricing', 'Product Enquiry', 'Refund', 'Return', 'Service Request', 'Technical Support'],
  [14, 9, 6, 38, 11, 17, 52, 29],
)

// ── Retail (the demo business's in-store sales) ─────────────────────────────
const LOCATION_NAMES: Record<string, string> = {
  'loc-bondi': 'Bondi Junction',
  'loc-chadstone': 'Chadstone',
  'loc-auckland': 'Newmarket',
  'loc-robson': 'Robson Street',
  'loc-soho': 'SoHo Flagship',
}

export const LOCATIONS = STORES.map((store) => ({ id: store.id, name: LOCATION_NAMES[store.id] ?? store.id })).sort((a, b) => a.name.localeCompare(b.name))
export const REGISTER_COUNT = sum(STORES.map((store) => store.registers.length))

/** The four Retail stat cards for one day and one location ('all' for every location). */
export function retailDay(date: Date, locationId: string) {
  const daysAgo = daysAgoOf(date)
  const stores = STORES.filter((store) => locationId === 'all' || store.id === locationId)
  const sales = storeSalesSoFar(new Date()).filter((sale) => sale.daysAgo === daysAgo && stores.some((store) => store.id === sale.locationId))
  const completed = sales.filter((sale) => sale.status === 'completed')
  const returned = sales.filter((sale) => sale.status === 'refunded' || sale.status === 'partial_refund')
  const taken = sum(completed.map((sale) => saleTotal(sale)))
  const refunded = sum(sales.filter((sale) => sale.status === 'refunded').map((sale) => sale.gross))
  const basket = completed.length ? taken / completed.length : 0
  return {
    sales: cents(taken),
    salesCount: completed.length,
    transactions: completed.length,
    returns: returned.length,
    basket: cents(basket),
    refundPerBasket: cents(completed.length ? refunded / completed.length : 0),
    registers: sum(stores.map((store) => store.registers.length)),
    locations: stores.length,
  }
}
