<script setup lang="ts">
// The widget builder: finish the sentence that says what the widget shows, choose its chart by looking, and
// read what the figures say, with the card in the middle as it will look on the dashboard. What goes with
// what is decided in src/widgetBuilder/; how the page looks, in docs/design/VISUAL_DNA.md.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpBuilderShell from '@/components/MpBuilderShell.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import ChartTiles from '@/components/dashboards/builder/ChartTiles.vue'
import WidgetFigures from '@/components/dashboards/builder/WidgetFigures.vue'
import WidgetSentence from '@/components/dashboards/builder/WidgetSentence.vue'
import DashboardWidgetCard from '@/components/dashboards/DashboardWidgetCard.vue'
import DashboardTableWidget from '@/components/dashboards/widgets/DashboardTableWidget.vue'
import { WIDGET_SIZES, detectSize, getPreset, type WidgetSize } from '@/components/dashboards/widgetSizePresets'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { addBlockerMessage } from '@/davinci/widgetRequest'
import { useChartTheme } from '@/plugins/chartPalette'
import { useAccountsStore } from '@/stores/useAccounts'
import { useDashboardsStore } from '@/stores/useDashboards'
import { useWidgetFactsStore } from '@/stores/useWidgetFacts'
import { getMetricDescriptor, getWidgetDescriptor, isDashboardSourceAvailable } from '@/stores/dashboards/metricCatalog'
import { getDateWindow, rangeText } from '@/stores/dashboards/period'
import { DASHBOARD_RANGE_LABELS } from '@/stores/dashboards/rangeLabels'
import type { DashboardMetricId, DashboardWidget, DashboardWidgetDraft } from '@/stores/dashboards/types'
import { needsTable } from '@/widgetBuilder/finding'
import { WIDGET_LIBRARY } from '@/stores/dashboards/widgetLibrary'
import { queryFromDraft } from '@/widgetBuilder/fromMetric'
import {
  BUILDER_SOURCES,
  CHARTS,
  COLOR_COUNT,
  SOURCE_IDS,
  canPickColor,
  chartsFor,
  drawnAs,
  filterText,
  finished,
  isFilled,
  newQuery,
  settle,
  titleOf,
  type WidgetQuery,
} from '@/widgetBuilder/query'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const accounts = useAccountsStore()
const dashboards = useDashboardsStore()
const facts = useWidgetFactsStore()

// ── Which dashboard, and which widget ────────────────────────────────────────
const accountId = computed(() => String(route.params.accountId))
const account = computed(() => accounts.accounts.find((entry) => entry.id === accountId.value))
if (account.value && accountId.value !== accounts.activeId) accounts.switchTo(accountId.value)
const dashboard = computed(() => dashboards.getDashboardById(accountId.value, String(route.params.dashboardId)))
const editing = computed<DashboardWidget | undefined>(() => dashboard.value?.widgets.find((widget) => widget.id === route.params.widgetId))
const notFound = computed(() => !dashboard.value || (!!route.params.widgetId && !editing.value))
const backTo = computed(() => (dashboard.value?.isDefault || !dashboard.value
  ? { name: 'Dashboard', params: { accountId: accountId.value } }
  : { name: 'DashboardDetail', params: { accountId: accountId.value, dashboardId: dashboard.value.id } }))

/** The data of the clouds the account has. */
const sources = computed(() => SOURCE_IDS.filter((id) => isDashboardSourceAvailable(BUILDER_SOURCES[id].dataSource, account.value)))

/** A ready-made widget of the builder's own parts (`?ready=`). */
const ready = editing.value ? undefined : WIDGET_LIBRARY.find((entry) => entry.id === route.query.ready && entry.query)
/** Where it starts: the widget being edited, a ready-made one to change, or the first data the account has. */
function startingQuery(): WidgetQuery {
  if (editing.value) return settle(editing.value.query ?? queryFromDraft(editing.value) ?? newQuery('orders'))
  if (ready?.query) return settle(ready.query)
  const metric = getMetricDescriptor(route.query.from as DashboardMetricId)
  return (metric && queryFromDraft({ metricId: metric.id, type: metric.defaultWidgetType })) || newQuery(sources.value[0] ?? 'contacts')
}

