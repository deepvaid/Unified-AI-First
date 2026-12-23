<script setup lang="ts">
// A chart or a line drawn to the height its card has left, handed to the slot as `width` and
// `height`. The card is never made taller by it: the box asks for `basis` only, and grows when a
// taller card in the row leaves it more, so there is no blank band under a chart of a fixed height.
import { ref } from 'vue'
import { useElementSize } from '@/composables/useElementSize'

/** `basis`: the least height, in px. By default a chart's own floor (DashboardChartWidget) and its padding. */
withDefaults(defineProps<{ basis?: number }>(), { basis: 244 })

const box = ref<HTMLElement | null>(null)
const { size } = useElementSize(box)
</script>

<template>
  <div ref="box" class="dash-fill" :style="{ flexBasis: `${basis}px` }">
    <slot :width="size.width" :height="size.height" />
  </div>
</template>

<style scoped>
.dash-fill {
  flex-grow: 1;
  flex-shrink: 0;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
</style>
