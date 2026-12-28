<script setup lang="ts" generic="T extends string">
// A filter in a table's head, the design system's way: the pill and the menu MpDataTableToolbar draws
// for a quick filter with one choice, naming what is chosen. A select with a box is a form's field,
// never a table's filter.
import { computed } from 'vue'
import MpFilterButton from '@/components/MpFilterButton.vue'

const model = defineModel<T | null>({ required: true })

const props = defineProps<{
  /** What it filters by ("Status"): its accessible name, and its text while nothing is chosen. */
  label: string
  items: readonly T[]
  /** The first choice where it filters nothing ("All statuses"; live says "All"). */
  allLabel?: string
}>()

const nameOf = (item: T) => (props.allLabel && item === props.items[0] ? props.allLabel : item)
const text = computed(() => (model.value === null ? props.label : nameOf(model.value)))
</script>

<template>
  <v-menu location="bottom start">
    <template #activator="{ props: menuProps }">
      <MpFilterButton
        v-bind="menuProps"
        :label="text"
        :icon="false"
        append-icon="chevron-down"
        :aria-label="model === null ? label : `${label}: ${text}`"
        class="cur-filter-select"
      />
    </template>
    <v-card min-width="220" max-width="280" flat border>
      <v-list density="compact" class="py-1" :aria-label="label">
        <v-list-item
          v-for="item in items"
          :key="item"
          rounded="lg"
          class="mx-1"
          :active="item === model"
          :aria-current="item === model ? 'true' : undefined"
          @click="model = item"
        >
          <v-list-item-title class="text-body-2">{{ nameOf(item) }}</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-card>
  </v-menu>
</template>
