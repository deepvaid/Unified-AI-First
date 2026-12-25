<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import DashboardWidgetCard from '@/components/dashboards/DashboardWidgetCard.vue'
import DvExpandDialog from '@/components/copilot/DvExpandDialog.vue'
import DvRefineDialog from '@/components/copilot/DvRefineDialog.vue'
import MpAlert from '@/components/MpAlert.vue'
import DvAnswerCard from '@/components/copilot/DvAnswerCard.vue'
import { buildDraftPreviewWidget } from '@/components/dashboards/wizard/buildPreviewWidget'
import { useDaVinciTarget } from '@/composables/useDaVinciTarget'
import { addBlockerMessage, optionFor, timeBasisLabel } from '@/davinci/widgetRequest'
import { DASHBOARD_SOURCE_META, getMetricDescriptor } from '@/stores/dashboards/metricCatalog'
import { getDateWindow } from '@/stores/dashboards/period'
import type {
  DashboardChartVariant,
  DashboardFilterState,
  DashboardWidgetDraft,
  DashboardWidgetType,
} from '@/stores/dashboards/types'
import type { AddedWidgetRef } from '@/stores/useCopilot'
import { useDashboardsStore } from '@/stores/useDashboards'

// A Da Vinci draft, drawn as the REAL dashboard widget it would become — same card, same
// data, same numbers as the dashboard (the old preview was hard-coded sample art that
// contradicted the KPIs on the page it was about to join).

const props = withDefaults(defineProps<{
  accountId: string
  dashboardId: string
  /** The dashboard the request named: the draft goes there, whichever one is on screen. */
  namedDashboardId?: string
  draft: DashboardWidgetDraft
  /** Dashboard filters to preview with; defaults to the target dashboard's own. */
  filters?: DashboardFilterState
  /** What differs from what was asked for ("Orders can only be shown as a KPI tile…"). */
  note?: string | null
  /** Set once this draft became a widget; persisted on the message so a remount can't offer Add twice. */
  added?: AddedWidgetRef | null
  /**
   * The host is already a live region (the chat transcript, a `role="log"`), so this card's alerts stay quiet
   * rather than be read twice. A host that isn't (the voice surface) passes `false` and they announce themselves.
   */
  hostAnnounces?: boolean
}>(), {
  namedDashboardId: undefined,
  filters: undefined,
  note: null,
  added: null,
  hostAnnounces: true,
})

const emit = defineEmits<{
  saved: [payload: AddedWidgetRef]
}>()

const dashboardsStore = useDashboardsStore()

// "Add widget" lands the widget on the dashboard the merchant is looking at; the host's target
// (and finally the dashboard the draft was made for) only apply off a dashboard route. One the request named comes first.
const { dashboard: current } = useDaVinciTarget({
  accountId: () => props.accountId,
  dashboardId: () => props.dashboardId || props.draft.dashboardId,
})
const target = computed(() => (props.namedDashboardId ? dashboardsStore.getDashboardById(props.accountId, props.namedDashboardId) : null) ?? current.value)
const effectiveAccountId = computed(() => target.value?.accountId ?? props.accountId)
const effectiveDashboardId = computed(() => target.value?.id ?? props.dashboardId)

const DEFAULT_FILTERS: DashboardFilterState = { rangePreset: 'last_30_days', grain: 'daily', comparison: 'previous_period' }
const filters = computed<DashboardFilterState>(() => props.filters ?? target.value?.filters ?? DEFAULT_FILTERS)
/**
 * A long period is drawn by week or by month here: a year of days in a 400px panel was a solid block of colour.
 * The widget itself, and the two previews it is checked in, follow the dashboard's own dates and grain.
 */
const previewFilters = computed<DashboardFilterState>(() => {
  const { days } = getDateWindow(filters.value)
  return days > 31 && filters.value.grain === 'daily' ? { ...filters.value, grain: 'weekly' } : filters.value
})

const localDraft = ref<DashboardWidgetDraft>({ ...props.draft })
watch(() => props.draft, (next) => { localDraft.value = { ...next } }, { deep: true })

const refineOpen = ref(false)
const expandOpen = ref(false)
const addError = ref('')
const savedHere = ref<AddedWidgetRef | null>(null)

const descriptor = computed(() => getMetricDescriptor(localDraft.value.metricId))
const option = computed(() => optionFor(localDraft.value.type, localDraft.value.chartVariant))
const previewWidget = computed(() => buildDraftPreviewWidget(localDraft.value))
const isKpiPreview = computed(() => localDraft.value.type === 'kpi')

const sourceLabel = computed(() => {
  const metric = descriptor.value
  if (!metric) return 'Workspace data'
  return `${DASHBOARD_SOURCE_META[metric.dataSource].label} → ${metric.label} · ${timeBasisLabel(metric, previewFilters.value.rangePreset)}`
})

/** Added — and the widget is still on that dashboard (Undo or a manual delete re-enables Add). */
const addedTo = computed(() => {
  const ref = props.added ?? savedHere.value
  const dashboard = ref && dashboardsStore.getDashboardById(ref.accountId, ref.dashboardId)
  return dashboard?.widgets.some((w) => w.id === ref!.widgetId) ? dashboard : null
})
const isAdded = computed(() => !!addedTo.value)

const blocker = computed(() => {
  if (isAdded.value) return null
  return dashboardsStore.addWidgetBlocker(effectiveAccountId.value, { ...localDraft.value, dashboardId: effectiveDashboardId.value })
})
const errorText = computed(() => addError.value || (blocker.value ? addBlockerMessage(blocker.value) : ''))

