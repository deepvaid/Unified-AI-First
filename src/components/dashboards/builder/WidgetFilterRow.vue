<script setup lang="ts">
// One filter of a built widget: a field, whether it is or is not, and its values; for a number, over or
// under an amount.
import { computed } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { BUILDER_SOURCES, fieldOf, isFilled, type BuilderFilter, type BuilderSource, type FilterOp } from '@/widgetBuilder/query'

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
const fields = computed(() => BUILDER_SOURCES[props.source].fields.map(({ id, label }) => ({ value: id, title: label })))
const ops = computed<Array<{ value: FilterOp; title: string }>>(() => (field.value?.number
  ? [{ value: 'over', title: 'is over' }, { value: 'under', title: 'is under' }]
  : [{ value: 'is', title: 'is' }, { value: 'not', title: 'is not' }]))

function chooseField(id: string) {
  filter.value = { field: id, op: fieldOf(props.source, id)?.number ? 'over' : 'is', values: [], amount: null }
}

function typeAmount(text: string | number | null) {
  const amount = text === '' || text === null ? null : Number(text)
  filter.value = { ...filter.value, amount: amount !== null && Number.isFinite(amount) ? amount : null }
}
</script>

<template>
  <div class="filter-row" role="group" :aria-label="`Filter ${place}`">
    <MpFormGrid :cols="1">
      <div class="mp-form-grid__trailing">
        <v-select :model-value="filter.field" :items="fields" label="Filter by" hide-details @update:model-value="chooseField" />
        <v-btn icon="trash-2" variant="text" :aria-label="`Remove filter ${place}`" @click="emit('remove')" />
      </div>
      <div class="filter-row__test">
        <v-select
          :model-value="filter.op"
          :items="ops"
          :aria-label="`How filter ${place} compares`"
          hide-details
          @update:model-value="(op: FilterOp) => { filter = { ...filter, op } }"
        />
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
      </div>
    </MpFormGrid>
    <p v-if="!isFilled(filter)" class="filter-row__note">Not used until you {{ field?.number ? 'enter an amount' : 'choose a value' }}.</p>
  </div>
</template>

<style scoped>
.filter-row {
  padding: var(--mp-component-card-paddingCompact);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
}

.filter-row__test {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 12fr);
  gap: var(--mp-space-8);
  align-items: start;
}

.filter-row__note {
  margin: var(--mp-space-8) 0 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
}
</style>
