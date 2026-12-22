<script setup lang="ts">
// One end of a dashboard's date range: the design system's date field (Patterns › Form Fields ›
// Date Field), a read-only field that opens Vuetify's calendar. The value is a local calendar date
// as yyyy-mm-dd, which is how both dashboards keep their range.
import { computed, ref, useId, watch } from 'vue'
import { localDateKey, parseLocalDateKey } from '@/utils/localDate'

defineProps<{ label: string; min?: string; max?: string }>()
const model = defineModel<string>({ default: '' })

const id = useId()
const open = ref(false)
const DATE_LABEL = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const day = computed(() => (model.value ? parseLocalDateKey(model.value) : undefined))
const text = computed(() => (day.value ? DATE_LABEL.format(day.value) : ''))

/** Picking a day closes the calendar; changing the month or year does not. */
function pick(date: Date) {
  model.value = localDateKey(date)
  open.value = false
}

// A calendar that closes with the focus in it (a day picked, Escape) gives it back to the field.
// By id: the menu's activator props carry their own `ref`, so the field cannot have one.
watch(open, (isOpen) => {
  if (!isOpen && document.activeElement?.closest('.v-date-picker')) document.getElementById(id)?.focus()
})
</script>

<template>
  <v-menu v-model="open" location="bottom start" :close-on-content-click="false">
    <template #activator="{ props: activator }">
      <v-text-field
        v-bind="activator"
        :id="id"
        :model-value="text"
        :label="label"
        readonly
        append-inner-icon="calendar"
        aria-haspopup="dialog"
        @keydown.enter.prevent="open = true"
        @keydown.space.prevent="open = true"
      />
    </template>
    <v-date-picker :model-value="day" :min="min" :max="max" hide-header show-adjacent-months @update:model-value="pick" />
  </v-menu>
</template>
