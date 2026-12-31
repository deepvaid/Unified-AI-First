<script setup lang="ts">
import type { PartnerTier } from '@/partners/model'

// A company's tier by its name: in the portal's top bar, where it opens Your tier, and on an agency's card and page.
defineProps<{ tier: PartnerTier }>()
</script>

<template>
  <v-chip size="small" variant="flat" prepend-icon="award" class="tier-chip flex-shrink-0">Tier: {{ tier }}</v-chip>
</template>

<style scoped>
/* The accent's own pair: the tonal chip's blue on pale blue is too faint for words this small. */
.v-chip.tier-chip {
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.v-chip.tier-chip[aria-current='page'] {
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
