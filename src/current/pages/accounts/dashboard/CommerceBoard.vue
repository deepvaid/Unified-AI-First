<script setup lang="ts">
// Dashboard › Commerce (docs/current-app/specs/dashboard-commerce.md), built from the dev team's
// screens of the phase-one dashboard: Overview and Campaigns tabs with Open store and Export at
// their end, the store and the date range, and twelve cards whose figures all come from one table a
// day (commerceData.ts). The store picker lists the account's web stores (the target app's) and POS;
// Open store opens the chosen web store's storefront. Campaigns and Export's menu were not in those screens.
import { computed, ref } from 'vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import DashboardBarListWidget from '@/components/dashboards/widgets/DashboardBarListWidget.vue'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import DashboardDonutWidget from '@/components/dashboards/widgets/DashboardDonutWidget.vue'
import DashCard from './DashCard.vue'
import DashboardFrame from './DashboardFrame.vue'
import { storefrontUrl } from '../../../paths'
import { COMMERCE_RANGES, COMMERCE_STORES, commerceCards, type CommerceRange, type CommerceStore } from './commerceData'

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'campaigns', label: 'Campaigns' },
]
const tab = ref('overview')

const store = ref<CommerceStore>('online')
const range = ref<CommerceRange>(90)
const chosenStore = computed(() => COMMERCE_STORES.find((s) => s.value === store.value)!)
const storeTitle = computed(() => chosenStore.value.title)
const STORE_GROUPS = [
  { title: 'Online stores', stores: COMMERCE_STORES.filter((s) => s.kind === 'online') },
  { title: 'In-store', stores: COMMERCE_STORES.filter((s) => s.kind === 'in_store') },
]
/** Open store opens a web store's storefront; the register has none. */
const storeHref = computed(() => (chosenStore.value.channelId ? storefrontUrl(chosenStore.value.channelId) : undefined))
const rangeTitle = computed(() => COMMERCE_RANGES.find((r) => r.value === range.value)!.title)

const cards = computed(() => commerceCards(store.value, range.value))
</script>

