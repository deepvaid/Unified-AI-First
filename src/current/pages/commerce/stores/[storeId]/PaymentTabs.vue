<script setup lang="ts">
// Payments: live's two tabs, each with its own address, and its Checkout Builder button (a separate
// live screen, not rebuilt: the button opens its "Not rebuilt yet" page).
import { useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { useStorePage } from '../../../../kit/useStorePage'

defineProps<{ tab: 'gateway' | 'manual' }>()
const { at } = useStorePage()
const router = useRouter()
const TABS = [{ key: 'gateway', label: 'Payment Gateway' }, { key: 'manual', label: 'Manual Payments' }]
</script>

<template>
  <CurPage title="Payments" eyebrow="Store Settings · Payments" :back-to="at('settings')">
    <template #actions><v-btn variant="outlined" :to="at('checkout-builder')">Checkout Builder</v-btn></template>
    <template #tabs><MpFilterTabs :model-value="tab" :tabs="TABS" aria-label="Payments" @update:model-value="(key: string) => router.push(at(`settings/payments/${key}`))" /></template>
    <slot />
  </CurPage>
</template>
