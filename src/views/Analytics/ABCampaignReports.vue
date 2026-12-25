<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  isWithinRange,
  type AbCampaignReport,
  type AbReportVariant,
  type DateRangeValue,
  useAnalyticsStore,
} from '@/stores/useAnalytics'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDateRangeSelect from '@/components/MpDateRangeSelect.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { formatCurrency } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'

// UAT parity: /accounts/:id/ab_reports — every A/B test with roll-up metrics;
// rows expand into variant child rows (A, B, final) and the name opens the
// comparison dashboard at /campaigns/:id/ab_report.
// UAT's two bare Start/End date fields are consolidated into the app's shared
// date-range control (IMPROVEMENTS.md).

const route = useRoute()
const store = useAnalyticsStore()
const accountId = computed(() => route.params.accountId as string)
const { loading } = useInitialLoad()

const search = ref('')
const expanded = ref<string[]>([])
const dateRange = ref<DateRangeValue>({ preset: 'This year' })

const filtered = computed(() =>
  store.abReports.filter(r => isWithinRange(r.sentAt ?? r.updatedAt, dateRange.value)),
)

const empty = computed(() => !store.abReports.length)

// Name + revenue identify the row and always show; the funnel metrics and the
// two timestamps drop out progressively so the table never side-scrolls on a
// phone. The variant child rows render the same visible columns.
const headers = [
  { title: 'Details', key: 'data-table-expand', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 48 },
  { title: 'Name', key: 'name', sortable: true },
  { title: 'Contacts', key: 'contacts', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Sent', key: 'sent', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Delivered', key: 'delivered', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Opens', key: 'opens', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Clicks', key: 'clicks', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Bounces', key: 'bounces', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Total Revenue', key: 'revenue', align: 'end' as const },
  { title: 'Sent At', key: 'sentAt', hideBelow: 'lg' as const },
  { title: 'Updated At', key: 'updatedAt', hideBelow: 'lg' as const },
]

const { visibleHeaders } = useResponsiveTableHeaders(headers)
const shownCampaigns = computed(() => matchingRows(filtered.value, headers, search.value))

function variantCell(v: AbReportVariant, report: AbCampaignReport, key: string): string {
  switch (key) {
    case 'contacts': return v.overview.contactsCount.toLocaleString()
    case 'sent': return v.totalSent.toLocaleString()
    case 'delivered': return v.metrics.delivered.count.toLocaleString()
    case 'opens': return v.metrics.totalOpens.count.toLocaleString()
    case 'clicks': return v.metrics.totalClicks.count.toLocaleString()
    case 'bounces': return v.metrics.bounced.count.toLocaleString()
    case 'revenue': return formatCurrency(v.overview.totalRevenue)
    case 'sentAt': return dateTimeLabel(v.sentAt)
    case 'updatedAt': return dateTimeLabel(report.updatedAt)
    default: return ''
  }
}

// Variant child rows lazy-load in UAT (spinner in the expander cell).
const loadingIds = ref(new Set<number>())
const loadedIds = ref(new Set<number>())
watch(expanded, (ids) => {
  for (const id of ids.map(Number)) {
    if (loadedIds.value.has(id) || loadingIds.value.has(id)) continue
    loadingIds.value = new Set(loadingIds.value).add(id)
    setTimeout(() => {
      loadingIds.value = new Set([...loadingIds.value].filter(i => i !== id))
      loadedIds.value = new Set(loadedIds.value).add(id)
    }, 450)
  }
})

const DATE_FMT = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true,
})

function dateTimeLabel(iso: string | null): string {
  if (!iso) return ''
  const parts = DATE_FMT.formatToParts(new Date(iso))
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? ''
  return `${get('month')} ${get('day')}, ${get('year')} at ${get('hour')}:${get('minute')} ${get('dayPeriod')}`
}

