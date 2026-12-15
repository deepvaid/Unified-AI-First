<script setup lang="ts">
// Recent Updated Lists' date field: a calendar icon and "2026-11-15"; it opens a month calendar.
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
      <!-- A widget control: no label and no message line, as live. -->
      <v-text-field
        v-bind="activator"
        :model-value="model"
        :aria-label="ariaLabel"
        prepend-inner-icon="calendar"
        readonly
        hide-details
        class="dash-date-field"
      />
    </template>
    <v-date-picker v-model="picked" show-adjacent-months />
  </v-menu>
</template>

<style scoped>
.dash-date-field {
  flex: 0 0 auto;
  width: var(--mp-component-toolbar-titleMinWidth);
}
</style>
