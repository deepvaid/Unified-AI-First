<script setup lang="ts">
// The top both Taxes tabs share, in live's order: the "Settings · Taxes" eyebrow, then the two tabs
// (each its own route), then the tab's page (the default slot, a CurPage with its title).
import { useRoute, useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import { cur } from '../../../../paths'

defineProps<{ current: 'custom-tax' | 'stripe-tax' }>()

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const TABS = [
  { key: 'custom-tax', label: 'Custom Taxes' },
  { key: 'stripe-tax', label: 'Stripe Tax' },
]
const go = (key: string) => router.push(cur(`/commerce/${accountId}/settings/taxes/${key}`))
</script>

<template>
  <div class="cur-taxes">
    <div>
      <span class="cur-taxes__eyebrow mp-meta-label">Settings · Taxes</span>
      <MpFilterTabs :model-value="current" :tabs="TABS" aria-label="Taxes" @update:model-value="go" />
    </div>
    <slot />
  </div>
</template>

<style scoped>
.cur-taxes {
  display: flex;
  flex-direction: column;
}

/* MpPageHeader's eyebrow, standing above the tabs as live's does. */
.cur-taxes__eyebrow {
  display: block;
  margin-bottom: var(--mp-space-4);
  color: var(--text-muted);
}
</style>
