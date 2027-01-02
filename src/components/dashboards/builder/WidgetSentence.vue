<script setup lang="ts">
// The widget as a sentence: "Show net revenue from orders, by sales channel, for the last 30 days". Each
// choice is a word of it. What is optional is a button under it until it is used, and then a part of it too.
// What goes with what is decided in src/widgetBuilder/query.ts.
import { computed, onMounted, ref } from 'vue'
import { IN_STORE } from '@/business/attribution'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { dateSpan, getDateWindow } from '@/stores/dashboards/period'
import { DASHBOARD_RANGE_LABELS } from '@/stores/dashboards/rangeLabels'
import type { DashboardDatePreset, DashboardFilterState } from '@/stores/dashboards/types'
import { useWidgetFactsStore } from '@/stores/useWidgetFacts'
import { NOT_SET } from '@/widgetBuilder/run'
import {
  BUILDER_SOURCES,
  LIMITS,
  MAX_FILTERS,
  MAX_MEASURES,
  OWN_RANGES,
  TIME,
  canRank,
  canShowChange,
  fieldOf,
  filterPhrase,
  inSentence,
  isFilled,
  measureOf,
  peekOf,
  periodPhrase,
  settle,
  splitsOf,
  withSource,
  type BuilderField,
  type BuilderFilter,
  type BuilderSort,
  type BuilderSource,
  type WidgetQuery,
} from '@/widgetBuilder/query'
import ChoiceList, { type Choice } from './ChoiceList.vue'
import ChoiceMenu from './ChoiceMenu.vue'
import SentenceWord from './SentenceWord.vue'
import WidgetFilterRow from './WidgetFilterRow.vue'

const props = defineProps<{
  /** The data the account has. */
  sources: BuilderSource[]
  /** The dashboard's dates in words: "Last 30 days". */
  dashboardDates: string
  /** The dashboard's dates, for the figures its lists show. */
  filters: DashboardFilterState
}>()

const query = defineModel<WidgetQuery>({ required: true })
/** Every choice goes through here, so what no longer fits is put right at once. */
function change(part: Partial<WidgetQuery>) {
  query.value = settle({ ...query.value, ...part })
}

const facts = useWidgetFactsStore()
const source = computed(() => BUILDER_SOURCES[query.value.source])
/** What the figures in a list cover: "Last 30 days". */
const dates = computed(() => (query.value.range ? DASHBOARD_RANGE_LABELS[query.value.range] : props.dashboardDates))

// The records behind the other data are read once, while nothing else is going on: all at once they held the
// list of data back for half a second.
onMounted(() => {
  const whenIdle = window.requestIdleCallback ?? ((task: () => void) => window.setTimeout(task, 200))
  const rest = [...props.sources]
  const next = () => {
    const id = rest.shift()
    if (!id) return
    facts.amountOf(id, query.value, props.filters)
    whenIdle(next)
  }
  whenIdle(next)
})

// The lists are worked out as they open: each row shows what its choice would give.
const sourceItems = (): Choice<BuilderSource>[] => props.sources.map((id) => ({
  value: id,
  title: BUILDER_SOURCES[id].label,
  help: BUILDER_SOURCES[id].description,
  icon: BUILDER_SOURCES[id].icon,
  note: facts.amountOf(id, query.value, props.filters),
}))

// ── Figures ──
const figures = computed(() => query.value.measures.map((id) => measureOf(query.value.source, id)!))
/** "The number of tickets", where its own name would say "tickets from tickets". */
const counts = computed(() => figures.value.length === 1 && figures.value[0]!.label === source.value.label)
/** The figure in this place, or one that is not in the sentence yet. */
function figureItems(place?: number): Choice[] {
  const figures = facts.figuresFor(query.value, props.filters)
  return source.value.measures
    .filter((measure) => query.value.measures.indexOf(measure.id) === place || !query.value.measures.includes(measure.id))
    .map((measure) => ({ value: measure.id, title: measure.label, group: measure.group, help: measure.help, note: figures[measure.id]!.text, line: figures[measure.id]!.line }))
}
const canAddFigure = computed(() => !!query.value.by && !query.value.breakdown && query.value.measures.length < Math.min(MAX_MEASURES, source.value.measures.length))
/** A few figures are seen at once; more are searched. */
const manyFigures = computed(() => source.value.measures.length > 6)
const setFigure = (place: number, id: string) => change({ measures: query.value.measures.map((measure, at) => (at === place ? id : measure)) })

