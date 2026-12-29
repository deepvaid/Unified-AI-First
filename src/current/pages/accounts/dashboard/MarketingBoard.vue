<script setup lang="ts">
// Dashboard › Marketing (docs/current-app/specs/dashboard-marketing.md), in the target look: the
// frame with Add Widget, then live's sixteen widgets in live order
// on a three-column grid, each with "Remove Widget" in its kebab. Add Widget is live's: a menu of the
// widgets that are not on the dashboard, by name; choosing one puts it first on the dashboard. As
// live, a widget can be dragged to a new place, the others making room as it passes over them. In
// the starting order a row never leaves a hole: a widget live draws at two thirds with nothing
// beside it takes the full row, and two such widgets in a row share it.
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpSplitButton, { type SplitButtonItem } from '@/components/MpSplitButton.vue'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import DashboardDonutWidget from '@/components/dashboards/widgets/DashboardDonutWidget.vue'
import DashboardGaugeWidget from '@/components/dashboards/widgets/DashboardGaugeWidget.vue'
import DashboardTableWidget from '@/components/dashboards/widgets/DashboardTableWidget.vue'
import type { DashboardTableData } from '@/stores/dashboards/types'
import { isoDate } from '../../../kit/seed'
import { cur } from '../../../paths'
import { listRows } from '../lists/data'
import ContactSearch from './ContactSearch.vue'
import DashCard from './DashCard.vue'
import DashFill from './DashFill.vue'
import DashScroll from './DashScroll.vue'
import DashboardFrame from './DashboardFrame.vue'
import DateRangeField from './DateRangeField.vue'
import MarketingCalendar from './MarketingCalendar.vue'
import RangeSelect from './RangeSelect.vue'
import RfmInsights from './RfmInsights.vue'
import {
  MARKETING_WIDGETS as TITLES, MARKETING_WIDGET_KEYS, RANGES, TODAY, campaignRevenue, contactLifecycle, dateAgo, daysAgoOf, deliverability, domainDonut, domains, emailUsage,
  emailVolume, ispReport, lifetimeTotals, opensSource, performance, recentCampaigns, smsVolume,
  subscriberSummary, type MarketingWidget, type Range,
} from './data'

const accountId = String(useRoute().params.accountId)

/** The widgets on the dashboard, first to last. */
const widgets = defineModel<MarketingWidget[]>('widgets', { required: true })

/** Add Widget's list, as live: the widgets that are not on the dashboard, by name. With none left the button is off, and pointing at it says why. */
const addable = computed<SplitButtonItem[]>(() => MARKETING_WIDGET_KEYS
  .filter((key) => !widgets.value.includes(key))
  .map((key) => ({ key, title: TITLES[key], icon: 'plus' }))
  .sort((a, b) => a.title.localeCompare(b.title)))
/** As live, an added widget goes first. */
function add(key: string) {
  widgets.value = [key as MarketingWidget, ...widgets.value]
}
function remove(key: MarketingWidget) {
  widgets.value = widgets.value.filter((widget) => widget !== key)
}
/** Puts a widget at `index`, the others closing up behind it. */
function place(key: MarketingWidget, index: number) {
  const rest = widgets.value.filter((widget) => widget !== key)
  rest.splice(index, 0, key)
  widgets.value = rest
}
/** What every widget's card takes: its title, Remove Widget, and where it can still move. */
function card(key: MarketingWidget) {
  const index = widgets.value.indexOf(key)
  return {
    title: TITLES[key],
    removable: true,
    movable: { earlier: index > 0, later: index < widgets.value.length - 1 },
    onRemove: () => remove(key),
    onMove: (by: -1 | 1) => place(key, index + by),
  }
}

// Dragging a widget: the row hears its cards' drag events, and the widget takes the place of each
// one it passes over, so the layout shows where it will land.
const row = ref<{ $el: HTMLElement } | null>(null)
let dragged: MarketingWidget | undefined
let over: MarketingWidget | undefined
/** The widget whose column the event happened in. */
function widgetAt(event: DragEvent) {
  const grid = row.value?.$el
  let el = event.target as Node | null
  while (el && el.parentElement !== grid) el = el.parentElement
  return el && grid ? widgets.value[[...grid.children].indexOf(el as Element)] : undefined
}
function onDragStart(event: DragEvent) {
  dragged = over = event.defaultPrevented ? undefined : widgetAt(event)
}
function onDragOver(event: DragEvent) {
  if (!dragged) return
  event.preventDefault()
  const at = widgetAt(event)
  // Once per widget passed over: it moves aside, and stays under the pointer until the pointer leaves it.
  if (!at || at === over) return
  over = at
  if (at !== dragged) place(dragged, widgets.value.indexOf(at))
}
function onDrop(event: DragEvent) {
  if (dragged) event.preventDefault()
}

