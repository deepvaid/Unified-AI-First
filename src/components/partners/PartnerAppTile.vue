<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import PartnerMark from './PartnerMark.vue'
import { appPictures } from '@/partners/pictures'
import type { PartnerApp } from '@/partners/apps'
import { priceFrom, storesText } from '@/partners/apps'
import { ratingOf } from '@/partners/model'
import { ratingLabel } from '@/storefront/productContent'

// An app in the app store: its picture, then its logo, name, rating, price and one line, straight on the page with
// no box around them. On a phone a `compact` one is its logo and its words, so that a long page stays short.
// `shows`: the app at work in a store, what the merchant sees `inside` it where the first is on the page already, or none.

const props = withDefaults(defineProps<{
  app: PartnerApp
  to: RouteLocationRaw
  /** Who makes it, where apps are compared. */
  maker?: string
  density?: 'default' | 'compact'
  shows?: 'store' | 'inside' | 'none'
  /** How many stores use it, where apps are ranked by that. */
  stores?: number
  /** The visiting store has it. */
  installed?: boolean
  headingLevel?: 2 | 3
}>(), {
  density: 'default',
  shows: 'store',
  headingLevel: 3,
})

const picture = computed(() => { const all = appPictures(props.app); return ((props.shows === 'inside' && all[1]) || all[0])?.src })
const rating = computed(() => ratingOf(props.app.reviews))
</script>

<template>
  <RouterLink :to="to" class="app-tile" :class="`app-tile--${density}`">
    <img v-if="shows !== 'none' && picture" :src="picture" alt="" class="app-tile__picture" loading="lazy" width="640" height="400">
    <span v-else-if="shows !== 'none'" class="app-tile__picture app-tile__picture--none" />
    <span class="app-tile__words">
      <PartnerMark :look="app.look" />
      <span class="min-width-0">
        <component :is="`h${headingLevel}`" class="app-tile__name">{{ app.name }}</component>
        <span v-if="maker" class="app-tile__facts">By {{ maker }}</span>
        <span class="app-tile__facts">
          <span v-if="rating" role="img" :aria-label="ratingLabel(rating.average, rating.count)" class="app-tile__rating">{{ rating.average.toFixed(1) }}<v-icon size="13" aria-hidden="true">star</v-icon><span class="app-tile__count">({{ rating.count }})</span></span>
          <span v-if="installed" class="app-tile__have"><v-icon size="14" aria-hidden="true">circle-check</v-icon>On your store</span>
          <span v-else>{{ priceFrom(app.plans) }}</span>
          <span v-if="stores !== undefined">{{ storesText(stores) }}</span>
        </span>
        <span class="app-tile__line">{{ app.summary }}</span>
      </span>
    </span>
  </RouterLink>
</template>

<style scoped lang="scss">
@use '@/design-tokens/generated/variables' as *;

.app-tile {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  border-radius: var(--mp-component-card-radius);
  color: var(--on-surface);
  font-size: var(--mp-fontSize-14);
  text-decoration: none;
}

.app-tile:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: var(--mp-space-4);
}

.app-tile__picture {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 10;
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-secondary);
  object-fit: cover;
}

.app-tile__words {
  display: flex;
  gap: var(--mp-space-14);
}

.app-tile__name {
  margin: 0;
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.35;
}

.app-tile:hover .app-tile__name {
  text-decoration: underline;
  text-underline-offset: var(--mp-space-4);
}

.app-tile__facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--mp-space-12);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  font-variant-numeric: tabular-nums;
}

.app-tile__rating,
.app-tile__have {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-4);
}

.app-tile__rating {
  color: var(--on-surface);
  font-weight: var(--mp-fontWeight-medium);
}

.app-tile__count {
  color: var(--on-surface-muted);
  font-weight: var(--mp-fontWeight-regular);
}

/* Lucide draws outlines: this star is filled. */
.app-tile__rating :deep(svg) {
  color: var(--warn);
  fill: currentColor;
}

.app-tile__have {
  color: var(--pos-ink);
  font-weight: var(--mp-fontWeight-medium);
}

.app-tile__line {
  display: block;
  margin-top: var(--mp-space-6);
  text-wrap: pretty;
}

@media (max-width: $mp-layout-breakpointCompact) {
  .app-tile--compact .app-tile__picture {
    display: none;
  }
}
</style>
