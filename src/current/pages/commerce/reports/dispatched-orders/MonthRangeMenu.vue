<script setup lang="ts">
// The month-range button and its popover of two month grids (docs/current-app/specs/dispatched-orders.md › Month range).
import { computed, ref } from 'vue'

const start = defineModel<Date>('start', { required: true })
const end = defineModel<Date>('end', { required: true })
const open = ref(false)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const label = computed(() => `${MONTHS[start.value.getMonth()]} ${start.value.getFullYear()} - ${MONTHS[end.value.getMonth()]} ${end.value.getFullYear()}`)
const YEARS: number[] = [2024, 2025, 2026]
const startYear = computed({ get: () => start.value.getFullYear(), set: (y: number) => (start.value = new Date(y, start.value.getMonth(), 1)) })
const endYear = computed({ get: () => end.value.getFullYear(), set: (y: number) => (end.value = new Date(y, end.value.getMonth(), 1)) })
const startMonth = computed({ get: () => start.value.getMonth(), set: (m: number) => (start.value = new Date(startYear.value, m, 1)) })
const endMonth = computed({
  get: () => end.value.getMonth(),
  set: (m: number) => {
    end.value = new Date(endYear.value, m, 1)
    open.value = false
  },
})
const endMin = computed(() => `${start.value.getFullYear()}-${String(start.value.getMonth() + 1).padStart(2, '0')}-01`)
</script>

<template>
  <v-menu v-model="open" :close-on-content-click="false">
    <template #activator="{ props }">
      <v-btn v-bind="props" variant="outlined" prepend-icon="calendar" append-icon="chevron-down">{{ label }}</v-btn>
    </template>
    <v-card flat border rounded="lg" class="mp-card-inset">
      <div class="d-flex ga-4">
        <div>
          <v-select v-model="startYear" :items="YEARS" aria-label="Start year" hide-details />
          <v-date-picker-months v-model="startMonth" :year="startYear" />
        </div>
        <div>
          <v-select v-model="endYear" :items="YEARS" aria-label="End year" hide-details />
          <v-date-picker-months v-model="endMonth" :year="endYear" :min="endMin" />
        </div>
      </div>
    </v-card>
  </v-menu>
</template>
