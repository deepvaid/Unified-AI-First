<script setup lang="ts">
// Dashboard › Commerce (docs/current-app/specs/dashboard-commerce.md), built from the dev team's
// screens of the phase-one dashboard: Overview and Campaigns tabs with Open store and Export at
// their end, the store and the date filter, and twelve cards whose figures all come from one table a
// day (commerceData.ts). The store picker lists the account's web stores (the target app's) and POS;
// Open store opens the chosen web store's storefront. Campaigns and Export's menu were not in those screens.
// The date filter is the target dashboard's: more ranges, how the charts group their days, and what
// the figures are compared with (the product owner's review, 21 Dec 2026).
import { computed, ref } from 'vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import DashboardBarListWidget from '@/components/dashboards/widgets/DashboardBarListWidget.vue'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import DashboardDonutWidget from '@/components/dashboards/widgets/DashboardDonutWidget.vue'
import CommerceDateFilter from './CommerceDateFilter.vue'
import DashCard from './DashCard.vue'
import DashFill from './DashFill.vue'
import DashboardFrame from './DashboardFrame.vue'
import { storefrontUrl } from '../../../paths'
import { COMMERCE_STORES, commerceCards, commerceFilters, commerceWindow, filtersTitle, spanText, type CommerceStore } from './commerceData'

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'campaigns', label: 'Campaigns' },
]
const tab = ref('overview')

const store = ref<CommerceStore>('online')
const filters = ref(commerceFilters('last_90_days'))
const chosenStore = computed(() => COMMERCE_STORES.find((s) => s.value === store.value)!)
const storeTitle = computed(() => chosenStore.value.title)
const STORE_GROUPS = [
  { title: 'Online stores', stores: COMMERCE_STORES.filter((s) => s.kind === 'online') },
  { title: 'In-store', stores: COMMERCE_STORES.filter((s) => s.kind === 'in_store') },
]
/** Open store opens a web store's storefront; the register has none. */
const storeHref = computed(() => (chosenStore.value.channelId ? storefrontUrl(chosenStore.value.channelId) : undefined))
const rangeTitle = computed(() => filtersTitle(filters.value))
/** What every change on the cards is against: "the previous period", "the previous year". */
const against = computed(() => (filters.value.comparison === 'none' ? undefined : filters.value.comparison === 'previous_year' ? 'the previous year' : 'the previous period'))
const comparedWith = computed(() => spanText(commerceWindow(filters.value).before))

