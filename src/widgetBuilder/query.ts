// A widget someone builds: which records it reads, what it measures, how that is split and filtered, and
// how it is drawn. The catalogue below is plain data, so the builder's lists, the checks on what the
// browser kept and the calculation (run.ts) all read the same one.
//
// Pure: type-only imports, so node:test can load it (tests/dashboards/).

import type { DashboardChartVariant, DashboardDataSource, DashboardDatePreset, DashboardMetricUnit, DashboardWidgetType } from '../stores/dashboards/types'

// ── What can be built from ───────────────────────────────────────────────────

export type BuilderSource = 'orders' | 'products' | 'refunds' | 'contacts' | 'campaigns' | 'tickets'

/** One record as the builder reads it: `day` is how many days ago it was, and the rest are the fields below. */
export type Fact = { day: number } & Record<string, string | number | null>

export interface BuilderField {
  /** The key it has on a Fact. */
  id: string
  label: string
  /** The heading it is under in a long list. */
  group?: string
  /** A number is filtered by more or less than; it does not split a widget. */
  number?: DashboardMetricUnit
  /** Its names are long: a ranked list has room for them, where a chart's axis cuts them. */
  long?: boolean
  /** Its values in their own order (the days of a week), where the largest first would be wrong. */
  order?: readonly string[]
}

/** `'rows'` counts the records; anything else adds up that key. */
type Amount = 'rows' | (string & {})

export interface BuilderMeasure {
  id: string
  label: string
  unit: DashboardMetricUnit
  /** What it counts, for the list of figures. */
  help: string
  /** The heading it is under in a long list. */
  group?: string
  sum?: Amount
  /** Divided by this: a rate or an average. */
  over?: Amount
  /** Divided by how many different values this key has: orders per customer. */
  overEach?: string
  /** How many different values a key has: customers. */
  each?: string
  /** Only the records that have this key (not null, not 0). */
  where?: string
  /** Everyone so far, not only those of the period: how many contacts there are. */
  toDate?: boolean
  lowerIsBetter?: boolean
}

export interface BuilderSourceDef {
  label: string
  description: string
  icon: string
  /** The cloud it comes from: which accounts have it, and the card's source chip. */
  dataSource: DashboardDataSource
  /** The page "View report" opens. */
  report: string
  /** The measure that says how much of it there is, for the list of data. */
  amount: string
  measures: readonly BuilderMeasure[]
  fields: readonly BuilderField[]
}

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const

const SOLD_FIELDS: readonly BuilderField[] = [
  { id: 'channelType', label: 'Type of channel', group: 'Where it sold' },
  { id: 'channel', label: 'Sales channel', group: 'Where it sold' },
  { id: 'store', label: 'Store', group: 'Where it sold' },
  { id: 'source', label: 'Order source', group: 'Where it sold' },
  { id: 'returning', label: 'New or returning customer', group: 'Who bought' },
  { id: 'country', label: 'Country', group: 'Who bought' },
  { id: 'state', label: 'State', group: 'Who bought' },
]