function detailLink(campaignId: number) {
  return { name: 'ABCampaignReportDetail', params: { accountId: accountId.value, id: campaignId } }
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="A/B Campaign Reports"
      :subtitle="empty ? undefined : `${filtered.length} A/B tests`"
    >
      <template v-if="!empty" #actions>
        <MpDateRangeSelect v-model="dateRange" />
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="!empty"
        v-model:search="search"
        title="A/B tests"
        search-placeholder="Search A/B tests"
        :total-count="shownCampaigns.length"
      />
      <MpTableSkeleton v-if="loading" :rows="7" :columns="8" />
      <MpEmptyState
        v-else-if="empty"
        emphasis="prominent"
        illustration="empty-reports"
        title="No A/B test reports yet"
        description="The versions of a test are compared here by opens, clicks and revenue once it has results."
        action-label="New A/B test"
        action-icon="plus"
        @action="$router.push({ name: 'CreateAbCampaign', params: $route.params })"
      />

      <v-data-table
        v-else
        v-model:expanded="expanded"
        :headers="visibleHeaders"
        :items="shownCampaigns"
        :search="search"
        no-filter
        item-value="id"
        show-expand
        hover
        density="comfortable"
        :items-per-page="10"
        fixed-header
        class="flex-grow-1"
      >
        <template #item.data-table-expand="{ item, isExpanded, toggleExpand, internalItem }">
          <v-btn
            :icon="isExpanded(internalItem) ? 'chevron-down' : 'chevron-right'"
            variant="text"
            size="small"
            :aria-label="isExpanded(internalItem) ? `Collapse variants of ${item.name}` : `Expand variants of ${item.name}`"
            :aria-expanded="isExpanded(internalItem) ? 'true' : 'false'"
            @click="toggleExpand(internalItem)"
          />
        </template>

        <template #item.name="{ item }">
          <router-link :to="detailLink(item.campaignId)" class="report-link">{{ item.name }}</router-link>
        </template>
        <template #item.contacts="{ item }">{{ item.contacts.toLocaleString() }}</template>
        <template #item.sent="{ item }">{{ item.sent.toLocaleString() }}</template>
        <template #item.delivered="{ item }">{{ item.delivered.toLocaleString() }}</template>
        <template #item.opens="{ item }">{{ item.opens.toLocaleString() }}</template>
        <template #item.clicks="{ item }">{{ item.clicks.toLocaleString() }}</template>
        <template #item.bounces="{ item }">{{ item.bounces.toLocaleString() }}</template>
        <template #item.revenue="{ item }">{{ formatCurrency(item.revenue) }}</template>
        <template #item.sentAt="{ item }">{{ dateTimeLabel(item.sentAt) }}</template>
        <template #item.updatedAt="{ item }">{{ dateTimeLabel(item.updatedAt) }}</template>

        <template #expanded-row="{ columns, item }">
          <tr v-if="!loadedIds.has(item.id)">
            <td :colspan="columns.length" class="text-center py-3">
              <v-progress-circular indeterminate size="20" width="2" color="primary" aria-label="Loading variants" />
            </td>
          </tr>
          <tr v-for="v in loadedIds.has(item.id) ? item.variants : []" :key="v.id" class="variant-row">
            <td v-for="h in visibleHeaders" :key="h.key" :class="{ 'text-end': h.align === 'end' }">
              <template v-if="h.key === 'name'">
                <span class="variant-marker" aria-hidden="true">↳</span>
                <router-link :to="detailLink(item.campaignId)" class="report-link">{{ v.name }}</router-link>
              </template>
              <template v-else>{{ variantCell(v, item, h.key) }}</template>
            </td>
          </tr>
        </template>

        <template #no-data>
          <MpEmptyState
            icon="split"
            :title="search ? 'No A/B tests match your search' : 'No A/B tests in this range'"
            :description="search ? 'Try a different search.' : 'Try a wider date range, or run an A/B campaign to see it here.'"
          />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<style scoped>
.report-link {
  color: rgb(var(--v-theme-primary));
  text-decoration: none;
}

.report-link:hover,
.report-link:focus-visible {
  text-decoration: underline;
}

.variant-row td {
  background: rgb(var(--v-theme-surface));
}

.variant-marker {
  color: var(--on-surface-muted);
  margin-inline-end: var(--mp-space-6);
}
</style>