const query = ref<WidgetQuery>(startingQuery())
/** Every choice goes through here, so what no longer fits is put right at once. */
function change(part: Partial<WidgetQuery>) {
  query.value = settle({ ...query.value, ...part })
}

// ── Name ─────────────────────────────────────────────────────────────────────
// The name and the line under it follow the choices until someone writes their own.
const ownTitle = ref<string | null>(ready?.title ?? (editing.value && editing.value.title !== titleOf(query.value) ? editing.value.title : null))
const ownSubtitle = ref<string | null>(editing.value?.subtitle && editing.value.subtitle !== filterText(query.value) ? editing.value.subtitle : null)
const title = computed(() => ownTitle.value?.trim() || titleOf(query.value))
const subtitle = computed(() => ownSubtitle.value?.trim() || filterText(query.value))
// A ready-made widget's name is nobody's own: once it shows something else, "Revenue attribution" is wrong.
if (ready || (editing.value && !editing.value.query)) {
  const unwatch = watch(() => titleOf(query.value), () => {
    if (ownTitle.value === (ready ?? editing.value)?.title) ownTitle.value = null
    if (ownSubtitle.value === editing.value?.subtitle) ownSubtitle.value = null
    unwatch()
  })
}

// ── Chart ────────────────────────────────────────────────────────────────────
const kinds = computed(() => chartsFor(query.value))
/** Why there is no chart to choose, when there is none. */
const chartNote = computed(() => {
  if (kinds.value.length > 1) return ''
  return query.value.by ? 'These figures have different units, so a table is the only way to show them together.' : 'Show it over time or by a field to choose a chart.'
})

// ── Color ────────────────────────────────────────────────────────────────────
const { theme: chartTheme } = useChartTheme()
/** The names of the dashboards' own palette; another one (`?chart=`) has none to give. */
const OCEAN = ['Blue', 'Gray', 'Cyan', 'Turquoise', 'Navy', 'Teal']
const colors = computed(() => chartTheme.value.series.slice(0, COLOR_COUNT)
  .map((value, place) => ({ value, name: (chartTheme.value.label === 'Ocean' && OCEAN[place]) || `Color ${place + 1}` })))

// ── Preview ──────────────────────────────────────────────────────────────────
const filters = computed(() => dashboard.value!.filters)
const datesLabel = computed(() => {
  if (!dashboard.value) return ''
  if (filters.value.rangePreset !== 'custom') return DASHBOARD_RANGE_LABELS[filters.value.rangePreset]
  const { currentStart, currentEnd } = getDateWindow(filters.value)
  return rangeText(currentStart, currentEnd)
})
const type = computed(() => CHARTS[query.value.chart].type)
/** Null: dragged to a size of its own on the dashboard, which it keeps. */
const size = ref<WidgetSize | null>(editing.value ? detectSize(editing.value.type, editing.value.layout.w, editing.value.layout.h) : 'M')
watch(type, () => { size.value ??= 'M' })
const box = computed(() => (size.value ? getPreset(type.value, size.value) : editing.value!.layout))
// The size it has on a dashboard in a usual window: a twelfth is about 100 wide, and the grid's rows are
// 44 with 20 between them (DashboardGrid.vue).
const frame = computed(() => ({ width: reading.value.nothing ? '100%' : `${box.value.w * 100}px`, height: `${box.value.h * 44 + (box.value.h - 1) * 20}px` }))
/** What is over and under the card keeps to its width, and has room for its controls beside a small one. */
const stageWidth = computed(() => (reading.value.nothing ? '100%' : `${Math.max(box.value.w * 100, 560)}px`))

