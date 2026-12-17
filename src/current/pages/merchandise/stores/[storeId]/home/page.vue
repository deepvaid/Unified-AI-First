<script setup lang="ts">
// Merchandising › Overview — live /merchandise/:accountId/stores/:storeId/home
// (docs/current-app/specs/merchandising-unified.md). Live's cards in live's order: Performance
// Snapshot (Visits, Unique Visitors), Revenue & Merchandising Cloud (Revenue, Revenue Distribution,
// Merchandising Cloud Impact) and Collection Campaigns. "View Analytics" and "Collection Campaigns"
// stay on the page, as live's do: the pages they name are not in the live menu. The store has no
// collection campaigns, as live's has none (there is nowhere in the live app to make one).
import { computed } from 'vue'
import CurPage from '../../../../../kit/CurPage.vue'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import DashboardDonutWidget from '@/components/dashboards/widgets/DashboardDonutWidget.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import InfoTip from '../../InfoTip.vue'
import { overviewOf, useMerchPage } from '../../merch'

const { store, trail } = useMerchPage()
const data = computed(() => overviewOf(store))

const HINTS = {
  visits: 'Shows how many visits your store received. A new visit is counted if a shopper returns after 30 minutes.',
  visitors: 'Shows how many different browsers visited your store. The total counts each browser once for the dates shown, even if it visited on several days.',
  revenue: 'Shows all sales across your store after discounts, including tax and shipping. The total adds up sales for the dates shown.',
}
const CAMPAIGNS = [
  { label: 'Total', caption: 'across all types', icon: 'send' },
  { label: 'Live', caption: 'running now', icon: 'send', color: 'success' },
  { label: 'Scheduled', caption: 'upcoming', icon: 'calendar' },
  { label: 'Draft', caption: 'not scheduled', icon: 'file-text' },
  { label: 'Expired', caption: 'completed', icon: 'badge-check' },
]
const percent = (share: number) => Math.round(Math.min(1, share) * 100)
</script>

<template>
  <CurPage :title="store.title" subtitle="Manage your store, monitor performance, and access key merchandising tools from one place" :breadcrumb="trail('Overview')">
    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <MpSectionHeader title="Performance Snapshot">
        <template #actions><v-btn variant="outlined" prepend-icon="bar-chart-3">View Analytics</v-btn></template>
      </MpSectionHeader>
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
    </v-card>

    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <MpSectionHeader title="Collection Campaigns">
        <template #actions><v-btn variant="outlined">Collection Campaigns</v-btn></template>
      </MpSectionHeader>
      <div class="campaign-tiles">
        <MpKpiCard v-for="tile in CAMPAIGNS" :key="tile.label" :label="tile.label" value="0" :icon="tile.icon" :color="tile.color" :sub-stat="tile.caption" />
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
.campaign-tiles {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--mp-component-toolbar-titleMinWidth), 1fr));
  gap: var(--mp-component-card-gap);
}
</style>