export const BUILDER_SOURCES: Record<BuilderSource, BuilderSourceDef> = {
  orders: {
    label: 'Orders',
    description: 'Every order, online and in store.',
    icon: 'shopping-cart',
    dataSource: 'commerce',
    report: 'SalesOrders',
    amount: 'orders',
    measures: [
      { id: 'net', label: 'Net revenue', group: 'Money', unit: 'currency', help: 'After refunds and sales tax, as on the Profit report', sum: 'net' },
      { id: 'gross', label: 'Gross order value', group: 'Money', unit: 'currency', help: 'Every order placed, before refunds and cancellations', sum: 'gross' },
      { id: 'orders', label: 'Orders', group: 'Orders', unit: 'count', help: 'Every order placed', sum: 'rows' },
      { id: 'kept', label: 'Orders kept', group: 'Orders', unit: 'count', help: 'Paid for, and not canceled or refunded', sum: 'kept' },
      { id: 'aov', label: 'Average order value', group: 'Money', unit: 'currency', help: 'Gross order value for each order', sum: 'gross', over: 'rows' },
      { id: 'items', label: 'Items ordered', group: 'Orders', unit: 'count', help: 'Every item in every order', sum: 'items' },
      { id: 'itemsPerOrder', label: 'Items per order', group: 'Orders', unit: 'count', help: 'Items ordered for each order', sum: 'items', over: 'rows' },
      { id: 'customers', label: 'Customers', group: 'Customers', unit: 'count', help: 'Different people who ordered', each: 'customer' },
      { id: 'ordersPerCustomer', label: 'Orders per customer', group: 'Customers', unit: 'count', help: 'How often each of them ordered', sum: 'rows', overEach: 'customer', where: 'customer' },
      { id: 'refundRate', label: 'Refund rate', group: 'Orders', unit: 'percent', help: 'Orders refunded in full or in part', sum: 'refunded', over: 'rows', lowerIsBetter: true },
    ],
    fields: [
      ...SOLD_FIELDS,
      { id: 'city', label: 'City', group: 'Who bought' },
      { id: 'weekday', label: 'Day of the week', group: 'The order', order: WEEKDAYS },
      { id: 'status', label: 'Order status', group: 'The order' },
      { id: 'payment', label: 'Payment status', group: 'The order' },
      { id: 'method', label: 'Payment method', group: 'The order' },
      { id: 'fulfillment', label: 'Fulfillment status', group: 'The order' },
      { id: 'gross', label: 'Order value', group: 'The order', number: 'currency' },
      { id: 'items', label: 'Items in the order', group: 'The order', number: 'count' },
    ],
  },
  products: {
    label: 'Products sold',
    description: 'What was sold, line by line, with its cost.',
    icon: 'package',
    dataSource: 'commerce',
    report: 'Products',
    amount: 'units',
    measures: [
      { id: 'revenue', label: 'Product revenue', unit: 'currency', help: 'After refunds and sales tax, without delivery', sum: 'revenue' },
      { id: 'units', label: 'Units sold', unit: 'count', help: 'How many were sold', sum: 'units' },
      { id: 'profit', label: 'Gross profit', unit: 'currency', help: 'Product revenue less cost of goods', sum: 'profit' },
      { id: 'margin', label: 'Gross margin', unit: 'percent', help: 'Gross profit as a share of product revenue', sum: 'profit', over: 'revenue' },
      { id: 'cost', label: 'Cost of goods', unit: 'currency', help: 'Estimated where a product has no cost price', sum: 'cost', lowerIsBetter: true },
      { id: 'orders', label: 'Orders with the product', unit: 'count', help: 'Orders it was in at least once', each: 'order' },
    ],
    fields: [
      { id: 'product', label: 'Product', group: 'The product', long: true },
      { id: 'category', label: 'Category', group: 'The product' },
      { id: 'brand', label: 'Brand', group: 'The product' },
      { id: 'sku', label: 'SKU', group: 'The product' },
      ...SOLD_FIELDS,
    ],
  },
  refunds: {
    label: 'Refunds',
    description: 'Money given back, on the day it was given back.',
    icon: 'undo-2',
    dataSource: 'commerce',
    report: 'RefundsReport',
    amount: 'refunds',
    measures: [
      { id: 'amount', label: 'Amount refunded', unit: 'currency', help: 'Money given back', sum: 'amount', lowerIsBetter: true },
      { id: 'refunds', label: 'Refunds', unit: 'count', help: 'Every refund given', sum: 'rows', lowerIsBetter: true },
      { id: 'average', label: 'Average refund', unit: 'currency', help: 'Amount refunded for each refund', sum: 'amount', over: 'rows', lowerIsBetter: true },
      { id: 'units', label: 'Items brought back', unit: 'count', help: 'Units returned with a refund', sum: 'units', lowerIsBetter: true },
    ],
    fields: [
      { id: 'reason', label: 'Reason' },
      { id: 'by', label: 'Given by' },
      { id: 'place', label: 'Store or channel' },
      { id: 'restocked', label: 'Back in stock' },
      { id: 'amount', label: 'Amount', number: 'currency' },
    ],
  },
  contacts: {
    label: 'Contacts',
    description: 'Everyone in the audience, and who joined.',
    icon: 'users',
    dataSource: 'contacts',
    report: 'AllContacts',
    amount: 'total',
    measures: [
      { id: 'total', label: 'Contacts', unit: 'count', help: 'Everyone so far, at the end of the period', sum: 'rows', toDate: true },
      { id: 'joined', label: 'New contacts', unit: 'count', help: 'Who joined in the period', sum: 'rows' },
      { id: 'subscribedShare', label: 'Subscribed share', unit: 'percent', help: 'Of everyone so far, who can be emailed', sum: 'subscribed', over: 'rows', toDate: true },
      { id: 'lifetimeValue', label: 'Customer lifetime value', unit: 'currency', help: 'Spent to date, for each contact who has bought', sum: 'spent', over: 'rows', where: 'orders', toDate: true },
      { id: 'lifetimeOrders', label: 'Lifetime orders per customer', unit: 'count', help: 'Orders to date, for each contact who has bought', sum: 'orders', over: 'rows', where: 'orders', toDate: true },
    ],
    fields: [
      { id: 'status', label: 'Status' },
      { id: 'domain', label: 'Email domain' },
      { id: 'state', label: 'State' },
      { id: 'city', label: 'City' },
      { id: 'bought', label: 'Has bought' },
      { id: 'score', label: 'Score', number: 'count' },
      { id: 'orders', label: 'Orders to date', number: 'count' },
      { id: 'spent', label: 'Spent to date', number: 'currency' },
    ],
  },
  campaigns: {
    label: 'Email campaigns',
    description: 'Campaigns by the day they went out.',
    icon: 'mail',
    dataSource: 'marketing',
    report: 'CampaignReports',
    amount: 'campaigns',
    measures: [
      { id: 'sent', label: 'Emails sent', group: 'Sent', unit: 'count', help: 'One for each person on the lists', sum: 'sent' },
      { id: 'delivered', label: 'Emails delivered', group: 'Sent', unit: 'count', help: 'Sent, and not bounced', sum: 'delivered' },
      { id: 'opens', label: 'Opens', group: 'What came of them', unit: 'count', help: 'Emails that were opened', sum: 'opens' },
      { id: 'clicks', label: 'Clicks', group: 'What came of them', unit: 'count', help: 'Clicks on a link in the emails', sum: 'clicks' },
      { id: 'openRate', label: 'Open rate', group: 'What came of them', unit: 'percent', help: 'Average of the campaigns', sum: 'openShare', over: 'rows', where: 'sentAll' },
      { id: 'clickRate', label: 'Click rate', group: 'What came of them', unit: 'percent', help: 'Average of the campaigns', sum: 'clickShare', over: 'rows', where: 'sentAll' },
      { id: 'unsubscribes', label: 'Unsubscribes', group: 'What came of them', unit: 'count', help: 'Contacts who asked for no more emails', sum: 'unsubscribes', lowerIsBetter: true },
      { id: 'revenue', label: 'Campaign revenue', group: 'What came of them', unit: 'currency', help: 'Orders that came from the emails', sum: 'revenue' },
      { id: 'campaigns', label: 'Campaigns sent', group: 'Sent', unit: 'count', help: 'How many went out', sum: 'rows' },
    ],
    fields: [
      { id: 'campaign', label: 'Campaign', long: true },
      { id: 'folder', label: 'Folder' },
      { id: 'list', label: 'List' },
      { id: 'weekday', label: 'Day of the week', order: WEEKDAYS },
      { id: 'sent', label: 'Emails sent', number: 'count' },
    ],
  },
  tickets: {
    label: 'Tickets',
    description: 'Support tickets by the day they came in.',
    icon: 'headset',
    dataSource: 'service',
    report: 'Tickets',
    amount: 'tickets',
    measures: [
      { id: 'tickets', label: 'Tickets', unit: 'count', help: 'Created in the period', sum: 'rows' },
      { id: 'closedShare', label: 'Closed share', unit: 'percent', help: 'Of the tickets created in the period', sum: 'closed', over: 'rows' },
    ],
    fields: [
      { id: 'status', label: 'Status' },
      { id: 'priority', label: 'Priority', order: ['High', 'Medium', 'Low'] },
      { id: 'channel', label: 'Channel' },
      { id: 'type', label: 'Type' },
      { id: 'assignee', label: 'Assigned to' },
      { id: 'inbox', label: 'Inbox' },
      { id: 'weekday', label: 'Day of the week', order: WEEKDAYS },
    ],
  },
}