const listsFrom = ref(isoDate(dateAgo(30)))
const listsTo = ref(isoDate(TODAY))
/** The lists that changed between the two dates and the contacts each gained in them, most first, as production. */
const updatedLists = computed<DashboardTableData>(() => {
  const newest = daysAgoOf(new Date(`${listsFrom.value}T00:00:00`))
  const oldest = daysAgoOf(new Date(`${listsTo.value}T00:00:00`))
  const days = newest - oldest + 1
  return {
    kind: 'table',
    columns: [{ key: 'name', label: 'Name' }, { key: 'contacts', label: 'Contacts', align: 'end' }],
    rows: listRows
      .filter((list) => list.updatedDaysAgo <= newest && list.updatedDaysAgo >= oldest)
      // Sample figure: a list grows evenly over a year.
      .map((list) => ({ name: list.name, added: Math.max(1, Math.round(list.emailSubscribers * Math.min(1, days / 365))) }))
      .sort((a, b) => b.added - a.added)
      .map((list) => ({ name: list.name, contacts: `+${list.added.toLocaleString('en-US')}` })),
  }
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
const DOMAINS = domains().filter((d) => d.label !== 'Other').map((d) => d.label)
const ispDomain = ref(DOMAINS[0]!)
/** What live says when every widget is gone. */
const NO_WIDGETS = 'Use "Add Widget" option to select widgets for your dashboard.'
const CAMPAIGN_LIMITS = ['Last 5 Campaigns', 'Last 10 Campaigns', 'Last 15 Campaigns', 'Last 20 Campaigns'] as const
const campaignLimit = ref<(typeof CAMPAIGN_LIMITS)[number]>('Last 5 Campaigns')

const subscribers = computed(() => subscriberSummary(range.subscribers))
/** Subscriber Summary's rows, each with what live's ⓘ says. */
const SUBSCRIBER_ROWS = [
  { key: 'joined', title: 'Unique Subscribers', tip: 'New Subscribers for the selected period.' },
  { key: 'left', title: 'Unique Unsubscribers', tip: 'New Unsubscribers for the selected period.' },
  { key: 'net', title: 'Net Growth/Attrition', tip: 'Growth/Attrition for selected period.' },
] as const
const opens = computed(() => opensSource(range.opens, opensKind.value === 'clicks' ? 'clicks' : 'opens'))
const lifetime = lifetimeTotals()
const lifecycle = contactLifecycle()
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
    { key: 'actions', label: 'Actions', align: 'end' as const },
  ],
  rows: recentCampaigns(Number(campaignLimit.value.match(/\d+/))),
}))
</script>

