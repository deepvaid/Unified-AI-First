<script setup lang="ts">
import { computed } from 'vue'

// Columns along a time axis: hours of a day, months of a year. One measure, with an optional second
// series to compare it against (yesterday, last year) in a quiet neutral. Small enough for a card, and
// drawn in plain HTML: a dashboard widget with zoom, many series or a legend of its own stays Apex.

export interface ChartColumn {
  /** Under the column: "9 am", "Nov". */
  label: string
  /** Under the column when the label is too long for it, or '' to leave it out; the tooltip and the table keep the label. */
  axis?: string
  value: number
  compare?: number
}

const props = withDefaults(defineProps<{
  columns: ChartColumn[]
  /** Writes a value: "$1,204". */
  format?: (value: number) => string
  /** Names the chart for assistive tech, which gets the figures as a table. */
  ariaLabel: string
  /** What the columns are ("Today"). Shown as a legend only beside `compareLabel`. */
  seriesLabel?: string
  compareLabel?: string
}>(), {
  format: (value: number) => value.toLocaleString('en-US'),
  seriesLabel: 'Value',
  compareLabel: undefined,
})

const top = computed(() => Math.max(0, ...props.columns.flatMap((column) => [column.value, column.compare ?? 0])))
const share = (value = 0) => (top.value ? `${(value / top.value) * 100}%` : '0%')
</script>

<template>
  <figure class="mp-column-chart" :aria-label="ariaLabel">
    <figcaption v-if="compareLabel" class="mp-column-chart__legend" aria-hidden="true">
      <span class="mp-column-chart__key">{{ seriesLabel }}</span>
      <span class="mp-column-chart__key mp-column-chart__key--compare">{{ compareLabel }}</span>
    </figcaption>
    <div class="mp-column-chart__plot" aria-hidden="true">
      <span class="mp-column-chart__top">{{ format(top) }}</span>
      <v-tooltip v-for="column in columns" :key="column.label" location="top" :open-delay="0">
        <template #activator="{ props: tip }">
          <div v-bind="tip" class="mp-column-chart__slot">
            <div class="mp-column-chart__pair">
              <span v-if="compareLabel" class="mp-column-chart__bar mp-column-chart__bar--compare" :style="{ height: share(column.compare) }" />
              <span class="mp-column-chart__bar" :style="{ height: share(column.value) }" />
            </div>
            <span class="mp-column-chart__label">{{ column.axis ?? column.label }}</span>
          </div>
        </template>
        <strong>{{ column.label }}</strong><br>
        <template v-if="compareLabel">{{ seriesLabel }}: </template>{{ format(column.value) }}
        <template v-if="compareLabel"><br>{{ compareLabel }}: {{ format(column.compare ?? 0) }}</template>
      </v-tooltip>
    </div>
    <table class="d-sr-only">
      <caption>{{ ariaLabel }}</caption>
      <thead><tr><td /><th scope="col">{{ seriesLabel }}</th><th v-if="compareLabel" scope="col">{{ compareLabel }}</th></tr></thead>
      <tbody>
        <tr v-for="column in columns" :key="column.label">
          <th scope="row">{{ column.label }}</th><td>{{ format(column.value) }}</td><td v-if="compareLabel">{{ format(column.compare ?? 0) }}</td>
        </tr>
      </tbody>
    </table>
  </figure>
</template>

<style scoped>
.mp-column-chart {
  position: relative;
  margin: 0;
  container-type: inline-size;
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}

.mp-column-chart__legend {
  display: flex;
  gap: var(--mp-space-16);
  margin-bottom: var(--mp-space-8);
}

.mp-column-chart__key {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
}

.mp-column-chart__key::before {
  content: '';
  width: var(--mp-space-10);
  height: var(--mp-space-10);
  border-radius: var(--mp-radius-4);
  background: var(--accent-default);
}

.mp-column-chart__plot {
  position: relative;
  display: flex;
  gap: var(--mp-space-2);
  padding-top: var(--mp-space-20);
}

/* The one gridline: the height of the tallest column, and what it stands for. */
.mp-column-chart__top {
  position: absolute;
  inset: 0 0 auto;
  height: var(--mp-space-20);
  border-bottom: 1px dashed var(--border-subtle);
  text-align: end;
  font-variant-numeric: tabular-nums;
}

.mp-column-chart__slot {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  border-radius: var(--mp-radius-4);
}

.mp-column-chart__slot:hover {
  background: var(--surface-secondary);
}

.mp-column-chart__pair {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: var(--mp-space-2);
  height: var(--mp-component-columnChart-height);
  border-bottom: 1px solid var(--border-default);
}

.mp-column-chart__bar {
  flex: 0 1 var(--mp-component-columnChart-columnMaxWidth);
  border-radius: var(--mp-radius-4) var(--mp-radius-4) 0 0;
  background: var(--accent-default);
}

.mp-column-chart__key--compare::before,
.mp-column-chart__bar--compare {
  background: color-mix(in srgb, var(--on-surface-muted) 38%, transparent);
}

.mp-column-chart__label {
  padding-top: var(--mp-space-6);
  text-align: center;
  white-space: nowrap;
}

/* Too narrow for every label: every other one, which keeps its place. */
@container (max-width: 560px) {
  .mp-column-chart__slot:nth-of-type(even) .mp-column-chart__label {
    visibility: hidden;
  }
}
</style>
