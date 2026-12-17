<script setup lang="ts">
// The page the four Shipping Configuration tabs share, in the target's order: the "Settings · Shipping
// Configuration" eyebrow with the back link to Settings over the tab's title and actions, the four
// tabs (each its own route), the onboarding card (every tab but Shipping Methods), then the tab's
// content (the default slot).
import { useRoute, useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpProgressCard from '@/components/MpProgressCard.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

export type ShippingTab = 'shipstation' | 'custom' | 'shipping-zones' | 'shipping-methods'

defineProps<{ current: ShippingTab; title: string; subtitle?: string }>()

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
  <CurPage :title="title" :subtitle="subtitle" eyebrow="Settings · Shipping Configuration" :back-to="cur(`/accounts/${accountId}/settings`)">
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
    <template #tabs>
      <MpFilterTabs :model-value="current" :tabs="TABS" aria-label="Shipping configuration" @update:model-value="go" />
    </template>
    <MpProgressCard
      v-if="current !== 'shipping-methods'"
      :done="7"
      :total="16"
      title="Onboarding: Set up shipping options"
      caption="You're completing this task as part of Launch Your Store onboarding process"
      actionLabel="View all tasks"
      :to="cur(`/accounts/${accountId}/onboarding`)"
    />
    <slot />
  </CurPage>
</template>
