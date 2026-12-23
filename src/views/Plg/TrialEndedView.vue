<script setup lang="ts">
// What the end of a free trial means for this account: what is kept and until when, what has stopped,
// and the plan that brings it back. Opened from the banner and the trial's chip once it is over.
import { computed, ref } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import PlgTalkToSalesDialog from '@/components/plg/PlgTalkToSalesDialog.vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { formatMoney } from '@/plg/currency'
import { MERCH_PLAN_NAMES } from '@/plg/merchandising'
import { packageCartParam, packageDef, pausesOn, SALES_LED, suggestionReason, suggestPackage } from '@/plg/merchPlans'
import { keptUntil, listed, TRIAL_CLOUDS } from '@/plg/plan'
import { CLOUD_NAMES } from '@/router/access'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { monthlyOn, PLAN_CATALOG, usePlgStore } from '@/stores/usePlg'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { merchandisingChannels } from '@/utils/merchandisingChannels'

const route = useRoute()
const router = useRouter()
const plg = usePlgStore()
const merch = useMerchandisingStore()
const salesChannels = useSalesChannelsStore()
const accountId = computed(() => String(route.params.accountId))

// The page is about a trial that is over: with one running, or a plan, Billing has the answer.
if (!plg.isExpired) void router.replace({ name: 'Billing', params: { accountId: accountId.value } })

const until = computed(() => keptUntil(plg.active))
const untilText = computed(() => until.value.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))
const daysLeft = computed(() => Math.max(0, Math.ceil((until.value.getTime() - Date.now()) / 86_400_000)))
const subtitle = computed(() => (daysLeft.value
  ? `Nothing has been deleted. Choose a plan by ${untilText.value} (${daysLeft.value} ${daysLeft.value === 1 ? 'day' : 'days'} left) to carry on where you left off.`
  : 'Choose a plan to carry on where you left off, or talk to us.'))

