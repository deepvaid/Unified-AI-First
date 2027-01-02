import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { usePlgStore } from '@/stores/usePlg'
import { useAccountsStore, type Account } from '@/stores/useAccounts'
import {
  getMetricDescriptor,
  getWidgetDescriptor,
  isDashboardSourceAvailable,
} from '@/stores/dashboards/metricCatalog'
import { CHARTS, isWidgetQuery } from '@/widgetBuilder/query'
import {
  SIZE_PRESETS,
  getDefaultPreset,
  getPreset,
  type WidgetSize,
} from '@/components/dashboards/widgetSizePresets'
import type {
  Dashboard,
  DashboardAccent,
  DashboardComparisonMode,
  DashboardDatePreset,
  DashboardLayout,
  DashboardWidget,
  DashboardWidgetBlocker,
  DashboardWidgetDraft,
  DashboardWidgetType,
} from '@/stores/dashboards/types'

interface PersistedAccountDashboards {
  dashboards: Dashboard[]
}

interface PersistedDashboardStateV1 {
  version: 1
  accounts: Record<string, PersistedAccountDashboards>
}

interface PersistedDashboardStateV2 {
  version: 2
  accounts: Record<string, PersistedAccountDashboards>
}

interface PersistedDashboardStateV3 {
  version: 3
  accounts: Record<string, PersistedAccountDashboards>
}

type AnyPersistedDashboardState = PersistedDashboardStateV1 | PersistedDashboardStateV2 | PersistedDashboardStateV3

// v33: the owner view's profit widgets lead the Overview (what to act on, four
// profit figures, break-even, profit by category, the watch list). Persisted
// layouts win over seeds, so a changed default arrangement needs a key bump to
// take effect. (v32 was a first pass of the same change, never released.)
// v34: "Where each dollar goes" (each cost as a share of revenue) joins them.
// v35: the Overview's channel chart is by sales channel (DTC, marketplaces, in store, B2B).
const STORAGE_KEY = 'mp.dashboard-hub.v35'
const LEGACY_STORAGE_KEY_V1 = 'mp.dashboard-hub.v1'
// The Overview starts with 25 of its own; the rest is room for the merchant's and Da Vinci's.
const MAX_WIDGETS_PER_DASHBOARD = 32
const PERSIST_DEBOUNCE_MS = 250

