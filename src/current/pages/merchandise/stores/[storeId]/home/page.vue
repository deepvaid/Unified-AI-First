<script setup lang="ts">
// Merchandising › Overview — live /merchandise/:accountId/stores/:storeId/home
// (docs/current-app/specs/merchandising-unified.md). Live's cards in live's order: Performance
// Snapshot (Visits, Unique Visitors), Revenue & Merchandising Cloud (Revenue, Revenue Distribution,
// Merchandising Cloud Impact) and Collection Campaigns. Live's Analytics page is this page's tabs
// (the product owner's ask, 17 Dec 2026: one place for the reports): General is the Overview with
// Analytics' two further charts, then Search, Collections and Recommendations. "View Analytics" is
// gone with the page it named; "Collection Campaigns" opens the campaigns, whose counts the tiles show.
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import CurPage from '../../../../../kit/CurPage.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import { campaignCounts } from '@/merchandising/campaigns'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import DashboardDonutWidget from '@/components/dashboards/widgets/DashboardDonutWidget.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import InfoTip from '../../InfoTip.vue'
import { CAMPAIGN_TODAY, useStoreCampaigns } from '../../campaignData'
import { overviewOf, useMerchPage } from '../../merch'
import { reportsOf } from '../../reports'

const { route, store, merch, at, trail } = useMerchPage()
const router = useRouter()
const data = computed(() => overviewOf(store))
const reports = computed(() => reportsOf(store, merch))

// Live's Analytics tabs. The tab is in the address (`?tab=`).
const TABS = [
  { label: 'General', key: 'general' },
  { label: 'Search', key: 'search' },
  { label: 'Collections', key: 'collections' },
  { label: 'Recommendations', key: 'recommendations' },
]
const tab = computed<string>({
  get: () => TABS.find((t) => t.key === route.query.tab)?.key ?? 'general',
  set: (key) => router.replace({ query: { ...route.query, tab: key } }),
})

const plain = (title: string, key: string, align?: 'end') => ({ title, key, sortable: false, ...(align ? { align } : {}) })
const SEARCH_HEADERS = [plain('Query', 'term'), plain('Searches', 'searches', 'end'), plain('Click-through rate', 'ctr', 'end'), plain('Conversion', 'conversion', 'end')]
const NO_RESULT_HEADERS = [plain('Query', 'term'), plain('Searches', 'searches', 'end')]
const COLLECTION_HEADERS = [plain('Collection', 'collection'), plain('Visits', 'views', 'end'), plain('Revenue', 'revenue', 'end'), plain('Conversion', 'conversion', 'end')]
const ENGINE_HEADERS = [plain('Engine Name', 'engine'), plain('Impressions', 'impressions', 'end'), plain('Clicks', 'clicks', 'end'), plain('Revenue', 'revenue', 'end')]

const tally = computed(() => campaignCounts(useStoreCampaigns(store), CAMPAIGN_TODAY))

const HINTS = {
  visits: 'Shows how many visits your store received. A new visit is counted if a shopper returns after 30 minutes.',
  visitors: 'Shows how many different browsers visited your store. The total counts each browser once for the dates shown, even if it visited on several days.',
  revenue: 'Shows all sales across your store after discounts, including tax and shipping. The total adds up sales for the dates shown.',
  aov: 'Shows how much shoppers spend per order on average. The total divides all revenue by all orders for the dates shown.',
}
const CAMPAIGNS = computed(() => [
  { label: 'Total', caption: 'across all types', icon: 'send', value: tally.value.total },
  { label: 'Live', caption: 'running now', icon: 'send', color: 'success', value: tally.value.live },
  { label: 'Scheduled', caption: 'upcoming', icon: 'calendar', value: tally.value.scheduled },
  { label: 'Draft', caption: 'not scheduled', icon: 'file-text', value: tally.value.draft },
  { label: 'Expired', caption: 'completed', icon: 'badge-check', value: tally.value.expired },
])
const percent = (share: number) => Math.round(Math.min(1, share) * 100)
</script>

