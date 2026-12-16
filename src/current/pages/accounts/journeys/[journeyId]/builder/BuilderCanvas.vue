<script setup lang="ts">
// The Journey Builder's canvas: the steps, the connections between them (a line with an arrowhead
// into a small in-point circle on the target's left edge, as live) and the drop zone for the palette.
// It moves and connects steps by pointer and reports each change; the page keeps the graph.
import { computed, onBeforeUnmount, ref } from 'vue'
import StepTile from './StepTile.vue'
import { TILE, isStepType, type JourneyGraph, type JourneyStep } from './data'

const props = defineProps<{
  graph: JourneyGraph
}>()

const selected = defineModel<number | null>('selected', { required: true })

const emit = defineEmits<{
  open: [id: number]
  add: [type: string, x: number, y: number]
  move: [id: number, x: number, y: number]
  connect: [from: number, to: number]
  copy: [id: number]
  remove: [id: number]
}>()

interface Point { x: number; y: number }

/** The in-point circle's radius, in canvas pixels. */
const IN_POINT = 4

const root = ref<HTMLElement | null>(null)
const steps = computed(() => new Map(props.graph.steps.map((step) => [step.id, step])))

const outPoint = (step: JourneyStep): Point => ({ x: step.x + TILE, y: step.y + TILE / 2 })
const inPoint = (step: JourneyStep): Point => ({ x: step.x, y: step.y + TILE / 2 })

/** A line that leaves and arrives level, straight when the two points share a row. */
function curve(a: Point, b: Point): string {
  const bend = Math.max(TILE, Math.abs(b.x - a.x) / 2)
  return `M ${a.x} ${a.y} C ${a.x + bend} ${a.y}, ${b.x - bend} ${b.y}, ${b.x} ${b.y}`
}

const lines = computed(() =>
  props.graph.connections.flatMap((connection) => {
    const from = steps.value.get(connection.from)
    const to = steps.value.get(connection.to)
    if (!from || !to) return []
    const end = inPoint(to)
    return [{ key: `${connection.from}-${connection.to}`, d: curve(outPoint(from), { x: end.x - IN_POINT, y: end.y }), end }]
  }),
)

function local(event: MouseEvent): Point {
  const box = root.value!.getBoundingClientRect()
  return { x: event.clientX - box.left, y: event.clientY - box.top }
}

// One pointer gesture at a time: moving a step, or drawing a connection.
let stopTracking: (() => void) | null = null
function track(onMove: (event: PointerEvent) => void, onUp: (event: PointerEvent) => void) {
  const up = (event: PointerEvent) => {
    onUp(event)
    stopTracking?.()
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', up)
  stopTracking = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', up)
    stopTracking = null
  }
}
onBeforeUnmount(() => stopTracking?.())

function grab(step: JourneyStep, event: PointerEvent) {
  if (event.button !== 0) return
  const start = { x: event.clientX, y: event.clientY, left: step.x, top: step.y }
  let moving = false
  track((move) => {
    const dx = move.clientX - start.x
    const dy = move.clientY - start.y
    // A click or a double-click is not a move.
    if (!moving && Math.hypot(dx, dy) < 4) return
    moving = true
    emit('move', step.id, Math.max(0, start.left + dx), Math.max(0, start.top + dy))
  }, () => {})
}

const pending = ref<{ from: JourneyStep; to: Point } | null>(null)
const pendingPath = computed(() => (pending.value ? curve(outPoint(pending.value.from), pending.value.to) : ''))

function connectStart(step: JourneyStep, event: PointerEvent) {
  if (event.button !== 0) return
  pending.value = { from: step, to: local(event) }
  track((move) => {
    if (pending.value) pending.value.to = local(move)
  }, (up) => {
    const target = document.elementFromPoint(up.clientX, up.clientY)?.closest<HTMLElement>('[data-step-id]')
    if (target) emit('connect', step.id, Number(target.dataset.stepId))
    pending.value = null
  })
}

function deselect(event: PointerEvent) {
  if (!(event.target as Element).closest('[data-step-id]')) selected.value = null
}

function dragOver(event: DragEvent) {
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
}

function drop(event: DragEvent) {
  const type = event.dataTransfer?.getData('text/plain') ?? ''
  if (!isStepType(type)) return
  const at = local(event)
  emit('add', type, Math.round(at.x - TILE / 2), Math.round(at.y - TILE / 2))
}
</script>

<template>
  <div
    ref="root"
    class="cur-canvas"
    role="region"
    aria-label="Journey canvas"
    @pointerdown="deselect"
    @dragover.prevent="dragOver"
    @drop.prevent="drop"
  >
    <StepTile
      v-for="step in graph.steps"
      :key="step.id"
      :step="step"
      :selected="selected === step.id"
      @select="selected = step.id"
      @open="emit('open', step.id)"
      @copy="emit('copy', step.id)"
      @remove="emit('remove', step.id)"
      @grab="grab(step, $event)"
      @connect-start="connectStart(step, $event)"
    />

    <svg class="cur-canvas__lines" aria-hidden="true">
      <defs>
        <marker
          id="cur-canvas-arrow"
          viewBox="0 0 10 10"
          refX="10"
          refY="5"
          markerUnits="userSpaceOnUse"
          markerWidth="10"
          markerHeight="10"
          orient="auto"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" class="cur-canvas__arrow" />
        </marker>
      </defs>
      <g v-for="line in lines" :key="line.key">
        <path :d="line.d" class="cur-canvas__line" marker-end="url(#cur-canvas-arrow)" />
        <circle :cx="line.end.x" :cy="line.end.y" :r="IN_POINT" class="cur-canvas__in" />
      </g>
      <path v-if="pending" :d="pendingPath" class="cur-canvas__line" />
    </svg>

    <!-- The page's own furniture (title, search, action bar), over the steps. -->
    <slot />
  </div>
</template>

<style scoped>
.cur-canvas {
  position: relative;
  overflow: hidden;
  user-select: none;
  background-color: rgb(var(--v-theme-background));
  background-image:
    linear-gradient(rgb(var(--v-theme-on-surface), 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgb(var(--v-theme-on-surface), 0.06) 1px, transparent 1px);
  background-size: var(--mp-space-24) var(--mp-space-24);
}

/* Over the tiles, so the arrowhead and the in-point sit on the target's edge; clicks pass through. */
.cur-canvas__lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.cur-canvas__line {
  fill: none;
  stroke: var(--on-surface);
  stroke-width: 2px;
}

.cur-canvas__arrow {
  fill: var(--on-surface);
}

.cur-canvas__in {
  fill: var(--surface-overlay);
  stroke: var(--on-surface-muted);
  stroke-width: 1px;
}
</style>