function nowIso(): string {
  return new Date().toISOString()
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function createWidgetId(): string {
  return `widget-${Math.random().toString(36).slice(2, 10)}`
}

function createDashboardId(accountId: string, slug: string): string {
  return `${accountId}-${slug}`
}

function createDefaultFilters(): Dashboard['filters'] {
  return {
    rangePreset: 'last_30_days',
    grain: 'daily',
    comparison: 'previous_period',
  }
}

const LEGACY_PRESET_MAP: Record<string, DashboardDatePreset> = {
  '7D': 'last_7_days',
  '30D': 'last_30_days',
  '90D': 'last_90_days',
  YTD: 'year_to_date',
}

const DATE_PRESETS: DashboardDatePreset[] = [
  'today',
  'yesterday',
  'last_7_days',
  'last_30_days',
  'last_90_days',
  'month_to_date',
  'quarter_to_date',
  'year_to_date',
  'black_friday_cyber_monday',
  'custom',
]

const COMPARISON_MODES: DashboardComparisonMode[] = ['none', 'previous_period', 'previous_year']

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function normalizeDashboardFilters(filters: unknown): Dashboard['filters'] {
  const fallback = createDefaultFilters()
  if (!filters || typeof filters !== 'object') return fallback

  const payload = filters as Record<string, unknown>
  const legacyPreset = isString(payload.preset) ? LEGACY_PRESET_MAP[payload.preset] : undefined
  const rangePreset = isString(payload.rangePreset) && DATE_PRESETS.includes(payload.rangePreset as DashboardDatePreset)
    ? payload.rangePreset as DashboardDatePreset
    : legacyPreset ?? fallback.rangePreset
  const comparison = isString(payload.comparison) && COMPARISON_MODES.includes(payload.comparison as DashboardComparisonMode)
    ? payload.comparison as DashboardComparisonMode
    : fallback.comparison
  const grain = payload.grain === 'weekly' || payload.grain === 'monthly'
    ? payload.grain
    : fallback.grain

  return {
    rangePreset,
    startDate: isString(payload.startDate) ? payload.startDate : undefined,
    endDate: isString(payload.endDate) ? payload.endDate : undefined,
    grain,
    comparison,
  }
}

function seededRefreshedAt(): string {
  // Spread seeded widgets across the last 0-180 minutes so the dashboard
  // doesn't show "Updated just now" on every card after a fresh load.
  const minutesAgo = Math.floor(Math.random() * 180)
  return new Date(Date.now() - minutesAgo * 60_000).toISOString()
}

/**
 * A saved widget this build can draw: its type has a size and its metric is in the catalogue. A layout
 * saved by another build can hold one that is neither, and a single such widget stopped the whole
 * dashboard from loading.
 */
function isKnownWidget(widget: DashboardWidget): boolean {
  if (widget.metricId === 'built') return isWidgetQuery(widget.query) && CHARTS[widget.query.chart].type === widget.type
  return widget.type in SIZE_PRESETS && Boolean(getMetricDescriptor(widget.metricId))
}

/** Subtitles the Overview was seeded with that named a grouping or a comparison: the card says those itself now. */
const RETIRED_SUBTITLES: Record<string, string> = {
  'Daily gross order value before refunds and tax deductions': 'Gross order value before refunds and tax deductions',
  'Storefront sessions · vs previous period': 'Storefront sessions',
  'First-time vs recurring buyers per day': 'Orders from first-time and returning buyers',
}

function normalizePersistedDashboard(dashboard: Dashboard): Dashboard {
  return {
    ...dashboard,
    filters: normalizeDashboardFilters(dashboard.filters),
    widgets: dashboard.widgets.filter(isKnownWidget).map(widget => {
      const saved = { ...widget, lastRefreshedAt: widget.lastRefreshedAt || seededRefreshedAt() }
      if (saved.metricId === 'commerce_revenue' && saved.title === 'Revenue') saved.title = 'Gross order value'
      if (saved.metricId.startsWith('commerce_profit_') && saved.subtitle?.endsWith(' · this month')) {
        saved.subtitle = saved.subtitle.replace(' · this month', '')
      }
      saved.subtitle = saved.subtitle && (RETIRED_SUBTITLES[saved.subtitle] ?? saved.subtitle)
      return saved
    }),
  }
}

function createLayout(x: number, y: number, w: number, h: number, minW = 2, minH = 2): DashboardLayout {
  return { x, y, w, h, minW, minH }
}

function makeWidget(
  title: string,
  metricId: DashboardWidget['metricId'],
  type: DashboardWidgetType,
  layout: DashboardLayout,
): DashboardWidget {
  const metric = getMetricDescriptor(metricId)
  if (!metric) {
    throw new Error(`Unknown metric "${metricId}"`)
  }

  const preset = getDefaultPreset(type)
  return {
    id: createWidgetId(),
    type,
    title,
    dataSource: metric.dataSource,
    metricId,
    layout: {
      ...layout,
      minW: layout.minW ?? preset.minW,
      minH: layout.minH ?? preset.minH,
    },
    drilldown: metric.drilldown,
    lastRefreshedAt: seededRefreshedAt(),
  }
}

function makeRetailKpi(
  title: string,
  metricId: DashboardWidget['metricId'],
  layout: DashboardLayout,
): DashboardWidget {
  return makeWidget(title, metricId, 'kpi', layout)
}

function makeSetupWidget(layout: DashboardLayout): DashboardWidget {
  const preset = getDefaultPreset('setup')
  return {
    id: createWidgetId(),
    type: 'setup',
    title: 'Setup guide',
    dataSource: 'analytics',
    metricId: 'contacts_total' as DashboardWidget['metricId'],
    drilldown: { routeName: 'dashboard-detail', label: 'Setup guide' },
    layout: {
      ...layout,
      minW: layout.minW ?? preset.minW,
      minH: layout.minH ?? preset.minH,
    },
  }
}

// Palette-comparison charts (multi-series line + donut, both with legends) that exercise
// all six chart-palette colors. Seeded directly under the KPI row so the active chart
// palette is visible without scrolling (SCOP-312 — stakeholders compare `?chart=` links).
function comparisonWidgets(y: number): DashboardWidget[] {
  return [
    { ...makeWidget('Online revenue by source', 'demo_channel_trend', 'timeseries', createLayout(0, y, 7, 7)), chartVariant: 'line', subtitle: 'Where online shoppers came from' },
    makeWidget('Traffic mix', 'demo_channel_mix', 'pie', createLayout(7, y, 5, 7)),
  ]
}

/** Grid rows the owner view takes at the head of the Overview; everything else starts below them. */
const OWNER_VIEW_ROWS = 21

/**
 * The owner view (src/profit/ownerView.ts), this month so far, in the dashboard's own widgets: what to
 * act on, four profit figures (orders and their average value are in the row below), then each cost as
 * a share of revenue beside where the profit comes from, and break-even beside the watch list. Four
 * across was tried: at a quarter of the grid the lists cut their labels short.
 */
function ownerViewWidgets(): DashboardWidget[] {
  return [
    makeWidget('Needs your attention', 'commerce_profit_alerts', 'attention', createLayout(0, 0, 12, 1, 6, 1)),
    makeWidget('Net revenue', 'commerce_profit_net_revenue', 'kpi', createLayout(0, 1, 3, 4)),
    makeWidget('Gross margin', 'commerce_profit_gross_margin', 'kpi', createLayout(3, 1, 3, 4)),
    makeWidget('Contribution profit', 'commerce_profit_contribution', 'kpi', createLayout(6, 1, 3, 4)),
    makeWidget('Returning-customer revenue', 'commerce_profit_returning', 'kpi', createLayout(9, 1, 3, 4)),
    { ...makeWidget('Where each dollar goes', 'commerce_profit_cost_shares', 'bar_list', createLayout(0, 5, 6, 9, 3, 5)), subtitle: 'Each cost as a share of net revenue' },
    { ...makeWidget('Where your profit comes from', 'commerce_profit_by_category', 'bar_list', createLayout(6, 5, 6, 9, 3, 5)), subtitle: 'Gross profit and margin by category' },
    makeWidget('Break-even this month', 'commerce_profit_breakeven', 'gauge', createLayout(0, 14, 5, 7, 3, 5)),
    { ...makeWidget('Watch list', 'commerce_profit_watch_list', 'breakdown', createLayout(5, 14, 7, 7, 3, 5)), subtitle: 'Stock, refunds, orders and ads' },
  ]
}

const belowOwnerView = (widget: DashboardWidget): DashboardWidget => ({ ...widget, layout: { ...widget.layout, y: widget.layout.y + OWNER_VIEW_ROWS } })

function buildHomeWidgets(account: Account): DashboardWidget[] {
  const widgets: DashboardWidget[] = []

  // Orders and revenue are the shared backbone — either cloud sells them.
  // Layout mirrors the approved shadcn dashboard-01 Overview: KPI row with
  // trend footers, gradient area + radial score, sales-channel stack + mix donut,
  // grouped volume bars + domain donut, two chip tables, activity feed.
  if (account.subscriptions.includes('commerce') || account.subscriptions.includes('retail')) {
    const overview: DashboardWidget[] = [
      makeWidget('Gross order value', 'commerce_revenue', 'kpi', createLayout(0, 0, 3, 4)),
      makeWidget('Orders', 'commerce_orders', 'kpi', createLayout(3, 0, 3, 4)),
      makeWidget('Average Order Value', 'commerce_aov', 'kpi', createLayout(6, 0, 3, 4)),
      makeWidget('Open Rate', 'marketing_open_rate', 'kpi', createLayout(9, 0, 3, 4)),
      // Rows below follow the approved design reference: a wide trend paired
      // with the device donut, then five equal-height left/right bands so the
      // cards align into clean rows rather than staggering.
      { ...makeWidget('Revenue over time', 'commerce_revenue_over_time', 'timeseries', createLayout(0, 4, 8, 8)), chartVariant: 'area', subtitle: 'Gross order value before refunds and tax deductions' },
      { ...makeWidget('Sessions by device type', 'analytics_sessions_by_device', 'donut', createLayout(8, 4, 4, 8)), subtitle: 'Storefront sessions' },
      { ...makeWidget('Sessions by country', 'analytics_sessions_by_country', 'bar', createLayout(0, 12, 7, 8)), chartVariant: 'stacked-column', subtitle: 'Weekly sessions · top 4 markets' },
      { ...makeWidget('Sales by product name', 'commerce_sales_by_product', 'stacked_bar', createLayout(7, 12, 5, 8)), subtitle: 'Revenue share · top products' },
      { ...makeWidget('Revenue by sales channel', 'commerce_channel_weekly', 'stacked_bar', createLayout(0, 20, 7, 8)), subtitle: 'Gross order value by how you sell' },
      { ...makeWidget('Contacts by domain', 'contacts_by_domain', 'donut', createLayout(7, 20, 5, 8)), subtitle: 'All contacts · top 5 domains' },
      { ...makeWidget('Customers over time', 'commerce_customers_over_time', 'timeseries', createLayout(0, 28, 7, 8)), chartVariant: 'stacked-area', subtitle: 'Orders from first-time and returning buyers' },
      makeWidget('Traffic mix', 'demo_channel_mix', 'pie', createLayout(7, 28, 5, 8)),
      { ...makeWidget('Email volume', 'marketing_email_volume', 'bar', createLayout(0, 36, 7, 8)), subtitle: 'Sent vs delivered · last 8 sends' },
      { ...makeWidget('Recent orders', 'commerce_recent_orders', 'table', createLayout(7, 36, 5, 8)), subtitle: 'Latest 6 orders across channels' },
      // dimension 'table' opts Top campaigns into the real table + status chips
      // (without it the campaign/revenue columns render as the meter list).
      { ...makeWidget('Top campaigns', 'marketing_top_campaigns', 'table', createLayout(0, 44, 7, 7)), dimension: 'table', subtitle: 'By revenue · sent campaigns' },
      { ...makeWidget('Live activity', 'marketing_live_activity', 'activity', createLayout(7, 44, 5, 7)), subtitle: 'Realtime events across your account' },
    ]
    widgets.push(...ownerViewWidgets(), ...overview.map(belowOwnerView))
  } else {
    widgets.push(
      makeWidget('Total Revenue', 'analytics_total_revenue', 'kpi', createLayout(0, 0, 3, 4)),
      makeWidget('Open Rate', 'marketing_open_rate', 'kpi', createLayout(3, 0, 3, 4)),
      makeWidget('Active Subscribers', 'analytics_active_subscribers', 'kpi', createLayout(6, 0, 3, 4)),
      makeWidget('Total Contacts', 'contacts_total', 'kpi', createLayout(9, 0, 3, 4)),
      ...comparisonWidgets(4),
      makeSetupWidget(createLayout(0, 11, 4, 8)),
      makeWidget('Sends Over Time', 'analytics_sends_over_time', 'timeseries', createLayout(4, 11, 8, 8)),
      makeWidget('Top Campaigns', 'marketing_top_campaigns', 'table', createLayout(4, 19, 5, 7)),
      makeWidget('Contact Growth', 'contacts_growth', 'timeseries', createLayout(0, 26, 7, 7)),
      makeWidget('Campaign Revenue', 'marketing_campaign_revenue', 'bar', createLayout(7, 26, 5, 7)),
      makeWidget('Email Volume', 'marketing_email_volume', 'timeseries', createLayout(0, 33, 6, 7)),
      makeWidget('Subscriber Summary', 'contacts_subscriber_summary', 'table', createLayout(6, 33, 6, 7)),
    )
  }

  // Commerce/retail accounts get their service card inside the v2 grid above;
  // analytics-only accounts still get the classic service row appended here.
  if (
    account.subscriptions.includes('service')
    && !account.subscriptions.includes('commerce')
    && !account.subscriptions.includes('retail')
  ) {
    // Start after the email row (analytics branch ends at y=40).
    // Support health gets h=7 so the KPI stays flush with Ticket Volume —
    // vertical-compact would otherwise pull Tickets by Channel into the gap.
    widgets.push(
      makeWidget('Support health', 'service_support_health', 'kpi', createLayout(0, 47, 3, 7)),
      makeWidget('Ticket Volume', 'service_ticket_volume', 'timeseries', createLayout(3, 47, 9, 7)),
      makeWidget('Tickets by Channel', 'service_tickets_by_channel', 'bar', createLayout(0, 54, 6, 7)),
    )
  }

  return widgets
}

function buildSeedDashboards(account: Account): Dashboard[] {
  const createdAt = nowIso()
  const baseDashboards: Dashboard[] = [
    {
      id: createDashboardId(account.id, 'home'),
      accountId: account.id,
      kind: 'system',
      name: 'Overview',
      description: 'Your curated Maropost command center with quick business context.',
      icon: 'layout-dashboard',
      accent: 'primary',
      isDefault: true,
      favorite: true,
      widgets: buildHomeWidgets(account),
      filters: account.subscriptions.some(plan => plan === 'commerce' || plan === 'retail')
        ? { ...createDefaultFilters(), rangePreset: 'year_to_date' } : createDefaultFilters(),
      createdAt,
      updatedAt: createdAt,
    },
  ]

  if (account.subscriptions.includes('commerce') || account.subscriptions.includes('retail')) {
    baseDashboards.push(
      {
        id: createDashboardId(account.id, 'commerce-overview'),
        accountId: account.id,
        kind: 'system',
        name: 'Commerce Overview',
        description: 'Revenue, order, and fulfillment context for merchants.',
        icon: 'shopping-cart',
        accent: 'success',
        isDefault: false,
        widgets: [
          makeWidget('Gross order value', 'commerce_revenue', 'kpi', createLayout(0, 0, 4, 3)),
          makeWidget('Average Order Value', 'commerce_aov', 'kpi', createLayout(4, 0, 4, 3)),
          makeWidget('Orders', 'commerce_orders', 'kpi', createLayout(8, 0, 4, 3)),
          makeWidget('Revenue Over Time', 'commerce_revenue_over_time', 'timeseries', createLayout(0, 3, 8, 7)),
          makeWidget('Revenue by Channel', 'commerce_revenue_by_channel', 'bar', createLayout(8, 3, 4, 7)),
          makeWidget('Recent Orders', 'commerce_recent_orders', 'table', createLayout(0, 10, 12, 7)),
          // 7 weekday rows need more height than the 4-row RFM matrix.
          makeWidget('Revenue by day of week', 'commerce_revenue_heatmap', 'heatmap', createLayout(0, 17, 7, 10)),
          makeWidget('Revenue attribution', 'commerce_revenue_attribution', 'donut', createLayout(7, 17, 5, 10)),
        ],
        filters: createDefaultFilters(),
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: createDashboardId(account.id, 'marketing-performance'),
        accountId: account.id,
        kind: 'system',
        name: 'Marketing Performance',
        description: 'Campaign and engagement signals for merchants and marketers.',
        icon: 'megaphone',
        accent: 'secondary',
        isDefault: false,
        widgets: [
          makeWidget('Open Rate', 'marketing_open_rate', 'kpi', createLayout(0, 0, 3, 3)),
          makeWidget('Click Rate', 'marketing_click_rate', 'kpi', createLayout(3, 0, 3, 3)),
          makeWidget('Campaign Sends', 'marketing_sends', 'kpi', createLayout(6, 0, 3, 3)),
          makeWidget('Deliverability Score', 'marketing_deliverability_score', 'kpi', createLayout(9, 0, 3, 3)),
          makeWidget('Total Campaign Revenue', 'marketing_total_campaign_revenue', 'timeseries', createLayout(0, 3, 7, 7)),
          makeWidget('Email Volume', 'marketing_email_volume', 'timeseries', createLayout(7, 3, 5, 7)),
          makeWidget('Recent Sent Campaigns', 'marketing_recent_campaigns', 'table', createLayout(0, 10, 12, 7)),
          makeWidget('Campaign Revenue by Folder', 'marketing_campaign_revenue', 'bar', createLayout(0, 17, 6, 7)),
          makeWidget('Open Rate Trend', 'marketing_open_rate_over_time', 'timeseries', createLayout(6, 17, 6, 7)),
          makeWidget('Subscriber health', 'contacts_subscriber_health', 'breakdown', createLayout(0, 24, 6, 8)),
          makeWidget('Deliverability', 'marketing_deliverability_score', 'gauge', createLayout(6, 24, 6, 8)),
        ],
        filters: createDefaultFilters(),
        createdAt,
        updatedAt: createdAt,
      },
    )
  }

  if (account.subscriptions.includes('retail')) {
    baseDashboards.push(
      {
        id: createDashboardId(account.id, 'retail'),
        accountId: account.id,
        kind: 'system',
        name: 'Retail',
        description: 'Point-of-sale overview: registers, locations, and in-store sales.',
        icon: 'shopping-bag',
        accent: 'success',
        isDefault: false,
        widgets: [
          // Original 8 retail KPI widgets
          makeRetailKpi('Revenue', 'retail_revenue', createLayout(0, 0, 3, 5)),
          makeRetailKpi('Sale Count', 'retail_sale_count', createLayout(3, 0, 3, 5)),
          makeRetailKpi('Customer Count', 'retail_customer_count', createLayout(6, 0, 3, 5)),
          makeRetailKpi('Gross Profit', 'retail_gross_profit', createLayout(9, 0, 3, 5)),
          makeRetailKpi('Discounted', 'retail_discounted', createLayout(0, 5, 3, 5)),
          makeRetailKpi('Discounted (%)', 'retail_discounted_pct', createLayout(3, 5, 3, 5)),
          makeRetailKpi('Avg Sale Value', 'retail_avg_sale_value', createLayout(6, 5, 3, 5)),
          makeRetailKpi('Avg Items / Sale', 'retail_avg_items_per_sale', createLayout(9, 5, 3, 5)),
          // Merged from Retail Reports - daily KPIs
          makeRetailKpi('Sales Today', 'retail_sales_today', createLayout(0, 10, 3, 5)),
          makeRetailKpi('Average Basket', 'retail_avg_basket', createLayout(3, 10, 3, 5)),
          makeRetailKpi('Returns Today', 'retail_returns_today', createLayout(6, 10, 3, 5)),
          // Merged from Retail Reports - breakdowns
          makeWidget('Sales by Location', 'retail_sales_by_location', 'bar', createLayout(0, 15, 6, 7)),
          makeWidget('Top SKUs', 'retail_top_skus', 'table', createLayout(6, 15, 6, 7)),
          makeWidget('Top staff', 'retail_top_associates', 'table', createLayout(0, 22, 12, 7)),
        ],
        filters: createDefaultFilters(),
        createdAt,
        updatedAt: createdAt,
      },
    )
  }

  if (account.subscriptions.includes('commerce')) {
    baseDashboards.push(
      {
        id: createDashboardId(account.id, 'merchandise'),
        accountId: account.id,
        kind: 'system',
        name: 'Merchandise',
        description: 'AI-powered discovery, search, and recommendation analytics.',
        icon: 'wand-sparkles',
        accent: 'info',
        isDefault: false,
        widgets: [
          makeWidget('Total Revenue', 'merch_total_revenue', 'kpi', createLayout(0, 0, 3, 4)),
          makeWidget('MerchCloud-driven Revenue', 'merch_cloud_revenue', 'kpi', createLayout(3, 0, 3, 4)),
          makeWidget('MerchCloud Share', 'merch_cloud_share', 'kpi', createLayout(6, 0, 3, 4)),
          makeWidget('Avg. Order Value', 'merch_aov', 'kpi', createLayout(9, 0, 3, 4)),
          makeWidget('Revenue Trend', 'merch_revenue_trend', 'timeseries', createLayout(0, 4, 8, 7)),
          makeWidget('MerchCloud Contribution', 'merch_contribution', 'bar', createLayout(8, 4, 4, 7)),
        ],
        filters: createDefaultFilters(),
        createdAt,
        updatedAt: createdAt,
      },
    )
  } else {
    baseDashboards.push(
      {
        id: createDashboardId(account.id, 'marketing-performance'),
        accountId: account.id,
        kind: 'system',
        name: 'Marketing Performance',
        description: 'Engagement and campaign health for growth teams.',
        icon: 'megaphone',
        accent: 'secondary',
        isDefault: false,
        widgets: [
          makeWidget('Open Rate', 'marketing_open_rate', 'kpi', createLayout(0, 0, 3, 3)),
          makeWidget('Click Rate', 'marketing_click_rate', 'kpi', createLayout(3, 0, 3, 3)),
          makeWidget('Campaign Sends', 'marketing_sends', 'kpi', createLayout(6, 0, 3, 3)),
          makeWidget('Deliverability Score', 'marketing_deliverability_score', 'kpi', createLayout(9, 0, 3, 3)),
          makeWidget('Total Campaign Revenue', 'marketing_total_campaign_revenue', 'timeseries', createLayout(0, 3, 7, 7)),
          makeWidget('Email Volume', 'marketing_email_volume', 'timeseries', createLayout(7, 3, 5, 7)),
          makeWidget('Recent Sent Campaigns', 'marketing_recent_campaigns', 'table', createLayout(0, 10, 12, 7)),
          makeWidget('Campaign Revenue by Folder', 'marketing_campaign_revenue', 'bar', createLayout(0, 17, 6, 7)),
          makeWidget('Open Rate Trend', 'marketing_open_rate_over_time', 'timeseries', createLayout(6, 17, 6, 7)),
          makeWidget('Subscriber health', 'contacts_subscriber_health', 'breakdown', createLayout(0, 24, 6, 8)),
          makeWidget('Deliverability', 'marketing_deliverability_score', 'gauge', createLayout(6, 24, 6, 8)),
        ],
        filters: createDefaultFilters(),
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: createDashboardId(account.id, 'campaign-analytics'),
        accountId: account.id,
        kind: 'system',
        name: 'Campaign Analytics',
        description: 'A campaign-centric summary that links into analytics reporting.',
        icon: 'bar-chart-2',
        accent: 'info',
        isDefault: false,
        widgets: [
          makeWidget('Total Revenue', 'analytics_total_revenue', 'kpi', createLayout(0, 0, 4, 3)),
          makeWidget('Active Subscribers', 'analytics_active_subscribers', 'kpi', createLayout(4, 0, 4, 3)),
          makeWidget('Campaign Sends', 'marketing_sends', 'kpi', createLayout(8, 0, 4, 3)),
          makeWidget('Sends Over Time', 'analytics_sends_over_time', 'timeseries', createLayout(0, 3, 8, 7)),
          makeWidget('Top Campaigns', 'marketing_top_campaigns', 'table', createLayout(8, 3, 4, 7)),
          makeWidget('Contact Growth', 'contacts_growth', 'timeseries', createLayout(0, 10, 12, 7)),
        ],
        filters: createDefaultFilters(),
        createdAt,
        updatedAt: createdAt,
      },
    )
  }

  if (account.subscriptions.includes('service')) {
    baseDashboards.push({
      id: createDashboardId(account.id, 'service-overview'),
      accountId: account.id,
      kind: 'system',
      name: 'Service Overview',
      description: 'Ticket backlog, channel distribution, and support health.',
      icon: 'headset',
      accent: 'warning',
      isDefault: false,
      widgets: [
        makeWidget('New Tickets', 'service_new_tickets', 'kpi', createLayout(0, 0, 3, 3)),
        makeWidget('Open Tickets', 'service_open_tickets', 'kpi', createLayout(3, 0, 3, 3)),
        makeWidget('Pending & On-Hold', 'service_pending_tickets', 'kpi', createLayout(6, 0, 3, 3)),
        makeWidget('Unresolved Tickets', 'service_unresolved_tickets', 'kpi', createLayout(9, 0, 3, 3)),
        makeWidget('Ticket Volume', 'service_ticket_volume', 'timeseries', createLayout(0, 3, 8, 7)),
        makeWidget('Resolution Rate', 'service_resolution_rate', 'kpi', createLayout(8, 3, 4, 3)),
        makeWidget('Tickets by Channel', 'service_tickets_by_channel', 'bar', createLayout(0, 10, 6, 7)),
        makeWidget('Tickets by Type', 'service_tickets_by_type', 'bar', createLayout(6, 10, 6, 7)),
        makeWidget('Recent Tickets', 'service_recent_tickets', 'table', createLayout(0, 17, 12, 7)),
      ],
      filters: createDefaultFilters(),
      createdAt,
      updatedAt: createdAt,
    })
  }

  baseDashboards.push({
    id: createDashboardId(account.id, 'contacts-audience'),
    accountId: account.id,
    kind: 'system',
    name: 'Contacts & Audience',
    description: 'Audience composition, subscriber health, and growth insights.',
    icon: 'users',
    accent: 'info',
    isDefault: false,
    widgets: [
      makeWidget('Total Contacts', 'contacts_total', 'kpi', createLayout(0, 0, 3, 3)),
      makeWidget('Subscribed Contacts', 'contacts_subscribed', 'kpi', createLayout(3, 0, 3, 3)),
      makeWidget('Contact Growth', 'contacts_growth', 'timeseries', createLayout(6, 0, 6, 7)),
      makeWidget('Email Address by Domain', 'contacts_by_domain', 'bar', createLayout(0, 7, 6, 7)),
      makeWidget('Subscriber Summary', 'contacts_subscriber_summary', 'table', createLayout(6, 7, 6, 7)),
      makeWidget('Top Segments', 'contacts_top_segments', 'table', createLayout(0, 14, 12, 7)),
      makeWidget('RFM engagement', 'analytics_rfm_engagement', 'heatmap', createLayout(0, 21, 7, 8)),
    ],
    filters: createDefaultFilters(),
    createdAt,
    updatedAt: createdAt,
  })

  return baseDashboards
}

function readPersistedState(): PersistedDashboardStateV3 {
  if (typeof window === 'undefined') {
    return { version: 3, accounts: {} }
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AnyPersistedDashboardState
      if (parsed?.version === 3) return normalizePersistedState(parsed)
      if (parsed?.version === 2) return migrateV2(parsed)
      if (parsed?.version === 1) return migrateV1(parsed)
    }

    // Migrate from legacy v1 storage key if present.
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY_V1)
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw) as AnyPersistedDashboardState
      if (legacyParsed?.version === 1) return migrateV1(legacyParsed)
    }

    return { version: 3, accounts: {} }
  } catch {
    return { version: 3, accounts: {} }
  }
}

