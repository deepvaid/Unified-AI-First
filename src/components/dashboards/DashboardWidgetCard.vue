<script setup lang="ts">
import { computed, inject, provide, ref, toRef } from 'vue'
import { useRouter } from 'vue-router'
import { CHART_PALETTE_OVERRIDE, WIDGET_THEME_OVERRIDES, useChartTheme } from '@/plugins/chartPalette'
import { useWidgetData } from '@/composables/useWidgetData'
import { useStaggeredValue } from '@/composables/useStaggeredValue'
import { useElementSize } from '@/composables/useElementSize'
import { useLiveAgo } from '@/composables/useRelativeTime'
import { rowsOfWidget } from '@/stores/dashboards/widgetCsv'
import { downloadCsv } from '@/utils/exportCsv'
import { reportQueryOf } from '@/utils/reportDates'
import { DASHBOARD_SOURCE_META, getWidgetDescriptor } from '@/stores/dashboards/metricCatalog'
import { comparedWith, getDateWindow, rangeText } from '@/stores/dashboards/period'
import { DASHBOARD_RANGE_LABELS, TIME_BASIS_LABELS } from '@/stores/dashboards/rangeLabels'
import { BUILDER_SOURCES, canPickColor, filterText, measuresOf } from '@/widgetBuilder/query'
import type { DashboardAttentionItem, DashboardFilterState, DashboardInsightItem, DashboardWidget } from '@/stores/dashboards/types'
import MpSourceCloudChip from '@/components/MpSourceCloudChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import DvOrbitOrb from '@/components/copilot/voice/DvOrbitOrb.vue'
import { detectSize, type WidgetSize } from './widgetSizePresets'
import DashboardChartWidget from './widgets/DashboardChartWidget.vue'
import DashboardKpiWidget from './widgets/DashboardKpiWidget.vue'
import DashboardPieWidget from './widgets/DashboardPieWidget.vue'
import DashboardActivityWidget from './widgets/DashboardActivityWidget.vue'
import DashboardAttentionWidget from './widgets/DashboardAttentionWidget.vue'
import DashboardInsightsWidget from './widgets/DashboardInsightsWidget.vue'
import DashboardTableWidget from './widgets/DashboardTableWidget.vue'
import DashboardMetricExplorerWidget from './widgets/DashboardMetricExplorerWidget.vue'
import DashboardFunnelWidget from './widgets/DashboardFunnelWidget.vue'
import DashboardDonutWidget from './widgets/DashboardDonutWidget.vue'
import DashboardGaugeWidget from './widgets/DashboardGaugeWidget.vue'
import DashboardBarListWidget from './widgets/DashboardBarListWidget.vue'
import DashboardPaletteWidget from './widgets/DashboardPaletteWidget.vue'
import DashboardStackedBarWidget from './widgets/DashboardStackedBarWidget.vue'
import DashboardBreakdownWidget from './widgets/DashboardBreakdownWidget.vue'
import DashboardTabsWidget from './widgets/DashboardTabsWidget.vue'
import DashboardHeatmapWidget from './widgets/DashboardHeatmapWidget.vue'
import DashboardWidgetAbout from './DashboardWidgetAbout.vue'
import DashboardWidgetActionMenu from './DashboardWidgetActionMenu.vue'

const props = withDefaults(defineProps<{
  accountId: string
  widget: DashboardWidget
  filters: DashboardFilterState
  /** Grid context: reveals the drag grip on hover (layout is always directly editable). */
  draggable?: boolean
  /** Which ways the menu can still move the card in its dashboard. Leave it out where cards cannot be moved. */
  movable?: { earlier: boolean; later: boolean }
  preview?: boolean
  showActions?: boolean
}>(), {
  draggable: false,
  movable: undefined,
  preview: false,
  showActions: true,
})

