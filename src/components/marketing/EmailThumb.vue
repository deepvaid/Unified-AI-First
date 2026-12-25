<script setup lang="ts">
import CampaignEmailPreview from './CampaignEmailPreview.vue'
import type { EmailBlock } from '@/marketing/emailBlocks'

// An email drawn small from its own blocks. A picture: its name is written beside it.

withDefaults(defineProps<{
  /** None for a campaign with no email chosen yet: a plain tile takes its place, so names stay in line. */
  blocks?: EmailBlock[]
  /** `sm` stands beside a name in a table or a list, `md` shows the top of the email on a card, `lg` all of it. */
  size?: 'sm' | 'md' | 'lg'
}>(), {
  blocks: undefined,
  size: 'md',
})
</script>

<template>
  <div v-if="blocks" class="email-thumb mp-force-light v-theme--maropostLight" :class="`email-thumb--${size}`" aria-hidden="true" inert>
    <CampaignEmailPreview :blocks="blocks" class="email-thumb__page" />
  </div>
  <div v-else class="email-thumb email-thumb--none" :class="`email-thumb--${size}`" aria-hidden="true">
    <v-icon size="16">mail</v-icon>
  </div>
</template>

<style scoped>
.email-thumb {
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-chip-radius);
  background: var(--surface-secondary);
}

.email-thumb--md {
  height: var(--mp-component-emailThumb-height);
  padding: var(--mp-space-12) var(--mp-space-16) 0;
}

.email-thumb--md .email-thumb__page {
  zoom: 0.42;
}

.email-thumb--lg {
  padding: var(--mp-space-16);
}

.email-thumb--lg .email-thumb__page {
  zoom: 0.7;
}

/* The email fills the tile from edge to edge. */
.email-thumb--sm {
  flex-shrink: 0;
  width: var(--mp-space-40);
  height: var(--mp-space-48);
  border-radius: var(--mp-radius-4);
  background: var(--surface-primary);
}

.email-thumb--sm .email-thumb__page {
  zoom: 0.1;
}

.email-thumb--none {
  display: grid;
  place-items: center;
  background: var(--surface-secondary);
  color: var(--on-surface-muted);
}
</style>