const draft = computed<DashboardWidgetDraft>(() => {
  const kept = finished(query.value)
  const { dataSource, drilldown } = getWidgetDescriptor({ metricId: 'built', query: kept })!
  return {
    dashboardId: dashboard.value!.id,
    widgetId: editing.value?.id,
    metricId: 'built',
    ...drawnAs(kept),
    title: title.value,
    subtitle: subtitle.value || undefined,
    dataSource,
    drilldown,
    query: kept,
    aiProvenance: editing.value?.aiProvenance,
    layout: size.value ? (({ w, h, minW, minH }) => ({ w, h, minW, minH }))(getPreset(type.value, size.value)) : undefined,
  }
})
const preview = computed<DashboardWidget>(() => ({ ...draft.value, id: 'preview', layout: { x: 0, y: 0, ...box.value }, aiProvenance: undefined }))

// ── What the figures say ─────────────────────────────────────────────────────
const dates = computed(() => (query.value.range ? DASHBOARD_RANGE_LABELS[query.value.range] : datesLabel.value))
const reading = computed(() => facts.readingFor(query.value, filters.value))
const table = computed(() => facts.tableFor(query.value, filters.value))
/** The figures take a row of their own when they need the width, or when the card does. */
const stacked = computed(() => reading.value.nothing || !reading.value.side || box.value.w > 7)
const filtered = computed(() => query.value.filters.some(isFilled))
const emptyTitle = computed(() => (filtered.value ? 'Nothing matches these filters' : `No ${BUILDER_SOURCES[query.value.source].label.toLowerCase()} in this period`))

