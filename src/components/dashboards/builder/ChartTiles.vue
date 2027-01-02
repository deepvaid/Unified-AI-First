<script setup lang="ts">
// The charts that suit the widget, each a small drawing of its own figures, so the chart is chosen by
// looking. One that does not suit is not shown (`chartsFor`).
import { computed } from 'vue'
import { CHARTS, TIME, type ChartKind, type WidgetQuery } from '@/widgetBuilder/query'

const props = defineProps<{
  kinds: ChartKind[]
  /** The widget's figures, a few of them (`sketchOf`). */
  sizes: number[]
  by: WidgetQuery['by']
}>()

const model = defineModel<ChartKind>({ required: true })

const W = 60
const H = 40
/** The figures as parts of the largest. With none, a plain shape: the tile still says which chart it is. */
const parts = computed(() => {
  const most = Math.max(...props.sizes, 0)
  if (!most || props.sizes.length < 2) return props.by === TIME ? [0.5, 0.8, 0.6, 1, 0.75, 0.9] : [1, 0.6, 0.45, 0.3]
  return props.sizes.map((size) => size / most)
})
const largest = computed(() => parts.value.indexOf(1))
/** A line uses its whole height: days of sales are all near the top of a scale that starts at 0. */
const points = computed(() => {
  const low = Math.min(...parts.value)
  const reach = 1 - low || 1
  return parts.value.map((part, at) => `${((at / (parts.value.length - 1)) * (W - 4) + 2).toFixed(1)},${(H - 4 - ((part - low) / reach) * (H - 10)).toFixed(1)}`).join(' ')
})
const columns = computed(() => {
  const step = W / parts.value.length
  return parts.value.map((part, at) => ({ x: at * step + step * 0.15, width: step * 0.7, height: Math.max(2, part * (H - 4)) }))
})
const rows = computed(() => {
  const step = H / Math.max(parts.value.slice(0, 5).length, 4)
  return parts.value.slice(0, 5).map((part, at) => ({ y: at * step + step * 0.2, height: step * 0.6, width: Math.max(2, part * W) }))
})
/** The ring's parts, as where each starts and how long it is, of 100. */
const ring = computed(() => {
  const five = parts.value.slice(0, 5)
  const whole = five.reduce((sum, part) => sum + part, 0)
  let from = 0
  return five.map((part) => {
    const length = (part / whole) * 100
    from += length
    return { length: Math.max(0, length - 2), from: from - length }
  })
})
const shade = (at: number) => 1 - Math.min(at, 4) * 0.2
</script>

<template>
  <div class="chart-tiles" role="group" aria-label="Chart">
    <button v-for="kind in kinds" :key="kind" type="button" class="chart-tiles__tile" :class="{ 'chart-tiles__tile--on': model === kind }" :aria-pressed="model === kind" @click="model = kind">
      <svg class="chart-tiles__sketch" :viewBox="`0 0 ${W} ${H}`" aria-hidden="true">
        <template v-if="kind === 'line' || kind === 'area'">
          <polygon v-if="kind === 'area'" :points="`2,${H} ${points} ${W - 2},${H}`" class="chart-tiles__soft" />
          <polyline :points="points" class="chart-tiles__line" />
        </template>
        <template v-else-if="kind === 'column' || kind === 'stacked'">
          <template v-for="(column, at) in columns" :key="at">
            <rect :x="column.x" :y="H - column.height" :width="column.width" :height="column.height" rx="1" :class="kind === 'stacked' || (by !== TIME && at !== largest) ? 'chart-tiles__soft' : 'chart-tiles__full'" />
            <rect v-if="kind === 'stacked'" :x="column.x" :y="H - column.height * 0.55" :width="column.width" :height="column.height * 0.55" rx="1" class="chart-tiles__full" />
          </template>
        </template>
        <template v-else-if="kind === 'bar'">
          <rect v-for="(row, at) in rows" :key="at" x="0" :y="row.y" :width="row.width" :height="row.height" rx="1" :class="at === largest ? 'chart-tiles__full' : 'chart-tiles__soft'" />
        </template>
        <g v-else-if="kind === 'donut'" :transform="`rotate(-90 ${W / 2} ${H / 2})`">
          <circle v-for="(part, at) in ring" :key="at" :cx="W / 2" :cy="H / 2" r="14" pathLength="100" class="chart-tiles__ring" :stroke-dasharray="`${part.length} 100`" :stroke-dashoffset="-part.from" :opacity="shade(at)" />
        </g>
        <template v-else-if="kind === 'list'">
          <template v-for="(row, at) in rows.slice(0, 3)" :key="at">
            <path :d="`M1 ${at * 14 + 3}h${24 - at * 4}M${W - 11} ${at * 14 + 3}h10`" class="chart-tiles__text" />
            <path :d="`M1 ${at * 14 + 9}h${W - 2}`" class="chart-tiles__track" />
            <path :d="`M1 ${at * 14 + 9}h${Math.max(2, row.width - 2)}`" class="chart-tiles__meter" />
          </template>
        </template>
        <template v-else>
          <path :d="`M0 4h${W}`" class="chart-tiles__meter" />
          <path v-for="at in 3" :key="at" :d="`M1 ${at * 10 + 4}h24M${W - 15} ${at * 10 + 4}h14`" class="chart-tiles__text" />
        </template>
      </svg>
      <span>{{ CHARTS[kind].label }}</span>
    </button>
  </div>
</template>

<style scoped>
.chart-tiles {
  --sketch: var(--accent-default);
  --sketch-soft: color-mix(in srgb, var(--accent-default) 32%, var(--surface-primary));

  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
}

.chart-tiles__tile {
  display: flex;
  /* One under another, unless the page has them in a row. */
  flex: 1 1 var(--chart-tile-basis, 100%);
  align-items: center;
  gap: var(--mp-space-14);
  padding: var(--mp-space-12) var(--mp-space-14);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-input-radius);
  background: var(--surface-primary);
  color: var(--text-primary);
  font: inherit;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  text-align: start;
  cursor: pointer;
  transition: border-color var(--mp-motion-duration-fast) var(--mp-motion-easing-standard), background var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
}

.chart-tiles__tile:not(.chart-tiles__tile--on):hover {
  border-color: var(--sketch-soft);
}

.chart-tiles__tile:active {
  background: color-mix(in srgb, var(--accent-default) 14%, var(--surface-primary));
}

.chart-tiles__tile:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.chart-tiles__tile--on {
  border-color: var(--accent-default);
  background: color-mix(in srgb, var(--accent-default) 8%, var(--surface-primary));
}

.chart-tiles__sketch {
  flex: none;
  width: var(--mp-space-64);
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.chart-tiles__full { fill: var(--sketch); }
.chart-tiles__soft { fill: var(--sketch-soft); }
.chart-tiles__line { stroke: var(--sketch); stroke-width: 2.5; }
.chart-tiles__ring { stroke: var(--sketch); stroke-width: 9; stroke-linecap: butt; }
.chart-tiles__text { stroke: var(--sketch-soft); stroke-width: 2.5; }
.chart-tiles__track { stroke: color-mix(in srgb, var(--accent-default) 14%, var(--surface-primary)); stroke-width: 3; }
.chart-tiles__meter { stroke: var(--sketch); stroke-width: 3; }
</style>
