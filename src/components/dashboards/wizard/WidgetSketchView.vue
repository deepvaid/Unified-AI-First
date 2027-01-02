<script setup lang="ts">
// A ready-made widget as a small drawing of its own figures (src/stores/dashboards/widgetSketch.ts). Drawn, not
// the card itself made small: a chart at a third of its size has no words anyone can read.
import { computed } from 'vue'
import type { WidgetSketch } from '@/stores/dashboards/widgetSketch'

const props = defineProps<{ sketch: WidgetSketch }>()

const W = 240
const H = 72

/** Points over the lines' own range, so a day's sales are not a flat line near the top. */
function pointsOf(line: readonly number[], all: readonly (readonly number[])[], width: number, height: number): string {
  const values = all.flat()
  const low = Math.min(...values)
  const reach = Math.max(...values) - low || 1
  return line.map((size, at) => `${((at / Math.max(line.length - 1, 1)) * (width - 4) + 2).toFixed(1)},${(height - 3 - ((size - low) / reach) * (height - 6)).toFixed(1)}`).join(' ')
}
const columns = computed(() => {
  if (props.sketch.shape !== 'columns') return []
  const { stacks } = props.sketch
  const most = Math.max(...stacks.map((parts) => parts.reduce((sum, part) => sum + part, 0))) || 1
  const step = W / stacks.length
  const width = Math.min(step * 0.64, 32)
  return stacks.flatMap((parts, at) => {
    let top = H
    return parts.map((part, place) => {
      const height = (part / most) * H
      top -= height
      return { x: at * step + (step - width) / 2, y: top, width, height: Math.max(height - (place < parts.length - 1 ? 1 : 0), 0), shade: shade(place) }
    })
  })
})
/** Parts of a whole, as where each starts and how long it is, of 100. */
const parts = computed(() => {
  if (props.sketch.shape !== 'ring' && props.sketch.shape !== 'share') return []
  const five = props.sketch.parts.slice(0, 5)
  const whole = props.sketch.parts.reduce((sum, part) => sum + part, 0) || 1
  let from = 0
  return five.map((part, place) => {
    const length = (part / whole) * 100
    from += length
    return { from: from - length, length: Math.max(0, length - 1.5), shade: shade(place) }
  })
})
const mostCell = computed(() => (props.sketch.shape === 'grid' ? Math.max(...props.sketch.cells.flat(), 1) : 1))
function shade(place: number): number {
  return [1, 0.5, 0.28, 0.18, 0.12][Math.min(place, 4)]!
}
</script>

