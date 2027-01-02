// The ready-made widgets, and so Da Vinci's drafts, that the builder can say in its own terms: the same
// figure, now with data, split and filters to change. Only the ones whose figures come out the same are
// here (tests/dashboards/builtWidgets.test.ts compares them).

import type { DashboardMetricId, DashboardWidgetDraft } from '../stores/dashboards/types'
import { CHARTS, newQuery, settle, type ChartKind, type WidgetQuery } from './query.ts'

const SAME_FIGURE: Partial<Record<DashboardMetricId, Partial<WidgetQuery> & Pick<WidgetQuery, 'source'>>> = {
  commerce_revenue: { source: 'orders', measures: ['gross'], by: null },
  analytics_total_revenue: { source: 'orders', measures: ['gross'], by: null },
  commerce_orders: { source: 'orders', measures: ['orders'], by: null },
  analytics_total_orders: { source: 'orders', measures: ['orders'], by: null },
  commerce_aov: { source: 'orders', measures: ['aov'], by: null },
  commerce_profit_net_revenue: { source: 'orders', measures: ['net'], by: null },
  commerce_profit_orders: { source: 'orders', measures: ['kept'], by: null },
  commerce_revenue_over_time: { source: 'orders', measures: ['gross'], chart: 'area' },
  commerce_revenue_by_channel: { source: 'orders', measures: ['gross'], by: 'channelType', chart: 'bar' },
  commerce_revenue_attribution: { source: 'orders', measures: ['gross'], by: 'source', chart: 'donut' },
  commerce_orders_by_channel: { source: 'orders', measures: ['orders'], by: 'channelType', chart: 'donut' },
  commerce_new_vs_returning: { source: 'orders', measures: ['orders'], by: 'returning', chart: 'donut' },
  commerce_customers_over_time: { source: 'orders', measures: ['orders'], breakdown: 'returning', chart: 'area' },
  contacts_total: { source: 'contacts', measures: ['total'], by: null },
  contacts_growth: { source: 'contacts', measures: ['total'], chart: 'area' },
  contacts_by_domain: { source: 'contacts', measures: ['total'], by: 'domain', chart: 'donut' },
  marketing_open_rate: { source: 'campaigns', measures: ['openRate'], by: null },
  marketing_click_rate: { source: 'campaigns', measures: ['clickRate'], by: null },
  marketing_sends: { source: 'campaigns', measures: ['sent'], by: null },
  service_new_tickets: { source: 'tickets', measures: ['tickets'], by: null },
  service_ticket_volume: { source: 'tickets', measures: ['tickets'] },
}

/** The ready-made widget as a query, drawn the way it is now where the builder has that chart. Null: it stays ready-made. */
export function queryFromDraft(draft: Pick<DashboardWidgetDraft, 'metricId' | 'type' | 'chartVariant'>): WidgetQuery | null {
  const same = SAME_FIGURE[draft.metricId]
  if (!same) return null
  const query = settle({ ...newQuery(same.source), ...same })
  const drawn = (Object.keys(CHARTS) as ChartKind[]).find((kind) => CHARTS[kind].type === draft.type && CHARTS[kind].variant === draft.chartVariant)
  return settle({ ...query, chart: drawn ?? query.chart })
}

export const MAPPED_METRICS = Object.keys(SAME_FIGURE) as DashboardMetricId[]