const emit = defineEmits<{
  expand: [widgetId: string]
  edit: [widgetId: string]
  refresh: [widgetId: string]
  remove: [widgetId: string]
  move: [by: -1 | 1]
  resize: [payload: { widgetId: string; size: WidgetSize }]
  setHeight: [payload: { widgetId: string; h: number }]
}>()

const router = useRouter()
const bodyEl = ref<HTMLElement | null>(null)

// Per-widget theme override: a page may provide a metricId-keyed map (today only
// the /dashboard-gradient emboss POC). A matching entry becomes this widget's
// CHART_PALETTE_OVERRIDE; everywhere else the computed is undefined and the
// widgets fall back to the global theme.
const widgetThemeOverrides = inject(WIDGET_THEME_OVERRIDES, undefined)
// A widget from the builder can have one color of its own. Its bars have one in any case: a ready-made
// chart colors each bar by its place, which runs out of colors with the twenty a built one can have.
const { theme: chartTheme } = useChartTheme()
const builtTheme = computed(() => {
  const { query } = props.widget
  if (!query || !canPickColor(query) || (query.color === null && query.chart !== 'bar' && query.chart !== 'column')) return undefined
  const { series } = chartTheme.value
  return { ...chartTheme.value, series: series.map(() => series[query.color ?? 0] ?? series[0]!) }
})
provide(CHART_PALETTE_OVERRIDE, computed(() => builtTheme.value ?? widgetThemeOverrides?.value?.[props.widget.metricId]))

// Trend/Compare toggle for the channel-trend widget: "Compare" renders the same
// generated channel data as one bar per channel. Card-local view state only —
// the persisted widget config stays `timeseries`.
const supportsChannelToggle = computed(() => props.widget.metricId === 'demo_channel_trend')
const channelMode = ref<'trend' | 'compare'>(props.widget.type === 'bar' ? 'compare' : 'trend')
const effectiveWidget = computed<DashboardWidget>(() => (
  supportsChannelToggle.value && channelMode.value === 'compare'
    ? { ...props.widget, type: 'bar', chartVariant: undefined }
    : props.widget
))

// A change of date range reaches the cards one at a time, the ones on screen first: all of them
// recomputing and eight charts redrawing in one update held the page for about a second. The
// card's labels follow the same value, so they never name a range its figures do not show yet.
const dashboardFilters = useStaggeredValue(() => props.filters, () => bodyEl.value)
/** The dates on the card: the dashboard's, or a built widget's own. */
const filters = computed<DashboardFilterState>(() => {
  const range = props.widget.query?.range
  return range ? { ...dashboardFilters.value, rangePreset: range } : dashboardFilters.value
})
const { data } = useWidgetData(effectiveWidget, filters)
const { size: bodySize } = useElementSize(bodyEl)

