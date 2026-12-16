<script setup lang="ts">
// Service's calendar-clock button on a tile: a small menu of ranges, the chosen one marked.
import MpMenuItem from '@/components/MpMenuItem.vue'
import { TICKET_RANGES, type TicketRange } from './data'

const model = defineModel<TicketRange>({ required: true })
defineProps<{ title: string }>()
</script>

<template>
  <v-menu location="bottom end">
    <template #activator="{ props: activator }">
      <v-btn v-bind="activator" icon="calendar-clock" variant="outlined" size="small" :aria-label="`Date range for ${title}`" aria-haspopup="menu" />
    </template>
    <v-list density="compact" role="menu">
      <MpMenuItem v-for="range in TICKET_RANGES" :key="range" :title="range" :active="range === model" color="primary" @click="model = range" />
    </v-list>
  </v-menu>
</template>
