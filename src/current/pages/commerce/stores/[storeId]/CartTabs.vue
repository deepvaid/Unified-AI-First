<script setup lang="ts">
// Abandoned Carts: live's two tabs, each with its own address.
import { useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { useStorePage } from '../../../../kit/useStorePage'

defineProps<{ tab: 'settings' | 'reports' }>()
const { at } = useStorePage()
const router = useRouter()
const TABS = [{ key: 'settings', label: 'Settings' }, { key: 'reports', label: 'Reports' }]
</script>

<template>
  <CurPage title="Abandoned Carts" eyebrow="Store Settings · Abandoned Cart" :back-to="at('settings')">
    <template #actions><slot name="actions" /></template>
    <template #tabs><MpFilterTabs :model-value="tab" :tabs="TABS" aria-label="Abandoned carts" @update:model-value="(key: string) => router.push(at(`settings/abandoned-cart/${key}`))" /></template>
    <slot />
  </CurPage>
</template>