const currentSize = computed<WidgetSize | null>(() => detectSize(props.widget.type, props.widget.layout.w, props.widget.layout.h))
const isCompactHeight = computed(() => bodySize.value.height > 0 && bodySize.value.height < 128)
const isKpiWidget = computed(() => data.value.kind === 'kpi')
// These types render their own top row (KPI strip / tab bar / collapse toggle),
// so the standard card header is suppressed and the floating actions overlay
// (drag grip + menu) is used instead — same treatment as KPI cards.
const bespokeHeader = computed(() => ['metric_explorer', 'tabs', 'attention'].includes(props.widget.type))
const hasFloatingActions = computed(() => !props.preview && props.showActions)
const metricDescriptor = computed(() => getWidgetDescriptor(props.widget))
const metricIcon = computed(() => metricDescriptor.value?.icon ?? '')
const GRAIN_LABELS = { hourly: 'Hourly', daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' }
const kpiComparisonLabel = computed(() => {
  const { short } = comparedWith(filters.value, getDateWindow(filters.value))
  return short && `vs ${short}`
})
// What the card covers instead of the dashboard's dates, for a widget that does not follow them —
// "Last 30 days" over an all-time list, or over the last 7 campaign sends, was a lie.
const basisLabel = computed(() => {
  const ownRange = props.widget.query?.range
  if (ownRange) return DASHBOARD_RANGE_LABELS[ownRange]
  const basis = metricDescriptor.value?.timeBasis
  if (!basis) return ''
  if (basis === 'sends' && data.value.kind === 'series') return `Last ${data.value.labels.length} sends`
  if (props.widget.metricId === 'marketing_top_campaigns') return 'All time · by revenue'
  return TIME_BASIS_LABELS[basis]
})
/** The dashboard's dates in words: a custom range by the dates themselves. */
const rangeLabel = computed(() => {
  if (filters.value.rangePreset !== 'custom') return DASHBOARD_RANGE_LABELS[filters.value.rangePreset]
  const { currentStart, currentEnd } = getDateWindow(filters.value)
  return rangeText(currentStart, currentEnd)
})
// The card's line under its title: what it covers, then what a point stands for and what it is
// compared with, both as the data has them and not as the date menu asked.
const widgetSubtitle = computed(() => {
  const grain = data.value.kind === 'series' && data.value.grain ? GRAIN_LABELS[data.value.grain] : ''
  const against = 'comparedWith' in data.value && data.value.comparedWith ? `compared to ${data.value.comparedWith}` : ''
  const note = [grain, against].filter(Boolean).join(', ')
  // Dates of its own are always said, beside what the widget was narrowed to.
  const own = props.widget.query?.range ? basisLabel.value : ''
  const covers = [own, props.widget.subtitle].filter(Boolean).join(' · ') || basisLabel.value || (grain ? '' : rangeLabel.value)
  if (!covers || !note) return covers || note
  return `${covers} · ${note.charAt(0).toLowerCase()}${note.slice(1)}`
})
// A KPI card has no line under its title: it names what it covers only when that is not the dates on
// screen, and its title does not say so already ("Sales Today").
const kpiBasis = computed(() => {
  const label = basisLabel.value
  const { query, subtitle } = props.widget
  // Its own dates first: the line is one line long, and what it is filtered by can be cut.
  if (query) return [query.range !== dashboardFilters.value.rangePreset && label, subtitle].filter(Boolean).join(' · ')
  // "Yesterday $2,527" under a figure says it is today's.
  if (metricDescriptor.value?.timeBasis === 'today' && data.value.kind === 'kpi' && data.value.delta !== null) return ''
  const said = label === rangeLabel.value || props.widget.title.toLowerCase().includes(label.toLowerCase())
  return said ? '' : label
})
const isDataEmpty = computed(() => {
  if (data.value.kind === 'table') return data.value.rows.length === 0
  if (data.value.kind === 'series') return data.value.labels.length === 0 || data.value.series.every((series) => series.data.length === 0)
  if (data.value.kind === 'donut') return data.value.segments.every((segment) => segment.value === 0)
  if (data.value.kind === 'bar_list' || data.value.kind === 'breakdown') return data.value.rows.length === 0
  return false
})

const sourceMeta = computed(() => DASHBOARD_SOURCE_META[props.widget.dataSource])
const lastRefreshedAt = toRef(() => props.widget.lastRefreshedAt)
const updatedLabel = useLiveAgo(lastRefreshedAt)

/** The report opens on the days the card shows, unless the card has days of its own that no report can be set to. */
function openDrilldown() {
  const { routeName } = props.widget.drilldown
  const followsDates = !!props.widget.query || !metricDescriptor.value?.timeBasis
  router.push({
    name: routeName,
    params: { accountId: props.accountId },
    query: followsDates ? reportQueryOf(routeName, filters.value) : undefined,
  })
}

const csv = computed(() => rowsOfWidget(props.widget.title, data.value))
function download() {
  if (!csv.value) return
  const { columns, rows } = csv.value
  downloadCsv(`${props.widget.title} - ${covered.value}`.replace(/[\\/:*?"<>|]+/g, ' '), rows, columns.map((title, at) => ({ title, value: (row) => row[at] })))
}

const aboutOpen = ref(false)
const covered = computed(() => basisLabel.value || rangeLabel.value)
/** What it counts: a built widget says each of its figures, a ready-made one has it in the catalogue. */
const description = computed(() => {
  const { query } = props.widget
  if (!query) return metricDescriptor.value?.description ?? ''
  return measuresOf(query).map((measure) => `${measure.label}: ${measure.help.charAt(0).toLowerCase()}${measure.help.slice(1)}.`).join(' ')
})
const aboutFacts = computed(() => {
  const { query } = props.widget
  const against = comparedWith(filters.value, getDateWindow(filters.value)).long
  const compares = data.value.kind === 'kpi' ? data.value.delta !== null : 'comparedWith' in data.value && !!data.value.comparedWith
  return [
    { label: 'Comes from', value: query ? BUILDER_SOURCES[query.source].label : sourceMeta.value.label },
    ...(query && filterText(query) ? [{ label: 'Only', value: filterText(query) }] : []),
    { label: 'Covers', value: covered.value },
    ...(compares && against ? [{ label: 'Compared with', value: against }] : []),
    { label: 'Updated', value: updatedLabel.value || 'just now' },
  ]
})

function handleItemAction(item: DashboardAttentionItem | DashboardInsightItem) {
  router.push({
    name: item.routeName,
    params: { accountId: props.accountId },
    query: 'query' in item ? item.query : undefined,
  })
}

function chooseSize(size: WidgetSize) {
  emit('resize', { widgetId: props.widget.id, size })
}

// Attention banner collapse: shrink the grid row to just the summary row and
// restore the pre-collapse height on expand (vertical-compact reflows the rest).
const COLLAPSED_H = 1
const expandedHeight = ref<number | null>(null)

function handleAttentionCollapse(collapsed: boolean) {
  if (props.preview) return
  if (collapsed) {
    expandedHeight.value = props.widget.layout.h
    emit('setHeight', { widgetId: props.widget.id, h: COLLAPSED_H })
  } else {
    emit('setHeight', { widgetId: props.widget.id, h: expandedHeight.value ?? 6 })
    expandedHeight.value = null
  }
}
</script>

<template>
  <!-- The card itself (surface, header, grip and kebab, footer band) is the design system's
       MpWidgetCard; this component gives it the widget's data. KPI, tabs, metric explorer and
       attention widgets draw their own top row, so their card is flush. -->
  <MpWidgetCard
    :title="widget.title"
    :subtitle="widgetSubtitle"
    :flush="isKpiWidget || bespokeHeader"
    :draggable="draggable"
    class="dashboard-widget-card"
    :data-widget-metric="widget.metricId"
    :class="{
      'dashboard-widget-card--preview': preview,
      'dashboard-widget-card--draggable': draggable,
      'dashboard-widget-card--kpi': isKpiWidget,
      'dashboard-widget-card--bespoke': bespokeHeader,
      'dashboard-widget-card--attention': widget.type === 'attention',
      'dashboard-widget-card--has-actions': hasFloatingActions,
      'dashboard-widget-drag': draggable && isKpiWidget,
    }"
  >
    <template v-if="widget.type === 'insights'" #lead>
      <DvOrbitOrb :size="14" :speed="1" class="dashboard-widget-card__orb" />
    </template>

    <template v-if="widget.aiProvenance" #title-append>
      <v-tooltip
        location="top"
        :text="widget.aiProvenance.prompt ? `Made by Da Vinci · From prompt: “${widget.aiProvenance.prompt}”` : 'Made by Da Vinci'"
      >
        <template #activator="{ props: tipProps }">
          <span v-bind="tipProps" class="dashboard-widget-card__davinci-chip">
            <v-icon size="11">sparkles</v-icon>
            Da Vinci
          </span>
        </template>
      </v-tooltip>
    </template>

    <template v-if="supportsChannelToggle && !preview" #actions>
      <v-btn-toggle
        v-model="channelMode"
        mandatory
        density="compact"
        variant="outlined"
        divided
        class="dashboard-widget-card__view-toggle"
        aria-label="Online revenue by source view"
      >
        <v-btn value="trend" size="small">Trend</v-btn>
        <v-btn value="compare" size="small">Compare</v-btn>
      </v-btn-toggle>
    </template>

    <template v-if="hasFloatingActions" #menu>
      <DashboardWidgetActionMenu
        :current-size="currentSize"
        :movable="movable"
        @expand="emit('expand', widget.id)"
        @edit="emit('edit', widget.id)"
        :downloadable="!!csv"
        @view-report="openDrilldown"
        @download="download"
        @about="aboutOpen = true"
        @move="emit('move', $event)"
        @resize="chooseSize"
        @remove="emit('remove', widget.id)"
      />
    </template>

    <DashboardWidgetAbout v-if="hasFloatingActions" v-model="aboutOpen" :title="widget.title" :description="description" :facts="aboutFacts" />
    <div
      ref="bodyEl"
      class="dashboard-widget-card__body"
    >
      <div v-if="isDataEmpty" class="dashboard-widget-card__empty">
        <div class="dashboard-widget-card__empty-icon">
          <v-icon size="22">{{ sourceMeta.icon }}</v-icon>
        </div>
        <div class="dashboard-widget-card__empty-title">
          No {{ sourceMeta.label.toLowerCase() }} data available
        </div>
        <div class="dashboard-widget-card__empty-sub">
          {{ widget.title }} has nothing to display for the selected range. Try a different period or refresh.
        </div>
        <v-btn
          v-if="!preview"
          variant="tonal"
          size="small"
          prepend-icon="refresh-cw"
          class="dashboard-widget-card__empty-cta"
          @click="emit('refresh', widget.id)"
        >
          Refresh
        </v-btn>
      </div>
      <DashboardKpiWidget
        v-else-if="data.kind === 'kpi'"
        :data="data"
        :compact="isCompactHeight"
        :title="widget.title"
        :subtitle="kpiBasis"
        :comparison-label="data.comparisonLabel ?? kpiComparisonLabel"
        :lower-is-better="metricDescriptor?.lowerIsBetter"
        :icon="metricIcon"
        :ai-generated="!!widget.aiProvenance"
        :data-source="widget.dataSource"
        :show-view-report="widget.dataSource === 'retail'"
        :downloadable="!!csv"
        @view-report="openDrilldown"
        @download="download"
        @about="aboutOpen = true"
      />
      <DashboardPieWidget
        v-else-if="data.kind === 'series' && widget.type === 'pie'"
        :data="data"
        :height="bodySize.height"
      />
      <DashboardChartWidget
        v-else-if="data.kind === 'series'"
        :data="data"
        :widget-type="effectiveWidget.type as 'timeseries' | 'bar'"
        :chart-variant="effectiveWidget.chartVariant"
        :height="bodySize.height"
      />
      <DashboardActivityWidget
        v-else-if="data.kind === 'activity'"
        :data="data"
      />
      <DashboardAttentionWidget
        v-else-if="data.kind === 'attention'"
        :data="data"
        @action="handleItemAction"
        @collapse="handleAttentionCollapse"
      />
      <DashboardInsightsWidget
        v-else-if="data.kind === 'insights'"
        :data="data"
        @action="handleItemAction"
      />
      <DashboardMetricExplorerWidget
        v-else-if="data.kind === 'metric_explorer'"
        :data="data"
      />
      <DashboardFunnelWidget
        v-else-if="data.kind === 'funnel'"
        :data="data"
      />
      <DashboardDonutWidget
        v-else-if="data.kind === 'donut'"
        :data="data"
      />
      <DashboardGaugeWidget
        v-else-if="data.kind === 'gauge'"
        :data="data"
      />
      <DashboardBarListWidget
        v-else-if="data.kind === 'bar_list'"
        :data="data"
      />
      <DashboardBreakdownWidget
        v-else-if="data.kind === 'breakdown'"
        :data="data"
        @drilldown="openDrilldown"
      />
      <DashboardPaletteWidget
        v-else-if="data.kind === 'palette'"
        :data="data"
      />
      <DashboardStackedBarWidget
        v-else-if="data.kind === 'stacked_bar'"
        :data="data"
      />
      <DashboardTabsWidget
        v-else-if="data.kind === 'tabs'"
        :data="data"
        @drilldown="openDrilldown"
      />
      <DashboardHeatmapWidget
        v-else-if="data.kind === 'heatmap'"
        :data="data"
      />
      <DashboardTableWidget
        v-else
        :data="data"
      />
    </div>

    <!-- The attention banner has no footer at all (design reference): items span
         clouds and carry their own timestamps, and the collapsed state must be a
         single tight row. -->
    <template v-if="!isKpiWidget && data.kind !== 'attention'" #footer>
      <MpSourceCloudChip :data-source="widget.dataSource" size="md" />
      <span v-if="updatedLabel" class="dashboard-widget-card__updated">
        <v-icon size="12">clock</v-icon>
        Updated {{ updatedLabel }}
      </span>
    </template>
  </MpWidgetCard>
</template>

<style scoped lang="scss">
/* The card's surface, header, grip and kebab, and footer band are MpWidgetCard's. What is here is
   what this component puts inside it. */

/* A KPI tile is picked up anywhere on it, not only by a handle. */
.dashboard-widget-card--draggable.dashboard-widget-drag {
  cursor: grab;
}

.dashboard-widget-card--preview {
  border-style: dashed;
}

.dashboard-widget-card__davinci-chip {
  display: inline-flex;
  align-items: center;
  /* On the shared chip ramp (`component.chip.*`), so this and the copy in
     DashboardKpiWidget cannot drift — they were 20/10.5px/0 8px here and
     18/10px/0 7px there. */
  gap: var(--mp-space-4);
  flex-shrink: 0;
  height: var(--mp-component-chip-height-sm);
  padding: 0 var(--mp-component-chip-paddingInline);
  border-radius: var(--mp-radius-full);
  background: var(--dv-accent-soft);
  color: var(--dv-text-primary);
  border: 1px solid var(--dv-border);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: 0.02em;
  white-space: nowrap;
  cursor: default;
}

.dashboard-widget-card__davinci-chip :deep(.v-icon) {
  color: var(--dv-accent);
}

.dashboard-widget-card__orb {
  flex-shrink: 0;
}

.dashboard-widget-card__view-toggle {
  height: var(--mp-space-28);
  min-height: 0;
  border-color: var(--border-subtle);
  border-radius: var(--mp-component-chip-radius);
  overflow: hidden;
}

/* Every property the global VBtn default writes as an inline style
   (min-height, border-radius, font-size, padding-inline — see
   `maropostDefaults` in plugins/maropostTheme.ts) needs !important here:
   inline styles outrank scoped class rules, and 40px pills blow out the
   28px toggle. */
.dashboard-widget-card__view-toggle :deep(.v-btn) {
  width: auto !important;
  min-width: 0;
  height: var(--mp-space-24) !important;
  min-height: 0 !important;
  padding: 0 var(--mp-space-10) !important;
  border-radius: 0 !important;
  font-size: var(--mp-fontSize-12) !important;
  font-weight: var(--mp-fontWeight-semibold);
  text-transform: none;
  letter-spacing: 0;
  color: var(--muted);
}

.dashboard-widget-card__view-toggle :deep(.v-btn:first-child) {
  border-start-start-radius: var(--mp-radius-8) !important;
  border-end-start-radius: var(--mp-radius-8) !important;
}

.dashboard-widget-card__view-toggle :deep(.v-btn:last-child) {
  border-start-end-radius: var(--mp-radius-8) !important;
  border-end-end-radius: var(--mp-radius-8) !important;
}

.dashboard-widget-card__view-toggle :deep(.v-btn.v-btn--active) {
  background: var(--surface-secondary);
  color: var(--text-primary);
}

/* The widget fills what the card leaves it and is clipped to it: a chart takes its height from
   this box. It takes the card's bottom inset as its own padding, so a widget a few pixels taller
   than its cell runs into the inset before it is cut, as it always has. */
.dashboard-widget-card__body {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  margin-bottom: calc(var(--mp-widget-card-inset) * -1);
  padding-bottom: var(--mp-widget-card-inset);
  overflow: hidden;
}

/* A flush card has no inset to take. */
.dashboard-widget-card--kpi .dashboard-widget-card__body,
.dashboard-widget-card--bespoke .dashboard-widget-card__body {
  margin-bottom: 0;
  padding-bottom: 0;
}

/* Bespoke-header widgets render their own top-right controls ("View all",
   "Show", the last KPI cell) — inset them so the card's floating grip and kebab
   never sit on top of them.
   P4-2: these were hand-computed magic numbers (76 / 60). They are now DERIVED
   from the overlay's own three tokens, so moving the buttons or their gap moves
   the clearance with them. Two buttons + one gap + the right inset, plus a
   card-gap of breathing room. */
.dashboard-widget-card--bespoke.dashboard-widget-card--has-actions :deep(.tabs-widget__bar),
.dashboard-widget-card--bespoke.dashboard-widget-card--has-actions :deep(.attention-widget__toggle) {
  padding-right: calc(
    var(--mp-component-widget-actionInset)
    + (var(--mp-component-widget-actionSize) * 2)
    + var(--mp-component-widget-actionGap)
    + var(--mp-component-card-gapCompact)
  );
}

/* The last metric cell needs clearance for one button, not the pair. */
.dashboard-widget-card--bespoke.dashboard-widget-card--has-actions :deep(.mx__cell:last-child) {
  padding-right: calc(
    var(--mp-component-widget-actionInset)
    + var(--mp-component-widget-actionSize)
    + var(--mp-component-card-gapCompact)
  );
}

/* The attention banner's collapsed toggle row is much shorter than the other
   bespoke headers (a single compact line, not a KPI cell or tab bar) — the
   card's 12px offset sits too low against it, so re-center the grip/kebab
   against this specific row height instead. */
.dashboard-widget-card--attention {
  --mp-widget-card-tools-top: 1px;
}

.dashboard-widget-card__empty {
  display: flex;
  flex: 1 1 auto;
  /* Keeps an empty widget from collapsing to nothing inside its grid cell —
     a surface measure, not a spacing step. */
  min-height: 180px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  text-align: center;
  padding: var(--mp-component-state-padding);
  gap: var(--mp-component-state-gap);
}

.dashboard-widget-card__empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-space-40);
  height: var(--mp-space-40);
  border-radius: var(--mp-radius-full);
  background: var(--surface-secondary);
  color: var(--muted);
  margin-bottom: var(--mp-space-4);
}

.dashboard-widget-card__empty-title {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--text-primary);
}

.dashboard-widget-card__empty-sub {
  font-size: var(--mp-fontSize-13);
  color: var(--muted);
  /* A reading measure, not a spacing step. */
  max-width: 280px;
  line-height: 1.4;
}

.dashboard-widget-card__empty-cta {
  margin-top: var(--mp-component-card-gapCompact);
  text-transform: none;
}

.dashboard-widget-card__updated {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-4);
  /* Keeps "Updated …" right-aligned when the cloud chip is hidden (attention widget). */
  margin-left: auto;
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-medium);
  letter-spacing: 0.02em;
  color: var(--muted);
  white-space: nowrap;
}

.dashboard-widget-card__updated :deep(.v-icon) {
  color: var(--muted);
}
</style>
