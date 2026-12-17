<script setup lang="ts">
// Dashboard — live /accounts/:accountId/dashboard?tab=marketing|service|commerce|retail
// (docs/current-app/specs/dashboard-*.md). Drawn in the target look at the product owner's ask
// (16 Dec 2026): the account's dashboards, one per cloud it subscribes to, chosen from the left
// menu's Dashboard or the switcher on the title. The address's `tab` names the dashboard; an
// address with none, or one the account lacks, is taken to its first.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { resolveDashboard } from '../../../kit/subscriptions'
import { SAMPLE_USER } from '../../../kit/seed'
import CommerceBoard from './CommerceBoard.vue'
import MarketingBoard from './MarketingBoard.vue'
import RetailBoard from './RetailBoard.vue'
import ServiceBoard from './ServiceBoard.vue'

const route = useRoute()
const router = useRouter()
const board = computed(() => resolveDashboard(route.query.tab)?.key)
watch(
  () => route.query.tab,
  (tab) => {
    if (board.value && tab !== board.value) router.replace({ query: { ...route.query, tab: board.value } })
  },
  { immediate: true },
)

const hour = new Date().getHours()
const greeting = `Good ${hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening'}, ${SAMPLE_USER.firstName}!`

/** Marketing widgets removed with "Remove Widget" on this visit. */
const removed = ref<string[]>([])
</script>

<template>
  <MarketingBoard v-if="board === 'marketing'" :greeting="greeting" :removed="removed" @remove="(key) => removed.push(key)" />
  <ServiceBoard v-else-if="board === 'service'" :greeting="greeting" />
  <CommerceBoard v-else-if="board === 'commerce'" />
  <RetailBoard v-else-if="board === 'retail'" />
</template>
