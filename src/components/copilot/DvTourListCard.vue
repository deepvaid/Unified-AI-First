<script setup lang="ts">
import MpListRow from '@/components/MpListRow.vue'
import type { DvTourRef } from '@/composables/useDaVinciIntents'

/**
 * DvTourListCard — the guided tours Da Vinci offers: all of them when asked to be shown
 * around, or the one that covers what was asked about ("how does B2B ordering work?").
 * One row per tour with how long it is and what it shows; Start begins it at its first
 * step. A tour the account's plan cannot open is named and marked, with no button.
 */
defineProps<{
  tours: DvTourRef[]
}>()

const emit = defineEmits<{
  /** Start this tour: its id. */
  start: [tourId: string]
}>()
</script>

<template>
  <v-card variant="outlined" class="dv-tour-list">
    <div v-for="tour in tours" :key="tour.id" class="dv-tour-list__tour">
      <MpListRow emphasis="prominent" :subtitle="tour.pitch" class="dv-tour-list__words">
        <template #lead>
          <v-avatar size="32" :color="tour.locked ? 'surface-variant' : 'primary'" variant="tonal">
            <v-icon size="18">{{ tour.locked ? 'lock' : 'route' }}</v-icon>
          </v-avatar>
        </template>
        <template #title>
          {{ tour.name }} <span class="dv-tour-list__steps">· {{ tour.steps }} steps</span>
        </template>
      </MpListRow>
      <div class="dv-tour-list__actions">
        <v-chip v-if="tour.locked" size="small" label prepend-icon="lock" :title="tour.missing ? `Part of ${tour.missing}` : undefined">
          Not in this plan
        </v-chip>
        <v-btn
          v-else
          color="primary"
          :variant="tours.length > 1 ? 'outlined' : 'flat'"
          size="small"
          class="text-none"
          :aria-label="`Start the ${tour.name}`"
          @click="emit('start', tour.id)"
        >
          Start
        </v-btn>
      </div>
    </div>
  </v-card>
</template>

<style scoped>
.v-card.dv-tour-list {
  border-radius: var(--mp-radius-12) !important;
}

/* One tour: its words, then Start beside them, or under them when the card is too narrow for both. */
.dv-tour-list__tour {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4) var(--mp-component-listItem-gap);
  padding: var(--mp-space-4) var(--mp-component-card-paddingCompact) var(--mp-component-listItem-paddingBlock);
}

.dv-tour-list__tour + .dv-tour-list__tour {
  border-top: 1px solid var(--border-subtle);
}

.dv-tour-list__tour > .dv-tour-list__words {
  flex: 1 1 var(--mp-component-toolbar-titleMinWidth);
  width: auto;
}

.dv-tour-list__steps {
  color: var(--text-secondary);
  font-weight: var(--mp-fontWeight-regular);
}
</style>
