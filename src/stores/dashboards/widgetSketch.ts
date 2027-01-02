// What a ready-made widget would show, small enough for its card in Add widget: nineteen kinds of widget drawn
// in seven ways. The figures and the names are the widget's own.
//
// Pure: type-only imports, so node:test can load it (tests/dashboards/).

import type { DashboardWidgetData, DashboardWidgetType } from './types'

export interface SketchRow {
  label: string
  value?: string
  /** Of the largest, 0 to 1: drawn as a bar under the row. */
  size?: number
}

export type WidgetSketch =
  | { shape: 'figure'; value: string; change?: string; line?: number[] }
  | { shape: 'line'; lines: number[][]; /** The second line is the period before. */ before: boolean }
  /** One stack of parts for each column. */
  | { shape: 'columns'; stacks: number[][] }
  | { shape: 'ring'; parts: number[]; value?: string; rows: SketchRow[] }
  /** One bar of parts. */
  | { shape: 'share'; parts: number[]; rows: SketchRow[] }
  | { shape: 'rows'; rows: SketchRow[] }
  | { shape: 'grid'; cells: number[][] }

/** A few points, each the average of its days: thirty in the width of a word are only noise. */
export function fewer(line: readonly number[], points = 12): number[] {
  if (line.length <= points) return [...line]
  return Array.from({ length: points }, (_, at) => {
    const part = line.slice(Math.floor((at * line.length) / points), Math.floor(((at + 1) * line.length) / points))
    return part.reduce((sum, size) => sum + size, 0) / part.length
  })
}

const ROWS = 3
const firstRows = <T>(items: readonly T[], rowOf: (item: T) => SketchRow): WidgetSketch => ({ shape: 'rows', rows: items.slice(0, ROWS).map(rowOf) })
/** The amount alone: "$293,324 · 59.4%" is too long beside a name. */
const amount = (text: string) => text.split(' · ')[0]!

/** "+9.7%" and "-2.1 pts" as "↑ 9.7%" and "↓ 2.1 pts". */
const arrowed = (change: string, up: boolean) => `${up ? '↑' : '↓'} ${change.replace(/^[+−-]/, '')}`

/** Null when there is nothing to draw yet: a new account has no orders. */
export function sketchOfWidget(type: DashboardWidgetType, data: DashboardWidgetData): WidgetSketch | null {
  switch (data.kind) {
    case 'kpi':
      return {
        shape: 'figure',
        value: data.formattedValue,
        ...(data.delta ? { change: arrowed(data.deltaLabel, data.delta > 0) } : {}),
        ...(data.sparkline && data.sparkline.length > 1 ? { line: fewer(data.sparkline) } : {}),
      }
    case 'metric_explorer': {
      const first = data.metrics[0]
      return first ? { shape: 'figure', value: first.formattedValue, change: arrowed(first.delta, first.deltaPositive), line: fewer(first.cur) } : null
    }
    case 'series': {
      const all = data.series.map((series) => series.data)
      if (!all.some((values) => values.length)) return null
      if (type === 'timeseries') return { shape: 'line', lines: all.slice(0, 3), before: !!data.series[1]?.isComparison }
      return { shape: 'columns', stacks: data.labels.slice(0, 8).map((_, at) => all.slice(0, 3).map((values) => values[at] ?? 0)) }
    }
    case 'funnel':
      return { shape: 'columns', stacks: data.stages.map((stage) => [stage.pct]) }
    case 'stacked_bar':
      if (data.variant === 'bar') return { shape: 'share', parts: (data.buckets[0]?.segments ?? []).map((segment) => segment.value), rows: (data.buckets[0]?.segments ?? []).slice(0, 2).map((segment) => ({ label: segment.key, value: segment.formattedValue })) }
      return { shape: 'columns', stacks: data.buckets.map((bucket) => bucket.segments.map((segment) => segment.value)) }
    case 'donut':
      return data.segments.length ? { shape: 'ring', parts: data.segments.map((segment) => segment.value), rows: data.segments.slice(0, ROWS).map((segment) => ({ label: segment.label, value: amount(segment.formattedValue) })) } : null
    case 'gauge':
      return { shape: 'ring', parts: [data.pct, Math.max(0, 100 - data.pct)], value: data.centerValue, rows: [{ label: data.centerCaption }] }
    case 'heatmap':
      return { shape: 'grid', cells: data.cells }
    case 'bar_list': {
      const most = Math.max(...data.rows.map((row) => row.pct), 0) || 1
      return firstRows(data.rows, (row) => ({ label: row.label, value: amount(row.value), size: row.pct / most }))
    }
    case 'breakdown':
      return firstRows(data.rows, (row) => ({ label: row.label, value: row.value }))
    case 'table': {
      const [name, ...rest] = data.columns
      const last = rest[rest.length - 1]
      return name ? firstRows(data.rows, (row) => ({ label: String(row[name.key]), value: last && String(row[last.key]) })) : null
    }
    case 'tabs':
      return firstRows(data.orders, (row) => ({ label: `${row.order} ${row.customer}`, value: row.total }))
    case 'activity':
      return firstRows(data.items, (item) => ({ label: item.title, value: item.meta }))
    case 'attention':
      return firstRows(data.items, (item) => ({ label: item.title }))
    case 'insights':
      return firstRows(data.items, (item) => ({ label: item.observation }))
    case 'palette':
      return { shape: 'grid', cells: data.groups.slice(0, ROWS).map((group) => group.shades.map((_, at) => at + 1)) }
    default:
      return null
  }
}

/** Whether there is anything in it: an account with no data yet has rows and lines of nothing. */
export const hasSketch = (sketch: WidgetSketch | null): sketch is WidgetSketch =>
  !!sketch && !((sketch.shape === 'rows' && !sketch.rows.length) || ((sketch.shape === 'grid') && !sketch.cells.length))
