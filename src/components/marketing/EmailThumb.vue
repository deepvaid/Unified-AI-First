<script setup lang="ts">
import CampaignEmailPreview from './CampaignEmailPreview.vue'
import type { EmailBlock } from '@/marketing/emailBlocks'

// The top of an email, drawn small from its own blocks. A picture: its name is written beside it.

defineProps<{ blocks: EmailBlock[] }>()
</script>

<template>
  <div class="email-thumb mp-force-light v-theme--maropostLight" aria-hidden="true" inert>
    <CampaignEmailPreview :blocks="blocks" class="email-thumb__page" />
  </div>
</template>

<style scoped>
.email-thumb {
  height: var(--mp-component-emailThumb-height);
  padding: var(--mp-space-12) var(--mp-space-16) 0;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-chip-radius);
  background: var(--surface-secondary);
}

.email-thumb__page {
  zoom: 0.42;
}
</style>
