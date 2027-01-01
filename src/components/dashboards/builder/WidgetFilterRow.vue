<script setup lang="ts">
// One filter of a built widget: a field, whether it is or is not, and its values; for a number, over or
// under an amount. The field is chosen when the filter is added.
import { computed } from 'vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { fieldOf, isFilled, type BuilderFilter, type BuilderSource, type FilterOp } from '@/widgetBuilder/query'

const props = defineProps<{
  source: BuilderSource
  /** Its place in the list, from 1: it names the row for a screen reader. */
  place: number
  /** The values the field has in the account's records. */
  values: string[]
}>()

const filter = defineModel<BuilderFilter>({ required: true })

const emit = defineEmits<{
  remove: []
}>()

const field = computed(() => fieldOf(props.source, filter.value.field))
const ops = computed<Array<{ value: FilterOp; label: string }>>(() => (field.value?.number
  ? [{ value: 'over', label: 'Over' }, { value: 'under', label: 'Under' }]
  : [{ value: 'is', label: 'Is' }, { value: 'not', label: 'Is not' }]))

function typeAmount(text: string | number | null) {
  const amount = text === '' || text === null ? null : Number(text)
  filter.value = { ...filter.value, amount: amount !== null && Number.isFinite(amount) ? amount : null }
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
      <v-btn icon="trash-2" variant="text" size="small" :aria-label="`Remove filter ${place}: ${field?.label}`" @click="emit('remove')" />
    </div>
    <v-text-field
      v-if="field?.number"
      :model-value="filter.amount"
      type="number"
      inputmode="decimal"
      :prefix="field.number === 'currency' ? '$' : undefined"
      :aria-label="`Amount for filter ${place}`"
      hide-details
      @update:model-value="typeAmount"
    />
    <v-autocomplete
      v-else
      :model-value="filter.values"
      :items="values"
      :aria-label="`Values for filter ${place}`"
      placeholder="Choose values"
      multiple
      chips
      closable-chips
      hide-details
      @update:model-value="(chosen: string[]) => { filter = { ...filter, values: chosen } }"
    />
    <p v-if="!isFilled(filter)" class="filter-row__note">Not used until you {{ field?.number ? 'enter an amount' : 'choose a value' }}.</p>
  </div>
</template>

<style scoped>
.filter-row {
  padding: var(--mp-component-card-paddingCompact);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
}

.filter-row__head {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  margin-block-end: var(--mp-space-8);
}

.filter-row__field {
  flex: 1;
  min-width: 0;
  color: var(--text-primary);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}

.filter-row__note {
  margin: var(--mp-space-8) 0 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
}
</style>