// ── Kept ────────────────────────────────────────────────────────────────────
const { own, products, orders, contacts } = useAccountRecords(accountId)
/** The account's own store. The demo company's many keep every feature, so they are not part of this. */
const store = computed(() => (own.value ? merchandisingChannels(salesChannels.channels, accountId.value)[0] : undefined))
const inUse = computed(() => (store.value ? merch.inUseOf(store.value.id) : []))
const count = (n: number, one: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : `${one}s`}`
const kept = computed(() => [
  ...(store.value ? [{ icon: 'store', title: store.value.name, detail: 'Its theme, pages and settings.' }] : []),
  ...[
    { icon: 'package', title: count(products.value.length, 'product'), n: products.value.length },
    { icon: 'shopping-cart', title: count(orders.value.length, 'order'), n: orders.value.length },
    { icon: 'users', title: count(contacts.value.length, 'contact'), n: contacts.value.length },
  ].filter(({ n }) => n).map(({ icon, title }) => ({ icon, title, detail: undefined })),
  ...(inUse.value.length ? [{ icon: 'sparkles', title: 'Merchandising', detail: `${listed(inUse.value.map(({ text }) => text))}.` }] : []),
])

// ── Stopped ─────────────────────────────────────────────────────────────────
const paused = computed(() => pausesOn('basic', inUse.value))
const stopped = computed(() => [
  // A demo account only shows what a trial looks like: its clouds stay open.
  ...(own.value ? [{ icon: 'lock', title: `${listed(TRIAL_CLOUDS.map((cloud) => CLOUD_NAMES[cloud]))} are closed`, detail: 'Their pages open again with a plan that has them.' }] : []),
  ...(store.value
    ? [{
        icon: 'search',
        title: `Search on ${store.value.name} runs on Basic`,
        detail: paused.value.length
          ? `Shoppers still search and buy. Paused: ${listed(paused.value.map(({ text }) => text))}.`
          : 'Shoppers still search and buy.',
      }]
    : []),
])

// ── The plan that brings it back ────────────────────────────────────────────
const commerce = PLAN_CATALOG.find((catalog) => catalog.cloud === 'commerce')!.plans[0]!
const needs = computed(() => ({ used: inUse.value, sessionsOver: !!store.value && merch.trialRanOut(store.value.id) }))
const tier = computed(() => suggestPackage(needs.value))
const salesLed = computed(() => !!tier.value && SALES_LED.includes(tier.value))
const perMonth = (amount: number) => `${formatMoney(amount, plg.active.currency)}/mo`
const lines = computed(() => [
  { title: `${CLOUD_NAMES.commerce} ${commerce.name}`, detail: 'Your store, products and orders. Merchandising Basic is included.', price: perMonth(monthlyOn(commerce, 'annual')) },
  ...(tier.value && store.value
    ? [{ title: `Merchandising ${MERCH_PLAN_NAMES[tier.value]} for ${store.value.name}`, detail: suggestionReason(needs.value), price: perMonth(monthlyOn(packageDef(tier.value), 'annual')) }]
    : []),
])

const plansRoute = computed<RouteLocationRaw>(() => ({ name: 'Plans', params: { accountId: accountId.value } }))
/** The plans page with this order in it. Paying leads back to the store's Merchandising, where the paused work is. */
const suggestedRoute = computed<RouteLocationRaw>(() => ({
  name: 'Plans',
  params: { accountId: accountId.value },
  query: {
    commerce: commerce.tier,
    cycle: 'annual',
    ...(store.value && tier.value && {
      tab: 'merchandising',
      store: store.value.id,
      return: router.resolve({ name: 'MerchandisingChannelOverview', params: { accountId: accountId.value, channelId: store.value.id } }).fullPath,
      ...(!salesLed.value && { merchandising: packageCartParam({ [store.value.id]: tier.value }) }),
    }),
  },
}))
const salesOpen = ref(false)
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Your free trial has ended" :subtitle="subtitle">
      <template #actions>
        <v-btn variant="outlined" class="text-none" @click="salesOpen = true">Talk to sales</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :to="plansRoute">See all plans</v-btn>
      </template>
    </MpPageHeader>

    <div class="trial-ended">
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Kept" :heading-level="2" />
        <MpListRow v-for="row in kept" :key="row.title" variant="divided" :title="row.title" :subtitle="row.detail">
          <template #lead><v-icon size="16" color="success">{{ row.icon }}</v-icon></template>
        </MpListRow>
      </v-card>
      <v-card v-if="stopped.length" flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Stopped" :heading-level="2" />
        <MpListRow v-for="row in stopped" :key="row.title" variant="divided" :title="row.title" :subtitle="row.detail">
          <template #lead><v-icon size="16" color="warning">{{ row.icon }}</v-icon></template>
        </MpListRow>
      </v-card>
    </div>

    <v-card v-if="own" flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader :title="tier ? 'The plan that keeps what you made' : 'The plan to start with'" :heading-level="2">
        <template #actions>
          <v-btn color="primary" variant="flat" class="text-none" :to="suggestedRoute">Continue with this plan</v-btn>
        </template>
      </MpSectionHeader>
      <MpListRow v-for="line in lines" :key="line.title" variant="divided" :title="line.title" :subtitle="line.detail">
        <template #trailing><span class="trial-ended__price">{{ line.price }}</span></template>
      </MpListRow>
      <p class="trial-ended__note">
        Prices per month, billed annually.<template v-if="salesLed"> Merchandising {{ MERCH_PLAN_NAMES.enterprise }} is arranged with sales; the order starts with Commerce.</template>
      </p>
    </v-card>

    <PlgTalkToSalesDialog v-model="salesOpen" />
  </div>
</template>

<style scoped>
.trial-ended {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--mp-component-pageHeader-titleMinWidth)), 1fr));
  gap: var(--mp-component-card-gap);
}

.trial-ended__price {
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.trial-ended__note {
  margin: var(--mp-space-12) 0 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
}
</style>