export const SOURCE_IDS = Object.keys(BUILDER_SOURCES) as BuilderSource[]

// ── What someone chose ───────────────────────────────────────────────────────

export type FilterOp = 'is' | 'not' | 'over' | 'under'

export interface BuilderFilter {
  field: string
  op: FilterOp
  /** The values it is, or is not. */
  values: string[]
  /** What a number is over or under; null until it is typed. */
  amount: number | null
}

export type ChartKind = 'kpi' | 'line' | 'area' | 'column' | 'bar' | 'stacked' | 'donut' | 'list' | 'table'
export type BuilderSort = 'high' | 'low' | 'name'

/** Split by the days of the period, not by a field. */
export const TIME = 'time'

export interface WidgetQuery {
  source: BuilderSource
  /** One figure, or a few side by side. */
  measures: string[]
  /** A field, TIME, or null for one figure. */
  by: string | null
  /** A second field, drawn as a line or a color each. */
  breakdown: string | null
  filters: BuilderFilter[]
  chart: ChartKind
  sort: BuilderSort
  limit: number
  /** What is past the limit, added up as one row. */
  rest: boolean
  compare: boolean
  /** Its own dates, or null for the dashboard's. */
  range: DashboardDatePreset | null
  /** A place in the chart palette, or null for the usual colors. */
  color: number | null
}

