<script setup lang="ts">
// One ready-made widget in Add widget: what it would show on this dashboard, its name, and what it is. Its
// figures are worked out when it comes into view: there are more than sixty of them.
import { computed, ref } from 'vue'
import { useWidgetData } from '@/composables/useWidgetData'
import { hasSketch, sketchOfWidget } from '@/stores/dashboards/widgetSketch'
import type { DashboardFilterState, DashboardWidget, DashboardWidgetLibraryEntry } from '@/stores/dashboards/types'
import WidgetSketchView from './WidgetSketchView.vue'

const props = defineProps<{
  entry: DashboardWidgetLibraryEntry
  /** The dashboard's dates. */
  filters: DashboardFilterState
  /** What the account would need to have it: "Marketing". */
  needs?: string
}>()

const emit = defineEmits<{ select: [] }>()

const seen = ref(false)
const { data } = useWidgetData(
  () => ({ ...props.entry, subtitle: props.entry.description, layout: { x: 0, y: 0, w: 6, h: 6 } }) as DashboardWidget,
  () => props.filters,
)
const sketch = computed(() => {
  const drawn = seen.value && !props.needs ? sketchOfWidget(props.entry.type, data.value) : null
  return hasSketch(drawn) ? drawn : null
})
</script>

<template>
  <button v-intersect.once="{ handler: (isIn: boolean) => { seen ||= isIn }, options: { rootMargin: '200px' } }" type="button" class="library-card" :class="{ 'library-card--locked': needs }" :aria-disabled="!!needs || undefined" @click="!needs && emit('select')">
    <span class="library-card__view" aria-hidden="true">
      <WidgetSketchView v-if="sketch" :sketch="sketch" />
      <v-icon v-else-if="seen || needs" size="24" class="library-card__icon">{{ needs ? 'lock' : entry.icon }}</v-icon>
    </span>
    <span class="library-card__title">{{ entry.title }}</span>
    <span class="library-card__description">{{ needs ? `Comes with ${needs}, which this account does not have.` : entry.description }}</span>
  </button>
</template>

<style scoped>
.library-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 0 0 var(--mp-space-12);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
  background: var(--surface-primary);
  color: var(--text-primary);
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition: border-color var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
}

.library-card:hover {
  border-color: var(--accent-default);
}

.library-card:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.library-card--locked {
  border-style: dashed;
  cursor: default;
}

.library-card--locked:hover {
  border-color: var(--border-subtle);
}

.library-card--locked .library-card__title {
  color: var(--text-muted);
}

.library-card__view {
  display: flex;
  align-items: center;
  justify-content: center;
  height: calc(var(--mp-space-80) + var(--mp-space-24));
  padding: var(--mp-space-16);
}

.library-card__icon {
  color: var(--text-muted);
}

.library-card__title {
  padding-inline: var(--mp-space-16);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}

.library-card__description {
  padding-inline: var(--mp-space-16);
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-compact);
  text-wrap: pretty;
}
</style>