function normalizePersistedState(state: PersistedDashboardStateV3): PersistedDashboardStateV3 {
  return {
    version: 3,
    accounts: Object.fromEntries(
      Object.entries(state.accounts).map(([accountId, payload]) => [
        accountId,
        { dashboards: payload.dashboards.map(normalizePersistedDashboard) },
      ]),
    ),
  }
}

function migrateV2(state: PersistedDashboardStateV2): PersistedDashboardStateV3 {
  const migrated: PersistedDashboardStateV3 = {
    version: 3,
    accounts: {},
  }

  for (const [accountId, payload] of Object.entries(state.accounts)) {
    migrated.accounts[accountId] = {
      dashboards: payload.dashboards.map((dashboard) => ({
        ...dashboard,
        filters: normalizeDashboardFilters(dashboard.filters),
      })),
    }
  }

  return migrated
}

function migrateV1(state: PersistedDashboardStateV1): PersistedDashboardStateV3 {
  const migrated = migrateV2({ version: 2, accounts: state.accounts })

  for (const payload of Object.values(migrated.accounts)) {
    payload.dashboards = payload.dashboards.map((dashboard) => ({
      ...dashboard,
      accent: dashboard.accent ?? 'primary',
      favorite: dashboard.favorite ?? dashboard.isDefault,
      lastViewedAt: dashboard.lastViewedAt,
    }))
  }

  return migrated
}

