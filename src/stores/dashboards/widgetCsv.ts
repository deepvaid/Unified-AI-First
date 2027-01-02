// A widget's figures as rows and columns, for its CSV file: what the card shows, in the words the card uses.
//
// Pure: type-only imports, so node:test can load it (tests/dashboards/).

import type { DashboardWidgetData } from './types'

export interface WidgetRows {
  columns: string[]
  rows: Array<Array<string | number>>
}

/** Null when there is nothing to put in a file. */
export function rowsOfWidget(title: string, data: DashboardWidgetData): WidgetRows | null {
  const some = (columns: string[], rows: WidgetRows['rows']) => (rows.length ? { columns, rows } : null)
  switch (data.kind) {
    case 'kpi':
      return some(['Figure', 'Value', 'Change'], [[title, data.formattedValue, data.delta === null ? '' : data.deltaLabel]])
    case 'gauge':
      return some(['Figure', 'Value', 'Of'], [[title, data.centerValue, data.centerCaption]])
    case 'series':
      return some(['', ...data.series.map((series) => series.name)], data.labels.map((label, at) => [label, ...data.series.map((series) => series.data[at] ?? '')]))
    case 'metric_explorer':
      return some(['Date', ...data.metrics.map((metric) => metric.label)], data.pointLabels.map((label, at) => [label, ...data.metrics.map((metric) => metric.cur[at] ?? '')]))
    case 'table':
      return some(data.columns.map((column) => column.label), data.rows.map((row) => data.columns.map((column) => row[column.key] ?? '')))
    case 'donut':
      return some(['Part', 'Value'], data.segments.map((segment) => [segment.label, segment.value]))
    case 'stacked_bar': {
      const { legend } = data
      return some(['', ...legend.map((entry) => entry.label)], data.buckets.map((bucket) => [bucket.label, ...legend.map((entry) => bucket.segments.find((segment) => segment.key === entry.key)?.value ?? 0)]))
    }
    case 'heatmap':
      return some(['', ...data.columns], data.rows.map((row, at) => [row, ...(data.cells[at] ?? [])]))
    case 'funnel':
      return some(['Step', 'Value', 'Share'], data.stages.map((stage) => [stage.label, stage.formattedValue, stage.share]))
    case 'bar_list':
    case 'breakdown':
      return some(['Name', 'Value', 'Note'], data.rows.map((row) => [row.label, row.value, row.meta ?? '']))
    case 'activity':
      return some(['What', 'Detail', 'When'], data.items.map((item) => [item.title, item.meta, item.eyebrow]))
    case 'attention':
      return some(['Alert', 'Detail'], data.items.map((item) => [item.title, item.context]))
    case 'insights':
      return some(['Insight', 'Figure'], data.items.map((item) => [item.observation, item.stat]))
    case 'tabs':
      return some(['Order', 'Customer', 'Status', 'Total'], data.orders.map((row) => [row.order, row.customer, row.status, row.total]))
    default:
      return null
  }
}