const cards = computed(() => commerceCards(store.value, filters.value))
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
      <CommerceDateFilter v-model="filters" />
      <span v-if="against" class="text-body-2 text-medium-emphasis">Compared with {{ comparedWith }}</span>
    </template>
    <template v-if="tab === 'overview'" #status>Synced just now</template>

    <v-card v-if="tab === 'campaigns'" flat border rounded="lg">
      <MpEmptyState icon="hammer" title="Not rebuilt yet" description="The Commerce dashboard's Campaigns tab was not in the screens this page was built from." />
    </v-card>

    <v-row v-else>
      <v-col cols="12" md="4">
        <DashCard title="Net Revenue" :headline="cards.netRevenue.headline" :change="cards.netRevenue.change" :change-against="against" :footer-stats="cards.netRevenue.footer">
          <DashFill v-slot="{ width, height }" :basis="48">
            <v-sparkline v-if="width" :model-value="cards.netRevenue.spark" color="primary" :line-width="2" :width="width" :height="height" smooth aria-hidden="true" />
          </DashFill>
        </DashCard>
      </v-col>
      <v-col cols="12" md="4">
        <DashCard title="Total Orders" :subtitle="rangeTitle">
          <DashboardBarListWidget :data="cards.totalOrders" />
        </DashCard>
      </v-col>
      <v-col cols="12" md="4">
        <DashCard title="Avg Order Value" :headline="cards.averageOrder.headline" :change="cards.averageOrder.change" :change-against="against" :footer-stats="cards.averageOrder.footer">
          <DashFill v-slot="{ width, height }" :basis="48">
            <v-sparkline v-if="width" :model-value="cards.averageOrder.spark" color="primary" :line-width="2" :width="width" :height="height" smooth aria-hidden="true" />
          </DashFill>
        </DashCard>
      </v-col>

      <v-col cols="12" md="8">
        <DashCard title="Sales Trend" :subtitle="cards.salesTrend.subtitle" :footer-stats="cards.salesTrend.footer">
          <DashFill v-slot="{ height }">
            <DashboardChartWidget :data="cards.salesTrend.chart" widget-type="timeseries" chart-variant="line" :height="height" />
          </DashFill>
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
          :change="cards.orderSummary.change"
          :change-against="against"
          :footer-stats="cards.orderSummary.footer"
        >
          <DashFill v-slot="{ height }">
            <DashboardChartWidget :data="cards.orderSummary.chart" widget-type="timeseries" chart-variant="area" :height="height" />
          </DashFill>
        </DashCard>
      </v-col>
      <v-col cols="12" md="6">
        <DashCard title="Sales Breakdown" subtitle="Gross vs. discounts vs. refunds" :footer-stats="cards.salesBreakdown.footer">
          <DashFill v-slot="{ height }">
            <DashboardChartWidget :data="cards.salesBreakdown.chart" widget-type="timeseries" chart-variant="line" :height="height" />
          </DashFill>
        </DashCard>
      </v-col>

      <v-col cols="12" md="6">
        <DashCard
          title="Gross Profit"
          subtitle="Track overall sales activity & growth"
          :headline="cards.grossProfit.headline"
          headline-caption="gross profit"
          :change="cards.grossProfit.change"
          :change-against="against"
          :footer-stats="cards.grossProfit.footer"
        >
          <DashFill v-slot="{ height }">
            <DashboardChartWidget :data="cards.grossProfit.chart" widget-type="timeseries" chart-variant="area" :height="height" />
          </DashFill>
        </DashCard>
      </v-col>
      <v-col cols="12" md="6">
        <DashCard
          title="Gross Margin"
          subtitle="Revenue after discounts & refunds"
          :headline="cards.grossMargin.headline"
          headline-caption="avg. gross margin"
          :change="cards.grossMargin.change"
          :change-against="against"
          :footer-stats="cards.grossMargin.footer"
        >
          <DashFill v-slot="{ height }">
            <DashboardChartWidget :data="cards.grossMargin.chart" widget-type="timeseries" chart-variant="line" :height="height" />
          </DashFill>
        </DashCard>
      </v-col>

      <v-col cols="12" md="6">
        <DashCard
          title="New Customers"
          subtitle="First-time customers"
          :headline="cards.newCustomers.headline"
          headline-caption="first-time customers"
          :change="cards.newCustomers.change"
          :change-against="against"
          :footer-stats="cards.newCustomers.footer"
        >
          <DashFill v-slot="{ height }">
            <DashboardChartWidget :data="cards.newCustomers.chart" widget-type="timeseries" chart-variant="line" :height="height" />
          </DashFill>
        </DashCard>
      </v-col>
      <v-col cols="12" md="6">
        <DashCard
          title="Returning Customers"
          subtitle="Repeat customers"
          :headline="cards.returningCustomers.headline"
          headline-caption="returning customers"
          :change="cards.returningCustomers.change"
          :change-against="against"
          :footer-stats="cards.returningCustomers.footer"
        >
          <DashFill v-slot="{ height }">
            <DashboardChartWidget :data="cards.returningCustomers.chart" widget-type="timeseries" chart-variant="line" :height="height" />
          </DashFill>
        </DashCard>
      </v-col>

      <v-col cols="12" md="6">
        <DashCard
          title="Total Refunds"
          subtitle="Track overall sales activity & growth"
          :headline="cards.refunds.headline"
          :headline-caption="cards.refunds.caption"
          :change="cards.refunds.change"
          :change-against="against"
          :footer-stats="cards.refunds.footer"
        >
          <DashFill v-slot="{ height }">
            <DashboardChartWidget :data="cards.refunds.chart" widget-type="timeseries" chart-variant="area" :height="height" />
          </DashFill>
        </DashCard>
      </v-col>
    </v-row>
  </DashboardFrame>
</template>
