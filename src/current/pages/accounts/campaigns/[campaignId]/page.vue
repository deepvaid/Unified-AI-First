<script setup lang="ts">
// Campaign report › Dashboard — live /accounts/:accountId/campaigns/:id
// (docs/current-app/specs/campaign-report.md). Five figure tiles, then live's cards in live order:
// User Engagement, Email Delivery, Clicks by Country, Opens by Device, Web Funnel, Opens by Language
// and Coupon Bank Usage. Filled from the Transactional Campaigns sample row the name link opens.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import RangeSelect from '../../dashboard/RangeSelect.vue'
import ReportDonut from './ReportDonut.vue'
import ReportHeader from './ReportHeader.vue'
import { campaignOf, reportOf } from './data'

const route = useRoute()
const campaign = computed(() => campaignOf(route.params.campaignId))
const report = computed(() => reportOf(campaign.value))

/** Live's one captured period; its other choices were not captured. */
const PERIODS = ['8 Hours'] as const
const period = ref<(typeof PERIODS)[number]>('8 Hours')
const NO_COUPON_FILTERS: string[] = []
const couponFilter = ref<string | null>(null)
</script>

<template>
  <ReportHeader :name="campaign.name" tab="dashboard">
    <div class="cur-report__tiles">
      <MpKpiCard label="Total Sent" :value="report.sent" icon="mail" color="warning" />
      <MpKpiCard label="Total Open Rate" :value="report.openRate" icon="mail-open" color="primary">
        <div class="cur-report__tile-lines text-body-2">
          <span>{{ report.opens }}</span>
          <span>Unique Open Rate: {{ report.uniqueOpenRate }}</span>
        </div>
      </MpKpiCard>
      <MpKpiCard label="Total Click Rate" :value="report.clickRate" icon="mouse-pointer-click" color="success">
        <div class="cur-report__tile-lines text-body-2">
          <span>{{ report.clicks }}</span>
          <span>Unique Click Rate: {{ report.uniqueClickRate }}</span>
          <span>Click to Open Rate: {{ report.clickToOpenRate }}</span>
        </div>
      </MpKpiCard>
      <MpKpiCard label="Conversion Rate" :value="report.conversionRate" icon="filter" color="info" />
      <MpKpiCard label="Total Revenue" :value="report.revenue" />
    </div>

    <v-row>
      <v-col cols="12" md="8">
        <MpWidgetCard title="User Engagement">
          <template #actions>
            <RangeSelect v-model="period" :items="PERIODS" ariaLabel="User Engagement period" />
          </template>
          <v-row>
            <v-col cols="12" lg="8">
              <DashboardChartWidget :data="report.engagement" widget-type="timeseries" chart-variant="line" />
            </v-col>
            <v-col cols="12" lg="4">
              <h3 class="mp-meta-label mb-3">Details</h3>
              <dl class="mp-label-value mp-label-value--inline">
                <div v-for="line in report.details" :key="line.label">
                  <dt>{{ line.label }}:</dt>
                  <dd>{{ line.text }}</dd>
                </div>
              </dl>
            </v-col>
          </v-row>
        </MpWidgetCard>
      </v-col>

      <v-col cols="12" md="4">
        <MpWidgetCard title="Email Delivery">
          <ReportDonut :figures="report.delivery" :center-value="report.deliveredRate" center-caption="Delivered" />
        </MpWidgetCard>
      </v-col>

      <v-col cols="12" md="8">
        <MpWidgetCard title="Clicks by Country">
          <div>
            <h3 class="mp-meta-label mb-3">Top Countries</h3>
            <dl v-if="report.countries.length" class="mp-label-value mp-label-value--inline">
              <div v-for="country in report.countries" :key="country.label">
                <dt>{{ country.label }}</dt>
                <dd>{{ country.text }}</dd>
              </div>
            </dl>
            <MpEmptyState v-else title="No clicks yet" :heading-level="4" />
          </div>
        </MpWidgetCard>
      </v-col>

      <v-col cols="12" md="4">
        <MpWidgetCard title="Opens by Device">
          <ReportDonut :figures="report.devices" :center-value="report.desktopRate" center-caption="Desktop" />
          <MpAlert tone="info" live="off">Unknown accounts for bot or data center opens, and unidentifiable opens.</MpAlert>
        </MpWidgetCard>
      </v-col>

      <v-col cols="12" md="4">
        <MpWidgetCard title="Web Funnel">
          <ReportDonut :figures="report.funnel" :center-value="report.completedRate" center-caption="Completed" />
        </MpWidgetCard>
      </v-col>

      <v-col cols="12" md="4">
        <MpWidgetCard title="Opens by Language" />
      </v-col>

      <v-col cols="12" md="4">
        <MpWidgetCard title="Coupon Bank Usage">
          <div>
            <!-- Live's Filter select: no label above it and no message line. Its choices failed to load live, so it has none. -->
            <v-select v-model="couponFilter" :items="NO_COUPON_FILTERS" placeholder="Filter" aria-label="Filter" hide-details class="cur-report__coupon-filter" />
          </div>
        </MpWidgetCard>
      </v-col>
    </v-row>
  </ReportHeader>
</template>

<style scoped>
.cur-report__tiles {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--mp-space-16);
}

.cur-report__coupon-filter {
  width: var(--mp-component-toolbar-titleMinWidth);
}

.cur-report__tile-lines {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-4);
  margin-top: var(--mp-space-8);
}
</style>
