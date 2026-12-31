<script setup lang="ts">
import { computed } from 'vue'
import type { PartnerTier } from '@/partners/model'
import { PARTNER_TIERS } from '@/partners/model'

// The four tiers as one line, filled up to the partner's own: on Home, and at the top of Your tier.

const props = defineProps<{ tier: PartnerTier }>()
const at = computed(() => PARTNER_TIERS.indexOf(props.tier))
</script>

<template>
  <ol class="tier-steps" :aria-label="`${tier}, tier ${at + 1} of ${PARTNER_TIERS.length}`">
    <li v-for="(one, index) in PARTNER_TIERS" :key="one" class="tier-steps__step" :class="{ 'is-reached': index <= at, 'is-current': index === at }" :aria-current="index === at ? 'step' : undefined">{{ one }}</li>
  </ol>
</template>

<style scoped>
.tier-steps {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mp-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.tier-steps__step {
  padding-top: var(--mp-space-8);
  border-top: var(--mp-space-4) solid var(--border-default);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.tier-steps__step.is-reached {
  border-top-color: var(--accent-default);
}

.tier-steps__step.is-current {
  color: var(--on-surface);
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