// ── Keep ─────────────────────────────────────────────────────────────────────
const blocker = computed(() => (editing.value || !dashboard.value ? null : dashboards.addWidgetBlocker(accountId.value, draft.value)))
const snapshot = () => (dashboard.value ? JSON.stringify([draft.value, size.value]) : '')
const start = snapshot()
const isDirty = computed(() => snapshot() !== start)
const { confirmLeave, allowNextLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(isDirty, {
  title: 'Leave the widget builder?',
  message: 'This widget has changes that are not on the dashboard yet. Leaving now will discard them.',
})

function save() {
  const name = dashboard.value!.name
  let id = editing.value?.id
  if (id) dashboards.updateWidget(accountId.value, draft.value)
  else id = dashboards.addWidget(accountId.value, draft.value)?.id
  if (!id) return
  toast.success(editing.value ? `${title.value} saved.` : `${title.value} added to ${name}.`)
  allowNextLeave()
  // The dashboard brings the widget into view: a new one is under all the others.
  router.push({ ...backTo.value, state: { showWidget: id } })
}
</script>

<template>
  <div v-if="notFound" class="mp-frame-fill d-flex flex-column justify-center">
    <MpErrorState
      emphasis="prominent"
      illustration="widget-missing"
      title="Widget not found"
      description="It was removed from the dashboard, or the link is wrong."
      action-label="Back to the dashboard"
      action-icon="arrow-left"
      :heading-level="1"
      @action="router.push(backTo)"
    />
  </div>

  <MpBuilderShell
    v-else
    :back-to="backTo"
    back-label="Back to the dashboard"
    :title="editing ? 'Edit widget' : 'New widget'"
    :subtitle="dashboard!.name"
    :dirty="isDirty"
    :hide-status="!editing"
    wide-only
    narrow-illustration="small-screen"
  >
    <template #actions>
      <v-btn variant="text" class="text-none widget-builder__act" :to="backTo">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none widget-builder__act" :disabled="!!blocker" @click="save">
        {{ editing ? 'Save changes' : 'Add to dashboard' }}
      </v-btn>
    </template>

    <div class="widget-builder" :style="{ '--widget-height': frame.height, '--stage-width': stageWidth }">
      <div class="widget-builder__band">
        <MpAlert v-if="blocker" tone="warning" title="This widget can’t be added">{{ addBlockerMessage(blocker) }}</MpAlert>
        <WidgetSentence v-model="query" :sources="sources" :dashboard-dates="datesLabel" :filters="filters" />
      </div>

      <div class="widget-builder__desk" :class="{ 'widget-builder__desk--stacked': stacked }">
        <section class="widget-builder__charts" aria-labelledby="widget-charts">
          <h2 id="widget-charts" class="mp-section-title widget-builder__heading">Show it as</h2>
          <ChartTiles v-if="kinds.length > 1" :model-value="query.chart" :kinds="kinds" :sizes="reading.sketch" :by="query.by" @update:model-value="(chart) => change({ chart })" />
          <p v-else class="text-body-2 text-medium-emphasis mb-0">{{ chartNote }}</p>
        </section>

        <section class="widget-builder__stage" aria-labelledby="widget-card">
          <div class="widget-builder__heading">
            <h2 id="widget-card" class="mp-section-title">On your dashboard</h2>
            <div class="widget-builder__look">
              <template v-if="canPickColor(query)">
                <span class="text-body-2 text-medium-emphasis me-1" aria-hidden="true">Color</span>
                <div class="widget-builder__colors" role="group" aria-label="Color">
                  <button
                    v-for="(color, place) in colors"
                    :key="place"
                    type="button"
                    class="widget-builder__color"
                    :style="{ '--swatch': color.value }"
                    :aria-label="color.name"
                    :title="color.name"
                    :aria-pressed="(query.color ?? 0) === place"
                    @click="change({ color: place || null })"
                  />
                </div>
              </template>
              <span class="text-body-2 text-medium-emphasis" aria-hidden="true">Size</span>
              <MpSegmentedControl v-model="size" :items="WIDGET_SIZES.map((value) => ({ value, label: value }))" size="sm" ariaLabel="Size on the dashboard" />
            </div>
          </div>
          <div class="widget-builder__frame" :style="frame">
            <v-card v-if="reading.nothing" flat border rounded="lg" class="widget-builder__nothing">
              <MpEmptyState
                emphasis="prominent"
                illustration="no-matches"
                :heading-level="3"
                :title="emptyTitle"
                :description="`${filtered ? 'Loosen a filter or choose' : 'Choose'} a longer period. You can also add the widget as it is: it fills in when something matches.`"
              />
              <!-- Outlined: the one solid button on the page adds the widget. -->
              <v-btn v-if="filtered" variant="outlined" class="text-none widget-builder__loosen" @click="change({ filters: [] })">Remove the filters</v-btn>
            </v-card>
            <!-- Made anew for another kind of chart: Apex cannot turn one into the other. -->
            <DashboardWidgetCard v-else :key="query.chart" :account-id="accountId" :widget="preview" :filters="filters" preview :show-actions="false" />
          </div>
          <MpFormGrid :cols="2">
            <v-text-field :model-value="ownTitle ?? title" label="Title" maxlength="80" @update:model-value="(text: string) => { ownTitle = text }" @blur="ownTitle = ownTitle?.trim() || null" />
            <v-text-field
              :model-value="ownSubtitle ?? subtitle"
              label="Subtitle"
              maxlength="120"
              hint="Shows your filters until you write your own."
              persistent-hint
              @update:model-value="(text: string) => { ownSubtitle = text }"
              @blur="ownSubtitle = ownSubtitle?.trim() || null"
            />
          </MpFormGrid>
        </section>

        <WidgetFigures v-if="!reading.nothing" class="widget-builder__figures" :finding="reading.finding" :dates="dates" :side="reading.side" :table="table" />
        <v-card v-if="!reading.nothing && reading.side && needsTable(query)" flat border rounded="lg" class="widget-builder__table mp-card-inset">
          <h2 class="mp-section-title mb-3">Row by row</h2>
          <DashboardTableWidget :data="table" />
        </v-card>
      </div>
    </div>
  </MpBuilderShell>

  <MpConfirmDialog v-model="confirmLeave" danger :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" cancel-label="Keep editing" @confirm="discardAndLeave" />
</template>

<style scoped>
.widget-builder {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  background: var(--mp-canvas-bed);
  container-type: inline-size;
}

.widget-builder__band {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  padding: var(--mp-space-20) var(--mp-space-32);
  border-block-end: 1px solid var(--border-subtle);
  background: var(--surface-primary);
}

.widget-builder__desk {
  display: grid;
  /* The card's column is as wide as the card, so the figures stand next to it in any window. */
  grid-template: 'charts stage figures' auto '. table table' auto / 208px minmax(0, var(--stage-width)) minmax(300px, 1fr);
  align-items: start;
  gap: var(--mp-space-24);
  padding: var(--mp-space-20) var(--mp-space-32) var(--mp-space-32);
}

.widget-builder__desk--stacked {
  grid-template: 'charts stage' auto '. figures' auto '. table' auto / 208px minmax(0, 1fr);
}

.widget-builder__charts {
  grid-area: charts;
}

.widget-builder__stage {
  display: flex;
  grid-area: stage;
  flex-direction: column;
  gap: var(--mp-space-12);
  min-width: 0;
  max-width: var(--stage-width);
}

/* Beside the card it ends where the card ends: the card, and the line of headings over it. */
.widget-builder__figures {
  grid-area: figures;
  min-width: 0;
  max-width: 480px;
  max-height: calc(var(--widget-height) + var(--mp-component-segmented-height-sm) + var(--mp-space-12));
}

.widget-builder__desk--stacked > .widget-builder__figures {
  max-width: var(--stage-width);
  max-height: none;
}

.widget-builder__table {
  grid-area: table;
  min-width: 0;
}

/* The headings share a line across the columns, whatever stands beside them. */
.widget-builder__heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  min-height: var(--mp-component-segmented-height-sm);
}

