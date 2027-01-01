<script setup lang="ts">
// The widget builder: choose the data, what to measure, how to split and filter it, and how to draw it,
// with the card beside it as it will look on the dashboard. What goes with what is decided in
// src/widgetBuilder/query.ts; this page only asks.
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpBuilderShell from '@/components/MpBuilderShell.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpSplitButton from '@/components/MpSplitButton.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import ChoiceTiles from '@/components/dashboards/builder/ChoiceTiles.vue'
import WidgetFilterRow from '@/components/dashboards/builder/WidgetFilterRow.vue'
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
import { queryFromDraft } from '@/widgetBuilder/fromMetric'
import {
  BUILDER_SOURCES,
  CHARTS,
  COLOR_COUNT,
  LIMITS,
  MAX_FILTERS,
  MAX_MEASURES,
  OWN_RANGES,
  SOURCE_IDS,
  TIME,
  canPickColor,
  canRank,
  canShowChange,
  chartsFor,
  filterText,
  finished,
  drawnAs,
  fieldOf,
  measureOf,
  newQuery,
  settle,
  splitsOf,
  titleOf,
  withSource,
  type BuilderFilter,
  type BuilderSource,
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
const sources = computed(() => SOURCE_IDS
  .filter((id) => isDashboardSourceAvailable(BUILDER_SOURCES[id].dataSource, account.value))
  .map((id) => ({ value: id, title: BUILDER_SOURCES[id].label, props: { subtitle: BUILDER_SOURCES[id].description, prependIcon: BUILDER_SOURCES[id].icon } })))

/** Where it starts: the widget being edited, a ready-made one to change (`?from=`), or the first data the account has. */
function startingQuery(): WidgetQuery {
  if (editing.value) return settle(editing.value.query ?? queryFromDraft(editing.value) ?? newQuery('orders'))
  const metric = getMetricDescriptor(route.query.from as DashboardMetricId)
  return (metric && queryFromDraft({ metricId: metric.id, type: metric.defaultWidgetType })) || newQuery(sources.value[0]?.value ?? 'contacts')
}

const query = ref<WidgetQuery>(startingQuery())
/** Every choice goes through here, so what no longer fits is put right at once. */
function change(part: Partial<WidgetQuery>) {
  query.value = settle({ ...query.value, ...part })
}

// ── Name ─────────────────────────────────────────────────────────────────────
// The name and the line under it follow the choices until someone writes their own.
const ownTitle = ref<string | null>(editing.value && editing.value.title !== titleOf(query.value) ? editing.value.title : null)
const ownSubtitle = ref<string | null>(editing.value?.subtitle && editing.value.subtitle !== filterText(query.value) ? editing.value.subtitle : null)
const title = computed(() => ownTitle.value?.trim() || titleOf(query.value))
const subtitle = computed(() => ownSubtitle.value?.trim() || filterText(query.value))
// A ready-made widget's name is nobody's own: once it shows something else, "Revenue attribution" is wrong.
if (editing.value && !editing.value.query) {
  const unwatch = watch(() => titleOf(query.value), () => {
    if (ownTitle.value === editing.value?.title) ownTitle.value = null
    if (ownSubtitle.value === editing.value?.subtitle) ownSubtitle.value = null
    unwatch()
  })
}

// ── What can be chosen ───────────────────────────────────────────────────────
const source = computed(() => BUILDER_SOURCES[query.value.source])
const sourceField = useTemplateRef<{ $el: HTMLElement }>('sourceField')
/** Entered or opened, its name is selected, so that typing searches instead of adding to "Orders". */
function searchSources(active: boolean) {
  // A frame later: the field writes the name in its input only once it has the focus.
  if (active) requestAnimationFrame(() => {
    const input = sourceField.value?.$el.querySelector('input')
    if (input?.value === source.value.label) input.select()
  })
}
const figure = computed(() => measureOf(query.value.source, query.value.measures[0]!)!)
const figureItems = computed(() => source.value.measures.map((measure) => ({ value: measure.id, label: measure.label })))
/** The figures beside the first one, and what can still join them. */
const moreFigures = computed(() => query.value.measures.slice(1).map((id) => measureOf(query.value.source, id)!))
const figuresToAdd = computed(() => (query.value.by && !query.value.breakdown && query.value.measures.length < MAX_MEASURES
  ? source.value.measures.filter((measure) => !query.value.measures.includes(measure.id)).map((measure) => ({ key: measure.id, title: measure.label, subtitle: measure.help }))
  : []))
const fieldItems = computed(() => splitsOf(query.value.source).map((field) => ({ value: field.id, title: field.label })))
const ONE_FIGURE = 'one'
const byItems = computed(() => [{ value: ONE_FIGURE, title: 'Nothing (one figure)' }, { value: TIME, title: 'Time' }, ...fieldItems.value])
const breakdownItems = computed(() => fieldItems.value.filter((item) => item.value !== query.value.by))
const filterFields = computed(() => source.value.fields.map((field) => ({ key: field.id, title: field.label })))
const kinds = computed(() => chartsFor(query.value).map((kind) => ({ value: kind, label: CHARTS[kind].label, icon: CHARTS[kind].icon })))
const rangeItems = computed(() => [{ value: 'dashboard', title: `The dashboard’s: ${datesLabel.value.toLowerCase()}` }, ...OWN_RANGES.map((range) => ({ value: range as string, title: DASHBOARD_RANGE_LABELS[range] }))])
const sortItems = [{ value: 'high', label: 'Largest' }, { value: 'low', label: 'Smallest' }, { value: 'name', label: 'Name' }]
const limitItems = LIMITS.map((limit) => ({ value: String(limit), label: String(limit) }))

/** Another first figure; the ones beside it stay. */
function chooseFigure(id: string) {
  change({ measures: [id, ...query.value.measures.slice(1).filter((measure) => measure !== id)] })
}

function addFilter(field: string) {
  change({ filters: [...query.value.filters, { field, op: fieldOf(query.value.source, field)?.number ? 'over' : 'is', values: [], amount: null }] })
}
function setFilter(place: number, filter: BuilderFilter) {
  change({ filters: query.value.filters.map((entry, at) => (at === place ? filter : entry)) })
}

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
const frame = computed(() => ({ width: `${box.value.w * 100}px`, height: `${box.value.h * 44 + (box.value.h - 1) * 20}px` }))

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
const figures = computed(() => facts.tableFor(query.value, filters.value))
/** Beside a chart, what it is drawn from. A table or one figure says it all itself. */
const showsFigures = computed(() => query.value.chart !== 'table' && query.value.chart !== 'kpi')
/** Why there is no chart to choose, when there is none. */
const chartNote = computed(() => {
  if (kinds.value.length > 1) return ''
  return query.value.by ? 'These figures have different units, so a table is the only way to show them together.' : 'Split the figure by time or by a field to draw a chart.'
})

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
      illustration="not-found"
      title="Widget not found"
      description="It may have been removed from the dashboard, or the link is incorrect."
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
    :left-width="380"
  >
    <template #actions>
      <v-btn variant="text" class="text-none" :to="backTo">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" :disabled="!!blocker" @click="save">
        {{ editing ? 'Save changes' : 'Add to dashboard' }}
      </v-btn>
    </template>

    <template #left>
      <MpFormGrid class="widget-builder__form">
        <MpFormSection title="Data" :heading-level="2" />
        <!-- Searched, by name or by what it holds: there will be far more data to choose from. -->
        <v-autocomplete
          ref="sourceField"
          :model-value="query.source"
          :items="sources"
          :filter-keys="['title', 'props.subtitle']"
          :prepend-inner-icon="source.icon"
          label="Use data from"
          no-data-text="No data matches your search"
          :hint="source.description"
          persistent-hint
          @update:focused="searchSources"
          @update:menu="searchSources"
          @update:model-value="(id: BuilderSource | null) => { if (id) query = withSource(query, id) }"
        />

        <MpFormField label="Figure" :hint="figure.help">
          <ChoiceTiles :model-value="figure.id" :items="figureItems" density="compact" ariaLabel="Figure" @update:model-value="chooseFigure" />
        </MpFormField>
        <div v-if="moreFigures.length || figuresToAdd.length" class="widget-builder__more">
          <v-chip
            v-for="measure in moreFigures"
            :key="measure.id"
            closable
            variant="outlined"
            class="widget-builder__figure"
            :close-label="`Remove ${measure.label}`"
            @click:close="change({ measures: query.measures.filter((id) => id !== measure.id) })"
          >
            {{ measure.label }}
          </v-chip>
          <MpSplitButton v-if="figuresToAdd.length" label="Add a figure" icon="plus" :items="figuresToAdd" @select="(id) => change({ measures: [...query.measures, id] })" />
        </div>

        <v-select
          :model-value="query.by ?? ONE_FIGURE"
          :items="byItems"
          label="Split by"
          @update:model-value="(id: string) => change({ by: id === ONE_FIGURE ? null : id })"
        />
        <div v-if="query.by && query.measures.length === 1 && !query.breakdown">
          <MpSplitButton
            label="Break down by"
            icon="plus"
            :items="breakdownItems.map((item) => ({ key: item.value, title: item.title }))"
            @select="(id) => change({ breakdown: id })"
          />
        </div>
        <v-select
          v-else-if="query.breakdown"
          :model-value="query.breakdown"
          :items="breakdownItems"
          label="Break down by"
          clearable
          @update:model-value="(id: string | null) => change({ breakdown: id })"
        />

        <MpFormSection title="Filters" :heading-level="2" />
        <WidgetFilterRow
          v-for="(filter, place) in query.filters"
          :key="place"
          :model-value="filter"
          :source="query.source"
          :place="place + 1"
          :values="facts.valuesOf(query.source, filter.field)"
          @update:model-value="(next) => setFilter(place, next)"
          @remove="change({ filters: query.filters.filter((_, at) => at !== place) })"
        />
        <div v-if="query.filters.length < MAX_FILTERS">
          <MpSplitButton label="Add filter" icon="plus" :items="filterFields" @select="addFilter" />
        </div>

        <MpFormSection title="Dates" :heading-level="2" />
        <v-select
          :model-value="query.range ?? 'dashboard'"
          :items="rangeItems"
          label="Period"
          :hint="query.range ? 'The card keeps these dates when the dashboard’s change, and says so.' : undefined"
          persistent-hint
          @update:model-value="(range: string) => change({ range: range === 'dashboard' ? null : range as WidgetQuery['range'] })"
        />
        <v-switch
          v-if="canShowChange(query)"
          :model-value="query.compare"
          label="Show the change from the period before"
          hide-details
          @update:model-value="(compare) => change({ compare: !!compare })"
        />

        <MpFormSection v-if="canPickColor(query) || canRank(query)" title="Style" :heading-level="2" />
        <MpFormField v-if="canPickColor(query)" label="Color">
          <template #default="{ labelId }">
            <div class="widget-builder__colors" role="group" :aria-labelledby="labelId">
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
        </MpFormField>
        <template v-if="canRank(query)">
          <div class="widget-builder__row">
            <span class="widget-builder__row-label" aria-hidden="true">Sort</span>
            <MpSegmentedControl :model-value="query.sort" :items="sortItems" size="sm" ariaLabel="Sort" @update:model-value="(sort) => change({ sort: sort as WidgetQuery['sort'] })" />
          </div>
          <div class="widget-builder__row">
            <span class="widget-builder__row-label" aria-hidden="true">Rows</span>
            <MpSegmentedControl :model-value="String(query.limit)" :items="limitItems" size="sm" ariaLabel="Rows" @update:model-value="(limit) => change({ limit: Number(limit) })" />
          </div>
          <v-switch
            v-if="query.sort === 'high'"
            :model-value="query.rest"
            label="Add up the rest as “All others”"
            hide-details
            @update:model-value="(rest) => change({ rest: !!rest })"
          />
        </template>

        <MpFormSection title="Name" :heading-level="2" />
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
    </template>

    <div class="widget-builder__canvas">
      <MpAlert v-if="blocker" tone="warning" title="This widget can’t be added">{{ addBlockerMessage(blocker) }}</MpAlert>

      <section class="widget-builder__stage" aria-label="Preview">
        <div class="d-flex align-center justify-space-between flex-wrap ga-3">
          <div>
            <h2 class="mp-section-title">Preview</h2>
            <p class="text-body-2 text-medium-emphasis mb-0">{{ dashboard!.name }} · {{ query.range ? DASHBOARD_RANGE_LABELS[query.range] : datesLabel }}</p>
          </div>
          <div class="d-flex align-center ga-2">
            <span class="text-body-2 text-medium-emphasis" aria-hidden="true">Size</span>
            <MpSegmentedControl v-model="size" :items="WIDGET_SIZES.map((value) => ({ value, label: value }))" size="sm" ariaLabel="Size on the dashboard" />
          </div>
        </div>
        <ChoiceTiles v-if="kinds.length > 1" :model-value="query.chart" :items="kinds" ariaLabel="Chart" @update:model-value="(chart) => change({ chart })" />
        <p v-else class="text-body-2 text-medium-emphasis mb-0">{{ chartNote }}</p>
        <div class="widget-builder__frame" :style="frame">
          <!-- Made anew for another kind of chart: Apex cannot turn one into the other. -->
          <DashboardWidgetCard :key="query.chart" :account-id="accountId" :widget="preview" :filters="filters" preview :show-actions="false" />
        </div>
      </section>

      <MpWidgetCard v-if="showsFigures" title="The figures" :subtitle="query.range ? DASHBOARD_RANGE_LABELS[query.range] : datesLabel" class="widget-builder__figures">
        <DashboardTableWidget v-if="figures.rows.length" :data="figures" />
        <p v-else class="text-body-2 text-medium-emphasis mb-0">Nothing matches these choices in this period.</p>
      </MpWidgetCard>
    </div>
  </MpBuilderShell>

  <MpConfirmDialog v-model="confirmLeave" danger :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" cancel-label="Keep editing" @confirm="discardAndLeave" />
</template>

<style scoped>
.widget-builder__form {
  padding: var(--mp-component-card-padding);
}

.widget-builder__more {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
}

/* Chosen like the first figure, so it looks like it. */
.widget-builder__figure.v-chip {
  height: var(--mp-component-chip-height-lg);
  border-color: rgb(var(--v-theme-primary));
  background: color-mix(in srgb, rgb(var(--v-theme-primary)) 8%, var(--surface-primary));
  color: var(--text-primary);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}

/* A short choice beside its name. */
.widget-builder__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
}

.widget-builder__row-label {
  color: var(--text-secondary);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}

.widget-builder__canvas {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
  min-height: 100%;
  padding: var(--mp-space-24);
  background: var(--surface-canvas);
}

.widget-builder__stage {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

/* A DashboardWidgetCard sizes its chart from its own body, so its frame needs a definite height. */
.widget-builder__frame {
  max-width: 100%;
}

.widget-builder__figures {
  height: auto;
}

.widget-builder__colors {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
}

.widget-builder__color {
  width: var(--mp-space-32);
  height: var(--mp-space-32);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-chip-radius);
  background: var(--swatch, var(--surface-primary));
  cursor: pointer;
}

.widget-builder__color[aria-pressed='true'],
.widget-builder__color:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
</style>
