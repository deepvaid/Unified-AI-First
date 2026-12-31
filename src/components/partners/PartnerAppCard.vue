<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import PartnerMark from './PartnerMark.vue'
import PartnerRating from './PartnerRating.vue'
import { pictureSrc } from '@/partners/appArt'
import type { AppPlan } from '@/partners/apps'
import { priceFrom } from '@/partners/apps'
import type { PartnerLook, PartnerReview } from '@/partners/model'
import { ratingOf } from '@/partners/model'

// An app as a store finds it in the app store: its main picture, mark, name, who makes it, one line and
// the price. On the listing form it follows what is being typed, so gaps are named rather than left out.

const props = defineProps<{
  name: string
  maker: string
  look: PartnerLook
  summary: string
  pictures: string[]
  plans: AppPlan[]
  reviews: PartnerReview[]
  /** The visiting store has it. */
  installed?: boolean
  /** The app's page: the whole card is a link to it. */
  to?: RouteLocationRaw
}>()

const rating = computed(() => ratingOf(props.reviews))
</script>

<template>
  <v-card flat border rounded="lg" class="partner-app-card" :to="to">
    <img v-if="pictures[0]" :src="pictureSrc(pictures[0], look.hue)" :alt="`${name || 'The app'}, main picture`" class="partner-app-card__picture">
    <div v-else class="partner-app-card__picture partner-app-card__picture--none">No picture yet</div>
    <div class="partner-app-card__body">
      <PartnerMark :look="look" />
      <div class="min-width-0">
        <div class="mp-section-title">{{ name || 'Name of the app' }}</div>
        <div class="text-caption text-medium-emphasis">By {{ maker }}</div>
        <p class="mt-2 mb-2" :class="{ 'text-medium-emphasis': !summary }">{{ summary || 'One line about what it does' }}</p>
        <div class="partner-app-card__foot">
          <PartnerRating v-if="rating" :average="rating.average" :count="rating.count" />
          <span v-else>No reviews yet</span>
          <span v-if="installed" class="partner-app-card__have"><v-icon size="14" aria-hidden="true">circle-check</v-icon>On your store</span>
          <span v-else>{{ priceFrom(plans) }}</span>
        </div>
      </div>
    </div>
  </v-card>
</template>

<style scoped>
.partner-app-card {
  overflow: hidden;
  font-size: var(--mp-fontSize-14);
}

.partner-app-card__picture {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

/* On a phone a list of apps is its words. The partner's own preview, which is no link, keeps its picture. */
@media (max-width: 600px) {
  .partner-app-card.v-card--link .partner-app-card__picture {
    display: none;
  }
}

.partner-app-card__picture--none {
  display: grid;
  place-items: center;
  background: var(--surface-secondary);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.partner-app-card__body {
  display: flex;
  gap: var(--mp-space-14);
  padding: var(--mp-component-card-padding);
  overflow-wrap: anywhere;
}

.partner-app-card__have {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-4);
  color: var(--pos-ink);
  font-weight: var(--mp-fontWeight-medium);
}

.partner-app-card__foot {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-4) var(--mp-space-16);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}
</style>