export const MAX_MEASURES = 4
export const MAX_FILTERS = 8
export const LIMITS = [5, 10, 15, 20] as const
export const COLOR_COUNT = 6

export const CHARTS: Record<ChartKind, { label: string; icon: string; type: DashboardWidgetType; variant?: DashboardChartVariant }> = {
  kpi: { label: 'Figure', icon: 'hash', type: 'kpi' },
  line: { label: 'Line', icon: 'chart-line', type: 'timeseries', variant: 'line' },
  area: { label: 'Area', icon: 'chart-area', type: 'timeseries', variant: 'area' },
  column: { label: 'Columns', icon: 'chart-column', type: 'bar', variant: 'vertical' },
  bar: { label: 'Bars', icon: 'chart-bar-big', type: 'bar', variant: 'horizontal' },
  stacked: { label: 'Stacked', icon: 'chart-column-stacked', type: 'bar', variant: 'stacked-column' },
  donut: { label: 'Donut', icon: 'chart-pie', type: 'donut' },
  list: { label: 'Ranked list', icon: 'list', type: 'bar_list' },
  table: { label: 'Table', icon: 'table', type: 'table' },
}

export const measureOf = (source: BuilderSource, id: string): BuilderMeasure | undefined => BUILDER_SOURCES[source].measures.find((measure) => measure.id === id)
export const fieldOf = (source: BuilderSource, id: string | null): BuilderField | undefined => BUILDER_SOURCES[source].fields.find((field) => field.id === id)
/** The fields a widget can be split by. */
export const splitsOf = (source: BuilderSource): BuilderField[] => BUILDER_SOURCES[source].fields.filter((field) => !field.number)
export const measuresOf = (query: WidgetQuery): BuilderMeasure[] => query.measures.flatMap((id) => measureOf(query.source, id) ?? [])

