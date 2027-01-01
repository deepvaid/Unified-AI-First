<script setup lang="ts">
// The charts that suit what the builder was asked for, as tiles. One that does not suit is not shown,
// so there is never a chart to choose that the figures cannot fill.
import { CHARTS, type ChartKind } from '@/widgetBuilder/query'

defineProps<{
  kinds: ChartKind[]
  /** The id of the text that names the group. */
  labelledby?: string
}>()

const model = defineModel<ChartKind>({ required: true })
</script>

<template>
  <div class="chart-kinds" role="group" :aria-labelledby="labelledby">
    <button
      v-for="kind in kinds"
      :key="kind"
      type="button"
      class="chart-kinds__tile"
      :class="{ 'chart-kinds__tile--on': model === kind }"
      :aria-pressed="model === kind"
      @click="model = kind"
    >
      <v-icon size="20">{{ CHARTS[kind].icon }}</v-icon>
      <span>{{ CHARTS[kind].label }}</span>
    </button>
  </div>
</template>

<style scoped>
.chart-kinds {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-space-8);
}

.chart-kinds__tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-6);
  padding: var(--mp-space-12) var(--mp-space-6);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-input-radius);
  background: var(--surface-primary);
  color: var(--text-primary);
  font: inherit;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  cursor: pointer;
  transition: border-color 120ms ease, background 120ms ease;
}

.chart-kinds__tile:hover {
  background: var(--surface-secondary);
}

.chart-kinds__tile:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.chart-kinds__tile--on {
  border-color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.06);
}

.chart-kinds__tile--on .v-icon {
  color: rgb(var(--v-theme-primary));
}
</style>
