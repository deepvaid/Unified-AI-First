<script setup lang="ts">
// The widget as a sentence: "Show net revenue from orders, by sales channel, for the last 30 days". Each
// choice is a word of it. What is optional is a button under it until it is used, and then a part of it too.
// What goes with what is decided in src/widgetBuilder/query.ts.
import { computed, ref } from 'vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpSplitButton from '@/components/MpSplitButton.vue'
import { DASHBOARD_RANGE_LABELS } from '@/stores/dashboards/rangeLabels'
import { useWidgetFactsStore } from '@/stores/useWidgetFacts'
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
  periodPhrase,
  settle,
  splitsOf,
  withSource,
  type BuilderFilter,
  type BuilderSource,
  type WidgetQuery,
} from '@/widgetBuilder/query'
import SentenceWord from './SentenceWord.vue'
import WidgetFilterRow from './WidgetFilterRow.vue'

const props = defineProps<{
  /** The data the account has. */
  sources: BuilderSource[]
  /** The dashboard's dates in words: "Last 30 days". */
  dashboardDates: string
}>()

const query = defineModel<WidgetQuery>({ required: true })
/** Every choice goes through here, so what no longer fits is put right at once. */
function change(part: Partial<WidgetQuery>) {
  query.value = settle({ ...query.value, ...part })
}

const facts = useWidgetFactsStore()
const source = computed(() => BUILDER_SOURCES[query.value.source])
const sourceItems = computed(() => props.sources.map((id) => ({ value: id, title: BUILDER_SOURCES[id].label, subtitle: BUILDER_SOURCES[id].description, icon: BUILDER_SOURCES[id].icon })))

// ── Figures ──
const figures = computed(() => query.value.measures.map((id) => measureOf(query.value.source, id)!))
/** "The number of tickets", where its own name would say "tickets from tickets". */
const counts = computed(() => figures.value.length === 1 && figures.value[0]!.label === source.value.label)
/** The figure in this place, or one that is not in the sentence yet. */
const figureItems = (place: number) => source.value.measures
  .filter((measure) => query.value.measures.indexOf(measure.id) === place || !query.value.measures.includes(measure.id))
  .map((measure) => ({ value: measure.id, title: measure.label, subtitle: measure.help }))
const figuresToAdd = computed(() => (query.value.by && !query.value.breakdown && query.value.measures.length < MAX_MEASURES
  ? source.value.measures.filter((measure) => !query.value.measures.includes(measure.id)).map((measure) => ({ key: measure.id, title: measure.label, subtitle: measure.help }))
  : []))
const setFigure = (place: number, id: string) => change({ measures: query.value.measures.map((measure, at) => (at === place ? id : measure)) })

// ── Split ──
const ONE_FIGURE = 'one'
const fields = computed(() => splitsOf(query.value.source).map((field) => ({ value: field.id, title: field.label })))
const splitItems = computed(() => [{ value: TIME, title: 'Over time' }, { value: ONE_FIGURE, title: 'As one figure' }, ...fields.value.map((field) => ({ ...field, title: `By ${inSentence(field.title)}` }))])
const splitText = computed(() => inSentence(splitItems.value.find((item) => item.value === (query.value.by ?? ONE_FIGURE))!.title))
const breakdownItems = computed(() => fields.value.filter((field) => field.value !== query.value.by))
const canBreakDown = computed(() => !!query.value.by && query.value.measures.length === 1 && !query.value.breakdown)