/** Whether the parts of a figure add up to the whole: an average's do not, and one customer can be in two parts. */
export const addsUp = (measure: BuilderMeasure): boolean => !measure.over && !measure.overEach && !measure.each

/** The charts that suit what was chosen, the best one first. */
export function chartsFor(query: Pick<WidgetQuery, 'source' | 'measures' | 'by' | 'breakdown'>): ChartKind[] {
  if (!query.by) return ['kpi']
  const measures = query.measures.flatMap((id) => measureOf(query.source, id) ?? [])
  if (measures.length > 1) {
    const oneScale = measures.every((measure) => measure.unit === measures[0]!.unit)
    if (!oneScale) return ['table']
    return query.by === TIME ? ['line', 'column', 'table'] : ['column', 'bar', 'table']
  }
  const parts = !!measures[0] && addsUp(measures[0])
  if (query.by === TIME) {
    if (query.breakdown) return parts ? ['stacked', 'area', 'line', 'table'] : ['line', 'table']
    return ['line', 'area', 'column', 'table']
  }
  if (query.breakdown) return parts ? ['stacked', 'column', 'table'] : ['column', 'table']
  const charts: ChartKind[] = parts ? ['bar', 'column', 'donut', 'list', 'table'] : ['bar', 'column', 'list', 'table']
  return fieldOf(query.source, query.by)?.long ? ['list', ...charts.filter((kind) => kind !== 'list')] : charts
}

/** Whether the widget can show a change from the period before. A chart with a color for each part has no room for it. */
export const canShowChange = (query: WidgetQuery): boolean =>
  query.measures.length === 1 && !query.breakdown && (query.by === TIME ? query.chart !== 'column' : query.chart !== 'bar' && query.chart !== 'column')

/** Whether its rows are ranked: a field without an order of its own. */
const hasRanks = (query: WidgetQuery): boolean => !!query.by && query.by !== TIME && !fieldOf(query.source, query.by)?.order
/** Whether how many rows to show, and in which order, can be chosen. A donut shows the largest and all others, or it would not be the whole. */
export const canRank = (query: WidgetQuery): boolean => hasRanks(query) && query.chart !== 'donut'
/** How many parts a breakdown or a donut has before the rest become one: with that one, a color each (COLOR_COUNT). */
export const MAX_PARTS = 5
/** The rows that are shown, and in which order. */
export const rankingOf = (query: WidgetQuery): { sort: BuilderSort; limit: number; rest: boolean } => {
  if (!hasRanks(query)) return { sort: 'high', limit: Infinity, rest: false }
  return query.chart === 'donut' ? { sort: 'high', limit: MAX_PARTS, rest: true } : { sort: query.sort, limit: query.limit, rest: query.rest && query.sort === 'high' }
}

/** How its chart is drawn on the dashboard. Areas of a whole are stacked; an average's would not add up. */
export function drawnAs(query: WidgetQuery): { type: DashboardWidgetType; chartVariant?: DashboardChartVariant } {
  const { type, variant } = CHARTS[query.chart]
  return { type, chartVariant: query.chart === 'area' && query.breakdown ? 'stacked-area' : variant }
}

/** Whether one color can be chosen: with a color for each part, the palette decides. */
export const canPickColor = (query: WidgetQuery): boolean =>
  query.measures.length === 1 && !query.breakdown && ['line', 'area', 'column', 'bar'].includes(query.chart)

export function newQuery(source: BuilderSource): WidgetQuery {
  return {
    source,
    measures: [BUILDER_SOURCES[source].measures[0]!.id],
    by: TIME,
    breakdown: null,
    filters: [],
    chart: 'line',
    sort: 'high',
    limit: 10,
    rest: true,
    compare: true,
    range: null,
    color: null,
  }
}