// ── Split ──
const ONE_FIGURE = 'one'
/** What store sales have for a state, and what has none, say little of a field: they are not its example. */
const vague = (value: string) => value === IN_STORE || value === NOT_SET
/** A field, and what it holds: "Online Store +7". */
function fieldItem(field: BuilderField): Choice {
  const values = field.number ? [] : facts.valuesOf(query.value, field.id, props.filters).map(({ value }) => value)
  const clear = [...values.filter((value) => !vague(value)), ...values.filter(vague)]
  return { value: field.id, title: field.label, group: field.group, note: field.number ? 'An amount' : peekOf(field.order ? values : clear, !!field.order) }
}
function splitItems(): Choice[] {
  const figure = facts.figuresFor(query.value, props.filters)[query.value.measures[0]!]!
  return [
    { value: TIME, title: 'Over time', line: figure.line },
    { value: ONE_FIGURE, title: 'As one figure', note: figure.text },
    ...splitsOf(query.value.source).map(fieldItem),
  ]
}
const splitText = computed(() => {
  if (query.value.by === TIME) return 'over time'
  return query.value.by ? `by ${inSentence(fieldOf(query.value.source, query.value.by)!.label)}` : 'as one figure'
})
const breakdownItems = () => splitsOf(query.value.source).filter((field) => field.id !== query.value.by).map(fieldItem)
const canBreakDown = computed(() => !!query.value.by && query.value.measures.length === 1 && !query.value.breakdown)

// ── Filters ──
const filterItems = () => source.value.fields.map(fieldItem)
/** The filter that was just added opens, to be filled in. */
const added = ref(-1)
function addFilter(field: string) {
  added.value = query.value.filters.length
  change({ filters: [...query.value.filters, { field, op: fieldOf(query.value.source, field)?.number ? 'over' : 'is', values: [], amount: null }] })
}
const setFilter = (place: number, filter: BuilderFilter) => change({ filters: query.value.filters.map((entry, at) => (at === place ? filter : entry)) })
function removeFilter(place: number) {
  added.value = -1
  change({ filters: query.value.filters.filter((_, at) => at !== place) })
}

// ── Dates and order ──
const FOLLOWS = 'dashboard'
const period = computed(() => periodPhrase(query.value.range ? DASHBOARD_RANGE_LABELS[query.value.range] : props.dashboardDates))
const daysOf = (filters: DashboardFilterState) => {
  const { currentStart, currentEnd } = getDateWindow(filters)
  return dateSpan(currentStart, currentEnd)
}
const periodItems = (): Choice[] => [
  { value: FOLLOWS, title: 'The dashboard’s dates', help: 'Changes when the dates on the dashboard change.', note: daysOf(props.filters) },
  ...OWN_RANGES.map((range) => ({ value: range, title: DASHBOARD_RANGE_LABELS[range], group: 'Dates of its own', help: 'Stays the same, whatever the dashboard shows.', note: daysOf({ ...props.filters, rangePreset: range }) })),
]
const compares = computed(() => canShowChange(query.value) && query.value.compare)
const SORTS: Record<BuilderSort, string> = { high: 'Largest first', low: 'Smallest first', name: 'By name' }
/** Worked out only while the list is open: the template calls it there. */
const ordered = () => facts.orderedFor(query.value, props.filters)
const sortItems = ({ first }: ReturnType<typeof ordered>): Choice<BuilderSort>[] =>
  (Object.keys(SORTS) as BuilderSort[]).map((sort) => ({ value: sort, title: SORTS[sort], note: first[sort] }))
const limits = LIMITS.map((limit) => ({ value: String(limit), label: String(limit) }))
</script>

