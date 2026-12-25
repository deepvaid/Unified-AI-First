<script setup lang="ts">
import MpListRow from '@/components/MpListRow.vue'
import type { DvPlaceRef } from '@/composables/useDaVinciIntents'
import DvAnswerCard from './DvAnswerCard.vue'

/**
 * DvPlaceCard — the way to a page, as Da Vinci offers it when asked ("take me to orders",
 * "where do I see profit by channel?"): one row per place with what it sits under in the menu
 * and a button that opens it. Nothing moves until the button is pressed. A page that
 * belongs to a guided tour offers the tour too; a page the account's plan does not
 * include is named and marked, with no button.
 */
defineProps<{
  /** One place, or the two that fit the request as well as each other. */
  places: DvPlaceRef[]
}>()

const emit = defineEmits<{
  /** Open this place: its id. */
  open: [placeId: string]
  /** Take the tour this place belongs to: the tour's id. */
  tour: [tourId: string]
}>()

/** "Commerce › Orders": the menu above the page, without the page's own name. */
const above = (place: DvPlaceRef) => place.trail.split(' › ').slice(0, -1).join(' › ') || 'Side menu'
</script>

<template>
  <DvAnswerCard flush class="dv-place-card">
    <div v-for="place in places" :key="place.id" class="dv-place-card__place">
      <MpListRow emphasis="prominent" :title="place.label" :subtitle="above(place)" class="dv-place-card__words" />
      <v-chip v-if="place.locked" size="small" label :title="place.missing ? `Part of ${place.missing}` : undefined">Not in this plan</v-chip>
      <div v-else class="dv-place-card__actions">
        <!-- Named whole: "Open" alone would not say what, out of its row. -->
        <v-btn color="primary" variant="flat" size="small" :aria-label="`Open ${place.label}`" @click="emit('open', place.id)">Open</v-btn>
        <v-btn v-if="place.tour" variant="text" size="small" :aria-label="`Take the ${place.tour.name}`" @click="emit('tour', place.tour.id)">Take the tour</v-btn>
      </div>
    </div>
  </DvAnswerCard>
</template>

<style scoped>
/* One place: its words, then its buttons beside them, or under them when the card is too narrow for both. */
.dv-place-card__place {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4) var(--mp-component-listItem-gap);
  padding: var(--mp-space-6) var(--mp-space-16) var(--mp-space-8);
}

.dv-place-card__place + .dv-place-card__place {
  border-top: 1px solid var(--border-subtle);
}

/* The words keep a title column's floor before the buttons wrap. */
.dv-place-card__place > .dv-place-card__words {
  flex: 1 1 var(--mp-component-toolbar-titleMinWidth);
  width: auto;
  padding-inline: 0;
}

.dv-place-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-4);
}
</style>
