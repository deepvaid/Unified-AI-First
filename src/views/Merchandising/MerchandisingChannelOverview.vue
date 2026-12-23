<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMerchLinks } from '@/composables/useMerchLinks'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import MerchLocked from '@/components/merchandising/MerchLocked.vue'
import MerchPackageCard from '@/components/merchandising/MerchPackageCard.vue'
import { useMerchPackage } from '@/composables/useMerchPackage'
import { ENGINE_FEATURES, REPORT_FEATURES } from '@/plg/merchandising'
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
const kpis = computed(() => [
  { label: 'Active engines', value: merchandising.engineList.filter((item) => item.status === 'active' && has(ENGINE_FEATURES[item.type])).length, icon: 'sparkles', color: 'primary' },
  { label: 'Smart collections', value: merchandising.collectionList.filter((item) => item.status === 'active').length, icon: 'layers', color: 'commerce' },
  { label: 'Active synonyms', value: merchandising.synonymList.filter((item) => item.status === 'active').length, icon: 'repeat', color: 'warning' },
  { label: 'Page redirects', value: merchandising.redirectList.length, icon: 'corner-up-right', color: 'analytics' },
])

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

/** What shoppers have of it now. A store someone signed up for starts with neither products nor engines. */
const live = computed(() => {
  if (!channel.value?.webStore?.demo) return 'Channel-scoped workspace'
  if (!metered.value) return 'Search and recommendations are live on this store'
  if (!merchandising.merchProductList.length) return 'Search starts with your first published product'
  return merchandising.productEngineFor(channelId.value) ? 'Search and recommendations are live on this store' : 'Search is live on this store'
})
/** The report the open tab is, when the store's package leaves it out. */
const lockedReport = computed(() => (has(REPORT_FEATURES[reportKind.value]) ? null : REPORT_FEATURES[reportKind.value]))

function go(name: string) {
  router.push(links.to(name))
}
</script>

<template>
  <div v-if="channel" class="channel-overview d-flex flex-column gap-5">
    <MpPageHeader
      :title="`${channel.name} Merchandising`"
      :subtitle="`${providerLabel(channel)} · ${channelDomain(channel)}`"
    >
      <template #actions>
        <v-btn v-if="has('search_preview')" color="primary" variant="flat" class="text-none" prepend-icon="search" @click="go('MerchandisingChannelSearchPreview')">
          Preview search
        </v-btn>
      </template>
      <template #tabs>
        <MpFilterTabs v-model="activeTab" :tabs="TABS" aria-label="Overview reports" />
      </template>
    </MpPageHeader>

    <v-alert v-if="merchandisingHealth(channel) !== 'healthy'" type="warning" variant="tonal" border="start" icon="triangle-alert">
      Search and recommendation results may be stale until this channel's catalog sync is healthy.
    </v-alert>

    <template v-if="activeTab === 'general'">
    <div class="d-flex align-center ga-2">
      <MpStatusChip :status="MERCHANDISING_STATUS_LABELS[merchandisingStatus(channel)]" type="general" size="md" show-icon class="flex-shrink-0" />
      <span class="text-body-2 text-medium-emphasis">{{ live }}</span>
    </div>

    <MerchPackageCard v-if="metered" />

    <v-row dense>
      <v-col v-for="kpi in kpis" :key="kpi.label" cols="12" sm="6" md="3">
        <MpKpiCard :label="kpi.label" :value="kpi.value" :icon="kpi.icon" :color="kpi.color" />
      </v-col>
    </v-row>

    <section aria-labelledby="overview-performance-title" class="d-flex flex-column gap-5">
      <div class="d-flex align-baseline ga-3">
        <h2 id="overview-performance-title" class="text-h6 font-weight-bold">Performance</h2>
        <span v-if="!merchandising.noReport && !lockedReport" class="text-caption text-medium-emphasis">Last 30 days</span>
      </div>
      <MerchLocked v-if="lockedReport" :feature="lockedReport" :heading-level="3" />
      <MerchandisingAnalytics v-else kind="snapshot" />
    </section>

    <section aria-labelledby="workspace-start-title">
      <h2 id="workspace-start-title" class="text-h6 font-weight-bold mb-3">Manage this channel</h2>
      <div class="workspace-grid">
        <v-card flat border rounded="lg" class="workspace-card" @click="go('MerchandisingChannelCollections')">
          <v-avatar color="commerce" variant="tonal" rounded="lg" size="40"><v-icon>layers</v-icon></v-avatar>
          <div class="mt-4 text-body-1 font-weight-bold">Smart Collections</div>
          <div class="mt-1 text-body-2 text-medium-emphasis">Build collection membership and merchandising rules for this storefront.</div>
          <v-btn variant="text" color="primary" class="text-none px-0 mt-3" append-icon="arrow-right">Open collections</v-btn>
        </v-card>
        <v-card flat border rounded="lg" class="workspace-card" @click="go('MerchandisingChannelRecommendations')">
          <v-avatar color="secondary" variant="tonal" rounded="lg" size="40"><v-icon>sparkles</v-icon></v-avatar>
          <div class="mt-4 text-body-1 font-weight-bold">Recommendations</div>
          <div class="mt-1 text-body-2 text-medium-emphasis">Control placements, strategies, fallbacks, and product filters.</div>
          <v-btn variant="text" color="primary" class="text-none px-0 mt-3" append-icon="arrow-right">Open engines</v-btn>
        </v-card>
      </div>
    </section>
    </template>

    <MerchLocked v-else-if="lockedReport" :feature="lockedReport" />
    <MerchandisingAnalytics v-else :kind="reportKind" />
  </div>
</template>

<style scoped lang="scss">
.workspace-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-16);
}

.workspace-card {
  padding: var(--mp-component-card-padding);
  cursor: pointer;
  transition: border-color 0.16s ease, transform 0.16s ease;
}

.workspace-card:hover,
.workspace-card:focus-within {
  border-color: rgb(var(--v-theme-primary));
  transform: translateY(-1px);
}

@media (max-width: 900px) {
  .workspace-grid { grid-template-columns: 1fr; }
}
</style>