<template>
  <DashboardFrame>
    <template #actions>
      <v-tooltip :disabled="addable.length > 0" location="bottom end">
        <template #activator="{ props: tip }">
          <!-- A disabled button swallows pointer events, so the tooltip hangs off a wrapper. -->
          <span v-bind="tip" class="d-inline-flex">
            <MpSplitButton label="Add Widget" icon="plus" :items="addable" @select="add" />
          </span>
        </template>
        <div class="text-high-emphasis">Every widget is on your dashboard</div>
        <div class="text-medium-emphasis">Remove one from its menu to add it here.</div>
      </v-tooltip>
    </template>

    <MpEmptyState
      v-if="!widgets.length"
      title="Dashboard is a powerful tool to make data-driven decisions."
      :description="NO_WIDGETS"
    />

    <v-row v-else ref="row" @dragstart="onDragStart" @dragover="onDragOver" @drop="onDrop" @dragend="dragged = undefined">
      <!-- One widget at a time, in the dashboard's order. -->
      <template v-for="key in widgets" :key="key">
        <v-col v-if="key === 'lists'" cols="12" md="4">
          <DashCard v-bind="card(key)">
            <div>
              <DateRangeField v-model:from="listsFrom" v-model:to="listsTo" ariaLabel="Recent Updated Lists dates" />
            </div>
            <DashScroll>
              <DashboardTableWidget v-if="updatedLists.rows.length" :data="updatedLists" class="dash-lists" />
              <MpEmptyState v-else title="No data is available" :heading-level="3" />
            </DashScroll>
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'deliverability'" cols="12" md="4">
          <DashCard v-bind="card(key)">
            <DashboardGaugeWidget :data="deliverability" />
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'usage'" cols="12" md="4">
          <DashCard v-bind="card(key)">
            <!-- Live's radios, one under the other, so "Contract Annual Usage" fits a narrow card. -->
            <v-radio-group v-model="usagePeriod" hide-details aria-label="Email usage period" class="dash-usage-period">
              <v-radio v-for="period in USAGE_PERIODS" :key="period.value" :label="period.label" :value="period.value" />
            </v-radio-group>
            <DashboardGaugeWidget :data="emailUsage(usagePeriod === 'annual' ? 'annual' : 'month')" />
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'subscribers'" cols="12" md="8">
          <DashCard v-bind="card(key)">
            <template #controls>
              <RangeSelect v-model="range.subscribers" :items="RANGES" ariaLabel="Subscriber Summary date range" />
            </template>
            <v-row>
              <v-col cols="12" sm="7">
                <MpListRow v-for="row in SUBSCRIBER_ROWS" :key="row.key" variant="divided">
                  <!-- The body slot, not #title: a one-line title clips the button's focus ring. -->
                  <span class="dash-figure-name">
                    {{ row.title }}
                    <v-tooltip location="top" max-width="360" :text="row.tip">
                      <template #activator="{ props: tip }">
                        <v-btn v-bind="tip" icon variant="text" size="small" density="comfortable" class="my-n1 text-medium-emphasis" :aria-label="`About ${row.title}`">
                          <v-icon size="16">info</v-icon>
                        </v-btn>
                      </template>
                    </v-tooltip>
                  </span>
                  <template #trailing>
                    <v-chip
                      v-if="row.key === 'net'"
                      size="small"
                      variant="tonal"
                      :color="subscribers.net < 0 ? 'error' : 'success'"
                      :prepend-icon="subscribers.net < 0 ? 'arrow-down' : 'arrow-up'"
                    >
                      {{ Math.abs(subscribers.net).toLocaleString('en-US') }}
                    </v-chip>
                    <span v-else class="mp-section-title">{{ subscribers[row.key] }}</span>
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

        <v-col v-else-if="key === 'lifecycle'" cols="12" md="4">
          <DashCard v-bind="card(key)">
            <div class="d-flex flex-column align-center justify-center flex-grow-1">
              <span class="mp-kpi-value--hero">{{ lifecycle }}</span>
              <span class="mp-meta-label text-medium-emphasis">Days</span>
            </div>
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'opens'" cols="12" md="8">
          <DashCard v-bind="card(key)" :footer-stats="opens.footer">
            <template #controls>
              <RangeSelect v-model="range.opens" :items="RANGES" ariaLabel="Opens and Clicks Source date range" />
            </template>
            <MpSegmentedControl v-model="opensKind" :items="OPENS_KINDS" size="sm" ariaLabel="Opens or clicks" />
            <DashboardDonutWidget :data="opens" />
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'search'" cols="12" md="4">
          <DashCard v-bind="card(key)">
            <ContactSearch />
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'revenue'" cols="12">
          <DashCard v-bind="card(key)">
            <template #controls>
              <RangeSelect v-model="range.revenue" :items="RANGES" ariaLabel="Total Campaign Revenue date range" />
            </template>
            <template #headline>
              <div>
                <div class="text-body-2 text-medium-emphasis">Total Revenue</div>
                <div class="d-flex align-center ga-2">
                  <span class="mp-kpi-value">{{ revenue.total }}</span>
                  <v-chip size="small" variant="tonal" :color="revenue.change.startsWith('-') ? 'error' : 'success'">{{ revenue.change }}</v-chip>
                </div>
              </div>
            </template>
            <DashFill v-slot="{ height }">
              <DashboardChartWidget :data="revenue.chart" widget-type="timeseries" chart-variant="line" :height="height" />
            </DashFill>
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'rfm'" cols="12">
          <DashCard v-bind="card(key)" info>
            <template #controls>
              <RangeSelect v-model="range.rfm" :items="RANGES" ariaLabel="RFM & Engagement Insights date range" />
              <!-- A widget control: the switch's own label, no message line. -->
              <v-switch v-model="rfmByRevenue" label="Revenue" hide-details />
            </template>
            <RfmInsights :range="range.rfm" :by-revenue="rfmByRevenue" />
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'performance'" cols="12">
          <DashCard v-bind="card(key)">
            <template #controls>
              <RangeSelect v-model="range.performance" :items="RANGES" ariaLabel="Performance Summary date range" />
            </template>
            <dl class="mp-label-value dash-totals">
              <div v-for="total in perf.totals" :key="total.label">
                <dt>{{ total.label }}</dt>
                <dd>{{ total.value }} <span class="text-caption text-medium-emphasis">{{ total.share }}</span></dd>
              </div>
            </dl>
            <DashFill v-slot="{ height }">
              <DashboardChartWidget :data="perf.chart" widget-type="bar" :height="height" />
            </DashFill>
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'isp'" cols="12" md="6">
          <DashCard v-bind="card(key)">
            <template #controls>
              <RangeSelect v-model="range.isp" :items="RANGES" ariaLabel="ISP Report date range" />
              <RangeSelect v-model="ispDomain" :items="DOMAINS" icon="at-sign" ariaLabel="ISP Report domain" />
            </template>
            <DashFill v-slot="{ height }">
              <DashboardChartWidget :data="ispReport(range.isp, ispDomain)" widget-type="timeseries" chart-variant="line" :height="height" />
            </DashFill>
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'domains'" cols="12" md="6">
          <DashCard v-bind="card(key)">
            <DashboardDonutWidget :data="domainDonut()" />
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'campaigns'" cols="12">
          <DashCard v-bind="card(key)">
            <template #controls>
              <RangeSelect v-model="campaignLimit" :items="CAMPAIGN_LIMITS" icon="list" ariaLabel="Recent Sent Campaigns count" />
            </template>
            <DashboardTableWidget :data="campaignTable" class="dash-campaigns">
              <template #cell-actions="{ row: campaign }">
                <div class="dash-row-menu">
                  <MpRowActionsMenu ariaLabel="Campaign actions" :itemLabel="String(campaign.name)">
                    <MpMenuItem title="Duplicate Campaign" icon="copy" :to="cur(`/accounts/${accountId}/campaigns/new`)" />
                    <MpMenuItem title="Campaign Report" icon="chart-column" :to="cur(`/accounts/${accountId}/campaigns/${campaign.reportId}`)" />
                  </MpRowActionsMenu>
                </div>
              </template>
            </DashboardTableWidget>
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'emailVolume'" cols="12" md="6">
          <DashCard v-bind="card(key)">
            <template #controls>
              <RangeSelect v-model="range.emailVolume" :items="RANGES" ariaLabel="Email Volume date range" />
            </template>
            <DashFill v-slot="{ height }">
              <DashboardChartWidget :data="emailVolume(range.emailVolume)" widget-type="timeseries" chart-variant="line" :height="height" />
            </DashFill>
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'smsVolume'" cols="12" md="6">
          <DashCard v-bind="card(key)">
            <template #controls>
              <RangeSelect v-model="range.smsVolume" :items="RANGES" ariaLabel="SMS Volume date range" />
            </template>
            <dl class="mp-label-value dash-sms-totals">
              <div><dt>Outbound</dt><dd>{{ sms.totals.outbound }}</dd></div>
              <div><dt>Inbound</dt><dd>{{ sms.totals.inbound }}</dd></div>
            </dl>
            <DashFill v-slot="{ height }">
              <DashboardChartWidget :data="sms.chart" widget-type="timeseries" chart-variant="line" :height="height" />
            </DashFill>
          </DashCard>
        </v-col>

        <v-col v-else-if="key === 'calendar'" cols="12">
          <DashCard v-bind="card(key)">
            <MarketingCalendar />
          </DashCard>
        </v-col>
      </template>
    </v-row>
  </DashboardFrame>
</template>

<style scoped>
.dash-figure-name {
  display: flex;
  align-items: center;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}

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

/* DashScroll does the scrolling: with no scroll box of the table's own in between, the headers stay
   pinned at its top, solid so the rows pass behind them. */
.dash-lists {
  flex: none;
  height: auto;
}

.dash-lists,
.dash-lists :deep(.v-table),
.dash-lists :deep(.v-table__wrapper) {
  overflow: visible;
}

.dash-lists :deep(th) {
  background: var(--surface-primary) !important;
}

/* Two columns never scroll sideways, and that shade's cover would show over DashScroll's. */
.dash-lists :deep(.v-table__wrapper) {
  background-image: none;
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

/* Nine columns do not fit a phone or a tablet: the table scrolls to the last one, each row's menu. */
.dash-campaigns.dashboard-table-widget :deep(.v-table__wrapper) {
  overflow-x: auto;
}

/* A campaign's menu does not make its row taller than its text does, and its focus ring is not cut. */
.dash-row-menu {
  display: flex;
  justify-content: flex-end;
  margin-block: calc(var(--mp-space-4) * -1);
  padding-inline-end: var(--mp-space-2);
}
</style>
