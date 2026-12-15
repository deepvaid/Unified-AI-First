<script setup lang="ts">
// Dashboard — live /accounts/:accountId/dashboard?tab=marketing|service|commerce|retail
// (docs/current-app/specs/dashboard-*.md). The tabs row, then the tab: Marketing (no `tab` opens it),
// Service, Commerce (a "Content Coming Soon" placeholder live) and Retail. A tab is the address's
// `tab` query; choosing one replaces it.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import { SAMPLE_USER } from '../../../kit/seed'
import MarketingTab from './MarketingTab.vue'
import RetailTab from './RetailTab.vue'
import ServiceTab from './ServiceTab.vue'

const TABS = [
  { key: 'marketing', label: 'Marketing' },
  { key: 'service', label: 'Service' },
  { key: 'commerce', label: 'Commerce' },
  { key: 'retail', label: 'Retail' },
]

const route = useRoute()
const router = useRouter()
const tab = computed(() => {
  const wanted = String(route.query.tab ?? '')
  return TABS.some((t) => t.key === wanted) ? wanted : 'marketing'
})
function chooseTab(key: string) {
  router.replace({ query: { ...route.query, tab: key } })
}

const hour = new Date().getHours()
const greeting = `Good ${hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening'}, ${SAMPLE_USER.firstName}!`

/** Widgets removed with "Remove Widget" on this visit. */
const removed = ref<string[]>([])
</script>

<template>
  <div>
    <MpFilterTabs :model-value="tab" :tabs="TABS" aria-label="Dashboard" @update:model-value="chooseTab" />

    <MarketingTab v-if="tab === 'marketing'" :greeting="greeting" :removed="removed" @remove="(key) => removed.push(key)" />
    <ServiceTab v-else-if="tab === 'service'" :greeting="greeting" />
    <template v-else-if="tab === 'commerce'">
      <!-- Live has no heading on this tab; the page still needs one. -->
      <h1 class="d-sr-only">Dashboard</h1>
      <MpEmptyState icon="clock" title="Content Coming Soon" description="We're working hard to bring you this feature. Please check back later." />
    </template>
    <RetailTab v-else />
  </div>
</template>
