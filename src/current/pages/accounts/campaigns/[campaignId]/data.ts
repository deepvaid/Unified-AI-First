// A campaign report's figures (docs/current-app/specs/campaign-report.md), worked out from the
// Transactional Campaigns sample row it is opened from: a campaign with no sends (the first) reads all
// zeros, as live's does; one with sends gets fictional figures sized from them. A campaign opened from
// the Marketing dashboard's Recent Sent Campaigns has the figures its row there has. Never a live figure.
import { ago, liveDateTime } from '../../../../kit/seed'
import { sentCampaigns } from '../../dashboard/data'
import { transactionalRows, type TransactionalRow } from '../../transactional_campaigns/data'

export interface ReportCampaign extends TransactionalRow {
  /** What a campaign on the dashboard did, as its row says; a transactional one has none. */
  results?: { delivered: number; opens: number; clicks: number; revenue: number }
}

/** The most rows Recent Sent Campaigns lists. */
const LISTED = 20

/** The sample campaign for an address's id; the first transactional one when the id is unknown. */
export function campaignOf(id: unknown): ReportCampaign {
  const sent = sentCampaigns(LISTED).find((campaign) => String(campaign.reportId) === String(id))
  if (sent) {
    const { reportId, name, at, delivered, opened, clicked, revenue } = sent
    return { id: reportId, name, sends: sent.sent, updatedAt: liveDateTime(at), results: { delivered, opens: opened, clicks: clicked, revenue } }
  }
  return transactionalRows.find((row) => String(row.id) === String(id)) ?? transactionalRows[0]!
}

const count = (n: number) => n.toLocaleString('en-US')
const share = (part: number, whole: number) => `${(whole ? (part / whole) * 100 : 0).toFixed(2)}%`
/** Live's "0.00% (0)". */
const shareOf = (part: number, whole: number) => `${share(part, whole)} (${count(part)})`

export interface Figure {
  label: string
  value: number
  /** As live writes it: "0.00% (0)". */
  text: string
}

/** What a conversion brings in. */
const ORDER_VALUE = 64