let persistTimer: ReturnType<typeof setTimeout> | null = null

function persistState(accounts: Record<string, Dashboard[]>) {
  if (typeof window === 'undefined') return
  if (persistTimer) clearTimeout(persistTimer)
  persistTimer = setTimeout(() => {
    try {
      const payload: PersistedDashboardStateV3 = {
        version: 3,
        accounts: Object.fromEntries(
          Object.entries(accounts).map(([accountId, dashboards]) => [
            accountId,
            { dashboards: dashboards.map(normalizePersistedDashboard) },
          ]),
        ),
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // ignore storage failures
    }
  }, PERSIST_DEBOUNCE_MS)
}

function mergeSeededDashboards(seedDashboards: Dashboard[], persistedDashboards: Dashboard[] | undefined): Dashboard[] {
  if (!persistedDashboards?.length) return seedDashboards

  const normalizedPersisted = persistedDashboards.map(normalizePersistedDashboard)
  const persistedById = new Map(normalizedPersisted.map((dashboard) => [dashboard.id, dashboard]))
  const merged = seedDashboards.map((dashboard) => {
    const persisted = persistedById.get(dashboard.id)
    if (!persisted) return dashboard
    return {
      ...deepClone(dashboard),
      ...deepClone(persisted),
      id: dashboard.id,
      accountId: dashboard.accountId,
      kind: 'system' as const,
    }
  })

  const customDashboards = normalizedPersisted.filter((dashboard) => dashboard.kind === 'custom')
  merged.push(...deepClone(customDashboards))

  const firstMerged = merged[0]
  if (firstMerged && !merged.some((dashboard) => dashboard.isDefault)) {
    firstMerged.isDefault = true
  }

  return merged
}

function getNextLayout(type: DashboardWidgetType, widgets: DashboardWidget[]): DashboardLayout {
  const currentMaxY = widgets.reduce((max, widget) => Math.max(max, widget.layout.y + widget.layout.h), 0)
  const preset = getDefaultPreset(type)
  return {
    x: 0,
    y: currentMaxY,
    w: preset.w,
    h: preset.h,
    minW: preset.minW,
    minH: preset.minH,
  }
}

function getAccountById(accountId: string, accounts: Account[]): Account | undefined {
  return accounts.find((account) => account.id === accountId)
}

function isDraftSupportedForAccount(
  account: Account | undefined,
  draft: DashboardWidgetDraft,
  metric: ReturnType<typeof getMetricDescriptor>,
): boolean {
  if (!account || !metric) return false
  if (metric.dataSource !== draft.dataSource) return false
  if (!metric.supportedWidgetTypes.includes(draft.type)) return false
  return isDashboardSourceAvailable(metric.dataSource, account)
}

export const useDashboardsStore = defineStore('dashboards', () => {
  const accountsStore = useAccountsStore()
  const dashboardsByAccount = ref<Record<string, Dashboard[]>>({})
  const widgetEditorDraft = ref<DashboardWidgetDraft | null>(null)

  const persistedState = ref(readPersistedState())

  function writeState() {
    persistState(dashboardsByAccount.value)
  }

  function ensureAccountDashboards(accountId: string) {
    if (dashboardsByAccount.value[accountId]) return
    const account = getAccountById(accountId, accountsStore.accounts)
    if (!account) return

    const seeded = buildSeedDashboards(account)
    const persisted = persistedState.value.accounts[accountId]?.dashboards
    dashboardsByAccount.value[accountId] = mergeSeededDashboards(seeded, persisted)
    writeState()
  }

  function getDashboardsForAccount(accountId: string): Dashboard[] {
    ensureAccountDashboards(accountId)
    return dashboardsByAccount.value[accountId] ?? []
  }

  function getDashboardById(accountId: string, dashboardId: string | undefined): Dashboard | undefined {
    const dashboards = getDashboardsForAccount(accountId)
    if (!dashboardId) {
      return dashboards.find((dashboard) => dashboard.isDefault) ?? dashboards[0]
    }
    return dashboards.find((dashboard) => dashboard.id === dashboardId)
  }

  function getDefaultDashboard(accountId: string): Dashboard | undefined {
    return getDashboardById(accountId, undefined)
  }

  function getLastViewedDashboard(accountId: string): Dashboard | undefined {
    const dashboards = getDashboardsForAccount(accountId)
    let latest: Dashboard | undefined
    for (const dashboard of dashboards) {
      if (!dashboard.lastViewedAt) continue
      if (!latest || dashboard.lastViewedAt > (latest.lastViewedAt ?? '')) latest = dashboard
    }
    return latest ?? getDefaultDashboard(accountId)
  }

  function createDashboard(accountId: string, name: string, options?: {
    description?: string
    icon?: string
    accent?: DashboardAccent
  }): Dashboard | undefined {
    const dashboards = getDashboardsForAccount(accountId)
    if (!dashboards.length) return undefined

    const timestamp = nowIso()
    const dashboard: Dashboard = {
      id: createDashboardId(accountId, `custom-${Math.random().toString(36).slice(2, 8)}`),
      accountId,
      kind: 'custom',
      name,
      description: options?.description ?? 'A user-managed dashboard tailored to your workflow.',
      icon: options?.icon ?? 'grid-2x2-plus',
      accent: options?.accent ?? 'primary',
      isDefault: false,
      favorite: false,
      widgets: [],
      filters: createDefaultFilters(),
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    dashboards.push(dashboard)
    writeState()
    return dashboard
  }

  function renameDashboard(accountId: string, dashboardId: string, name: string) {
    updateDashboard(accountId, dashboardId, { name })
  }

  function updateDashboard(
    accountId: string,
    dashboardId: string,
    patch: Partial<Pick<Dashboard, 'name' | 'description' | 'icon' | 'accent'>>,
  ) {
    const dashboard = getDashboardById(accountId, dashboardId)
    if (!dashboard) return
    if (patch.name !== undefined) {
      const trimmed = patch.name.trim()
      if (!trimmed) return
      dashboard.name = trimmed.slice(0, 60)
    }
    if (patch.description !== undefined) {
      dashboard.description = patch.description.slice(0, 240)
    }
    if (patch.icon !== undefined) {
      dashboard.icon = patch.icon
    }
    if (patch.accent !== undefined) {
      dashboard.accent = patch.accent
    }
    dashboard.updatedAt = nowIso()
    writeState()
  }

  function duplicateDashboard(accountId: string, dashboardId: string): Dashboard | undefined {
    const dashboard = getDashboardById(accountId, dashboardId)
    if (!dashboard) return undefined

    const duplicate = deepClone(dashboard)
    duplicate.id = createDashboardId(accountId, `custom-${Math.random().toString(36).slice(2, 8)}`)
    duplicate.kind = 'custom'
    duplicate.name = `${dashboard.name} Copy`
    duplicate.isDefault = false
    duplicate.favorite = false
    duplicate.lastViewedAt = undefined
    duplicate.createdAt = nowIso()
    duplicate.updatedAt = duplicate.createdAt
    duplicate.widgets = duplicate.widgets.map((widget) => ({ ...widget, id: createWidgetId() }))

    getDashboardsForAccount(accountId).push(duplicate)
    writeState()
    return duplicate
  }

  function deleteDashboard(accountId: string, dashboardId: string) {
    const dashboards = getDashboardsForAccount(accountId)
    const dashboard = dashboards.find((entry) => entry.id === dashboardId)
    if (!dashboard || dashboard.kind === 'system') return

    const wasDefault = dashboard.isDefault
    dashboardsByAccount.value[accountId] = dashboards.filter((entry) => entry.id !== dashboardId)

    if (wasDefault) {
      const next = dashboardsByAccount.value[accountId][0]
      if (next) next.isDefault = true
    }

    writeState()
  }

  function setDefaultDashboard(accountId: string, dashboardId: string) {
    getDashboardsForAccount(accountId).forEach((dashboard) => {
      dashboard.isDefault = dashboard.id === dashboardId
    })
    writeState()
  }

  function toggleFavorite(accountId: string, dashboardId: string) {
    const dashboard = getDashboardById(accountId, dashboardId)
    if (!dashboard) return
    dashboard.favorite = !dashboard.favorite
    dashboard.updatedAt = nowIso()
    writeState()
  }

  function markVisited(accountId: string, dashboardId: string) {
    const dashboard = getDashboardById(accountId, dashboardId)
    if (!dashboard) return
    dashboard.lastViewedAt = nowIso()
    writeState()
  }

  function bulkDelete(accountId: string, ids: string[]) {
    const idSet = new Set(ids)
    const dashboards = getDashboardsForAccount(accountId)
    let defaultRemoved = false

    const remaining = dashboards.filter((dashboard) => {
      if (!idSet.has(dashboard.id)) return true
      if (dashboard.kind === 'system') return true
      if (dashboard.isDefault) defaultRemoved = true
      return false
    })

    dashboardsByAccount.value[accountId] = remaining

    const firstRemaining = remaining[0]
    if (defaultRemoved && firstRemaining) {
      firstRemaining.isDefault = true
    }

    writeState()
  }

  function bulkDuplicate(accountId: string, ids: string[]): Dashboard[] {
    const created: Dashboard[] = []
    ids.forEach((id) => {
      const duplicate = duplicateDashboard(accountId, id)
      if (duplicate) created.push(duplicate)
    })
    return created
  }

  function resetSystemDashboard(accountId: string, dashboardId: string) {
    const account = getAccountById(accountId, accountsStore.accounts)
    if (!account) return

    const seededDashboard = buildSeedDashboards(account).find((dashboard) => dashboard.id === dashboardId)
    const dashboards = getDashboardsForAccount(accountId)
    const index = dashboards.findIndex((dashboard) => dashboard.id === dashboardId)
    if (!seededDashboard || index === -1) return

    const existing = dashboards[index]
    if (!existing) return
    dashboards[index] = {
      ...seededDashboard,
      isDefault: existing.isDefault,
      favorite: existing.favorite,
    }
    writeState()
  }

  function updateDashboardFilters(
    accountId: string,
    dashboardId: string,
    filters: Dashboard['filters'],
  ) {
    const dashboard = getDashboardById(accountId, dashboardId)
    if (!dashboard) return
    dashboard.filters = normalizeDashboardFilters(filters)
    dashboard.updatedAt = nowIso()
    writeState()
  }

  /**
   * Why `addWidget` would refuse this draft, or null when it can be added. Callers show the
   * reason — `addWidget` used to fail silently, so a full dashboard or an unsupported
   * chart type just looked like a button that did nothing.
   */
  function addWidgetBlocker(accountId: string, draft: DashboardWidgetDraft): DashboardWidgetBlocker | null {
    const dashboard = getDashboardById(accountId, draft.dashboardId)
    if (!dashboard) return { reason: 'missing-dashboard' }
    // The dashboard of an account someone signed up for is the starter page, which takes no widgets.
    if (usePlgStore().signedUp(accountId)) return { reason: 'starter-dashboard' }
    const account = getAccountById(accountId, accountsStore.accounts)
    const metric = getWidgetDescriptor(draft)
    if (!metric || !isDraftSupportedForAccount(account, draft, metric)) {
      return { reason: 'unsupported', metricLabel: metric?.label ?? draft.title }
    }
    if (dashboard.widgets.length >= MAX_WIDGETS_PER_DASHBOARD) {
      return { reason: 'dashboard-full', limit: MAX_WIDGETS_PER_DASHBOARD, dashboardName: dashboard.name }
    }
    return null
  }

  function addWidget(accountId: string, draft: DashboardWidgetDraft): DashboardWidget | undefined {
    if (addWidgetBlocker(accountId, draft)) return undefined
    const dashboard = getDashboardById(accountId, draft.dashboardId)
    const metric = getWidgetDescriptor(draft)
    if (!dashboard || !metric) return undefined

    const widget: DashboardWidget = {
      id: createWidgetId(),
      type: draft.type,
      title: draft.title,
      subtitle: draft.subtitle,
      dataSource: draft.dataSource,
      metricId: draft.metricId,
      dimension: draft.dimension,
      chartVariant: draft.chartVariant,
      layout: {
        ...getNextLayout(draft.type, dashboard.widgets),
        ...draft.layout,
      },
      filters: draft.filters,
      query: draft.query && deepClone(draft.query),
      drilldown: draft.drilldown ?? metric.drilldown,
      aiProvenance: draft.aiProvenance,
      lastRefreshedAt: nowIso(),
    }

    dashboard.widgets.push(widget)
    dashboard.updatedAt = nowIso()
    writeState()
    return widget
  }

  function refreshWidget(accountId: string, dashboardId: string, widgetId: string) {
    const dashboard = getDashboardById(accountId, dashboardId)
    if (!dashboard) return
    const widget = dashboard.widgets.find((entry) => entry.id === widgetId)
    if (!widget) return
    widget.lastRefreshedAt = nowIso()
    dashboard.updatedAt = nowIso()
    writeState()
  }

  /** Reads every widget of a dashboard again: what the header and each card say they were updated. */
  function refreshDashboard(accountId: string, dashboardId: string) {
    const dashboard = getDashboardById(accountId, dashboardId)
    if (!dashboard) return
    for (const widget of dashboard.widgets) widget.lastRefreshedAt = nowIso()
    writeState()
  }

  function updateWidget(accountId: string, draft: DashboardWidgetDraft) {
    if (!draft.widgetId) return
    const dashboard = getDashboardById(accountId, draft.dashboardId)
    const account = getAccountById(accountId, accountsStore.accounts)
    const metric = getWidgetDescriptor(draft)
    if (!dashboard || !metric || !isDraftSupportedForAccount(account, draft, metric)) return
    const widget = dashboard.widgets.find((entry) => entry.id === draft.widgetId)
    if (!widget) return

    widget.type = draft.type
    widget.title = draft.title
    widget.subtitle = draft.subtitle
    widget.dataSource = draft.dataSource
    widget.metricId = draft.metricId
    widget.dimension = draft.dimension
    widget.chartVariant = draft.chartVariant
    widget.filters = draft.filters
    widget.query = draft.query && deepClone(draft.query)
    widget.drilldown = draft.drilldown ?? metric.drilldown
    widget.aiProvenance = draft.aiProvenance
    widget.layout = {
      ...widget.layout,
      ...draft.layout,
    }
    dashboard.updatedAt = nowIso()
    writeState()
  }

  /** Takes a widget off its dashboard. The way back is returned: it puts the widget, and the cards that closed up, where they were. */
  function removeWidget(accountId: string, dashboardId: string, widgetId: string): (() => void) | undefined {
    const dashboard = getDashboardById(accountId, dashboardId)
    const before = dashboard?.widgets
    const index = before?.findIndex((widget) => widget.id === widgetId) ?? -1
    if (!dashboard || !before || index < 0) return undefined
    dashboard.widgets = before.filter((widget) => widget.id !== widgetId)
    dashboard.updatedAt = nowIso()
    writeState()

    return () => {
      const now = getDashboardsForAccount(accountId).find((entry) => entry.id === dashboardId)
      if (!now || now.widgets.some((widget) => widget.id === widgetId)) return
      const places = new Map(before.map((widget) => [widget.id, widget.layout]))
      // Back to where they were, at the size they are now: one may have been resized since.
      now.widgets = now.widgets.map((widget) => {
        const was = places.get(widget.id)
        return was ? { ...widget, layout: { ...widget.layout, x: was.x, y: was.y } } : widget
      })
      now.widgets.splice(index, 0, before[index]!)
      now.updatedAt = nowIso()
      writeState()
    }
  }

  function resizeWidget(
    accountId: string,
    dashboardId: string,
    widgetId: string,
    size: WidgetSize,
  ) {
    const dashboard = getDashboardById(accountId, dashboardId)
    if (!dashboard) return
    const widget = dashboard.widgets.find((entry) => entry.id === widgetId)
    if (!widget) return
    const preset = getPreset(widget.type, size)
    widget.layout = {
      ...widget.layout,
      w: preset.w,
      h: preset.h,
      minW: preset.minW,
      minH: preset.minH,
    }
    dashboard.updatedAt = nowIso()
    writeState()
  }

  function updateLayout(
    accountId: string,
    dashboardId: string,
    layout: Array<{ i: string; x: number; y: number; w: number; h: number }>,
  ) {
    const dashboard = getDashboardById(accountId, dashboardId)
    if (!dashboard) return
    const layoutById = new Map(layout.map((entry) => [entry.i, entry]))

    dashboard.widgets = dashboard.widgets.map((widget) => {
      const nextLayout = layoutById.get(widget.id)
      if (!nextLayout) return widget
      return {
        ...widget,
        layout: {
          ...widget.layout,
          x: nextLayout.x,
          y: nextLayout.y,
          w: nextLayout.w,
          h: nextLayout.h,
        },
      }
    })

    dashboard.updatedAt = nowIso()
    writeState()
  }

  function openWidgetEditor(draft: DashboardWidgetDraft) {
    widgetEditorDraft.value = deepClone(draft)
  }

  function closeWidgetEditor() {
    widgetEditorDraft.value = null
  }

  function openWidgetEditorForWidget(accountId: string, dashboardId: string, widgetId: string) {
    const dashboard = getDashboardById(accountId, dashboardId)
    const widget = dashboard?.widgets.find((entry) => entry.id === widgetId)
    if (!dashboard || !widget) return

    openWidgetEditor({
      dashboardId,
      widgetId: widget.id,
      type: widget.type,
      title: widget.title,
      subtitle: widget.subtitle,
      dataSource: widget.dataSource,
      metricId: widget.metricId,
      dimension: widget.dimension,
      chartVariant: widget.chartVariant,
      filters: widget.filters,
      query: widget.query,
      drilldown: widget.drilldown,
      layout: widget.layout,
      aiProvenance: widget.aiProvenance,
    })
  }

  const dashboards = computed(() => dashboardsByAccount.value)

  return {
    dashboards,
    widgetEditorDraft,
    ensureAccountDashboards,
    getDashboardsForAccount,
    getDashboardById,
    getDefaultDashboard,
    getLastViewedDashboard,
    createDashboard,
    renameDashboard,
    updateDashboard,
    duplicateDashboard,
    deleteDashboard,
    setDefaultDashboard,
    toggleFavorite,
    markVisited,
    bulkDelete,
    bulkDuplicate,
    resetSystemDashboard,
    updateDashboardFilters,
    addWidget,
    updateWidget,
    removeWidget,
    refreshDashboard,
    refreshWidget,
    resizeWidget,
    updateLayout,
    openWidgetEditor,
    closeWidgetEditor,
    openWidgetEditorForWidget,
    addWidgetBlocker,
  }
})