.widget-builder__charts > .widget-builder__heading {
  margin-block-end: var(--mp-space-12);
}

.widget-builder__look {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
}

/* A DashboardWidgetCard sizes its chart from its own body, so its frame needs a definite height. */
.widget-builder__frame {
  max-width: 100%;
}

.widget-builder__nothing {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: max-content;
  padding-block-end: var(--mp-space-32);
}

/* Under its message, not under the room the empty state keeps for itself. */
.widget-builder__loosen {
  margin-block-start: calc(var(--mp-space-24) * -1);
}

.widget-builder__colors {
  display: flex;
  gap: var(--mp-space-8);
  margin-inline-end: var(--mp-space-12);
}

.widget-builder__color {
  width: var(--mp-space-24);
  height: var(--mp-space-24);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-chip-radius);
  background: var(--swatch, var(--surface-primary));
  cursor: pointer;
}

.widget-builder__color:hover {
  outline: 2px solid var(--border-subtle);
  outline-offset: 2px;
}

.widget-builder__color[aria-pressed='true'],
.widget-builder__color:focus-visible {
  outline: 2px solid var(--accent-default);
  outline-offset: 2px;
}

@container (max-width: 1180px) {
  .widget-builder__desk {
    grid-template: 'charts stage' auto '. figures' auto '. table' auto / 208px minmax(0, 1fr);
  }

  .widget-builder__desk > .widget-builder__figures {
    max-width: var(--stage-width);
  }
}

/* A tablet: the charts in a row above the card, and everything in one column. */
@container (max-width: 860px) {
  .widget-builder__desk,
  .widget-builder__desk--stacked {
    grid-template: 'charts' auto 'stage' auto 'figures' auto 'table' auto / minmax(0, 1fr);
  }

  .widget-builder__charts {
    --chart-tile-basis: auto;
  }
}

/* Where MpBuilderShell asks for a larger screen, there is no widget in sight to add. */
@media (max-width: 743px) {
  .widget-builder__act {
    display: none;
  }
}
</style>
