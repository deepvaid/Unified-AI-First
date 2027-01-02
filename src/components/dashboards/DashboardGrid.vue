<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { GridItem, GridLayout } from 'grid-layout-plus'
import { useDisplay } from 'vuetify'
import { useChartTheme } from '@/plugins/chartPalette'
import MpEmptyState from '@/components/MpEmptyState.vue'
import { mp_layout_appbarHeight } from '@/design-tokens/generated/tokens'
import { compactLeft, dropCard, moveCard, readingOrder, settle, type Placed } from '@/stores/dashboards/arrange'
import type { DashboardFilterState, DashboardWidget } from '@/stores/dashboards/types'
import { getDefaultPreset, type WidgetSize } from './widgetSizePresets'
import DashboardWidgetBoundary from './DashboardWidgetBoundary.vue'
import DashboardWidgetCard from './DashboardWidgetCard.vue'
import DashboardSetupGuide, { type SetupGuideTask } from './DashboardSetupGuide.vue'

const props = defineProps<{
  accountId: string
  dashboardId: string
  widgets: DashboardWidget[]
  filters: DashboardFilterState
  setupTasks?: SetupGuideTask[]
  setupCompleted?: number
  setupProgress?: number
  setupTotal?: number
  setupGuideRoute?: RouteLocationRaw
}>()

const emit = defineEmits<{
  expandWidget: [widgetId: string]
  editWidget: [widgetId: string]
  refreshWidget: [widgetId: string]
  removeWidget: [widgetId: string]
  resizeWidget: [payload: { widgetId: string; size: WidgetSize }]
  setWidgetHeight: [payload: { widgetId: string; h: number }]
  updateLayout: [layout: Array<{ i: string; x: number; y: number; w: number; h: number }>]
  addWidget: []
  selectSetupTask: [task: SetupGuideTask]
}>()

interface LayoutItem {
  i: string
  x: number
  y: number
  w: number
  h: number
  minW?: number
  minH?: number
}

const layout = ref<LayoutItem[]>([])
const { mdAndDown } = useDisplay()
// The Shopify admin skin lays cards out on Polaris space-400 (16px); every other
// option keeps the 20px gutter that .dashboard-grid's negative margins assume.
const { theme: chartTheme } = useChartTheme()
const gridMargin = computed<[number, number]>(() => (
  chartTheme.value.skin === 'polaris' || chartTheme.value.skin === 'stripe' ? [16, 16] : [20, 20]
))

function normalizeLayout(items: Array<{ i: string; x: number; y: number; w: number; h: number }>): LayoutItem[] {
  return [...items]
    .map((item) => ({
      i: item.i,
      x: item.x,
      y: item.y,
      w: item.w,
      h: item.h,
    }))
    .sort((left, right) => left.i.localeCompare(right.i))
}

function layoutsMatch(
  left: Array<{ i: string; x: number; y: number; w: number; h: number }>,
  right: Array<{ i: string; x: number; y: number; w: number; h: number }>,
): boolean {
  if (left.length !== right.length) return false

  const normalizedLeft = normalizeLayout(left)
  const normalizedRight = normalizeLayout(right)

  return normalizedLeft.every((item, index) => {
    const comparison = normalizedRight[index]
    return comparison
      && item.i === comparison.i
      && item.x === comparison.x
      && item.y === comparison.y
      && item.w === comparison.w
      && item.h === comparison.h
  })
}

// Compact KPI strip (design 1c): stat cards render at a fixed 3-row height —
// persisted h:4 layouts from the taller pre-compact card are normalized down,
// and vertical-compact pulls the rows below up to close the gap.
const KPI_ROW_H = 3
/** A Retail figure also names the store it is for and links to its report: that takes one row more. */
const kpiRows = (widget: DashboardWidget) => (widget.dataSource === 'retail' ? KPI_ROW_H + 1 : KPI_ROW_H)