// ── Filters ──
const filterFields = computed(() => source.value.fields.map((field) => ({ key: field.id, title: field.label })))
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
const periodItems = computed(() => [
  { value: FOLLOWS as string, title: `The dashboard’s: ${periodPhrase(props.dashboardDates).text}`, subtitle: 'Changes with the dashboard' },
  ...OWN_RANGES.map((range) => ({ value: range as string, title: DASHBOARD_RANGE_LABELS[range] })),
])
const compares = computed(() => canShowChange(query.value) && query.value.compare)
const SORTS = [{ value: 'high', label: 'Largest', text: 'largest first' }, { value: 'low', label: 'Smallest', text: 'smallest first' }, { value: 'name', label: 'Name', text: 'by name' }]
const sortText = computed(() => SORTS.find((sort) => sort.value === query.value.sort)!.text)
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
          :items="figureItems(place)"
          :model-value="figure.id"
          :remove-label="figures.length > 1 ? `Remove ${inSentence(figure.label)}` : undefined"
          @update:model-value="(id) => setFigure(place, id)"
          @remove="change({ measures: query.measures.filter((id) => id !== figure.id) })"
        />
      </template>
      {{ counts ? 'of' : 'from' }}
      <SentenceWord :text="inSentence(source.label)" name="Data" :items="sourceItems" :model-value="query.source" searchable @update:model-value="(id) => { query = withSource(query, id) }" />
      {{ ' ' }}
      <SentenceWord :text="splitText" name="Split" :items="splitItems" :model-value="query.by ?? ONE_FIGURE" searchable @update:model-value="(id) => change({ by: id === ONE_FIGURE ? null : id })" />
      <template v-if="query.breakdown">
        broken down by
        <SentenceWord :text="inSentence(fieldOf(query.source, query.breakdown)!.label)" name="Breakdown" :items="breakdownItems" :model-value="query.breakdown" searchable remove-label="Remove the breakdown" @update:model-value="(id) => change({ breakdown: id })" @remove="change({ breakdown: null })" />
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
          <WidgetFilterRow :model-value="filter" :source="query.source" :place="place + 1" :values="facts.valuesOf(query.source, filter.field)" @update:model-value="(next) => setFilter(place, next)" />
        </SentenceWord>
      </template>
      {{ period.before }}
      <SentenceWord :text="period.text" name="Dates" :items="periodItems" :model-value="query.range ?? FOLLOWS" @update:model-value="(range) => change({ range: range === FOLLOWS ? null : range as WidgetQuery['range'] })" />
      <template v-if="compares">
        against
        <SentenceWord text="the period before" name="Comparison" :items="[]" remove-label="Stop comparing" @remove="change({ compare: false })">
          <p class="text-body-2 mb-0">Each figure shows how much it changed from the same number of days just before.</p>
        </SentenceWord>
      </template>
      <template v-if="canRank(query)">
        sorted
        <SentenceWord :text="sortText" name="Order">
          <MpFormGrid>
            <MpFormField label="Order">
              <MpSegmentedControl :model-value="query.sort" :items="SORTS" ariaLabel="Order" @update:model-value="(sort) => change({ sort: sort as WidgetQuery['sort'] })" />
            </MpFormField>
            <MpFormField label="Rows at most">
              <MpSegmentedControl :model-value="String(query.limit)" :items="limits" ariaLabel="Rows at most" @update:model-value="(limit) => change({ limit: Number(limit) })" />
            </MpFormField>
            <v-switch v-if="query.sort === 'high'" :model-value="query.rest" label="Add up the rest as “All others”" hide-details @update:model-value="(rest) => change({ rest: !!rest })" />
          </MpFormGrid>
        </SentenceWord>
      </template>
    </div>

    <div class="widget-sentence__more">
      <MpSplitButton v-if="query.filters.length < MAX_FILTERS" label="Add filter" icon="plus" :items="filterFields" @select="addFilter" />
      <MpSplitButton v-if="figuresToAdd.length" label="Add a figure" icon="plus" :items="figuresToAdd" @select="(id) => change({ measures: [...query.measures, id] })" />
      <MpSplitButton v-if="canBreakDown" label="Break down by" icon="plus" :items="breakdownItems.map((item) => ({ key: item.value, title: item.title }))" @select="(id) => change({ breakdown: id })" />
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

.widget-sentence__more {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
}
</style>
