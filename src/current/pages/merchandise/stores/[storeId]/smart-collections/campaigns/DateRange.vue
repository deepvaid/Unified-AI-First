<script setup lang="ts">
// A date range as two day fields ("2026-12-01"), for a form grid: a campaign's dates and a campaign
// rule's. Live's is one range field with a calendar; the design system has no range field of its own.
defineProps<{
  /** The first and last day that can be picked. */
  min?: string
  max?: string
  /** What is wrong with the range, said under the end date. */
  error?: string
  disabled?: boolean
}>()
const start = defineModel<string>('start', { required: true })
const end = defineModel<string>('end', { required: true })
</script>

<template>
  <v-text-field v-model="start" type="date" label="Start date *" :min="min" :max="end || max" :error="!!error" :disabled="disabled" />
  <v-text-field v-model="end" type="date" label="End date *" :min="start || min" :max="max" :error-messages="error" :disabled="disabled" />
</template>
