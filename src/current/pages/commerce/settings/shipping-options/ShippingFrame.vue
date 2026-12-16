<script setup lang="ts">
// The top the four Shipping Configuration tabs share, in live's order: the eyebrow, the onboarding
// card (every tab but Shipping Methods), the four tabs (each its own route), then the tab's page (the
// default slot, a CurPage with its title and actions).
import { useRoute, useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpProgressCard from '@/components/MpProgressCard.vue'
import { cur } from '../../../../paths'

export type ShippingTab = 'shipstation' | 'custom' | 'shipping-zones' | 'shipping-methods'

defineProps<{ current: ShippingTab }>()

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const TABS: { key: ShippingTab; label: string }[] = [
  { key: 'shipstation', label: 'Shipstation' },
  { key: 'custom', label: 'Custom Shipping' },
  { key: 'shipping-zones', label: 'Shipping Zones' },
  { key: 'shipping-methods', label: 'Shipping Methods' },
]
const go = (key: string) => router.push(cur(`/commerce/${accountId}/settings/shipping-options/${key}`))
</script>

<template>
  <div class="cur-shipping">
    <span class="cur-shipping__eyebrow mp-meta-label">Settings · Shipping Configuration</span>
    <MpProgressCard
      v-if="current !== 'shipping-methods'"
      :done="7"
      :total="16"
      title="Onboarding: Set up shipping options"
      caption="You're completing this task as part of Launch Your Store onboarding process"
      actionLabel="View all tasks"
      :to="cur(`/accounts/${accountId}/onboarding`)"
    />
    <MpFilterTabs :model-value="current" :tabs="TABS" aria-label="Shipping configuration" @update:model-value="go" />
    <slot />
  </div>
</template>

<style scoped>
.cur-shipping {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}

/* MpPageHeader's eyebrow, standing above the onboarding card and tabs as live's does. */
.cur-shipping__eyebrow {
  color: var(--text-muted);
}
</style>