/** The query with everything that no longer goes together put right: a chart that does not suit, a second split on a single figure. */
export function settle(query: WidgetQuery): WidgetQuery {
  const { source } = query
  const splits = splitsOf(source)
  const isSplit = (id: string | null) => splits.some((field) => field.id === id)
  const by = query.by === TIME || isSplit(query.by) ? query.by : null
  const known = query.measures.filter((id, place) => measureOf(source, id) && query.measures.indexOf(id) === place)
  const measures = (known.length ? known : [BUILDER_SOURCES[source].measures[0]!.id]).slice(0, by ? MAX_MEASURES : 1)
  const breakdown = by && measures.length === 1 && isSplit(query.breakdown) && query.breakdown !== by ? query.breakdown : null
  const charts = chartsFor({ source, measures, by, breakdown })
  return {
    ...query,
    measures,
    by,
    breakdown,
    filters: query.filters.filter((filter) => fieldOf(source, filter.field)).slice(0, MAX_FILTERS),
    chart: charts.includes(query.chart) ? query.chart : charts[0]!,
  }
}

/**
 * The same widget from other data. Its figure starts again, since an id can mean another thing there
 * ("revenue"), and so does a filter, unless both sources share the field: an order's status is no ticket's.
 */
export function withSource(query: WidgetQuery, source: BuilderSource): WidgetQuery {
  const kept = query.filters.filter((filter) => {
    const field = fieldOf(query.source, filter.field)
    return !!field && BUILDER_SOURCES[source].fields.includes(field)
  })
  return source === query.source ? query : settle({ ...query, source, measures: [], filters: kept })
}

/** A filter that says something: one still being filled in leaves the figures as they are. */
export const isFilled = (filter: BuilderFilter): boolean => (filter.op === 'over' || filter.op === 'under' ? filter.amount !== null : filter.values.length > 0)

/** What is kept with the widget. */
export const finished = (query: WidgetQuery): WidgetQuery => settle({ ...query, filters: query.filters.filter(isFilled) })

// ── In words ─────────────────────────────────────────────────────────────────