const layoutFromWidgets = computed<LayoutItem[]>(() => {
  return props.widgets.map((widget) => {
    const fallback = getDefaultPreset(widget.type)
    const h = widget.type === 'kpi' ? kpiRows(widget) : widget.layout.h

    return {
      i: widget.id,
      x: widget.layout.x,
      y: widget.layout.y,
      w: widget.layout.w,
      h,
      minW: widget.layout.minW ?? fallback.minW,
      minH: widget.type === 'kpi' ? kpiRows(widget) : (widget.layout.minH ?? fallback.minH),
    }
  })
})

const widgetsById = computed(() => new Map(props.widgets.map((widget) => [widget.id, widget])))
/** The cards where the wide grid shows them, and the order they are read in there: the narrow list's order too. */
const arranged = computed(() => settle(layoutFromWidgets.value))
const sortedWidgets = computed(() => readingOrder(arranged.value).map((card) => widgetsById.value.get(card.i)!))
/** Which ways each card can still be moved from its menu. */
const movable = computed(() => new Map(sortedWidgets.value.map((widget, place, all) => [widget.id, { earlier: place > 0, later: place < all.length - 1 }])))

// Signature entrance: every card fades up once (.mp-enter); only the first row
// is staggered left-to-right so the rhythm reads without animating the whole grid.
const firstRowY = computed(() => (layout.value.length ? Math.min(...layout.value.map((item) => item.y)) : 0))
function enterDelay(item: LayoutItem): string | undefined {
  if (item.y !== firstRowY.value) return undefined
  const rowItems = layout.value
    .filter((entry) => entry.y === firstRowY.value)
    .sort((left, right) => left.x - right.x)
  const index = rowItems.findIndex((entry) => entry.i === item.i)
  return index > 0 ? `calc(var(--stagger-step) * ${index})` : undefined
}

watch(
  layoutFromWidgets,
  (nextLayout) => {
    if (layoutsMatch(layout.value, nextLayout)) return
    // Copies: the grid moves and sizes the cards it is given in place, and the saved ones must not follow
    // it, or a change looks like no change and is never saved.
    layout.value = nextLayout.map((item) => ({ ...item }))
  },
  { immediate: true, deep: true },
)

// ── Moving a card ──────────────────────────────────────────────────────────────
const root = ref<HTMLElement | null>(null)
const grid = ref<InstanceType<typeof GridLayout> | null>(null)

/** While a card is in hand: where every card goes if it is let go now. */
let landing: Placed[] | null = null

let grabbed = ''

function onMove(id: string | number, x: number, y: number) {
  grabbed = String(id)
  landing = dropCard(arranged.value, grabbed, x, y)
}

function place(items: LayoutItem[], cards: readonly Placed[]) {
  const byId = new Map(cards.map((card) => [card.i, card]))
  for (const item of items) {
    const card = byId.get(item.i)
    if (card) { item.x = card.x; item.y = card.y }
  }
}

// The library lays the cards out its own way as the pointer moves. Its outline and the other cards are
// put where they will really be, so the card lands where the outline shows.
watch(layout, (items) => {
  if (!landing) return
  place(items, landing)
  const card = landing.find((entry) => entry.i === grabbed)
  if (card && grid.value) Object.assign(grid.value.state.placeholder, { x: card.x, y: card.y })
}, { deep: true })

function handleLayoutUpdate(nextLayout: Array<{ i: string; x: number; y: number; w: number; h: number }>) {
  const next = landing ?? compactLeft(nextLayout)
  if (landing) {
    const items = layout.value.map((item) => ({ ...item }))
    place(items, landing)
    landing = null
    layout.value = items
  }
  // The grid also tidies the cards when it opens: that is not a change anyone made.
  if (layoutsMatch(next, layoutFromWidgets.value) || layoutsMatch(next, arranged.value)) return
  emit('updateLayout', next)
}

/**
 * The keyboard goes back to a card's menu: moving it or taking its neighbour away drops the focus. The
 * grid slides a card to its place, and one put back comes from the top of the page, so the page scrolls
 * only once the card is there, and only when its menu is out of sight.
 */
