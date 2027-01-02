<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { clickRate, delivered, deliveryRate, formatRate, openRate } from '@/marketing/campaignRates'
import { useCampaignsStore, type Campaign } from '@/stores/useCampaigns'
import { isWithinRange, type DateRangeValue } from '@/stores/useAnalytics'
import MpDateRangeSelect from '@/components/MpDateRangeSelect.vue'
import { datesFromQuery } from '@/utils/reportDates'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { downloadCsv } from '@/utils/exportCsv'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import { useToast } from '@/composables/useToast'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { formatCurrency } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'

const route = useRoute()
const router = useRouter()
const store = useCampaignsStore()
const toast = useToast()
const search = ref('')
const filterStatus = ref<string[]>([])

// The one filter this report has, so it lives in the toolbar as a pill rather
// than behind a drawer.
const filterStatusQuickFilter = {
  key: 'status',
  label: 'Status',
  options: (['Sent', 'Draft', 'Scheduled']).map((v) => ({ label: v, value: v })),
}
const dateRange = ref<DateRangeValue>(datesFromQuery(useRoute().query, { preset: 'This year' }))

// The live report's columns: what was sent, what arrived, what it did and what it brought.
const headers = [
  { title: 'Campaign Name', key: 'name', sortable: true },
  { title: 'Status', key: 'status', hideBelow: 'md' as const },
  { title: 'Sent Date', key: 'sentDate', hideBelow: 'lg' as const },
  { title: 'Sent', key: 'metrics.sent', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Delivered', key: 'delivered', value: (c: Campaign) => delivered(c.metrics.sent), align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Opens', key: 'metrics.opens', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Clicks', key: 'metrics.clicks', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Bounces', key: 'bounces', value: (c: Campaign) => c.metrics.sent - delivered(c.metrics.sent), align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Total Revenue', key: 'metrics.revenue', align: 'end' as const },
]

// Name + revenue always show; supporting columns drop out
// progressively so the table never side-scrolls on a phone.
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
const { loading } = useInitialLoad()

const activeFilterEntries = computed(() => {
  const filters: Array<{ key: string; label: string }> = []
  if (filterStatus.value.length > 0) filters.push({ key: 'status', label: `Status: ${filterStatus.value.join(', ')}` })
  return filters
})

function removeFilter(_key: string) {
  filterStatus.value = []
}

function clearAllFilters() {
  filterStatus.value = []
}

// A draft has no send date, so it is in no report.
const empty = computed(() => !store.campaigns.some((c) => c.sentDate))
const filteredCampaigns = computed(() =>
  store.campaigns.filter(
    (c) =>
      isWithinRange(c.sentDate, dateRange.value) &&
      (filterStatus.value.length === 0 || filterStatus.value.includes(c.status)),
  ),
)

/** A row opens the campaign's own report. */
function reportLink(campaign: Campaign) {
  return { name: 'CampaignReport', params: { accountId: route.params.accountId as string, id: campaign.id } }
}

/** The rows the search leaves: what is counted and exported. */
const shownRows = computed(() => matchingRows(filteredCampaigns.value, headers, search.value))

/** A campaign that has sent nothing yet has no figures: a dash, not a zero. */
const figure = (c: Campaign, value: string | number, none = '--') => (c.metrics.sent > 0 ? value : none)

// Each rate stands under the count it is worked out from, by the one definition the campaign's own report
// and the Email Campaigns list use (src/marketing/campaignRates.ts). Columns sort by the count.
const rates = {
  delivered: (c: Campaign) => formatRate(deliveryRate(c.metrics.sent)),
  opens: (c: Campaign) => formatRate(openRate(c.metrics)),
  clicks: (c: Campaign) => formatRate(clickRate(c.metrics)),
}
/** On a phone, where the Opens and Clicks columns are gone, both rates stand under the name. */
const foldedRates = (c: Campaign) => (c.metrics.sent > 0 && !isVisible('metrics.opens') ? `${rates.opens(c)}\u00a0opened · ${rates.clicks(c)}\u00a0clicked` : '')

function exportCsv() {
  downloadCsv('campaign-reports', shownRows.value, [
    { title: 'Campaign Name', value: 'name' },
    { title: 'Status', value: 'status' },
    { title: 'Sent Date', value: (c) => c.sentDate ?? '' },
    { title: 'Sent', value: (c) => figure(c, c.metrics.sent, '') },
    { title: 'Delivered', value: (c) => figure(c, delivered(c.metrics.sent), '') },
    { title: 'Opens', value: (c) => figure(c, c.metrics.opens, '') },
    { title: 'Clicks', value: (c) => figure(c, c.metrics.clicks, '') },
    { title: 'Bounces', value: (c) => figure(c, c.metrics.sent - delivered(c.metrics.sent), '') },
    { title: 'Total Revenue', value: (c) => figure(c, c.metrics.revenue, '') },
    { title: 'Delivery Rate', value: (c) => figure(c, rates.delivered(c), '') },
    { title: 'Open Rate', value: (c) => figure(c, rates.opens(c), '') },
    { title: 'Click Rate', value: (c) => figure(c, rates.clicks(c), '') },
  ])
  toast.success(`Exported ${shownRows.value.length} row${shownRows.value.length === 1 ? '' : 's'}`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Campaign Reports"
      :subtitle="empty ? undefined : `${store.campaigns.length} ${store.campaigns.length === 1 ? 'campaign' : 'campaigns'}. Open and click rates are out of the emails delivered.`"
    >
      <template v-if="!empty" #actions>
        <MpDateRangeSelect v-model="dateRange" />
        <v-btn variant="flat" prepend-icon="download" class="text-none" color="surface" @click="exportCsv">Export CSV</v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="!empty"
        v-model:quick-filter-value="filterStatus"
        :quick-filter="filterStatusQuickFilter"
        v-model:search="search"
        title="All Campaigns"
        :active-filters="activeFilterEntries"
        :total-count="shownRows.length"
        @remove-filter="removeFilter"
        @clear-filters="clearAllFilters"
      />
      <MpTableSkeleton v-if="loading" :rows="7" :columns="6" />
      <MpEmptyState
        v-else-if="empty"
        emphasis="prominent"
        illustration="empty-campaigns"
        title="No campaign reports yet"
        description="Opens, clicks and revenue for each email campaign show here once it is sent."
        action-label="New campaign"
        action-icon="plus"
        @action="$router.push({ name: 'CreateCampaign', params: $route.params })"
      />

      <v-data-table
        v-else
        :headers="visibleHeaders"
        :items="shownRows"
        :search="search"
        no-filter
        hover
        density="comfortable"
        :items-per-page="15"
        fixed-header
        class="flex-grow-1"
        @click:row="(_e: unknown, { item }: { item: Campaign }) => router.push(reportLink(item))"
      >
        <template v-slot:item.name="{ item }">
          <router-link :to="reportLink(item)" class="mp-link" :class="{ 'text-break': !isVisible('status') }" @click.stop>{{ item.name }}</router-link>
          <!-- What has no room for its own column is said here. -->
          <div v-if="foldedRates(item)" class="text-caption text-medium-emphasis">{{ foldedRates(item) }}</div>
          <div v-if="!isVisible('status')" class="mt-1"><MpStatusChip :status="item.status" type="campaign" size="sm" /></div>
        </template>
        <template v-slot:item.status="{ item }">
          <MpStatusChip :status="item.status" type="campaign" size="sm" />
        </template>
        <template v-slot:[`item.metrics.sent`]="{ item }">{{ figure(item, item.metrics.sent.toLocaleString('en-US')) }}</template>
        <template v-slot:item.delivered="{ item }">
          {{ figure(item, delivered(item.metrics.sent).toLocaleString('en-US')) }}
          <div v-if="item.metrics.sent > 0" class="text-caption text-medium-emphasis mp-money">{{ rates.delivered(item) }}</div>
        </template>
        <template v-slot:[`item.metrics.opens`]="{ item }">
          {{ figure(item, item.metrics.opens.toLocaleString('en-US')) }}
          <div v-if="item.metrics.sent > 0" class="text-caption text-medium-emphasis mp-money">{{ rates.opens(item) }}</div>
        </template>
        <template v-slot:[`item.metrics.clicks`]="{ item }">
          {{ figure(item, item.metrics.clicks.toLocaleString('en-US')) }}
          <div v-if="item.metrics.sent > 0" class="text-caption text-medium-emphasis mp-money">{{ rates.clicks(item) }}</div>
        </template>
        <template v-slot:item.bounces="{ item }">{{ figure(item, (item.metrics.sent - delivered(item.metrics.sent)).toLocaleString('en-US')) }}</template>
        <template v-slot:[`item.metrics.revenue`]="{ item }">{{ figure(item, formatCurrency(item.metrics.revenue)) }}</template>
        <template #no-data>
          <MpEmptyState
            icon="bar-chart-2"
            :title="search || filterStatus.length ? 'No campaigns match your filters' : 'No campaigns in this range'"
            :description="search || filterStatus.length ? 'Try a different search or clear filters.' : 'Try a wider date range.'"
          />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>
