import { defineStore } from 'pinia'
import { computed } from 'vue'
import { IN_STORE } from '@/business/attribution'
import { CATALOGUE } from '@/business/catalogue'
import { BUSINESS } from '@/business/profile'
import { orderStatusOf } from '@/commerce/orderRules'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { clickRate, delivered, openRate } from '@/marketing/campaignRates'
import { hasResults } from '@/marketing/campaignRules'
import { IN_STORE_RANGE, OTHER_PRODUCTS } from '@/profit/ownerView'
import { bookOf, costShares, netOf, soldFor } from '@/profit/statement'
import { useAccountsStore } from '@/stores/useAccounts'
import { daysAgoOf, useAnalyticsStore } from '@/stores/useAnalytics'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { skuAt, type Order } from '@/stores/useCommerce'
import { useFoldersStore } from '@/stores/useFolders'
import { useProfitStore } from '@/stores/useProfit'
import { useRefundsStore } from '@/stores/useRefunds'
import { useRetailStore } from '@/stores/useRetail'
import { useServiceSettingsStore } from '@/stores/useServiceSettings'
import { useTicketsStore } from '@/stores/useTickets'
import { canCompare, comparedWith, daysAgo, getDateWindow } from '@/stores/dashboards/period'
import type { DashboardFilterState, DashboardTableData, DashboardWidgetData } from '@/stores/dashboards/types'
import { BUILDER_SOURCES, TIME, WEEKDAYS, fieldOf, measureOf, settle, type BuilderSort, type BuilderSource, type Fact, type WidgetQuery } from '@/widgetBuilder/query'
import { findingOf, sideOf, sketchOf } from '@/widgetBuilder/finding'
import { NOT_SET, figureText, runQuery, tableOf, widgetDataOf, type QueryResult, type ReadFacts } from '@/widgetBuilder/run'