<template>
  <div class="widget-sketch" :class="`widget-sketch--${sketch.shape}`">
    <template v-if="sketch.shape === 'figure'">
      <div>
        <div class="widget-sketch__figure">{{ sketch.value }}</div>
        <div v-if="sketch.change" class="widget-sketch__change">{{ sketch.change }}</div>
      </div>
      <svg v-if="sketch.line" class="widget-sketch__spark" viewBox="0 0 96 40"><polyline :points="pointsOf(sketch.line, [sketch.line], 96, 40)" /></svg>
    </template>

    <svg v-else-if="sketch.shape === 'line'" class="widget-sketch__wide" :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none">
      <polygon v-if="sketch.before || sketch.lines.length === 1" class="widget-sketch__area" :points="`2,${H} ${pointsOf(sketch.lines[0]!, sketch.lines, W, H)} ${W - 2},${H}`" />
      <polyline v-for="(line, at) in sketch.lines" :key="at" :points="pointsOf(line, sketch.lines, W, H)" :class="{ 'widget-sketch__before': sketch.before && at > 0 }" :opacity="sketch.before ? 1 : [1, 0.55, 0.32][at]" />
    </svg>

    <svg v-else-if="sketch.shape === 'columns'" class="widget-sketch__wide" :viewBox="`0 0 ${W} ${H}`">
      <rect v-for="(column, at) in columns" :key="at" :x="column.x" :y="column.y" :width="column.width" :height="column.height" rx="2" :opacity="column.shade" />
    </svg>

    <template v-else-if="sketch.shape === 'ring'">
      <svg class="widget-sketch__ring" viewBox="0 0 64 64"><g transform="rotate(-90 32 32)"><circle v-for="(part, at) in parts" :key="at" cx="32" cy="32" r="25" pathLength="100" :stroke-dasharray="`${part.length} 100`" :stroke-dashoffset="-part.from" :opacity="sketch.value && at ? 0.16 : part.shade" /></g></svg>
      <div v-if="sketch.value" class="min-width-0">
        <div class="widget-sketch__figure">{{ sketch.value }}</div>
        <div class="widget-sketch__change">{{ sketch.rows[0]?.label }}</div>
      </div>
    </template>

    <svg v-else-if="sketch.shape === 'share'" class="widget-sketch__share" viewBox="0 0 100 6" preserveAspectRatio="none">
      <!-- The parts that are not named, so the bar is the whole. -->
      <rect width="100" height="6" opacity="0.08" />
      <rect v-for="(part, at) in parts" :key="at" :x="part.from" y="0" :width="part.length" height="6" :opacity="part.shade" />
    </svg>

    <div v-else-if="sketch.shape === 'grid'" class="widget-sketch__grid">
      <div v-for="(row, at) in sketch.cells" :key="at"><span v-for="(cell, place) in row" :key="place" :style="{ opacity: 0.08 + (cell / mostCell) * 0.92 }" /></div>
    </div>

    <dl v-if="'rows' in sketch && !(sketch.shape === 'ring' && sketch.value)" class="widget-sketch__rows">
      <div v-for="(row, at) in sketch.rows" :key="at">
        <dt>{{ row.label }}</dt>
        <dd v-if="row.value">{{ row.value }}</dd>
        <span v-if="row.size !== undefined" class="widget-sketch__meter" :style="{ width: `${Math.max(row.size * 100, 2)}%` }" />
      </div>
    </dl>
  </div>
</template>

<style scoped>
.widget-sketch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-16);
  width: 100%;
  height: 100%;
  color: var(--text-primary);
}

svg {
  flex: none;
  overflow: visible;
  fill: var(--accent-default);
}

polyline {
  fill: none;
  stroke: var(--accent-default);
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
  vector-effect: non-scaling-stroke;
}

.widget-sketch__figure {
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
  letter-spacing: var(--mp-letterSpacing-snug);
  line-height: var(--mp-lineHeight-snug);
}

.widget-sketch__change {
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
  font-variant-numeric: tabular-nums;
}

.widget-sketch__spark {
  width: calc(var(--mp-space-48) * 2);
  height: var(--mp-space-40);
}

.widget-sketch__wide {
  width: 100%;
  height: 100%;
}

.widget-sketch__area {
  opacity: 0.12;
}

.widget-sketch__before {
  stroke: color-mix(in srgb, var(--text-muted) 50%, transparent);
  stroke-dasharray: 3 4;
  stroke-width: 1.5;
}

.widget-sketch__ring {
  width: var(--mp-space-64);
  height: var(--mp-space-64);
}

.widget-sketch__ring circle {
  fill: none;
  stroke: var(--accent-default);
  stroke-width: 11;
}

.widget-sketch--ring:has(.widget-sketch__figure) {
  justify-content: flex-start;
}

.widget-sketch--share {
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
}

.widget-sketch__share {
  width: 100%;
  height: var(--mp-space-14);
}

.widget-sketch__grid {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  height: 100%;
}

.widget-sketch__grid > div {
  display: flex;
  flex: 1;
  gap: 2px;
}

.widget-sketch__grid span {
  flex: 1;
  border-radius: 2px;
  background: var(--accent-default);
}

.widget-sketch__rows {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-space-20);
}

.widget-sketch__rows > div {
  display: flex;
  position: relative;
  justify-content: space-between;
  gap: var(--mp-space-8);
  padding-block: var(--mp-space-2);
}

.widget-sketch__rows dt {
  overflow: hidden;
  color: var(--text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.widget-sketch__rows dd {
  flex: none;
  margin: 0;
  font-variant-numeric: tabular-nums;
  font-weight: var(--mp-fontWeight-medium);
}

.widget-sketch__meter {
  position: absolute;
  inset: auto auto 0 0;
  height: 2px;
  border-radius: 2px;
  background: var(--accent-default);
}
</style>
