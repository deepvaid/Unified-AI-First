<script setup lang="ts">
// Recent Updated Lists' date ("2026-11-15"): a small tonal pill with the calendar mark, opening a
// month calendar, the same control as the other widget choices.
import { computed, ref } from 'vue'
import { isoDate } from '../../../kit/seed'

const model = defineModel<string>({ required: true })
defineProps<{ ariaLabel: string }>()

const open = ref(false)
const picked = computed({
  get: () => new Date(`${model.value}T00:00:00`),
  set: (date: Date) => {
    model.value = isoDate(date)
    open.value = false
  },
})
</script>

<template>
  <v-menu v-model="open" :close-on-content-click="false" location="bottom start">
    <template #activator="{ props: activator }">
      <v-btn v-bind="activator" variant="tonal" size="small" prepend-icon="calendar" aria-haspopup="dialog" :aria-label="`${ariaLabel}: ${model}`">
        {{ model }}
      </v-btn>
    </template>
    <v-date-picker v-model="picked" show-adjacent-months />
  </v-menu>
</template>