<template>
  <CurPage :title="store.title" subtitle="Manage your store, monitor performance, and access key merchandising tools from one place" :breadcrumb="trail('Overview')">
    <template #tabs>
      <MpFilterTabs v-model="tab" :tabs="TABS" aria-label="Overview reports" />
    </template>

    <template v-if="tab === 'general'">
    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <MpSectionHeader title="Performance Snapshot" />
      <p class="text-body-2 text-medium-emphasis mt-n4">Performance for the last month</p>
      <v-row>
        <v-col v-for="chart in [{ key: 'visits', title: 'Visits', hint: HINTS.visits, figures: data.visits }, { key: 'visitors', title: 'Unique Visitors', hint: HINTS.visitors, figures: data.visitors }]" :key="chart.key" cols="12" md="6">
          <v-card flat border rounded="lg" class="mp-card-inset h-100">
            <div class="d-flex align-center ga-1">
              <h3 class="mp-section-title">{{ chart.title }}</h3>
              <InfoTip :text="chart.hint" :about="chart.title" />
            </div>
            <div class="mp-kpi-value">{{ chart.figures.total }}</div>
            <div class="text-caption text-medium-emphasis mb-3">{{ data.range }}</div>
            <DashboardChartWidget :data="chart.figures.chart" widget-type="timeseries" chart-variant="line" />
          </v-card>
        </v-col>
      </v-row>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <MpSectionHeader title="Revenue & Merchandising Cloud" />
      <v-row>
        <v-col cols="12" lg="4">
          <v-card flat border rounded="lg" class="mp-card-inset h-100">
            <div class="d-flex align-center ga-1">
              <h3 class="mp-section-title">Revenue</h3>
              <InfoTip :text="HINTS.revenue" about="Revenue" />
            </div>
            <div class="mp-kpi-value">{{ data.revenue.total }}</div>
            <div class="text-caption text-medium-emphasis mb-3">{{ data.range }}</div>
            <DashboardChartWidget :data="data.revenue.chart" widget-type="timeseries" chart-variant="line" />
          </v-card>
        </v-col>
        <v-col cols="12" md="6" lg="4">
          <v-card flat border rounded="lg" class="mp-card-inset h-100">
            <h3 class="mp-section-title mb-3">Revenue Distribution</h3>
            <!-- Wrapped so the ring takes its own height, not what is left of a card its row stretched. -->
            <div><DashboardDonutWidget :data="data.distribution" /></div>
            <dl class="mp-label-value mp-label-value--inline mt-4">
              <div><dt>Total</dt><dd>{{ data.total }}</dd></div>
              <div><dt>from Merchandising Cloud</dt><dd>{{ data.cloud }}</dd></div>
            </dl>
          </v-card>
        </v-col>
        <v-col cols="12" md="6" lg="4">
          <v-card flat border rounded="lg" class="mp-card-inset h-100">
            <h3 class="mp-section-title mb-3">Merchandising Cloud Impact</h3>
            <MpListRow v-for="row in data.impact" :key="row.key" variant="divided" :subtitle="row.text">
              <template #lead>
                <v-progress-circular :model-value="percent(row.share)" color="primary" size="48" width="4" :aria-label="`${row.name}: ${percent(row.share)}% from Merchandising Cloud`">
                  <span class="text-caption font-weight-bold">{{ percent(row.share) }}%</span>
                </v-progress-circular>
              </template>
              <template #title>
                <span class="d-inline-flex align-center ga-1">{{ row.name }}<InfoTip :text="row.hint" :about="row.name" /></span>
              </template>
            </MpListRow>
          </v-card>
        </v-col>
      </v-row>
      <!-- Analytics › General's two further charts. -->
      <v-row>
        <v-col v-for="chart in [{ key: 'aov', title: 'Average Order Value', hint: HINTS.aov, figures: reports.aov }, { key: 'units', title: 'Products Sold', hint: '', figures: reports.units }]" :key="chart.key" cols="12" md="6">
          <v-card flat border rounded="lg" class="mp-card-inset h-100">
            <div class="d-flex align-center ga-1">
              <h3 class="mp-section-title">{{ chart.title }}</h3>
              <InfoTip v-if="chart.hint" :text="chart.hint" :about="chart.title" />
            </div>
            <div class="mp-kpi-value">{{ chart.figures.total }}</div>
            <div class="text-caption text-medium-emphasis mb-3">{{ data.range }}</div>
            <DashboardChartWidget :data="chart.figures.chart" widget-type="timeseries" chart-variant="line" />
          </v-card>
        </v-col>
      </v-row>
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <MpSectionHeader title="Collection Campaigns">
        <template #actions><v-btn variant="outlined" :to="at('smart-collections/campaigns')">Collection Campaigns</v-btn></template>
      </MpSectionHeader>
      <div class="campaign-tiles">
        <MpKpiCard v-for="tile in CAMPAIGNS" :key="tile.label" :label="tile.label" :value="tile.value" :icon="tile.icon" :color="tile.color" :sub-stat="tile.caption" />
      </div>
    </v-card>
    </template>

    <template v-else-if="tab === 'search'">
      <CurTable title="Top searches" :meta="data.range" :headers="SEARCH_HEADERS" :items="reports.searches" item-value="term" hide-default-footer />
      <CurTable title="Searches with no results" :meta="data.range" :headers="NO_RESULT_HEADERS" :items="reports.noResults" item-value="term" hide-default-footer />
    </template>
    <CurTable v-else-if="tab === 'collections'" title="Smart Collections" :meta="data.range" :headers="COLLECTION_HEADERS" :items="reports.collections" item-value="collection" hide-default-footer />
    <CurTable v-else title="Recommendations" :meta="data.range" :headers="ENGINE_HEADERS" :items="reports.engines" item-value="engine" hide-default-footer />
  </CurPage>
</template>

<style scoped>
.campaign-tiles {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-toolbar-titleMinWidth), 1fr));
  gap: var(--mp-component-card-gap);
}
</style>
