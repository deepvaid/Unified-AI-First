<script setup lang="ts">
import type { DvPlaceRef } from '@/composables/useDaVinciIntents'
import DvAnswerCard from './DvAnswerCard.vue'
import DvKpiRow from './DvKpiRow.vue'

/**
 * DvFigureCard — an answer that is a figure with no chart: "You spent $25,200 on ads." One card with the figure
 * and, where a page breaks it down, the one button to that page.
 */
defineProps<{
  kpis: InstanceType<typeof DvKpiRow>['$props']['kpis']
  place?: DvPlaceRef
}>()

const emit = defineEmits<{
  open: [placeId: string]
  /** Take the guided tour the page belongs to: the tour's id. */
  tour: [tourId: string]
}>()
</script>

<template>
  <DvAnswerCard :title="kpis[0]?.label">
    <DvKpiRow :kpis="kpis" />
    <template v-if="place" #actions>
      <v-btn color="primary" variant="flat" size="small" class="text-none" @click="emit('open', place.id)">Open {{ place.label }}</v-btn>
      <v-btn v-if="place.tour" variant="text" size="small" :aria-label="`Take the ${place.tour.name}`" @click="emit('tour', place.tour.id)">Take the tour</v-btn>
    </template>
  </DvAnswerCard>
</template>