async function focusCard(id: string | undefined) {
  await nextTick()
  const card = root.value?.querySelector<HTMLElement>(`[data-widget-id="${id}"]`)
  if (!card) return
  const menu = card.querySelector<HTMLElement>('.mp-row-actions__trigger')
  menu?.focus({ preventScroll: true })
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  await Promise.allSettled(card.parentElement!.getAnimations().map((slide) => slide.finished))
  const { top, bottom } = (menu ?? card).getBoundingClientRect()
  if (top < parseFloat(mp_layout_appbarHeight) || bottom > window.innerHeight) card.scrollIntoView({ block: 'center' })
}
defineExpose({ focusCard })

const announcement = ref('')

/** Move earlier, Move later. */
function moveWidget(id: string, by: -1 | 1) {
  const next = moveCard(arranged.value, id, by)
  if (!next) return
  emit('updateLayout', next)
  const at = readingOrder(next).findIndex((card) => card.i === id) + 1
  announcement.value = `${widgetsById.value.get(id)?.title} moved to place ${at} of ${next.length}.`
  focusCard(id)
}

function removeWidget(id: string) {
  const at = sortedWidgets.value.findIndex((widget) => widget.id === id)
  const next = sortedWidgets.value[at + 1] ?? sortedWidgets.value[at - 1]
  emit('removeWidget', id)
  focusCard(next?.id)
}
</script>

<template>
  <div ref="root" class="dashboard-grid" :class="{ 'dashboard-grid--list': mdAndDown }">
    <p class="d-sr-only" role="status">{{ announcement }}</p>
    <MpEmptyState
      v-if="widgets.length === 0"
      emphasis="prominent"
      illustration="empty-reports"
      title="This dashboard is empty"
      description="Add a manual widget or ask Da Vinci to create one from your account data."
      action-label="Add widget"
      action-icon="plus"
      @action="emit('addWidget')"
    />

    <GridLayout
      v-else-if="!mdAndDown"
      ref="grid"
      v-model:layout="layout"
      :col-num="12"
      :row-height="44"
      :margin="gridMargin"
      :is-draggable="true"
      :is-resizable="true"
      :vertical-compact="true"
      :use-css-transforms="true"
      class="dashboard-grid__layout"
      @layout-updated="handleLayoutUpdate"
    >
      <GridItem
        v-for="item in layout"
        :key="item.i"
        :x="item.x"
        :y="item.y"
        :w="item.w"
        :h="item.h"
        :i="item.i"
        :min-w="item.minW"
        :min-h="item.minH"
        :max-h="widgetsById.get(item.i)?.type === 'kpi' ? item.h : undefined"
        @move="onMove"
        drag-allow-from=".dashboard-widget-drag, .mp-widget-card__handle"
        drag-ignore-from="a, button, input, textarea, .v-btn, .v-field"
      >
        <template v-if="widgetsById.get(item.i)">
          <DashboardSetupGuide
            v-if="widgetsById.get(item.i)!.type === 'setup'"
            class="mp-enter"
            :style="{ animationDelay: enterDelay(item) }"
            :tasks="setupTasks ?? []"
            :completed-count="setupCompleted ?? 0"
            :progress="setupProgress ?? 0"
            :total-count="setupTotal"
            :guide-route="setupGuideRoute"
            :draggable="true"
            @select-task="emit('selectSetupTask', $event)"
          />
          <DashboardWidgetBoundary v-else :title="widgetsById.get(item.i)!.title" @remove="removeWidget(item.i)">
            <DashboardWidgetCard
              class="mp-enter"
              :style="{ animationDelay: enterDelay(item) }"
              :account-id="accountId"
              :widget="widgetsById.get(item.i)!"
              :filters="filters"
              :draggable="true"
              :movable="movable.get(item.i)"
              :data-widget-id="item.i"
              @move="moveWidget(item.i, $event)"
              @expand="emit('expandWidget', $event)"
              @edit="emit('editWidget', $event)"
              @refresh="emit('refreshWidget', $event)"
              @remove="removeWidget"
              @resize="emit('resizeWidget', $event)"
              @set-height="emit('setWidgetHeight', $event)"
            />
          </DashboardWidgetBoundary>
        </template>
      </GridItem>
    </GridLayout>

    <div v-else class="dashboard-grid__mobile-list">
      <div
        v-for="widget in sortedWidgets"
        :key="widget.id"
        class="dashboard-grid__mobile-item mp-enter"
        :class="{
          'dashboard-grid__mobile-item--kpi': widget.type === 'kpi',
          'dashboard-grid__mobile-item--table': widget.type === 'table',
          'dashboard-grid__mobile-item--explorer': widget.type === 'metric_explorer',
          'dashboard-grid__mobile-item--tall': widget.type === 'tabs' || widget.type === 'funnel',
          'dashboard-grid__mobile-item--attention': widget.type === 'attention',
          'dashboard-grid__mobile-item--auto': ['breakdown', 'bar_list', 'donut', 'gauge'].includes(widget.type),
        }"
      >
        <DashboardSetupGuide
          v-if="widget.type === 'setup'"
          :tasks="setupTasks ?? []"
          :completed-count="setupCompleted ?? 0"
          :progress="setupProgress ?? 0"
          :total-count="setupTotal"
          :guide-route="setupGuideRoute"
          @select-task="emit('selectSetupTask', $event)"
        />
        <DashboardWidgetBoundary v-else :title="widget.title" @remove="removeWidget(widget.id)">
          <DashboardWidgetCard
            :account-id="accountId"
            :widget="widget"
            :filters="filters"
            :movable="movable.get(widget.id)"
            :data-widget-id="widget.id"
            @move="moveWidget(widget.id, $event)"
            @expand="emit('expandWidget', $event)"
            @edit="emit('editWidget', $event)"
            @refresh="emit('refreshWidget', $event)"
            @remove="removeWidget"
            @resize="emit('resizeWidget', $event)"
          />
        </DashboardWidgetBoundary>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.dashboard-grid {
  min-height: 260px;
}

