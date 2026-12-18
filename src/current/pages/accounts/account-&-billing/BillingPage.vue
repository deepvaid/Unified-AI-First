<script setup lang="ts">
// The top of every Account & Billing view: the title, then its four tabs, each a route as live
// (Overview, /company-information, /subscriptions, /usage). The view fills the default slot.
import { useRoute, useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import CurPage from '../../../kit/CurPage.vue'
import { cur } from '../../../paths'

defineProps<{ tab: 'overview' | 'company-information' | 'subscriptions' | 'usage' }>()

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'company-information', label: 'Company Information' },
  { key: 'subscriptions', label: 'Subscriptions' },
  { key: 'usage', label: 'Usage' },
]

const route = useRoute()
const router = useRouter()
function chooseTab(key: string) {
  const base = cur(`/accounts/${String(route.params.accountId)}/account-&-billing`)
  void router.push(key === 'overview' ? base : `${base}/${key}`)
}
</script>

<template>
  <CurPage title="Account & Billing">
    <template #tabs>
      <MpFilterTabs :model-value="tab" :tabs="TABS" ariaLabel="Account & Billing" @update:model-value="chooseTab" />
    </template>
    <slot />
  </CurPage>
</template>
