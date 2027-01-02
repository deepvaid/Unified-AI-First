<script setup lang="ts">
// One filter of a built widget: a field, whether it is or is not, and its values; for a number, over or
// under an amount. The field is chosen when the filter is added; the sentence takes it out again.
import { computed } from 'vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { fieldOf, isFilled, type BuilderFilter, type BuilderSource, type FilterOp } from '@/widgetBuilder/query'
import ChoiceList from './ChoiceList.vue'

const props = defineProps<{
  source: BuilderSource
  /** Its place in the list, from 1: it names the row for a screen reader. */
  place: number
  /** The values the field has in the account's records, and how many records of the period have each. */
  values: Array<{ value: string; count: number }>
  /** The period: "Last 30 days". */
  dates: string
}>()

const filter = defineModel<BuilderFilter>({ required: true })

const field = computed(() => fieldOf(props.source, filter.value.field))
const ops = computed<Array<{ value: FilterOp; label: string }>>(() => (field.value?.number
  ? [{ value: 'over', label: 'Over' }, { value: 'under', label: 'Under' }]
  : [{ value: 'is', label: 'Is' }, { value: 'not', label: 'Is not' }]))
const items = computed(() => props.values.map(({ value, count }) => ({ value, title: value, note: count.toLocaleString('en-US') })))

function typeAmount(text: string | number | null) {
  const amount = text === '' || text === null ? null : Number(text)
  filter.value = { ...filter.value, amount: amount !== null && Number.isFinite(amount) ? amount : null }
}
function toggle(value: string) {
  const { values } = filter.value
  filter.value = { ...filter.value, values: values.includes(value) ? values.filter((chosen) => chosen !== value) : [...values, value] }
}
</script>

<template>
  <div class="filter-row" role="group" :aria-label="`Filter ${place}: ${field?.label}`">
    <div class="filter-row__head">
      <span class="filter-row__field">{{ field?.label }}</span>
      <MpSegmentedControl
        :model-value="filter.op"
        :items="ops"
        size="sm"
        :ariaLabel="`How ${field?.label} compares`"
        @update:model-value="(op) => { filter = { ...filter, op: op as FilterOp } }"
      />
    </div>
    <div v-if="field?.number" class="filter-row__amount">
      <v-text-field
        :model-value="filter.amount"
        type="number"
        inputmode="decimal"
        :prefix="field.number === 'currency' ? '$' : undefined"
        :aria-label="`Amount for filter ${place}`"
        hide-details
        @update:model-value="typeAmount"
      />
    </div>
    <ChoiceList v-else :name="`Values for filter ${place}`" :items="items" :model-value="filter.values" search-label="Search values" :caption="dates" @choose="toggle" />
    <p v-if="!isFilled(filter)" class="filter-row__note">Not used until you {{ field?.number ? 'enter an amount' : 'choose a value' }}.</p>
  </div>
</template>

<style scoped>
.filter-row {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.filter-row__head {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8);
  padding: var(--mp-space-12) var(--mp-space-16);
}

.filter-row__field {
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}

.filter-row__amount {
  padding: 0 var(--mp-space-16) var(--mp-space-16);
}

.filter-row__note {
  flex: none;
  margin: 0;
  padding: var(--mp-space-8) var(--mp-space-16);
  border-block-start: 1px solid var(--choice-rule);
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-space-20);
}
</style>
