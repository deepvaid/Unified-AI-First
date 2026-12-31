<script setup lang="ts">
import { computed } from 'vue'
import { ratingLabel, ratingStars, reviewCountText } from '@/storefront/productContent'

// Five stars and the figure they stand for, in the app's own colours (a storefront's stars follow its
// theme: StorefrontRating). To a screen reader the stars are one image named in words.

const props = withDefaults(defineProps<{
  /** Out of 5. */
  average: number
  /** How many reviews it is from. Absent: one review's own stars, with no figures. */
  count?: number
  size?: 'sm' | 'md'
}>(), {
  size: 'sm',
})

const stars = computed(() => ratingStars(props.average))
const iconSize = computed(() => (props.size === 'sm' ? 14 : 18))
</script>

<template>
  <span class="partner-rating" :class="`partner-rating--${size}`">
    <span class="partner-rating__stars" role="img" :aria-label="ratingLabel(average, count)">
      <span v-for="(fill, index) in stars" :key="index" class="partner-rating__star" :class="`is-${fill}`">
        <v-icon class="partner-rating__base" :size="iconSize" aria-hidden="true">star</v-icon>
        <v-icon v-if="fill === 'half'" class="partner-rating__half" :size="iconSize" aria-hidden="true">star-half</v-icon>
      </span>
    </span>
    <span v-if="count !== undefined" aria-hidden="true">{{ average.toFixed(1) }} · {{ reviewCountText(count) }}</span>
  </span>
</template>

<style scoped>
.partner-rating {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-2) var(--mp-space-8);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  font-variant-numeric: tabular-nums;
}

.partner-rating--md {
  font-size: var(--mp-fontSize-14);
}

.partner-rating__stars {
  display: inline-flex;
  color: var(--warn);
}

.partner-rating__star {
  position: relative;
  display: inline-flex;
}

/* Lucide draws outlines: a star here is filled in its own colour. */
.partner-rating__star :deep(svg) {
  fill: currentColor;
}

.partner-rating__star.is-empty,
.partner-rating__star.is-half .partner-rating__base {
  color: var(--border-default);
}

/* The left half of a half star, over the empty whole one. */
.partner-rating__half {
  position: absolute;
  inset: 0;
  color: var(--warn);
}
</style>
