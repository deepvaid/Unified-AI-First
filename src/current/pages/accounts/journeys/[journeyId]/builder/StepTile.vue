<script setup lang="ts">
// A step on the Journey Builder's canvas: a square tile in its group's colour with the step's glyph,
// its name under it. Click selects (copy and remove appear on the top corners, as live), double-click
// or Enter opens its settings. The tile is dragged to move it; the out-point on its right edge is
// dragged onto another step to connect them (the canvas does both).
import { computed } from 'vue'
import { hasOutPoint, stepType, TILE, type JourneyStep } from './data'

const props = defineProps<{
  step: JourneyStep
  selected: boolean
  connecting: boolean
}>()

const emit = defineEmits<{
  select: []
  open: []
  copy: []
  remove: []
  grab: [event: PointerEvent]
  connectStart: [event: PointerEvent]
  toggleConnection: []
  nudge: [dx: number, dy: number]
}>()

const type = computed(() => stepType(props.step.type))
const offset = TILE / 4
</script>

<template>
  <div
    class="cur-step"
    :data-step-id="step.id"
    :data-step-name="step.name"
    :style="{ left: `${step.x}px`, top: `${step.y}px` }"
  >
    <button
      type="button"
      :class="['cur-step__tile', `cur-step__tile--${type.tone}`]"
      @click="emit('select')"
      @dblclick="emit('open')"
      @keydown.enter.prevent="emit('open')"
      @keydown.up.prevent="emit('nudge', 0, -offset)"
      @keydown.down.prevent="emit('nudge', 0, offset)"
      @keydown.left.prevent="emit('nudge', -offset, 0)"
      @keydown.right.prevent="emit('nudge', offset, 0)"
      @pointerdown="emit('grab', $event)"
    >
      <v-icon :icon="type.icon" size="28" />
      <span class="cur-step__label">{{ step.name }}</span>
    </button>

    <template v-if="selected">
      <v-btn
        icon="copy"
        color="secondary"
        variant="flat"
        size="x-small"
        class="cur-step__corner cur-step__corner--start"
        :aria-label="`Copy ${step.name}`"
        @click="emit('copy')"
      />
      <v-btn
        icon="x"
        color="secondary"
        variant="flat"
        size="x-small"
        class="cur-step__corner cur-step__corner--end"
        :aria-label="`Remove ${step.name}`"
        @click="emit('remove')"
      />
    </template>

    <button
      v-if="hasOutPoint(step)"
      type="button"
      class="cur-step__out"
      :aria-label="`Connect from ${step.name}`"
      :aria-pressed="connecting"
      @pointerdown.stop.prevent="emit('connectStart', $event)"
      @click="emit('toggleConnection')"
    />
  </div>
</template>

<style scoped>
.cur-step {
  position: absolute;
  width: var(--mp-space-64);
  height: var(--mp-space-64);
}

.cur-step__tile {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  border-radius: var(--mp-radius-12);
  font: inherit;
  cursor: grab;
  touch-action: none;
}

.cur-step__tile:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.cur-step__tile--sky { background: var(--tag-sky-container); color: var(--tag-sky-on-container); }
.cur-step__tile--green { background: var(--tag-green-container); color: var(--tag-green-on-container); }
.cur-step__tile--blue { background: var(--tag-blue-container); color: var(--tag-blue-on-container); }
.cur-step__tile--violet { background: var(--tag-violet-container); color: var(--tag-violet-on-container); }
.cur-step__tile--red { background: var(--tag-red-container); color: var(--tag-red-on-container); }

/* The name sits on the canvas under the tile, wider than the tile when it needs to be. */
.cur-step__label {
  position: absolute;
  top: calc(100% + var(--mp-space-8));
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface);
}

/* Live's two small round marks on the tile's top corners, at the smallest target size WCAG allows. */
.cur-step__corner.v-btn {
  position: absolute;
  top: 0;
  z-index: 1;
  width: var(--mp-space-24);
  height: var(--mp-space-24);
}

.cur-step__corner :deep(.v-icon) {
  font-size: var(--mp-fontSize-16);
}

.cur-step__corner--start {
  left: 0;
  transform: translate(-50%, -50%);
}

.cur-step__corner--end {
  right: 0;
  transform: translate(50%, -50%);
}

/* The out-point: shown while the pointer is over the step. */
.cur-step__out {
  position: absolute;
  top: 50%;
  right: 0;
  width: var(--mp-space-24);
  height: var(--mp-space-24);
  transform: translate(50%, -50%);
  cursor: crosshair;
  touch-action: none;
  opacity: 0;
}

.cur-step__out::after {
  content: '';
  display: block;
  margin: auto;
  width: var(--mp-space-12);
  height: var(--mp-space-12);
  border: 2px solid var(--on-surface-muted);
  border-radius: var(--mp-radius-full);
  background: var(--surface-overlay);
}

.cur-step__out[aria-pressed="true"]::after { background: var(--accent-default); }
.cur-step:hover .cur-step__out,
.cur-step:focus-within .cur-step__out,
.cur-step__out[aria-pressed="true"] {
  opacity: 1;
}
</style>
