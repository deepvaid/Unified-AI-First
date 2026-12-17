<script setup lang="ts">
// The page both Taxes tabs share, in the target's order: the "Settings · Taxes" eyebrow with the back
// link to Settings over the tab's title and actions, the two tabs (each its own route), then the tab's
// content (the default slot).
import { useRoute, useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

defineProps<{ current: 'custom-tax' | 'stripe-tax'; title: string; subtitle?: string }>()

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
  <CurPage :title="title" :subtitle="subtitle" eyebrow="Settings · Taxes" :back-to="cur(`/accounts/${accountId}/settings`)">
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
    <template #tabs>
      <MpFilterTabs :model-value="current" :tabs="TABS" aria-label="Taxes" @update:model-value="go" />
    </template>
    <slot />
  </CurPage>
</template>
