<script setup lang="ts">
import { computed } from 'vue'
import { ratingLabel, ratingStars, reviewCountText } from '@/storefront/productContent'

// A star rating on a storefront: five stars filled to the nearest half in the
// theme's accent colour, then the average and how many reviews it is from. To a
// screen reader the stars are one image named in words ("4.7 out of 5 stars, 312
// reviews") and the figures beside them are hidden, so the rating is heard once.
// One review's own stars come without a count, and then show no figures.

const props = withDefaults(defineProps<{
  /** Out of 5. */
  average: number
  /** How many reviews the average is from. Absent: one review's own stars. */
  count?: number
  /** `sm` on a product card and a review, `md` under a product page's title. */
  size?: 'sm' | 'md'
}>(), { size: 'md' })

const stars = computed(() => ratingStars(props.average))
const label = computed(() => ratingLabel(props.average, props.count))
const iconSize = computed(() => (props.size === 'sm' ? 14 : 18))
/** The card's "4.7 (312)", the page's "4.7 · 312 reviews". */
const figures = computed(() => {
  if (props.count === undefined) return ''
  const average = props.average.toFixed(1)
  return props.size === 'sm' ? `${average} (${props.count.toLocaleString('en-US')})` : `${average} · ${reviewCountText(props.count)}`
})
</script>

<template>
  <span class="sf-rating" :class="`sf-rating--${size}`">
    <span class="sf-rating__stars" role="img" :aria-label="label">
      <span v-for="(fill, index) in stars" :key="index" class="sf-rating__star" :class="`is-${fill}`">
        <v-icon class="sf-rating__base" :size="iconSize" aria-hidden="true">star</v-icon>
        <v-icon v-if="fill === 'half'" class="sf-rating__half" :size="iconSize" aria-hidden="true">star-half</v-icon>
      </span>
    </span>
    <span v-if="figures" class="sf-rating__figures" aria-hidden="true">{{ figures }}</span>
  </span>
</template>

<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. The stars take the
 * theme's accent; an empty star is the theme's text colour, faded. */
.sf-rating {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
}

.sf-rating__stars {
  display: inline-flex;
  gap: 1px;
  color: var(--sf-accent, var(--sf-text, #121011));
}

.sf-rating__star {
  position: relative;
  display: inline-flex;
}

/* Lucide draws outlines: a star here is filled in its own colour. */
.sf-rating__star :deep(svg) {
  fill: currentColor;
}

.sf-rating__star.is-empty,
.sf-rating__star.is-half .sf-rating__base {
  color: color-mix(in srgb, var(--sf-text, #121011) 22%, transparent);
}

/* The left half of a half star, over the faded whole one. */
.sf-rating__half {
  position: absolute;
  inset: 0;
  color: var(--sf-accent, var(--sf-text, #121011));
}

.sf-rating__figures {
  color: var(--sf-muted, #5f5f5f);
  font-size: 13px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
}

.sf-rating--md .sf-rating__figures {
  font-size: 14px;
  line-height: 20px;
}
</style>
