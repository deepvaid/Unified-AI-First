<script setup lang="ts">
// A list of values in the space of one: the first as a chip, then "+N more" that shows the
// rest. It is the overflow cell of the Data Table pattern (a product's collections, a menu's
// items), which was hand-written per table.
//
// The rest shows on hover and on keyboard focus, so "+N more" is focusable. It is not a
// button: nothing happens on click.
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  items: string[]
  /** How many values show as chips before "+N more". */
  visible?: number
  /** What to say when there are no values. Nothing renders without it. */
  emptyText?: string
}>(), {
  visible: 1,
})

const shown = computed(() => props.items.slice(0, props.visible))
const rest = computed(() => props.items.slice(props.visible))
</script>

<template>
  <div v-if="items.length" class="mp-expandable-list d-flex flex-wrap align-center ga-1">
    <v-chip v-for="item in shown" :key="item" size="x-small" variant="tonal" label>{{ item }}</v-chip>
    <v-tooltip v-if="rest.length" location="top" max-width="var(--mp-component-state-measure)" :text="rest.join(', ')">
      <template #activator="{ props: tip }">
        <v-chip v-bind="tip" size="x-small" variant="text" tabindex="0">+{{ rest.length }} more</v-chip>
      </template>
    </v-tooltip>
  </div>
  <span v-else-if="emptyText" class="mp-expandable-list__empty text-body-2 text-medium-emphasis">{{ emptyText }}</span>
</template>
