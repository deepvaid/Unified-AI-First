<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useTheme } from 'vuetify'
import { LoaderRing } from '@/lib/davinci-orb/loader'

const props = withDefaults(defineProps<{
  /** Ring size on `component.loader.size`: sm 32 (in a button) · md 80 (in a card) · lg 160 (a page). */
  size?: 'sm' | 'md' | 'lg'
  /** What is being waited for. Shown under the ring and announced; without it "Loading" is announced. */
  label?: string
  /** 0–100 when progress is known: the dots fill round the ring. `lg` also shows the percentage. */
  value?: number
  /** The page says it itself: the label is not a live region. For a button, or several loaders at once. */
  silent?: boolean
}>(), {
  size: 'md',
})

/** `done / total * 100` is NaN while the total is still 0: that is no value yet. */
const known = computed(() => (Number.isFinite(props.value) ? props.value : undefined))
const percent = computed(() =>
  known.value === undefined ? undefined : Math.round(Math.min(100, Math.max(0, known.value))),
)

const labelId = useId()
const canvas = ref<HTMLCanvasElement | null>(null)
let ring: LoaderRing | null = null

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

function draw() {
  ring?.destroy()
  if (canvas.value) ring = new LoaderRing(canvas.value, { value: known.value, reducedMotion: reducedMotion.matches })
}

onMounted(() => {
  draw()
  reducedMotion.addEventListener('change', draw)
})
onBeforeUnmount(() => {
  reducedMotion.removeEventListener('change', draw)
  ring?.destroy()
})

watch(known, (value) => ring?.setValue(value))

const theme = useTheme()
watch(() => theme.name.value, () => nextTick(() => ring?.refresh()))
</script>

<template>
  <div class="mp-loader" :class="`mp-loader--${size}`">
    <div
      class="mp-loader__ring"
      :role="percent === undefined ? undefined : 'progressbar'"
      :aria-labelledby="percent === undefined ? undefined : labelId"
      :aria-valuenow="percent"
      :aria-valuemin="percent === undefined ? undefined : 0"
      :aria-valuemax="percent === undefined ? undefined : 100"
    >
      <canvas ref="canvas" class="mp-loader__canvas" aria-hidden="true" />
      <span v-if="percent !== undefined && size === 'lg'" class="mp-loader__percent" aria-hidden="true">{{ percent }}%</span>
    </div>
    <!-- Always text: a live region announces what it holds, not its aria-label. -->
    <div :id="labelId" :role="silent ? undefined : 'status'" :class="label ? 'mp-loader__label' : 'd-sr-only'">{{ label || 'Loading' }}</div>
  </div>
</template>

<style scoped>
/* The dust takes the text colour it stands in, the arc the accent. On a filled surface set
   `--mp-loader-arc: currentColor`, so both follow that surface's own ink; a button does it here. */
.mp-loader {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-12);
}

.v-btn .mp-loader {
  --mp-loader-arc: currentColor;
}

.mp-loader__ring {
  position: relative;
  display: grid;
  place-items: center;
  flex: none;
}

.mp-loader--sm .mp-loader__ring {
  width: var(--mp-component-loader-size-sm);
  height: var(--mp-component-loader-size-sm);
}

.mp-loader--md .mp-loader__ring {
  width: var(--mp-component-loader-size-md);
  height: var(--mp-component-loader-size-md);
}

.mp-loader--lg .mp-loader__ring {
  width: var(--mp-component-loader-size-lg);
  height: var(--mp-component-loader-size-lg);
}

.mp-loader__canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  color: var(--mp-loader-arc, var(--accent-default));
}

.mp-loader__percent {
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}

.mp-loader__label {
  color: var(--text-muted);
  font-size: var(--mp-fontSize-14);
  text-align: center;
}
</style>