function handleAdd() {
  if (isAdded.value || blocker.value) return
  addError.value = ''
  refineOpen.value = true
}

/** Returns true when the widget was added. Refine and Expand stay open on failure so the error is visible. */
function commit(view?: { type: DashboardWidgetType; chartVariant?: DashboardChartVariant }): boolean {
  if (isAdded.value) return true
  const draft: DashboardWidgetDraft = {
    ...localDraft.value,
    ...(view ? { type: view.type, chartVariant: view.chartVariant } : {}),
    dashboardId: effectiveDashboardId.value,
  }
  const refused = dashboardsStore.addWidgetBlocker(effectiveAccountId.value, draft)
  if (refused) {
    addError.value = addBlockerMessage(refused)
    return false
  }
  const widget = dashboardsStore.addWidget(effectiveAccountId.value, draft)
  if (!widget) {
    addError.value = 'Da Vinci couldn’t add this widget. Try again, or add it from the dashboard’s Add widget menu.'
    return false
  }
  addError.value = ''
  localDraft.value = draft
  const added: AddedWidgetRef = {
    title: widget.title || draft.title || 'Widget',
    dashboardName: target.value?.name ?? 'your dashboard',
    widgetId: widget.id,
    dashboardId: effectiveDashboardId.value,
    accountId: effectiveAccountId.value,
  }
  savedHere.value = added
  emit('saved', added)
  return true
}

function handleRefineApply(payload: { title: string; type: DashboardWidgetType; chartVariant?: DashboardChartVariant }) {
  localDraft.value = { ...localDraft.value, title: payload.title }
  if (commit({ type: payload.type, chartVariant: payload.chartVariant })) refineOpen.value = false
}

function handleExpandAdd() {
  if (commit()) expandOpen.value = false
}
</script>

<template>
  <DvAnswerCard class="dv-draft" flush :aria-label="localDraft.title" :outcome="addedTo ? `Added to ${addedTo.name}.` : undefined">
    <p v-if="note && !isAdded" class="dv-draft__note" :role="hostAnnounces ? undefined : 'status'">{{ note }}</p>

    <!-- The widget's own card is the head and the chart of this one. Drawn after the answer has landed: its axis
         and legend are not read out as if they were said. -->
    <div class="dv-draft__frame" :class="{ 'dv-draft__frame--kpi': isKpiPreview }" aria-live="off">
      <DashboardWidgetCard
        v-if="previewWidget"
        :key="`${previewWidget.type}-${previewWidget.chartVariant ?? ''}`"
        :account-id="effectiveAccountId"
        :widget="previewWidget"
        :filters="previewFilters"
        preview
        :show-actions="false"
      />
    </div>

    <MpAlert v-if="errorText && !isAdded" tone="error" icon="circle-alert" :live="hostAnnounces ? 'off' : undefined" class="dv-draft__alert">{{ errorText }}</MpAlert>

    <DvRefineDialog
      v-model="refineOpen"
      :draft="localDraft"
      :account-id="effectiveAccountId"
      :filters="filters"
      :source-label="sourceLabel"
      :error="errorText"
      @apply="handleRefineApply"
    />

    <DvExpandDialog
      v-model="expandOpen"
      :draft="localDraft"
      :account-id="effectiveAccountId"
      :filters="filters"
      :type-label="option.label"
      :is-added="isAdded"
      :error="errorText"
      @add="handleExpandAdd"
    />

    <template #actions>
      <v-btn v-if="!isAdded" variant="flat" color="primary" size="small" :disabled="!!blocker" @click="handleAdd">Add widget</v-btn>
      <v-btn class="dv-draft__expand" icon size="32" variant="text" aria-label="Preview at full size" @click="expandOpen = true">
        <v-icon size="16">maximize-2</v-icon>
        <v-tooltip activator="parent" location="left">Preview at full size</v-tooltip>
      </v-btn>
    </template>
  </DvAnswerCard>
</template>

<style scoped lang="scss">
.dv-draft :deep(.dv-answer__body) {
  padding-top: 0;
}

/* What differs from what was asked for: a line, not a warning. */
.dv-draft__note {
  margin: 0;
  padding: var(--mp-space-14) var(--mp-space-16) 0;
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-snug);
  color: var(--on-surface-muted);
}

.dv-draft__alert {
  margin: 0 var(--mp-space-16) var(--mp-space-14);
}

/* A live DashboardWidgetCard sizes its chart from its own body, so the frame needs a definite height: a chart
   card's, less the footer that is left off here. */
.dv-draft__frame {
  height: calc(var(--mp-component-preview-widgetHeight-md) - var(--mp-component-control-height));
}

.dv-draft__frame--kpi {
  height: var(--mp-component-preview-widgetHeight-sm);
  padding-inline: var(--mp-space-4);
}

/* One card, not a card in a card: the widget keeps its title and its chart, and this card is its frame. */
.dv-draft__frame :deep(.mp-widget-card) {
  --mp-widget-card-inset: var(--mp-space-16);
  border: 0 !important;
  background: transparent;
  box-shadow: none;
}

/* The title stands where any other answer card has its title: no control beside it to line up with. */
.dv-draft__frame :deep(.mp-widget-card__header) {
  --mp-widget-card-title-pad: 0px;
  padding-top: var(--mp-space-14);
}

.dv-draft__frame :deep(.mp-widget-card__footer) {
  display: none;
}

.dv-draft__expand {
  margin-inline-start: auto;
}
</style>
