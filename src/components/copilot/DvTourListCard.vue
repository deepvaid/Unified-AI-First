<script setup lang="ts">
import { useId } from 'vue'
import MpListRow from '@/components/MpListRow.vue'
import type { DvTourRef } from '@/composables/useDaVinciIntents'
import DvAnswerCard from './DvAnswerCard.vue'

/**
 * DvTourListCard — the guided tours Da Vinci offers: all of them when asked to be shown
 * around, or the one that covers what was asked about ("how does B2B ordering work?").
 * One row per tour with how long it is and what it shows; pressing it begins the tour at
 * its first step. A tour the account's plan cannot open is named and marked, and not pressed.
 */
defineProps<{
  tours: DvTourRef[]
}>()

const emit = defineEmits<{
  /** Start this tour: its id. */
  start: [tourId: string]
}>()

const id = useId()
</script>

<template>
  <DvAnswerCard flush class="dv-tour-list">
    <MpListRow
      v-for="tour in tours"
      :key="tour.id"
      variant="divided"
      emphasis="prominent"
      :clickable="!tour.locked"
      :aria-label="tour.locked ? undefined : `Start the ${tour.name}`"
      :aria-describedby="tour.locked ? undefined : `${id}-${tour.id}`"
      class="dv-tour-list__tour"
      @click="!tour.locked && emit('start', tour.id)"
    >
      <template #title>{{ tour.name }} <span class="dv-tour-list__steps">{{ tour.steps }} steps</span></template>
      <template #subtitle><span :id="`${id}-${tour.id}`" class="dv-tour-list__line">{{ tour.pitch }}</span></template>
      <template #trailing>
        <v-chip v-if="tour.locked" size="small" label :title="tour.missing ? `Part of ${tour.missing}` : undefined">Not in this plan</v-chip>
        <v-icon v-else size="16" aria-hidden="true">chevron-right</v-icon>
      </template>
    </MpListRow>
  </DvAnswerCard>
</template>

<style scoped>
.dv-tour-list__tour.dv-tour-list__tour {
  padding-block: var(--mp-space-10);
}

.dv-tour-list__steps {
  margin-inline-start: var(--mp-space-4);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-regular);
  color: var(--on-surface-muted);
}

/* A card of an older conversation holds the whole pitch: two lines of it are enough to choose by. */
.dv-tour-list__line {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}
</style>