// What the widget builder's figures are made of: the account's own orders, products sold, refunds,
// contacts, campaigns and tickets as flat records (src/widgetBuilder/query.ts names their fields). Each
// list is made once, when a built widget first needs it. Money follows the Profit report's own facts, so
// a built "Net revenue" is the Net revenue card's.
export const useWidgetFactsStore = defineStore('widget-facts', () => {
  const accounts = useAccountsStore()
  const records = useAccountRecords(() => accounts.activeId)
  const analytics = useAnalyticsStore()
  const profit = useProfitStore()
  const retail = useRetailStore()

  const CHANNEL_TYPES = { web_store: 'Online store', offline_store: 'In store', marketplace: 'Marketplace' } as const
  const channelTypeOf = (order: Order) => (order.salesChannel === 'Instagram Shop' ? 'Social shop' : CHANNEL_TYPES[order.channelType])
  const known = (value: string | null | undefined) => (value && value !== '—' ? value : null)
  /** Monday is 0. */
  const weekdayOf = (day: number) => {
    const date = new Date()
    date.setDate(date.getDate() - day)
    return WEEKDAYS[(date.getDay() + 6) % 7]!
  }

  /** What an order says of where and by whom something was sold, on its own record and on each of its lines. */
  const placeOf = (order: Order) => ({
    channelType: channelTypeOf(order),
    channel: order.pos ? IN_STORE : order.salesChannel,
    store: order.pos ? retail.locationName(order.pos.locationId) : 'Online',
    source: analytics.orderSources.get(order.id) ?? 'Direct',
    returning: analytics.returningOrderIds.has(order.id) ? 'Returning' : 'New',
    country: order.pos ? IN_STORE : known(order.country),
    state: order.pos ? IN_STORE : known(order.region),
  })

  const salesById = computed(() => new Map(profit.sales.map((sale) => [sale.id, sale])))

  const orders = computed<Fact[]>(() => records.orders.value.map((order) => {
    const day = daysAgoOf(order.date)
    const sale = salesById.value.get(order.id)
    return {
      day,
      ...placeOf(order),
      city: order.pos ? IN_STORE : known(order.city),
      weekday: weekdayOf(day),
      status: orderStatusOf(order),
      payment: order.paymentStatus,
      // The kind of card, not each card: "Visa", not "Visa •••• 4242".
      method: order.paymentMethod.replace(/ •+ ?\d+$/, ''),
      fulfillment: order.fulfillmentStatus,
      gross: parseFloat(order.total),
      net: sale ? netOf(sale) : 0,
      kept: sale?.counts ? 1 : 0,
      refunded: sale?.refunded ? 1 : 0,
      items: order.lineItems.reduce((sum, line) => sum + line.qty, 0),
      // A sale at the register with nobody's name on it is not a customer to count.
      customer: order.customer.email.includes('@') ? order.customer.email.toLowerCase() : null,
    }
  }))

  // ── Products sold ──────────────────────────────────────────────────────────
  const brandBySku = computed(() => new Map([
    ...CATALOGUE.map((item, index): [string, string] => [skuAt(index), item.vendor]),
    ...records.products.value.filter((product) => known(product.vendor)).map((product): [string, string] => [product.sku, product.vendor]),
  ]))

  interface SoldLine { fact: Fact; cost: number | null; soldFor: number; book: ReturnType<typeof bookOf> }
  const lines = computed<SoldLine[]>(() => {
    const byId = new Map(records.orders.value.map((order) => [order.id, order]))
    return profit.sales.flatMap((sale) => {
      const order = byId.get(sale.id)
      if (!order) return []
      const place = placeOf(order)
      const range = sale.kind === 'store' ? IN_STORE_RANGE : OTHER_PRODUCTS
      // `lost`: refunded in full after the goods left. Nothing was earned on them, and they still cost.
      return [...(sale.counts ? sale.lines : []), ...(sale.lost ?? [])].map((line) => ({
        fact: {
          day: sale.daysAgo,
          ...place,
          order: sale.id,
          product: line.label,
          sku: line.sku,
          category: line.category ?? range,
          brand: brandBySku.value.get(line.sku) ?? range,
          revenue: line.revenue,
          units: sale.counts ? line.qty : 0,
        },
        cost: line.cost,
        soldFor: soldFor(line),
        book: bookOf(sale),
      }))
    })
  })

  /** A line with no cost price is estimated from the period's own share, as the Profit report does, so the cost depends on the period asked for. */
  const readProducts: ReadFacts = (to, days) => {
    const shares = costShares(profit.sales.filter((sale) => sale.daysAgo >= to && sale.daysAgo < to + days))
    return lines.value
      .filter(({ fact }) => fact.day >= to && fact.day < to + days)
      .map((line) => {
        const cost = line.cost ?? line.soldFor * shares[line.book]
        return { ...line.fact, cost, profit: Number(line.fact.revenue) - cost }
      })
  }

  const refunds = computed<Fact[]>(() => useRefundsStore().refunds.map((refund) => ({
    day: daysAgoOf(refund.day),
    reason: refund.reason,
    by: refund.by,
    place: refund.place,
    restocked: refund.restocked === null ? null : refund.restocked ? 'Yes' : 'No',
    amount: refund.amount,
    units: refund.items.reduce((sum, item) => sum + item.units, 0),
  })))

  // ── Audience, campaigns and support ────────────────────────────────────────
  const contacts = computed<Fact[]>(() => records.contacts.value.map((contact) => {
    const city = known(contact.location)
    return {
      // With no sign-up date they were always there.
      day: contact.createdAt ? daysAgoOf(contact.createdAt.slice(0, 10)) : Number.MAX_SAFE_INTEGER,
      status: contact.status,
      domain: contact.email?.split('@')[1] ?? null,
      city,
      state: city?.split(', ')[1] ?? null,
      bought: contact.orders > 0 ? 'Yes' : 'No',
      subscribed: contact.status === 'Subscribed' ? 1 : 0,
      score: contact.score,
      orders: contact.orders,
      spent: parseFloat(contact.revenue) || 0,
    }
  }))

  const campaigns = computed<Fact[]>(() => {
    const folders = new Map(useFoldersStore().folders.map((folder) => [folder.id, folder.name]))
    return useCampaignsStore().campaigns.filter((campaign) => campaign.sentDate).map((campaign) => {
      const day = daysAgoOf(campaign.sentDate!)
      return {
        day,
        campaign: campaign.name,
        folder: folders.get(campaign.folderId ?? '') ?? null,
        list: campaign.listName || null,
        weekday: weekdayOf(day),
        sent: campaign.metrics.sent,
        delivered: delivered(campaign.metrics.sent),
        opens: campaign.metrics.opens,
        clicks: campaign.metrics.clicks,
        unsubscribes: campaign.metrics.unsubscribes,
        revenue: campaign.metrics.revenue,
        // A rate waits until all of it has gone out.
        sentAll: hasResults(campaign) ? 1 : 0,
        openShare: openRate(campaign.metrics) / 100,
        clickShare: clickRate(campaign.metrics) / 100,
      }
    })
  })

  const tickets = computed<Fact[]>(() => useTicketsStore().visibleTickets.map((ticket) => {
    const created = new Date(ticket.createdAt)
    const day = daysAgo(created, new Date())
    return {
      day,
      status: ticket.status,
      priority: ticket.priority,
      channel: ticket.channel || null,
      type: ticket.type || null,
      assignee: ticket.assignee || 'Nobody yet',
      inbox: useServiceSettingsStore().inboxName(ticket.inboxId),
      weekday: weekdayOf(day),
      closed: ticket.status === 'Closed' ? 1 : 0,
    }
  }))

  const held = { orders, refunds, contacts, campaigns, tickets }
  const readerOf = (source: BuilderSource): ReadFacts => (source === 'products' ? readProducts : () => held[source].value)

  // ── A query's figures ──────────────────────────────────────────────────────

  /** The dates a built widget covers: its own, or the dashboard's. */
  const filtersFor = (query: WidgetQuery, filters: DashboardFilterState): DashboardFilterState =>
    (query.range ? { ...filters, rangePreset: query.range } : filters)

  const run = (asked: WidgetQuery, dashboard: DashboardFilterState) => runSettled(settle(asked), dashboard)
  function runSettled(query: WidgetQuery, dashboard: DashboardFilterState): { query: WidgetQuery; result: QueryResult; filters: DashboardFilterState } {
    const filters = filtersFor(query, dashboard)
    const window = getDateWindow(filters)
    const read = readerOf(query.source)
    const oldest = daysAgo(window.previousStart, new Date())
    const reaches = ['orders', 'products', 'refunds'].includes(query.source)
      ? canCompare(filters, window, BUSINESS.historyDays)
      : filters.comparison !== 'none' && read(0, oldest + 1).some((fact) => fact.day >= oldest)
    return { query, filters, result: runQuery(query, read, { window, grain: filters.grain, comparable: reaches }) }
  }

  function dataFor(asked: WidgetQuery, dashboard: DashboardFilterState): DashboardWidgetData {
    const { query, filters, result } = run(asked, dashboard)
    const window = getDateWindow(filters)
    return widgetDataOf(query, result, window, comparedWith(filters, window).long)
  }

  /** What the builder shows round the card: what the figures say, and the figures themselves. */
  function readingFor(asked: WidgetQuery, dashboard: DashboardFilterState) {
    const { query, filters, result } = run(asked, dashboard)
    return {
      nothing: !result.matched,
      finding: findingOf(query, result, comparedWith(filters, getDateWindow(filters)).long),
      side: sideOf(query, result),
      sketch: sketchOf(query, result),
    }
  }

  /** The same figures as rows and columns. */
  function tableFor(asked: WidgetQuery, dashboard: DashboardFilterState): DashboardTableData {
    const { query, result } = run(asked, dashboard)
    return tableOf(query, result)
  }

  // ── What the sentence's lists show beside each choice ──────────────────────

  /** What every figure of the data comes to, and its shape over the period. */
  function figuresFor(asked: WidgetQuery, dashboard: DashboardFilterState): Record<string, { text: string; line: number[] }> {
    const { measures } = BUILDER_SOURCES[asked.source]
    const { result } = runSettled({ ...settle(asked), measures: measures.map((measure) => measure.id), by: TIME, breakdown: null, compare: false }, dashboard)
    return Object.fromEntries(measures.map((measure, place) => [measure.id, {
      text: figureText(result.total.values[place] ?? null, measure.unit),
      line: result.rows.map((row) => row.values[place] ?? 0),
    }]))
  }

  /** How much there is of some data in the period: 2,827 orders. */
  function amountOf(source: BuilderSource, asked: WidgetQuery, dashboard: DashboardFilterState): string {
    const { result } = run({ ...asked, source, measures: [BUILDER_SOURCES[source].amount], by: null, breakdown: null, filters: [], compare: false }, dashboard)
    return figureText(result.total.values[0] ?? null, 'count')
  }

  /** The row that comes first in each order, and how many there are. */
  function orderedFor(asked: WidgetQuery, dashboard: DashboardFilterState): { first: Record<BuilderSort, string>; count: number } {
    const top = (sort: BuilderSort) => run({ ...asked, sort, limit: 1, rest: false }, dashboard).result
    const [high, low, name] = [top('high'), top('low'), top('name')]
    const label = (result: QueryResult) => result.rows[0]?.label ?? ''
    return { first: { high: label(high), low: label(low), name: label(name) }, count: high.rows.length + high.others }
  }

  /** The values a field has in the account's records, with how many records of the period have each, the most common first. */
  function valuesOf({ source, range }: Pick<WidgetQuery, 'source' | 'range'>, field: string, dashboard: DashboardFilterState): Array<{ value: string; count: number }> {
    const window = getDateWindow(range ? { ...dashboard, rangePreset: range } : dashboard)
    const [end, start] = [window.currentEnd, window.currentStart].map((date) => daysAgo(date, new Date())) as [number, number]
    // Contacts are everyone so far, as in the list of data.
    const soFar = measureOf(source, BUILDER_SOURCES[source].amount)?.toDate
    const counts = new Map<string, number>()
    const facts = source === 'products' ? lines.value.map((line) => line.fact) : held[source].value
    for (const fact of facts) {
      const value = fact[field]
      const name = value === null || value === undefined || value === '' ? NOT_SET : String(value)
      counts.set(name, (counts.get(name) ?? 0) + (fact.day >= end && (soFar || fact.day <= start) ? 1 : 0))
    }
    const order = fieldOf(source, field)?.order
    return [...counts].map(([value, count]) => ({ value, count }))
      .sort((a, b) => (order ? order.indexOf(a.value) - order.indexOf(b.value) : b.count - a.count || a.value.localeCompare(b.value)))
  }

  return { dataFor, tableFor, readingFor, figuresFor, amountOf, orderedFor, valuesOf, filtersFor }
})
