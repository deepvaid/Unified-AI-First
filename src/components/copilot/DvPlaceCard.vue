<script setup lang="ts">
import MpListRow from '@/components/MpListRow.vue'
import type { DvPlaceRef } from '@/composables/useDaVinciIntents'

/**
 * DvPlaceCard — the way to a page, as Da Vinci offers it when asked ("take me to orders",
 * "where do I see profit by channel?"): one row per place with where it sits in the menu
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
</script>

<template>
  <v-card flat border rounded="lg" class="dv-place-card">
    <div v-for="place in places" :key="place.id" class="dv-place-card__place">
      <MpListRow emphasis="prominent" :title="place.label" :subtitle="place.trail" class="dv-place-card__words">
        <template #lead>
          <v-avatar size="32" :color="place.locked ? undefined : 'primary'" variant="tonal">
            <v-icon size="18">{{ place.locked ? 'lock' : 'compass' }}</v-icon>
          </v-avatar>
        </template>
      </MpListRow>
      <div class="dv-place-card__actions">
        <v-chip v-if="place.locked" size="small" label prepend-icon="lock" :title="place.missing ? `Part of ${place.missing}` : undefined">
          Not in this plan
        </v-chip>
        <template v-else>
          <v-btn
            v-if="place.tour"
            variant="outlined"
            size="small"
            prepend-icon="route"
            class="text-none"
            :aria-label="`Take the ${place.tour.name}`"
            @click="emit('tour', place.tour.id)"
          >
            Take the tour
          </v-btn>
          <v-btn color="primary" variant="flat" size="small" class="text-none" @click="emit('open', place.id)">
            Open {{ place.label }}
          </v-btn>
        </template>
      </div>
    </div>
  </v-card>
</template>

<style scoped>
.v-card.dv-place-card {
  border-radius: var(--mp-radius-12) !important;
}

/* One place: its words, then its buttons beside them, or under them when the card is too narrow for both
   (the docked drawer, a phone, two buttons). */
.dv-place-card__place {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4) var(--mp-component-listItem-gap);
  padding: var(--mp-space-4) var(--mp-component-card-paddingCompact) var(--mp-component-listItem-paddingBlock);
}

.dv-place-card__place + .dv-place-card__place {
  border-top: 1px solid var(--border-subtle);
}

/* The words keep a title column's floor before the buttons wrap. */
.dv-place-card__place > .dv-place-card__words {
  flex: 1 1 var(--mp-component-toolbar-titleMinWidth);
  width: auto;
}

/* Indented by the lead (the 32px disc and the row gap), so when the buttons wrap under the words they start under
   the text, not at the card's edge. Beside the words, the words' flex-grow takes up the difference. */
.dv-place-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
  margin-inline-start: calc(var(--mp-space-32) + var(--mp-component-listItem-gap));
}
</style>