/** A label as it reads inside a sentence; one in capitals (SKU) stays. */
export const inSentence = (label: string): string => (label === label.toUpperCase() ? label : label.charAt(0).toLowerCase() + label.slice(1))
const joined = (words: readonly string[], and = 'and'): string => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} ${and} ${words[words.length - 1]}`)

/** "Net revenue by brand", "Orders over time by sales channel". */
export function titleOf(query: WidgetQuery): string {
  const figures = joined(measuresOf(query).map((measure, place) => (place ? inSentence(measure.label) : measure.label)))
  const split = (id: string | null) => inSentence(fieldOf(query.source, id)?.label ?? '')
  if (!query.by) return figures
  if (query.by === TIME) return `${figures} over time${query.breakdown ? ` by ${split(query.breakdown)}` : ''}`
  return `${figures} by ${split(query.by)}${query.breakdown ? ` and ${split(query.breakdown)}` : ''}`
}

/** "Boltline or Gripwell · Order value over $100". A field is named only where its values do not say it ("Has bought: Yes"). Empty with no filter. */
export function filterText(query: WidgetQuery): string {
  return query.filters.filter(isFilled).map((filter) => {
    const field = fieldOf(query.source, filter.field)
    const label = field?.label ?? filter.field
    if (filter.op === 'over' || filter.op === 'under') {
      const amount = filter.amount!.toLocaleString('en-US')
      return `${label} ${filter.op} ${field?.number === 'currency' ? `$${amount}` : amount}`
    }
    const shown = filter.values.length > 3 ? [...filter.values.slice(0, 2), `${filter.values.length - 2} more`] : filter.values
    const bare = filter.values.some((value) => ['Yes', 'No', 'Not set'].includes(value))
    return `${bare ? `${label}: ` : ''}${filter.op === 'not' ? 'not ' : ''}${joined(shown, filter.values.length > 3 ? 'and' : 'or')}`
  }).join(' · ')
}

/** A filter as a part of the builder's sentence: "state is Ohio or Texas", "order value is over $200". Dots where it is not filled in. */
export function filterPhrase(source: BuilderSource, filter: BuilderFilter): string {
  const field = fieldOf(source, filter.field)
  const label = inSentence(field?.label ?? filter.field)
  if (filter.op === 'over' || filter.op === 'under') {
    const amount = filter.amount === null ? '…' : `${field?.number === 'currency' ? '$' : ''}${filter.amount.toLocaleString('en-US')}`
    return `${label} is ${filter.op} ${amount}`
  }
  const { values } = filter
  const shown = values.length > 2 ? `${values[0]} or ${values.length - 1} more` : joined(values, 'or')
  return `${label} is ${filter.op === 'not' ? 'not ' : ''}${shown || '…'}`
}

/** What a field holds, in a few words beside its name: "Online Store +7", "New, Returning", "Monday to Sunday". */
export function peekOf(values: readonly string[], ordered = false): string {
  const both = values.join(', ')
  if (values.length < 2 || (values.length === 2 && both.length <= 16)) return both
  return ordered ? `${values[0]} to ${values[values.length - 1]}` : `${values[0]} +${values.length - 1}`
}

/** A period as the sentence says it: "for the" "last 30 days", "for" "today". Dates and names keep their capitals. */
export function periodPhrase(label: string): { before: string; text: string } {
  const spoken = /^(Last|This|Today|Yesterday)\b/.test(label)
  return { before: label.startsWith('Last ') ? 'for the' : 'for', text: spoken ? inSentence(label) : label }
}

// ── What the browser kept ────────────────────────────────────────────────────

const RANGES: readonly DashboardDatePreset[] = ['today', 'yesterday', 'last_7_days', 'last_30_days', 'last_90_days', 'month_to_date', 'quarter_to_date', 'year_to_date', 'black_friday_cyber_monday']
/** The dates a widget can keep for itself. */
export const OWN_RANGES = RANGES

const isText = (value: unknown): value is string => typeof value === 'string'
const isFilter = (value: unknown, source: BuilderSource): value is BuilderFilter => {
  if (typeof value !== 'object' || value === null) return false
  const filter = value as Record<string, unknown>
  const field = isText(filter.field) ? fieldOf(source, filter.field) : undefined
  if (!field || !Array.isArray(filter.values) || !filter.values.every(isText)) return false
  if (filter.amount !== null && !(typeof filter.amount === 'number' && Number.isFinite(filter.amount))) return false
  return field.number ? filter.op === 'over' || filter.op === 'under' : filter.op === 'is' || filter.op === 'not'
}

/** Whether a saved query is one this build can run. */
export function isWidgetQuery(value: unknown): value is WidgetQuery {
  if (typeof value !== 'object' || value === null) return false
  const query = value as Record<string, unknown>
  if (!isText(query.source) || !SOURCE_IDS.includes(query.source as BuilderSource)) return false
  const source = query.source as BuilderSource
  const isSplit = (id: unknown) => id === null || (isText(id) && splitsOf(source).some((field) => field.id === id))
  return Array.isArray(query.measures) && query.measures.length > 0 && query.measures.every((id) => isText(id) && !!measureOf(source, id))
    && (query.by === TIME || isSplit(query.by)) && isSplit(query.breakdown)
    && Array.isArray(query.filters) && query.filters.every((filter) => isFilter(filter, source))
    && isText(query.chart) && query.chart in CHARTS
    && (query.sort === 'high' || query.sort === 'low' || query.sort === 'name')
    && typeof query.limit === 'number' && query.limit > 0
    && typeof query.rest === 'boolean' && typeof query.compare === 'boolean'
    && (query.range === null || RANGES.includes(query.range as DashboardDatePreset))
    && (query.color === null || (typeof query.color === 'number' && query.color >= 0 && query.color < COLOR_COUNT))
}
