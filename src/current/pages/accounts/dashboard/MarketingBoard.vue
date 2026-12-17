<script setup lang="ts">
// Dashboard › Marketing (docs/current-app/specs/dashboard-marketing.md), in the target look: the
// frame with the greeting under the title and Add Widget (disabled, as live), then live's sixteen
// widgets in live order on a three-column grid, each with "Remove Widget" in its kebab. A row never
// leaves a hole: a widget live draws at two thirds with nothing beside it takes the full row, and
// two such widgets in a row share it.
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import DashboardDonutWidget from '@/components/dashboards/widgets/DashboardDonutWidget.vue'
import DashboardGaugeWidget from '@/components/dashboards/widgets/DashboardGaugeWidget.vue'
import DashboardTableWidget from '@/components/dashboards/widgets/DashboardTableWidget.vue'
import { isoDate } from '../../../kit/seed'
import { cur } from '../../../paths'
import { listRows } from '../lists/data'
import ContactSearch from './ContactSearch.vue'
import DashCard from './DashCard.vue'
import DashboardFrame from './DashboardFrame.vue'
import DateRangeField from './DateRangeField.vue'
import MarketingCalendar from './MarketingCalendar.vue'
import RangeSelect from './RangeSelect.vue'
import RfmInsights from './RfmInsights.vue'
import {
  RANGES, TODAY, campaignRevenue, contactLifecycle, dateAgo, daysAgoOf, deliverability, domainDonut, domains, emailUsage,
  emailVolume, ispReport, lifecycleFacts, lifetimeTotals, monD, opensSource, performance, recentCampaigns, smsVolume,
  subscriberSummary, type Range,
} from './data'

defineProps<{ greeting: string; removed: readonly string[] }>()
defineEmits<{ remove: [key: string] }>()

/** Live's widgets, in live order. */
const WIDGETS = [
  'lists', 'deliverability', 'usage', 'subscribers', 'lifecycle', 'opens', 'search', 'revenue',
  'rfm', 'performance', 'isp', 'domains', 'campaigns', 'emailVolume', 'smsVolume', 'calendar',
] as const

const accountId = String(useRoute().params.accountId)
const listsFrom = ref(isoDate(dateAgo(30)))
const listsTo = ref(isoDate(TODAY))
/** The account's lists that changed between the two dates, newest first. */
const updatedLists = computed(() => {
  const newest = daysAgoOf(new Date(`${listsFrom.value}T00:00:00`))
  const oldest = daysAgoOf(new Date(`${listsTo.value}T00:00:00`))
  return listRows
    .filter((list) => list.updatedDaysAgo <= newest && list.updatedDaysAgo >= oldest)
    .sort((a, b) => a.updatedDaysAgo - b.updatedDaysAgo)
})
const usagePeriod = ref<string | null>('month')
const USAGE_PERIODS = [{ value: 'month', label: 'Month to date' }, { value: 'annual', label: 'Contract Annual Usage' }]
const opensKind = ref<string | null>('opens')
const OPENS_KINDS = [{ value: 'opens', label: 'Opens' }, { value: 'clicks', label: 'Clicks' }]
const rfmByRevenue = ref(false)
const range = reactive<Record<'subscribers' | 'opens' | 'revenue' | 'rfm' | 'performance' | 'isp' | 'emailVolume' | 'smsVolume', Range>>({
  subscribers: 'Last 7 Days',
  opens: 'Last 7 Days',
  revenue: 'Last 7 Days',
  rfm: 'Last 7 Days',
  performance: 'Last 7 Days',
  isp: 'Last 7 Days',
  emailVolume: 'Last 7 Days',
  smsVolume: 'Last 7 Days',
})
const DOMAINS = domains().filter((d) => d.label !== 'other').map((d) => d.label)
const ispDomain = ref(DOMAINS[0]!)
/** What live says when every widget is gone. */
const NO_WIDGETS = 'Use "Add Widget" option to select widgets for your dashboard.'
const CAMPAIGN_LIMITS = ['Last 5 Campaigns'] as const
const campaignLimit = ref<(typeof CAMPAIGN_LIMITS)[number]>('Last 5 Campaigns')

