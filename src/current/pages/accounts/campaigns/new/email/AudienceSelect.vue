<script setup lang="ts">
// Live's audience select: a checkbox multi-select with typeahead, "Select All" first, each option's
// contact count in its name, and the number chosen after the label ("Select List * (0)").
import { computed } from 'vue'
import type { Option } from './data'

const props = defineProps<{ label: string; items: Option[] }>()
const model = defineModel<string[]>({ required: true })

const all = computed(() => props.items.length > 0 && model.value.length === props.items.length)
function toggleAll() {
  model.value = all.value ? [] : props.items.map((item) => item.value)
}
</script>

<template>
  <v-autocomplete
    v-model="model"
    :items="items"
    :label="`${label} (${model.length})`"
    multiple
    chips
    closable-chips
    no-data-text="No data available"
  >
    <template v-if="items.length" #prepend-item>
      <v-list-item title="Select All" @click="toggleAll">
        <template #prepend>
          <v-checkbox-btn :model-value="all" :indeterminate="!all && model.length > 0" tabindex="-1" />
        </template>
      </v-list-item>
      <v-divider class="mt-1" />
    </template>
  </v-autocomplete>
</template>