<template>
  <DashboardFrame v-model:tab="tab" :tabs="TABS">
    <template #actions>
      <v-btn variant="outlined" prepend-icon="arrow-up-right" :href="storeHref" target="_blank" rel="noopener" :disabled="!storeHref">Open store</v-btn>
      <v-btn variant="outlined" prepend-icon="download" append-icon="chevron-down">Export</v-btn>
    </template>

    <template v-if="tab === 'overview'" #filters>
      <v-menu location="bottom start">
        <template #activator="{ props: activator }">
          <v-btn v-bind="activator" variant="tonal" prepend-icon="store" append-icon="chevron-down" aria-haspopup="menu" :aria-label="`Store: ${storeTitle}`">
            {{ storeTitle }}
          </v-btn>
        </template>
        <v-list density="compact" role="menu" aria-label="Stores">
          <template v-for="(group, g) in STORE_GROUPS" :key="group.title">
            <v-divider v-if="g" class="my-1" />
            <v-list-subheader>{{ group.title }}</v-list-subheader>
            <MpMenuItem v-for="s in group.stores" :key="s.value" :title="s.title" :active="s.value === store" color="primary" @click="store = s.value" />
          </template>
        </v-list>
      </v-menu>
      <v-menu location="bottom start">
        <template #activator="{ props: activator }">
          <v-btn v-bind="activator" variant="tonal" prepend-icon="calendar" append-icon="chevron-down" aria-haspopup="menu" :aria-label="`Date range: ${rangeTitle}`">
            {{ rangeTitle }}
          </v-btn>
        </template>
        <v-list density="compact" role="menu" aria-label="Date ranges">
          <MpMenuItem v-for="r in COMMERCE_RANGES" :key="r.value" :title="r.title" :active="r.value === range" color="primary" @click="range = r.value" />
        </v-list>
      </v-menu>
    </template>
    <template v-if="tab === 'overview'" #status>Synced just now</template>

    <v-card v-if="tab === 'campaigns'" flat border rounded="lg">
      <MpEmptyState icon="hammer" title="Not rebuilt yet" description="The Commerce dashboard's Campaigns tab was not in the screens this page was built from." />
    </v-card>

    <v-row v-else>
      <v-col cols="12" md="4">
        <DashCard title="Net Revenue" :headline="cards.netRevenue.headline" :footer-stats="cards.netRevenue.footer">
          <template #headline-aside>
            <v-sparkline :model-value="cards.netRevenue.spark" color="primary" :line-width="2" :height="48" smooth aria-hidden="true" />
          </template>
        </DashCard>
      </v-col>
      <v-col cols="12" md="4">
        <DashCard title="Total Orders" :subtitle="rangeTitle">
          <DashboardBarListWidget :data="cards.totalOrders" />
        </DashCard>
      </v-col>
      <v-col cols="12" md="4">
        <DashCard title="Avg Order Value" :headline="cards.averageOrder.headline" :footer-stats="cards.averageOrder.footer">
          <template #headline-aside>
            <v-sparkline :model-value="cards.averageOrder.spark" color="primary" :line-width="2" :height="48" smooth aria-hidden="true" />
          </template>
        </DashCard>
      </v-col>

      <v-col cols="12" md="8">
        <DashCard title="Sales Trend" subtitle="Daily revenue" :footer-stats="cards.salesTrend.footer">
          <DashboardChartWidget :data="cards.salesTrend.chart" widget-type="timeseries" chart-variant="line" />
        </DashCard>
      </v-col>
      <v-col cols="12" md="4">
        <DashCard title="Incomplete Orders" subtitle="Pending and canceled orders" :footer-stats="cards.incompleteOrders.footer">
          <MpEmptyState v-if="cards.incompleteOrders.empty" title="No incomplete orders" :heading-level="3" />
          <DashboardDonutWidget v-else :data="cards.incompleteOrders.donut" />
        </DashCard>
      </v-col>

      <v-col cols="12" md="6">
        <DashCard
          title="Order Summary"
          subtitle="Track overall sales activity & growth"
          :headline="cards.orderSummary.headline"
          headline-caption="orders placed"
          :footer-stats="cards.orderSummary.footer"
        >
          <DashboardChartWidget :data="cards.orderSummary.chart" widget-type="timeseries" chart-variant="area" />
        </DashCard>
      </v-col>
      <v-col cols="12" md="6">
        <DashCard title="Sales Breakdown" subtitle="Gross vs. discounts vs. refunds" :footer-stats="cards.salesBreakdown.footer">
          <DashboardChartWidget :data="cards.salesBreakdown.chart" widget-type="timeseries" chart-variant="line" />
        </DashCard>
      </v-col>

      <v-col cols="12" md="6">
        <DashCard
          title="Gross Profit"
          subtitle="Track overall sales activity & growth"
          :headline="cards.grossProfit.headline"
          headline-caption="gross profit"
          :footer-stats="cards.grossProfit.footer"
        >
          <DashboardChartWidget :data="cards.grossProfit.chart" widget-type="timeseries" chart-variant="area" />
        </DashCard>
      </v-col>
      <v-col cols="12" md="6">
        <DashCard
          title="Gross Margin"
          subtitle="Revenue after discounts & refunds"
          :headline="cards.grossMargin.headline"
          headline-caption="avg. gross margin"
          :footer-stats="cards.grossMargin.footer"
        >
          <DashboardChartWidget :data="cards.grossMargin.chart" widget-type="timeseries" chart-variant="line" />
        </DashCard>
      </v-col>

      <v-col cols="12" md="6">
        <DashCard
          title="New Customers"
          subtitle="First-time customers"
          :headline="cards.newCustomers.headline"
          headline-caption="first-time customers"
          :footer-stats="cards.newCustomers.footer"
        >
          <DashboardChartWidget :data="cards.newCustomers.chart" widget-type="timeseries" chart-variant="line" />
        </DashCard>
      </v-col>
      <v-col cols="12" md="6">
        <DashCard
          title="Returning Customers"
          subtitle="Repeat customers"
          :headline="cards.returningCustomers.headline"
          headline-caption="returning customers"
          :footer-stats="cards.returningCustomers.footer"
        >
          <DashboardChartWidget :data="cards.returningCustomers.chart" widget-type="timeseries" chart-variant="line" />
        </DashCard>
      </v-col>

      <v-col cols="12" md="6">
        <DashCard
          title="Total Refunds"
          subtitle="Track overall sales activity & growth"
          :headline="cards.refunds.headline"
          :headline-caption="cards.refunds.caption"
          :footer-stats="cards.refunds.footer"
        >
          <DashboardChartWidget :data="cards.refunds.chart" widget-type="timeseries" chart-variant="area" />
        </DashCard>
      </v-col>
    </v-row>
  </DashboardFrame>
</template>