const subscribers = computed(() => subscriberSummary(range.subscribers))
const opens = computed(() => opensSource(range.opens, opensKind.value === 'clicks' ? 'clicks' : 'opens'))
const lifetime = lifetimeTotals()
const lifecycle = contactLifecycle()
const lifecycleFooter = lifecycleFacts()
const revenue = computed(() => campaignRevenue(range.revenue))
const perf = computed(() => performance(range.performance))
const sms = computed(() => smsVolume(range.smsVolume))
const campaignTable = computed(() => ({
  kind: 'table' as const,
  columns: [
    { key: 'name', label: 'Campaign Name' },
    { key: 'status', label: 'Status', cellType: 'status' as const, statusType: 'campaign' as const },
    { key: 'sentAt', label: 'Sent Date and Time' },
    { key: 'sent', label: 'Sent' },
    { key: 'delivered', label: 'Delivered' },
    { key: 'opened', label: 'Opened' },
    { key: 'clicked', label: 'Clicked' },
    { key: 'revenue', label: 'Revenue' },
    { key: 'actions', label: 'Actions' },
  ],
  rows: recentCampaigns().map((row) => ({ ...row, actions: '' })),
}))
</script>

<template>
  <DashboardFrame :subtitle="greeting">
    <template #actions>
      <v-btn variant="outlined" prepend-icon="plus" disabled>Add Widget</v-btn>
    </template>

    <MpEmptyState
      v-if="WIDGETS.every((key) => removed.includes(key))"
      title="Dashboard is a powerful tool to make data-driven decisions."
      :description="NO_WIDGETS"
    />

    <v-row v-else>
      <v-col v-if="!removed.includes('lists')" cols="12" md="4">
        <DashCard title="Recent Updated Lists" removable @remove="$emit('remove', 'lists')">
          <div>
            <DateRangeField v-model:from="listsFrom" v-model:to="listsTo" ariaLabel="Recent Updated Lists dates" />
          </div>
          <div v-if="updatedLists.length" role="list" aria-label="Recently updated lists">
            <MpListRow
              v-for="list in updatedLists"
              :key="list.id"
              role="listitem"
              variant="divided"
              :title="list.name"
              :subtitle="`Updated ${monD(dateAgo(list.updatedDaysAgo))}`"
              :to="cur(`/accounts/${accountId}/lists`)"
            >
              <template #trailing>
                <span class="d-inline-flex align-center ga-1 text-body-2"><v-icon icon="mail" size="14" aria-hidden="true" />{{ list.emailSubscribers.toLocaleString('en-US') }}</span>
              </template>
            </MpListRow>
          </div>
          <MpEmptyState v-else title="No data is available" :heading-level="3" />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('deliverability')" cols="12" md="4">
        <DashCard title="Deliverability Score" removable @remove="$emit('remove', 'deliverability')">
          <DashboardGaugeWidget :data="deliverability" />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('usage')" cols="12" md="4">
        <DashCard title="Email Usage" removable @remove="$emit('remove', 'usage')">
          <!-- Live's radios, one under the other, so "Contract Annual Usage" fits a narrow card. -->
          <v-radio-group v-model="usagePeriod" hide-details aria-label="Email usage period" class="dash-usage-period">
            <v-radio v-for="period in USAGE_PERIODS" :key="period.value" :label="period.label" :value="period.value" />
          </v-radio-group>
          <DashboardGaugeWidget :data="emailUsage(usagePeriod === 'annual' ? 'annual' : 'month')" />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('subscribers')" cols="12" md="8">
        <DashCard title="Subscriber Summary" removable @remove="$emit('remove', 'subscribers')">
          <template #controls>
            <RangeSelect v-model="range.subscribers" :items="RANGES" ariaLabel="Subscriber Summary date range" />
          </template>
          <v-row>
            <v-col cols="12" sm="7">
              <MpListRow variant="divided">
                <template #title>
                  <span class="d-flex align-center ga-2">Unique Subscribers <v-icon size="16" class="text-medium-emphasis" aria-hidden="true">info</v-icon></span>
                </template>
                <template #trailing><span class="mp-section-title">{{ subscribers.joined }}</span></template>
              </MpListRow>
              <MpListRow variant="divided" title="Unique Unsubscribers">
                <template #trailing><span class="mp-section-title">{{ subscribers.left }}</span></template>
              </MpListRow>
              <MpListRow variant="divided" title="Net Growth/Attrition">
                <template #trailing>
                  <v-chip
                    size="small"
                    variant="tonal"
                    :color="subscribers.net < 0 ? 'error' : 'success'"
                    :prepend-icon="subscribers.net < 0 ? 'arrow-down' : 'arrow-up'"
                  >
                    {{ Math.abs(subscribers.net).toLocaleString('en-US') }}
                  </v-chip>
                </template>
              </MpListRow>
            </v-col>
            <v-col cols="12" sm="5">
              <!-- Live's Lifetime Total panel, its three figures named and set as rows so the panel is
                   as tall as the list beside it. -->
              <div class="dash-lifetime">
                <div class="dash-lifetime__title">Lifetime Total</div>
                <dl class="dash-lifetime__list">
                  <div v-for="total in lifetime" :key="total.label">
                    <dt>{{ total.label }}</dt>
                    <dd>{{ total.value }}</dd>
                  </div>
                </dl>
              </div>
            </v-col>
          </v-row>
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('lifecycle')" cols="12" md="4">
        <DashCard title="Average Contact Lifecycle" :footer-stats="lifecycleFooter" removable @remove="$emit('remove', 'lifecycle')">
          <div class="d-flex flex-column align-center justify-center flex-grow-1">
            <span class="mp-kpi-value--hero">{{ lifecycle }}</span>
            <span class="mp-meta-label text-medium-emphasis">Days</span>
          </div>
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('opens')" cols="12" md="8">
        <DashCard title="Opens and Clicks Source" :footer-stats="opens.footer" removable @remove="$emit('remove', 'opens')">
          <template #controls>
            <RangeSelect v-model="range.opens" :items="RANGES" ariaLabel="Opens and Clicks Source date range" />
          </template>
          <MpSegmentedControl v-model="opensKind" :items="OPENS_KINDS" size="sm" ariaLabel="Opens or clicks" />
          <DashboardDonutWidget :data="opens" />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('search')" cols="12" md="4">
        <DashCard title="Contact Search" removable @remove="$emit('remove', 'search')">
          <ContactSearch />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('revenue')" cols="12">
        <DashCard title="Total Campaign Revenue" :footer-stats="revenue.footer" removable @remove="$emit('remove', 'revenue')">
          <template #controls>
            <RangeSelect v-model="range.revenue" :items="RANGES" ariaLabel="Total Campaign Revenue date range" />
          </template>
          <template #headline>
            <div>
              <div class="text-body-2 text-medium-emphasis">Total Revenue</div>
              <div class="d-flex align-center ga-2">
                <span class="mp-kpi-value">{{ revenue.total }}</span>
                <v-chip size="small" variant="tonal" :color="revenue.change.startsWith('-') ? 'error' : 'success'">{{ revenue.change }}</v-chip>
                <span class="text-body-2 text-medium-emphasis">{{ revenue.against }}</span>
              </div>
            </div>
          </template>
          <DashboardChartWidget :data="revenue.chart" widget-type="timeseries" chart-variant="line" />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('rfm')" cols="12">
        <DashCard title="RFM & Engagement Insights" info removable @remove="$emit('remove', 'rfm')">
          <template #controls>
            <RangeSelect v-model="range.rfm" :items="RANGES" ariaLabel="RFM & Engagement Insights date range" />
            <!-- A widget control: the switch's own label, no message line. -->
            <v-switch v-model="rfmByRevenue" label="Revenue" hide-details />
          </template>
          <RfmInsights :range="range.rfm" :by-revenue="rfmByRevenue" />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('performance')" cols="12">
        <DashCard title="Performance Summary" removable @remove="$emit('remove', 'performance')">
          <template #controls>
            <RangeSelect v-model="range.performance" :items="RANGES" ariaLabel="Performance Summary date range" />
          </template>
          <dl class="mp-label-value dash-totals">
            <div v-for="total in perf.totals" :key="total.label">
              <dt>{{ total.label }}</dt>
              <dd>{{ total.value }} <span class="text-caption text-medium-emphasis">{{ total.share }}</span></dd>
            </div>
          </dl>
          <DashboardChartWidget :data="perf.chart" widget-type="bar" />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('isp')" cols="12" md="6">
        <DashCard title="ISP Report" removable @remove="$emit('remove', 'isp')">
          <template #controls>
            <RangeSelect v-model="range.isp" :items="RANGES" ariaLabel="ISP Report date range" />
            <RangeSelect v-model="ispDomain" :items="DOMAINS" icon="at-sign" ariaLabel="ISP Report domain" />
          </template>
          <DashboardChartWidget :data="ispReport(range.isp, ispDomain)" widget-type="timeseries" chart-variant="line" />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('domains')" cols="12" md="6">
        <DashCard title="Email Address by Domain" removable @remove="$emit('remove', 'domains')">
          <DashboardDonutWidget :data="domainDonut()" />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('campaigns')" cols="12">
        <DashCard title="Recent Sent Campaigns" removable @remove="$emit('remove', 'campaigns')">
          <template #controls>
            <RangeSelect v-model="campaignLimit" :items="CAMPAIGN_LIMITS" icon="list" ariaLabel="Recent Sent Campaigns count" />
          </template>
          <DashboardTableWidget :data="campaignTable" />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('emailVolume')" cols="12" md="6">
        <DashCard title="Email Volume" removable @remove="$emit('remove', 'emailVolume')">
          <template #controls>
            <RangeSelect v-model="range.emailVolume" :items="RANGES" ariaLabel="Email Volume date range" />
          </template>
          <DashboardChartWidget :data="emailVolume(range.emailVolume)" widget-type="timeseries" chart-variant="line" />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('smsVolume')" cols="12" md="6">
        <DashCard title="SMS Volume" removable @remove="$emit('remove', 'smsVolume')">
          <template #controls>
            <RangeSelect v-model="range.smsVolume" :items="RANGES" ariaLabel="SMS Volume date range" />
          </template>
          <dl class="mp-label-value dash-sms-totals">
            <div><dt>Outbound</dt><dd>{{ sms.totals.outbound }}</dd></div>
            <div><dt>Inbound</dt><dd>{{ sms.totals.inbound }}</dd></div>
          </dl>
          <DashboardChartWidget :data="sms.chart" widget-type="timeseries" chart-variant="line" />
        </DashCard>
      </v-col>

      <v-col v-if="!removed.includes('calendar')" cols="12">
        <DashCard title="Calendar" removable @remove="$emit('remove', 'calendar')">
          <MarketingCalendar />
        </DashCard>
      </v-col>
    </v-row>
  </DashboardFrame>
</template>

<style scoped>
.dash-lifetime {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  padding: var(--mp-component-card-paddingCompact) var(--mp-space-16);
  border-radius: var(--mp-radius-12);
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.dash-lifetime__title {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
}

.dash-lifetime__list {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-6);
  margin: 0;
}

.dash-lifetime__list > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--mp-space-12);
}

.dash-lifetime__list dt {
  font-size: var(--mp-fontSize-13);
}

.dash-lifetime__list dd {
  margin: 0;
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
}

.dash-usage-period {
  flex: none;
}

.dash-totals {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

.dash-sms-totals {
  grid-template-columns: repeat(2, max-content);
}
</style>