/* grid-layout-plus applies its [20,20] margin as an outer gutter too — pull
   the desktop grid back out so card edges align with the page header. The
   mobile list (<1280px) has no library gutter and stays on the page padding. */
@media (min-width: 1280px) {
  .dashboard-grid {
    margin-inline: calc(var(--mp-space-20) * -1);
  }
}

.dashboard-grid__layout {
  min-height: 300px;
  position: relative;
  transition: background 160ms ease;
}

.dashboard-grid__mobile-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--mp-space-16);
}

/* The columns go by the list's own width: the menu in full, or Da Vinci docked, narrows it and not the window. */
.dashboard-grid--list {
  container-type: inline-size;
}

@container (min-width: 480px) {
  .dashboard-grid__mobile-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dashboard-grid__mobile-item:not(.dashboard-grid__mobile-item--kpi) {
    grid-column: 1 / -1;
  }
}

/* A tablet held sideways: KPIs four to a row, as a dashboard seeds them, so none is left on a row of its
   own. Below this a figure in the millions no longer fits a quarter of the row. Two cards sized by their
   content pair up; a lone one, charts and tables keep the full width. */
@container (min-width: 840px) {
  .dashboard-grid__mobile-list {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .dashboard-grid__mobile-item--auto.dashboard-grid__mobile-item:has(+ .dashboard-grid__mobile-item--auto),
  .dashboard-grid__mobile-item--auto + .dashboard-grid__mobile-item--auto {
    grid-column: span 2;
  }
}

.dashboard-grid__mobile-item {
  height: 360px;
}

.dashboard-grid__mobile-item--kpi {
  height: auto;
  min-height: 136px;
}

.dashboard-grid__mobile-item--table {
  height: 340px;
}

/* Dotted v2 widgets: the composite explorer needs room for strip + chart, the
   tabbed/funnel cards for their content, and the list cards size to content. */
.dashboard-grid__mobile-item--explorer {
  height: auto;
  min-height: 560px;
}

.dashboard-grid__mobile-item--tall {
  height: auto;
  min-height: 420px;
}

.dashboard-grid__mobile-item--auto {
  height: auto;
  min-height: 168px;
}

/* Collapsed by default — a single compact row, not the shared chart-card minimum. */
.dashboard-grid__mobile-item--attention {
  height: auto;
  min-height: 0;
}

/* Column guides appear only while a card is actively being dragged or resized.
   (:has() arguments are not scope-rewritten, so the unscoped vgl classes match.) */
.dashboard-grid__layout:has(.vgl-item--dragging),
.dashboard-grid__layout:has(.vgl-item--resizing) {
  background-image:
    repeating-linear-gradient(
      to right,
      rgba(var(--v-theme-primary), 0.08) 0,
      rgba(var(--v-theme-primary), 0.08) 1px,
      transparent 1px,
      transparent calc(100% / 12)
    );
  border-radius: var(--mp-radius-12);
}

/* A drag from a card's corner or head never selects the words it passes over. */
.dashboard-grid__layout:has(.vgl-item--dragging),
.dashboard-grid__layout:has(.vgl-item--resizing),
.dashboard-grid :deep(.vgl-item__resizer) {
  user-select: none;
}

.dashboard-grid :deep(.vgl-item) {
  display: flex;
}

.dashboard-grid :deep(.vgl-item > *:not(.vgl-item__resizer)) {
  width: 100%;
  height: 100%;
}

.dashboard-grid :deep(.vgl-item--placeholder) {
  background: rgba(var(--v-theme-primary), 0.1) !important;
  border: 2px dashed rgba(var(--v-theme-primary), 0.55) !important;
  border-radius: var(--mp-radius-12) !important;
  opacity: 1 !important;
  transition: transform 120ms ease, width 120ms ease, height 120ms ease;
}

.dashboard-grid :deep(.vgl-item.vgl-item--dragging),
.dashboard-grid :deep(.vgl-item.vgl-item--resizing) {
  z-index: 3;
  cursor: grabbing;
}

.dashboard-grid :deep(.vgl-item.vgl-item--dragging) .dashboard-widget-card,
.dashboard-grid :deep(.vgl-item.vgl-item--resizing) .dashboard-widget-card {
  box-shadow: var(--elevation-modal);
  border-color: rgb(var(--v-theme-primary));
  border-style: solid;
}

.dashboard-grid :deep(.vgl-item__resizer) {
  display: none;
}

/* Resize handle fades in on card hover and stays visible while resizing:
   a single rounded corner arc in the primary blue (replaces the library's
   hard black ::before corner and the old dot grip). */
.dashboard-grid :deep(.vgl-item:hover .vgl-item__resizer),
.dashboard-grid :deep(.vgl-item--resizing .vgl-item__resizer) {
  display: block;
  position: absolute;
  right: 0;
  bottom: 0;
  width: 26px;
  height: 26px;
  cursor: nwse-resize;
  z-index: 4;
  opacity: 0;
  transition: opacity 140ms ease;
  animation: mp-resizer-in 160ms ease forwards;
}

/* Override grid-layout-plus's default ::before (2px solid #444 square corner):
   a bold blue arc sitting ON the card's border stroke, tracing its 14px
   corner radius. */
.dashboard-grid :deep(.vgl-item__resizer::before) {
  content: '';
  position: absolute;
  inset: auto 0 0 auto;
  width: 22px;
  height: 22px;
  margin: 0;
  border: 0;
  border-right: 3px solid rgb(var(--v-theme-primary));
  border-bottom: 3px solid rgb(var(--v-theme-primary));
  border-bottom-right-radius: 14px;
  transition: border-color 120ms ease;
}

@keyframes mp-resizer-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

.dashboard-grid :deep(.vgl-item__resizer:hover::before),
.dashboard-grid :deep(.vgl-item--resizing .vgl-item__resizer::before) {
  border-right-color: rgb(var(--v-theme-primary));
  border-bottom-color: rgb(var(--v-theme-primary));
  filter: drop-shadow(0 0 3px rgba(var(--v-theme-primary), 0.45));
}
</style>
