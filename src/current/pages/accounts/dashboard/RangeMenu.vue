<script setup lang="ts">
// Service's date range on a tile: the same small pill as every other widget choice, with the
// calendar-clock mark live's tile button has.
import RangeSelect from './RangeSelect.vue'
import { TICKET_RANGES, type TicketRange } from './data'

const model = defineModel<TicketRange>({ required: true })
defineProps<{ title: string }>()
</script>

<template>
  <RangeSelect v-model="model" :items="TICKET_RANGES" icon="calendar-clock" :ariaLabel="`Date range for ${title}`" />
</template>