<template>
  <div class="widget-sentence">
    <!-- Two tones: read only the choices and you have the widget. No commas: one would stand after a word's
         chevron, away from the word. -->
    <div class="widget-sentence__text mp-display-sm" role="group" aria-label="What the widget shows">
      Show
      <template v-for="(figure, place) in figures" :key="figure.id">
        <template v-if="place">{{ ' and ' }}</template>
        <SentenceWord
          :text="counts ? 'the number' : inSentence(figure.label)"
          :name="place ? `Figure ${place + 1}` : 'Figure'"
          :items="() => figureItems(place)"
          :model-value="figure.id"
          :search-label="manyFigures ? 'Search figures' : undefined"
          :caption="dates"
          :remove-label="figures.length > 1 ? `Remove ${inSentence(figure.label)}` : undefined"
          @update:model-value="(id) => setFigure(place, id)"
          @remove="change({ measures: query.measures.filter((id) => id !== figure.id) })"
        />
      </template>
      {{ counts ? 'of' : 'from' }}
      <SentenceWord :text="inSentence(source.label)" name="Data" :items="sourceItems" :model-value="query.source" search-label="Search data" :caption="dates" @update:model-value="(id) => { query = withSource(query, id) }" />
      {{ ' ' }}
      <SentenceWord :text="splitText" name="Split" :items="splitItems" :model-value="query.by ?? ONE_FIGURE" search-label="Search fields" @update:model-value="(id) => change({ by: id === ONE_FIGURE ? null : id })" />
      <template v-if="query.breakdown">
        broken down by
        <SentenceWord :text="inSentence(fieldOf(query.source, query.breakdown)!.label)" name="Breakdown" :items="breakdownItems" :model-value="query.breakdown" search-label="Search fields" remove-label="Remove the breakdown" @update:model-value="(id) => change({ breakdown: id })" @remove="change({ breakdown: null })" />
      </template>
      <template v-for="(filter, place) in query.filters" :key="`${place}-${filter.field}`">
        {{ place ? ' and ' : ' only where ' }}
        <SentenceWord
          :text="filterPhrase(query.source, filter)"
          :name="`Filter ${place + 1}`"
          :auto-open="place === added && !isFilled(filter)"
          remove-label="Remove this filter"
          @remove="removeFilter(place)"
        >
          <WidgetFilterRow :model-value="filter" :source="query.source" :place="place + 1" :values="facts.valuesOf(query, filter.field, filters)" :dates="dates" @update:model-value="(next) => setFilter(place, next)" />
        </SentenceWord>
      </template>
      {{ period.before }}
      <SentenceWord :text="period.text" name="Dates" :items="periodItems" :model-value="query.range ?? FOLLOWS" @update:model-value="(range) => change({ range: range === FOLLOWS ? null : range as DashboardDatePreset })" />
      <template v-if="compares">
        against
        <SentenceWord text="the period before" name="Comparison" remove-label="Stop comparing" @remove="change({ compare: false })">
          <p class="text-body-2 mb-0 pa-4">Each figure shows how much it changed from the same number of days just before.</p>
        </SentenceWord>
      </template>
      <template v-if="canRank(query)">
        sorted
        <SentenceWord :text="inSentence(SORTS[query.sort])" name="Order">
          <template v-for="order in [ordered()]" :key="order.count">
            <ChoiceList name="Order" caption="Comes first" :items="sortItems(order)" :model-value="query.sort" @choose="(sort) => change({ sort })" />
            <div class="widget-sentence__rows">
              <div class="widget-sentence__setting">
                <span>Rows at most <span class="text-medium-emphasis ms-1">{{ order.count }} in all</span></span>
                <MpSegmentedControl :model-value="String(query.limit)" :items="limits" size="sm" ariaLabel="Rows at most" @update:model-value="(limit) => change({ limit: Number(limit) })" />
              </div>
              <v-switch v-if="query.sort === 'high' && order.count > query.limit" :model-value="query.rest" label="Add up the rest as “All others”" hide-details @update:model-value="(rest) => change({ rest: !!rest })" />
            </div>
          </template>
        </SentenceWord>
      </template>
    </div>

    <div class="widget-sentence__more">
      <ChoiceMenu v-if="query.filters.length < MAX_FILTERS" name="Field to filter by" :items="filterItems" search-label="Search fields" @update:model-value="addFilter">
        <template #activator="{ props: menu }"><v-btn v-bind="menu" variant="outlined" prepend-icon="plus" append-icon="chevron-down" class="text-none">Add filter</v-btn></template>
      </ChoiceMenu>
      <ChoiceMenu v-if="canAddFigure" name="Figure to add" :items="() => figureItems()" :search-label="manyFigures ? 'Search figures' : undefined" :caption="dates" @update:model-value="(id) => change({ measures: [...query.measures, id] })">
        <template #activator="{ props: menu }"><v-btn v-bind="menu" variant="outlined" prepend-icon="plus" append-icon="chevron-down" class="text-none">Add a figure</v-btn></template>
      </ChoiceMenu>
      <ChoiceMenu v-if="canBreakDown" name="Field to break down by" :items="breakdownItems" search-label="Search fields" @update:model-value="(id) => change({ breakdown: id })">
        <template #activator="{ props: menu }"><v-btn v-bind="menu" variant="outlined" prepend-icon="plus" append-icon="chevron-down" class="text-none">Break down by</v-btn></template>
      </ChoiceMenu>
      <v-btn v-if="canShowChange(query) && !query.compare" variant="outlined" prepend-icon="plus" class="text-none" @click="change({ compare: true })">Compare with the period before</v-btn>
    </div>
  </div>
</template>

<style scoped>
.widget-sentence {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

/* Lines of about the same length: a last choice is never left alone on one. */
.widget-sentence__text.mp-display-sm {
  max-width: 1160px;
  color: var(--text-muted);
  text-wrap: balance;
}

.widget-sentence__rows {
  padding: var(--mp-space-8) var(--mp-space-16);
  border-block-start: 1px solid var(--choice-rule);
}

.widget-sentence__setting {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: var(--mp-component-control-height);
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
}

.widget-sentence__more {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
}
</style>