export function reportOf(row: ReportCampaign) {
  const { results } = row
  const sent = row.sends ?? 0
  const bounces = results ? sent - results.delivered : Math.round(sent * 0.012) + Math.round(sent * 0.004)
  const hardBounces = Math.round(bounces / 4)
  const softBounces = bounces - hardBounces
  const delivered = sent - bounces
  const opens = results?.opens ?? Math.round(delivered * 0.71)
  const uniqueOpens = Math.round(results ? opens * 0.73 : delivered * 0.52)
  const clicks = results?.clicks ?? Math.round(delivered * 0.16)
  const uniqueClicks = Math.round(results ? clicks * 0.69 : delivered * 0.11)
  const complaints = Math.round(delivered * 0.002)
  const unsubscribed = Math.round(delivered * 0.006)
  const conversions = Math.round(results ? results.revenue / ORDER_VALUE : uniqueClicks * 0.3)
  const revenue = results ? Math.round(results.revenue) : conversions * ORDER_VALUE

  const countries: [string, number][] = [['United States', 0.62], ['Canada', 0.17], ['United Kingdom', 0.12], ['Australia', 0.09]]
  const devices: [string, number][] = [['Desktop', 0.36], ['Tablet', 0.07], ['Mobile', 0.53], ['Unknown', 0.04]]
  const started = Math.round(uniqueClicks * 0.6)
  const abandoned = started - conversions
  const domains: [string, number][] = [['gmail.com', 0.44], ['yahoo.com', 0.19], ['outlook.com', 0.16], ['icloud.com', 0.13], ['aol.com', 0.08]]

  const figure = (label: string, value: number, whole: number): Figure => ({ label, value, text: shareOf(value, whole) })
  /** Live leaves the count out while it is 0: "Total Opens: (0.00%)". */
  const detail = (label: string, value: number) => ({ label, text: `${value ? `${count(value)} ` : ''}(${share(value, delivered)})` })

  return {
    sent: count(sent),
    openRate: share(opens, delivered),
    opens: count(opens),
    uniqueOpenRate: shareOf(uniqueOpens, delivered),
    clickRate: share(clicks, delivered),
    clicks: count(clicks),
    uniqueClickRate: shareOf(uniqueClicks, delivered),
    clickToOpenRate: share(uniqueClicks, uniqueOpens),
    conversionRate: share(conversions, delivered),
    revenue: `$${count(revenue)}`,

    /** User Engagement: opens and clicks hour by hour over the first eight hours. */
    engagement: {
      kind: 'series' as const,
      unit: 'count' as const,
      labels: Array.from({ length: 8 }, (_, i) => `${i + 1}h`),
      series: [
        { name: 'Total Opens', data: [0.34, 0.2, 0.13, 0.1, 0.08, 0.06, 0.05, 0.04].map((part) => Math.round(opens * part)) },
        { name: 'Total Clicks', data: [0.36, 0.21, 0.13, 0.09, 0.08, 0.05, 0.04, 0.04].map((part) => Math.round(clicks * part)) },
      ],
    },
    details: [
      detail('Total Opens', opens),
      detail('Unique Opens', uniqueOpens),
      detail('Total Clicks', clicks),
      detail('Unique Clicks', uniqueClicks),
      detail('Click-To-Open', uniqueClicks),
      detail('Complaints', complaints),
      detail('Unsubscribed', unsubscribed),
      detail('Conversions', conversions),
    ],

    /** Clicks by Country's Top Countries; none before a click ("No clicks yet"). */
    countries: clicks ? countries.map(([label, part]) => ({ label, text: count(Math.round(clicks * part)) })) : [],

    deliveredRate: share(delivered, sent),
    delivery: [
      figure('Soft Bounces', softBounces, sent),
      figure('Delivered', delivered, sent),
      figure('Hard Bounces', hardBounces, sent),
      figure('Total Bounces', bounces, sent),
      figure('Unsubscribed', unsubscribed, sent),
      figure('Complaints', complaints, sent),
    ],

    desktopRate: share(Math.round(uniqueOpens * 0.36), uniqueOpens),
    devices: devices.map(([label, part]) => figure(label, Math.round(uniqueOpens * part), uniqueOpens)),

    completedRate: share(conversions, started),
    funnel: [
      figure('Recovered', Math.round(abandoned * 0.12), started),
      figure('Completed', conversions, started),
      figure('Started', started, started),
      figure('Abandoned', abandoned, started),
    ],

    /** ISP: one row a domain once the campaign has sent. */
    domains: sent
      ? domains.map(([domain, part]) => {
          const n = (total: number) => Math.round(total * part)
          return {
            domain,
            sent: count(n(sent)),
            delivered: count(n(delivered)),
            opens: count(n(opens)),
            clicks: count(n(clicks)),
            bounces: count(n(bounces)),
            unsubscribers: count(n(unsubscribed)),
            complaints: count(n(complaints)),
          }
        })
      : [],
    sendsByDomain: sent ? domains.map(([label, part]) => figure(label, Math.round(sent * part), sent)) : [],
    /** Sends by Domain's centre: the largest domain's share, "0%" before any send. */
    topDomainRate: `${sent ? Math.round(domains[0]![1] * 100) : 0}%`,
    topDomain: sent ? domains[0]![0] : undefined,
  }
}

/** The Details tab: the campaign's settings, as the Edit form has them. */
export function detailsOf(row: ReportCampaign) {
  const event = row.name.replace(/^Email Campaign for /, '').replace(/ - .*$/, '')
  return {
    /** The chip under the name. A campaign that is not transactional has none: its word was not captured. */
    type: row.results ? undefined : 'Trans',
    reportCreated: row.results ? row.updatedAt : liveDateTime(ago(58 + row.id, row.id * 13)),
    fields: [
      { label: 'Subject', value: row.results ? row.name : `Your ${event.replace(/ /g, '_')} email` },
      { label: 'Content', value: row.results ? `Email Content for ${row.name}` : `Email Content for ${event.replace(/ /g, '_')} - Sales Channel ${row.id === 1 ? 1 : 2}` },
      { label: 'From', value: 'Default' },
      { label: 'From Email', value: 'store@example.com' },
      { label: 'Reply To Email', value: 'store@example.com' },
      { label: 'Address', value: '100 Example Street, Springfield' },
      { label: 'Language', value: 'English' },
      { label: 'Modified', value: row.updatedAt },
    ],
  }
}
