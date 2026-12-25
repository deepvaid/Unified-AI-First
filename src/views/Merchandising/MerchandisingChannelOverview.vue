<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMerchLinks } from '@/composables/useMerchLinks'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MerchLocked from '@/components/merchandising/MerchLocked.vue'
import MerchPackageCard from '@/components/merchandising/MerchPackageCard.vue'
import { useMerchPackage } from '@/composables/useMerchPackage'
import { ENGINE_FEATURES, REPORT_FEATURES } from '@/plg/merchandising'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import MerchandisingAnalytics, { type ReportKind } from './MerchandisingAnalytics.vue'
import { channelDomain, merchandisingHealth, merchandisingStatus, MERCHANDISING_STATUS_LABELS, providerLabel } from '@/utils/merchandisingChannels'

const route = useRoute()
const router = useRouter()
const salesChannels = useSalesChannelsStore()
const merchandising = useMerchandisingStore()
const links = useMerchLinks()
const { accountId, channelId } = links
const channel = computed(() => salesChannels.getChannel(accountId.value, channelId.value))

const { has, metered } = useMerchPackage()
/** What the merchant arranges here, and how much of it is on. An engine the store's package leaves out does not run. */
const tools = computed(() => {
  const active = (rows: { status: string }[]) => `${rows.filter((row) => row.status === 'active').length} active`
  return [
    { title: 'Smart Collections', icon: 'layers', count: active(merchandising.collectionList), page: 'MerchandisingChannelCollections' },
    { title: 'Recommendations', icon: 'sparkles', count: active(merchandising.engineList.filter((engine) => has(ENGINE_FEATURES[engine.type]))), page: 'MerchandisingChannelRecommendations' },
    { title: 'Synonyms', icon: 'repeat', count: active(merchandising.synonymList), page: 'MerchandisingChannelSynonyms' },
    { title: 'Page redirects', icon: 'corner-up-right', count: `${merchandising.redirectList.length} set up`, page: 'MerchandisingChannelRedirects' },
  // The replica of the current app has no page for some of these: a link there would come back here.
  ].filter(({ page }) => router.resolve(links.to(page)).path !== router.resolve(links.to('MerchandisingChannelOverview')).path)
})

// The reports are this page's tabs (they were a menu group of their own, "Analytics"). The tab is in
// the address (`?tab=`), which is where the old Analytics addresses land.
const TABS = [
  { label: 'General', key: 'general' },
  { label: 'Search', key: 'search' },
  { label: 'Collections', key: 'collections' },
  { label: 'Recommendations', key: 'recommendations' },
]
const activeTab = computed<string>({
  get: () => TABS.find((tab) => tab.key === route.query.tab)?.key ?? 'general',
  set: (tab) => router.replace({ query: { ...route.query, tab } }),
})
const reportKind = computed<ReportKind>(() => (activeTab.value === 'general' ? 'snapshot' : (activeTab.value as ReportKind)))
/** The report the open tab is, when the store's package leaves it out. */
const lockedReport = computed(() => (has(REPORT_FEATURES[reportKind.value]) ? null : REPORT_FEATURES[reportKind.value]))
/** What shoppers have of it now, in a store someone signed up for: it starts with neither products nor engines. */
const live = computed(() => {
  if (!merchandising.merchProductList.length) return 'Search starts with your first published product'
  return merchandising.productEngineFor(channelId.value) ? 'Search and recommendations are live on this store' : 'Search is live on this store'
})
</script>

<template>
  <div v-if="channel" class="channel-overview d-flex flex-column gap-5">
    <MpPageHeader
      :title="`${channel.name} Merchandising`"
      :subtitle="`${providerLabel(channel)} · ${channelDomain(channel)}`"
    >
      <template #title-append>
        <MpStatusChip :status="MERCHANDISING_STATUS_LABELS[merchandisingStatus(channel)]" type="general" size="md" show-icon />
      </template>
      <template #actions>
        <v-btn v-if="has('search_preview')" color="primary" variant="flat" class="text-none" prepend-icon="search" :to="links.to('MerchandisingChannelSearchPreview')">Preview search</v-btn>
      </template>
      <template #tabs>
        <MpFilterTabs v-model="activeTab" :tabs="TABS" aria-label="Overview reports" />
      </template>
    </MpPageHeader>

    <v-alert v-if="merchandisingHealth(channel) !== 'healthy'" type="warning" variant="tonal" border="start" icon="triangle-alert">
      Search and recommendation results may be stale until this channel's catalog sync is healthy.
    </v-alert>

    <template v-if="metered && activeTab === 'general'">
      <p class="text-body-2 text-medium-emphasis">{{ live }}</p>
      <MerchPackageCard />
    </template>

    <MerchLocked v-if="lockedReport" :feature="lockedReport" />
    <MerchandisingAnalytics v-else :kind="reportKind" />

    <nav v-if="activeTab === 'general'" class="tools" aria-label="Manage this channel">
      <v-card v-for="tool in tools" :key="tool.title" flat border rounded="lg" class="mp-card-inset mp-card-inset--compact" :to="links.to(tool.page)">
        <MpListRow :title="tool.title" :subtitle="tool.count">
          <template #lead><v-icon size="20" class="tools__icon">{{ tool.icon }}</v-icon></template>
        </MpListRow>
      </v-card>
    </nav>
  </div>
</template>

<style scoped>
.tools {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
  gap: var(--mp-space-16);
}

.tools__icon {
  color: var(--accent-default);
}
</style>
