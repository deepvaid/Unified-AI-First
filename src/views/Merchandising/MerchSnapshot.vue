<script setup lang="ts">
// The Overview's General tab: what Merchandising brought the store in the last 30 days, a search to
// try, what shoppers look for and what they do not find.
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpListRow from '@/components/MpListRow.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MerchSalesSources, { type SalesSource } from '@/components/merchandising/MerchSalesSources.vue'
import MerchTrySearch from '@/components/merchandising/MerchTrySearch.vue'
import { useMerchLinks } from '@/composables/useMerchLinks'
import { useMerchSearch } from '@/composables/useMerchSearch'
import { revenueSplit } from '@/merchandising/reports'
import { useMerchandisingStore } from '@/stores/useMerchandising'

const store = useMerchandisingStore()
const links = useMerchLinks()
const route = useRoute()
const router = useRouter()
const { search, rowsFor } = useMerchSearch()

const report = computed(() => store.moduleAnalytics)
const snapshot = computed(() => report.value.snapshot)

const money = (n: number, cents = 0) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents, maximumFractionDigits: cents })
const num = (n: number) => n.toLocaleString('en-US')
const share = computed(() => `${((snapshot.value.mcRevenue / snapshot.value.revenue) * 100).toFixed(1)}%`)

const sources = computed<SalesSource[]>(() => {
  const split = revenueSplit(report.value)
  const accent = (strength: number) => `color-mix(in srgb, var(--accent-default) ${strength}%, var(--surface-primary))`
  return [
    { label: 'Smart collections', amount: split.collections, color: accent(100) },
    { label: 'Recommendations', amount: split.recommendations, color: accent(70) },
    { label: 'Search', amount: split.search, color: accent(45) },
    { label: 'Other Merchandising', amount: split.other, color: accent(25) },
    { label: 'Without Merchandising', amount: split.without, color: 'var(--border-default)' },
  ].filter((part) => part.amount > 0).map((part) => ({ ...part, value: money(part.amount) }))
})

const facts = computed(() => [
  { label: 'Average order', value: money(snapshot.value.avgOrderValue, 2) },
  { label: 'Products sold', value: num(snapshot.value.productsSold) },
  { label: 'Visits', value: num(snapshot.value.visits) },
  { label: 'Unique visitors', value: num(snapshot.value.uniqueVisitors) },
])

/** Top queries worth trying: not one a redirect takes elsewhere, nor one that finds a single product. */
const suggestions = computed(() => {
  const terms = report.value.searchReport.queries.map((q) => q.term).filter((term) => !search(term).redirectTo && rowsFor(term).length > 1)
  // One with a pinned product comes first: it shows the merchant's own hand in the order.
  const pinned = terms.find((term) => rowsFor(term).some((row) => row.pinnedTo))
  return [...new Set([...(pinned ? [pinned] : []), ...terms])].slice(0, 4)
})

const topQueries = computed(() => report.value.searchReport.queries.slice(0, 5).map((row) => ({ ...row, image: rowsFor(row.term)[0]?.product.image })))
const missed = computed(() => report.value.searchReport.noResultQueries.slice(0, 5))

const openReport = (tab: string) => router.replace({ query: { ...route.query, tab } })
</script>

<template>
  <div class="snapshot">
    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Sales from Merchandising" description="Last 30 days" :heading-level="2" />
      <p class="snapshot__figure"><strong>{{ money(snapshot.mcRevenue) }}</strong> {{ share }} of {{ money(snapshot.revenue) }} sold</p>
      <MerchSalesSources :sources="sources" />
      <dl class="snapshot__facts">
        <div v-for="fact in facts" :key="fact.label">
          <dt>{{ fact.label }}</dt>
          <dd>{{ fact.value }}</dd>
        </div>
      </dl>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Try a search" description="What shoppers find, in the order they see it" :heading-level="2">
        <template #actions><v-btn variant="text" size="small" color="primary" class="text-none" :to="links.to('MerchandisingChannelSearchDefaults')">Change the order</v-btn></template>
      </MpSectionHeader>
      <MerchTrySearch :key="store.activeChannelId" :suggestions="suggestions" :results-for="rowsFor" />
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Top searches" :heading-level="2">
        <template #actions><v-btn variant="text" size="small" color="primary" class="text-none" @click="openReport('search')">Search report</v-btn></template>
      </MpSectionHeader>
      <MpListRow v-for="row in topQueries" :key="row.term" variant="divided" :title="row.term" :subtitle="`${num(row.count)} searches, ${row.conversion.toFixed(1)}% bought`">
        <template #lead>
          <img v-if="row.image" :src="row.image" alt="" class="snapshot__thumb">
          <span v-else class="snapshot__thumb snapshot__thumb--none"><v-icon size="16">search</v-icon></span>
        </template>
        <template #trailing><span class="snapshot__amount">{{ money(row.revenue) }}</span></template>
      </MpListRow>
      <p v-if="!topQueries.length" class="snapshot__none">Searches show up here once shoppers start typing.</p>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Searches that found nothing" :heading-level="2">
        <template v-if="missed.length" #actions><v-btn variant="text" size="small" color="primary" class="text-none" :to="links.to('MerchandisingChannelSynonyms')">Add a synonym</v-btn></template>
      </MpSectionHeader>
      <MpListRow v-for="row in missed" :key="row.term" variant="divided" :title="row.term" :meta="`${num(row.count)} ${row.count === 1 ? 'search' : 'searches'}`" />
      <p class="snapshot__none">{{ missed.length ? 'A synonym sends these shoppers to something you sell.' : 'Every search returned results.' }}</p>
    </v-card>
  </div>
</template>

<style scoped>
.snapshot {
  display: grid;
  /* Two columns while each has room for a product's name beside its price, one below that: the menu
     beside the page makes the window's width a poor guide. */
  grid-template-columns: repeat(auto-fit, minmax(min(100%, max(380px, 40%)), 1fr));
  gap: var(--mp-space-20);
}

.snapshot__figure {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--mp-space-4) var(--mp-space-8);
  margin: 0 0 var(--mp-space-16);
  color: var(--on-surface-muted);
}

.snapshot__figure strong {
  font-size: var(--mp-fontSize-28);
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
  color: var(--on-surface);
}

.snapshot__facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
  gap: var(--mp-space-12) var(--mp-space-16);
  margin: var(--mp-space-16) 0 0;
  padding-top: var(--mp-space-16);
  border-top: 1px solid var(--border-subtle);
  font-size: var(--mp-fontSize-13);
}

.snapshot__facts dt,
.snapshot__none {
  color: var(--on-surface-muted);
}

.snapshot__facts dd {
  margin: 0;
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
}

.snapshot__none {
  margin: var(--mp-space-12) 0 0;
  font-size: var(--mp-fontSize-13);
}

.snapshot__thumb {
  display: block;
  width: var(--mp-space-40);
  height: var(--mp-space-40);
  border-radius: var(--mp-radius-8);
  object-fit: cover;
}

.snapshot__thumb--none {
  display: grid;
  place-items: center;
  background: var(--surface-secondary);
  color: var(--on-surface-muted);
}

.snapshot__amount {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface);
}
</style>
