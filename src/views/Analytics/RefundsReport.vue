<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { RefundReason } from '@/commerce/refunds'
import type { RefundRow } from '@/commerce/refundReport'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDateRangeSelect from '@/components/MpDateRangeSelect.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpExpandableList from '@/components/MpExpandableList.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import RefundReasonsDrawer from '@/components/refunds/RefundReasonsDrawer.vue'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { DEFAULT_DATE_RANGE, dateRangePresets, type DateRangeValue } from '@/stores/useAnalytics'
import { useRefundsStore } from '@/stores/useRefunds'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrency, formatCurrencyCents } from '@/utils/formatCurrency'
import { parseLocalDateKey } from '@/utils/localDate'

// Analytics › Refunds, in two views. Overview says how much went back, why, who gave it and which items
// came back; All refunds lists each one. Choosing a reason or a person on the first opens the second on
// their refunds. The rules are in src/commerce/refundReport.ts, the figures in src/stores/useRefunds.ts.
const store = useRefundsStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const { loading } = useInitialLoad()

const NO_REASON = 'No reason given'
const NOBODY = 'Not recorded'

// ── What is shown: kept in the address (the search aside), so Back from an order returns to it ───
type Query = Partial<Record<'tab' | 'place' | 'range' | 'from' | 'to' | 'reason' | 'by' | 'stock', string | string[] | undefined>>
const go = (change: Query) => { router.replace({ query: { ...route.query, ...change } }) }
const one = (key: keyof Query): string | null => (typeof route.query[key] === 'string' ? (route.query[key] as string) : null)
const some = (key: keyof Query): string[] => [route.query[key] ?? []].flat().filter((value): value is string => typeof value === 'string')

const TABS = [{ label: 'Overview', key: 'overview' }, { label: 'All refunds', key: 'all' }]
const tab = computed({ get: () => (one('tab') === 'all' ? 'all' : 'overview'), set: (to: string) => go({ tab: to === 'all' ? 'all' : undefined }) })

const dateRange = computed<DateRangeValue>({
  get: (): DateRangeValue => {
    if (one('range') === 'Custom') return { preset: 'Custom', from: one('from') ?? undefined, to: one('to') ?? undefined }
    return { preset: dateRangePresets.find((preset) => preset === one('range')) ?? DEFAULT_DATE_RANGE.preset }
  },
  set: ({ preset, from, to }) => go({ range: preset === DEFAULT_DATE_RANGE.preset ? undefined : preset, from, to }),
})
const place = computed({ get: () => one('place'), set: (to: string | null) => go({ place: to ?? undefined }) })
const placeOptions = computed(() => [
  { title: 'All stores and channels', value: null },
  ...[...store.places.stores, ...store.places.online].map((name) => ({ title: name, value: name })),
])

const report = computed(() => store.report(dateRange.value, place.value))
const totals = computed(() => report.value.totals)
const empty = computed(() => !store.refunds.length)

// ── Overview ─────────────────────────────────────────────────────────────────
const percent = (share: number | null): string => (share === null ? '—' : `${(share * 100).toFixed(1)}%`)
const count = (n: number, noun: string): string => `${n.toLocaleString('en-US')} ${noun}${n === 1 ? '' : 's'}`

/** "+4.6% on the period before". In words: a trend arrow would point up for bad news. */
const against = computed(() => {
  const was = report.value.prior?.amount
  if (!was) return ''
  const change = ((totals.value.amount - was) / was) * 100
  return `${change < 0 ? '−' : '+'}${Math.abs(change).toFixed(1)}% on the period before`
})
const shareBefore = computed(() => (report.value.prior?.share ? `${percent(report.value.prior.share)} in the period before` : 'Refunds against sales in the period'))

const maxReason = computed(() => Math.max(...report.value.reasons.map((row) => row.amount), 1))

const { visibleHeaders: reasonHeaders } = useResponsiveTableHeaders([
  { title: 'Reason', key: 'reason', sortable: false },
  { title: 'Refunds', key: 'count', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Refunded', key: 'amount', align: 'end' as const },
])
const { visibleHeaders: giverHeaders, isVisible: giverShows } = useResponsiveTableHeaders([
  { title: 'Given by', key: 'by', sortable: false },
  { title: 'Refunds', key: 'count', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'In cash', key: 'cash', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Of own sales', key: 'share', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Refunded', key: 'amount', align: 'end' as const },
])
const { visibleHeaders: itemHeaders, isVisible: itemShows } = useResponsiveTableHeaders([
  { title: 'Product', key: 'product', sortable: false },
  { title: 'Main reason', key: 'mainReason', hideBelow: 'md' as const },
  { title: 'Items', key: 'units', align: 'end' as const },
  { title: 'Not back in stock', key: 'notRestocked', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Refunded', key: 'amount', align: 'end' as const },
])

const itemsDescription = computed(() => (totals.value.withoutItem
  ? `${formatCurrency(totals.value.withoutItem)} more was given back without an item.`
  : 'What came back, and what it was refunded for.'))

/** Opens the list on one reason's, or one person's, refunds. */
function openList(filter: Pick<Query, 'reason' | 'by'>) {
  search.value = ''
  go({ tab: 'all', reason: undefined, by: undefined, stock: undefined, ...filter })
}

// ── All refunds ──────────────────────────────────────────────────────────────
const search = ref('')
const STOCK_OPTIONS = ['Back in stock', 'Not back in stock', NOBODY]
const stockOf = (row: RefundRow): string => (!row.items.length ? '—' : row.restocked === null ? NOBODY : row.restocked ? STOCK_OPTIONS[0]! : STOCK_OPTIONS[1]!)

const reasonFilter = computed({ get: () => some('reason'), set: (to: string[]) => go({ reason: to.length ? to : undefined }) })
const byFilter = computed({ get: () => some('by'), set: (to: string[]) => go({ by: to.length ? to : undefined }) })
const stockFilter = computed({ get: () => one('stock'), set: (to: string | null) => go({ stock: to ?? undefined }) })

// Every reason and person in the period, and any the address asks for.
const reasonFilterPill = computed(() => ({
  key: 'reason',
  label: 'Reason',
  options: [...new Set([...report.value.reasons.map((row) => row.reason ?? NO_REASON), ...reasonFilter.value])].map((label) => ({ label, value: label })),
}))
const byOptions = computed(() => [...new Set([...report.value.givers.map((row) => row.by ?? NOBODY), ...byFilter.value])].sort())

const activeFilters = computed(() => [
  ...(reasonFilter.value.length ? [{ key: 'reason', label: `Reason: ${reasonFilter.value.join(', ')}` }] : []),
  ...(byFilter.value.length ? [{ key: 'by', label: `Given by: ${byFilter.value.join(', ')}` }] : []),
  ...(stockFilter.value ? [{ key: 'stock', label: stockFilter.value === NOBODY ? 'Stock: Not recorded' : stockFilter.value }] : []),
])
const clearFilters = () => go({ reason: undefined, by: undefined, stock: undefined })

const listed = computed(() => {
  const words = search.value.trim().toLowerCase()
  return report.value.rows.filter((row) => (!reasonFilter.value.length || reasonFilter.value.includes(row.reason ?? NO_REASON))
    && (!byFilter.value.length || byFilter.value.includes(row.by ?? NOBODY))
    && (!stockFilter.value || stockOf(row) === stockFilter.value)
    && (!words || [row.orderNumber, row.customer, row.by ?? '', ...row.items.flatMap((item) => [item.product, item.sku])].some((text) => text.toLowerCase().includes(words))))
})

const { visibleHeaders: listHeaders, isVisible: listShows } = useResponsiveTableHeaders([
  { title: 'Order', key: 'orderNumber' },
  { title: 'Date', key: 'day', hideBelow: 'sm' as const },
  { title: 'Items', key: 'items', sortable: false, hideBelow: 'lg' as const },
  { title: 'Reason', key: 'reason', hideBelow: 'sm' as const },
  { title: 'Given by', key: 'by', hideBelow: 'md' as const },
  { title: 'Where', key: 'place', hideBelow: 'lg' as const },
  { title: 'Stock', key: 'restocked', sortable: false, hideBelow: 'lg' as const },
  { title: 'Refunded', key: 'amount', align: 'end' as const },
])

const dayFormat = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
const showDay = (day: string): string => dayFormat.format(parseLocalDateKey(day))
const itemNames = (row: RefundRow): string[] => row.items.map((item) => (item.units > 1 ? `${item.units} × ${item.product}` : item.product))
const orderLink = (row: RefundRow) => ({ name: 'OrderDetail', params: { accountId: route.params.accountId as string, orderId: String(row.orderId) } })

function exportCsv() {
  // The overview's export is every refund in the period; the list's is what the list shows.
  const rows = tab.value === 'all' ? listed.value : report.value.rows
  downloadCsv('refunds', rows, [
    { title: 'Date', value: 'day' },
    { title: 'Order', value: 'orderNumber' },
    { title: 'Customer', value: 'customer' },
    { title: 'Where', value: 'place' },
    { title: 'Items', value: (row) => itemNames(row).join('; ') },
    { title: 'Reason', value: (row) => row.reason ?? '' },
    { title: 'Given by', value: (row) => row.by ?? '' },
    { title: 'Stock', value: (row) => (row.items.length ? stockOf(row) : '') },
    { title: 'Refunded', value: (row) => row.amount.toFixed(2) },
    { title: 'In cash', value: (row) => row.cash.toFixed(2) },
  ])
  toast.success(`Exported ${count(rows.length, 'refund')}`)
}

// ── Reasons ──────────────────────────────────────────────────────────────────
const reasonsOpen = ref(false)
function saveReasons(reasons: RefundReason[]) {
  store.saveReasons(reasons)
  toast.success('Refund reasons saved.')
}
</script>

<template>
  <div class="refunds-report d-flex flex-column gap-5">
    <MpPageHeader title="Refunds" subtitle="Money given back to customers: how much, why and by whom. Counted on the day of the refund.">
      <template #actions>
        <v-select v-if="!empty" v-model="place" :items="placeOptions" aria-label="Store or channel" hide-details class="refunds-report__place" />
        <MpDateRangeSelect v-if="!empty" v-model="dateRange" />
        <v-btn variant="flat" prepend-icon="list" class="text-none" color="surface" @click="reasonsOpen = true">Edit reasons</v-btn>
        <v-btn v-if="!empty" variant="flat" prepend-icon="download" class="text-none" color="surface" @click="exportCsv">Export CSV</v-btn>
      </template>
      <template v-if="!empty" #tabs>
        <MpFilterTabs v-model="tab" :tabs="TABS" aria-label="Refunds views" />
      </template>
    </MpPageHeader>

    <v-card v-if="loading" flat border rounded="lg"><MpTableSkeleton :rows="7" :columns="5" /></v-card>

    <v-card v-else-if="empty" flat border rounded="lg">
      <MpEmptyState
        emphasis="prominent"
        illustration="empty-reports"
        title="No refunds yet"
        description="A refund given on an order shows here with its reason, who gave it and what came back."
        action-label="Go to Sales Orders"
        @action="router.push({ name: 'SalesOrders', params: { accountId: route.params.accountId as string } })"
      />
    </v-card>

    <template v-else-if="tab === 'overview'">
      <v-row dense>
        <v-col cols="12" sm="6" md="3">
          <MpKpiCard label="Refunded" :value="formatCurrency(totals.amount)" icon="undo-2" :sub-stat="against" />
        </v-col>
        <v-col cols="12" sm="6" md="3">
          <MpKpiCard label="Share of sales" :value="percent(totals.share)" icon="percent" :sub-stat="shareBefore" />
        </v-col>
        <v-col cols="12" sm="6" md="3">
          <MpKpiCard label="Refunds given" :value="totals.count.toLocaleString('en-US')" icon="receipt" :sub-stat="totals.count ? `${formatCurrency(totals.amount / totals.count)} on average` : ''" />
        </v-col>
        <v-col cols="12" sm="6" md="3">
          <MpKpiCard label="Not back in stock" :value="count(totals.notRestocked.units, 'item')" icon="package-x" :sub-stat="totals.stockUnknown ? `${totals.stockUnknown.toLocaleString('en-US')} more not recorded` : `${formatCurrency(totals.notRestocked.amount)} refunded for them`" />
        </v-col>
      </v-row>

      <template v-if="report.rows.length">
        <div class="refunds-report__split">
          <v-card flat border rounded="lg" class="refunds-card">
            <div class="refunds-card__head">
              <MpSectionHeader title="Why" description="Choose a reason to see its refunds." />
            </div>
            <v-data-table :headers="reasonHeaders" :items="report.reasons" item-value="reason" density="comfortable" :items-per-page="-1" hide-default-footer>
              <template #item.reason="{ item }">
                <button type="button" class="mp-link refunds-card__name" @click="openList({ reason: item.reason ?? NO_REASON })">{{ item.reason ?? NO_REASON }}</button>
              </template>
              <template #item.amount="{ item }">
                <div class="refunds-card__bar">
                  <span class="refunds-card__track" aria-hidden="true"><span class="refunds-card__fill" :style="{ width: `${(item.amount / maxReason) * 100}%` }" /></span>
                  <span class="refunds-card__amount num font-weight-medium">{{ formatCurrency(item.amount) }}</span>
                  <span class="refunds-card__share num">{{ percent(item.share) }}</span>
                </div>
              </template>
            </v-data-table>
          </v-card>
          <v-card flat border rounded="lg" class="refunds-card">
            <div class="refunds-card__head">
              <MpSectionHeader title="Who gave them" description="“Of own sales” compares a person’s refunds with what they sold. Choose a name to see each one." />
            </div>
            <v-data-table :headers="giverHeaders" :items="report.givers" item-value="by" density="comfortable" :items-per-page="-1" hide-default-footer>
              <template #item.by="{ item }">
                <button type="button" class="mp-link refunds-card__name" @click="openList({ by: item.by ?? NOBODY })">{{ item.by ?? NOBODY }}</button>
                <div v-if="item.places.join() !== item.by" class="refunds-card__under">{{ item.places.join(', ') }}</div>
                <div v-if="!giverShows('share') && item.share !== null" class="refunds-card__under">{{ percent(item.share) }} of own sales</div>
                <div v-if="!giverShows('cash') && item.cash" class="refunds-card__under num">{{ formatCurrency(item.cash) }} in cash</div>
              </template>
              <template #item.cash="{ item }"><span class="num">{{ item.cash ? formatCurrency(item.cash) : '—' }}</span></template>
              <template #item.share="{ item }"><span class="num">{{ percent(item.share) }}</span></template>
              <template #item.amount="{ item }"><span class="num font-weight-medium">{{ formatCurrency(item.amount) }}</span></template>
            </v-data-table>
          </v-card>
        </div>
          <v-card v-if="report.items.length" flat border rounded="lg" class="refunds-card">
            <div class="refunds-card__head"><MpSectionHeader title="Items refunded" :description="itemsDescription" /></div>
            <v-data-table :headers="itemHeaders" :items="report.items" item-value="sku" density="comfortable" :items-per-page="10">
              <template #item.product="{ item }">
                <div class="font-weight-medium">{{ item.product }}</div>
                <div class="refunds-card__under">{{ item.sku }}</div>
                <div v-if="!itemShows('mainReason')" class="refunds-card__under">{{ item.mainReason ?? NO_REASON }}</div>
                <div v-if="!itemShows('notRestocked') && item.notRestocked" class="refunds-card__under">{{ item.notRestocked }} not back in stock</div>
              </template>
              <template #item.mainReason="{ item }">{{ item.mainReason ?? NO_REASON }}</template>
              <template #item.notRestocked="{ item }">
                <span class="num">{{ item.notRestocked || (item.stockUnknown ? '' : '—') }}</span>
                <div v-if="item.stockUnknown" class="refunds-card__under num">{{ item.stockUnknown }} not recorded</div>
              </template>
              <template #item.amount="{ item }"><span class="num font-weight-medium">{{ formatCurrency(item.amount) }}</span></template>
            </v-data-table>
          </v-card>
      </template>

      <v-card v-else flat border rounded="lg">
        <MpEmptyState icon="undo-2" title="No refunds in this period" description="Try a wider date range, or another store or channel." />
      </v-card>
    </template>

    <v-card v-else flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar
        v-model:search="search"
        v-model:quick-filter-value="reasonFilter"
        :quick-filter="reasonFilterPill"
        search-placeholder="Search order, customer or item"
        title="All refunds"
        :total-count="listed.length"
        :active-filters="activeFilters"
        @remove-filter="(key: string) => go({ [key]: undefined })"
        @clear-filters="clearFilters"
      >
        <template #filter-content>
          <MpFormGrid>
            <v-select v-model="byFilter" :items="byOptions" label="Given by" multiple chips closable-chips clearable hide-details />
            <v-select v-model="stockFilter" :items="STOCK_OPTIONS" label="Stock" clearable hide-details />
          </MpFormGrid>
        </template>
      </MpDataTableToolbar>
      <v-data-table
        :headers="listHeaders"
        :items="listed"
        item-value="id"
        density="comfortable"
        hover
        :items-per-page="15"
        @click:row="(_e: unknown, { item }: { item: RefundRow }) => router.push(orderLink(item))"
      >
        <template #item.orderNumber="{ item }">
          <router-link :to="orderLink(item)" class="mp-link" @click.stop>{{ item.orderNumber }}</router-link>
          <div class="refunds-card__under">{{ item.customer }}</div>
          <!-- What a narrow table drops, in the order it drops it. -->
          <div v-if="!listShows('items')" class="refunds-card__under">{{ [itemNames(item).join(', ') || 'Money only', item.place, item.items.length ? stockOf(item) : ''].filter(Boolean).join(' · ') }}</div>
          <div v-if="!listShows('by')" class="refunds-card__under">Given by {{ item.by ?? NOBODY }}</div>
          <div v-if="!listShows('reason')" class="refunds-card__under">{{ item.reason ?? NO_REASON }} · {{ showDay(item.day) }}</div>
        </template>
        <template #item.day="{ item }"><span class="num">{{ showDay(item.day) }}</span></template>
        <template #item.items="{ item }"><!-- Opening the rest of the items must not open the order. --><MpExpandableList :items="itemNames(item)" empty-text="Money only" @click.stop /></template>
        <template #item.reason="{ item }">{{ item.reason ?? NO_REASON }}</template>
        <template #item.by="{ item }">{{ item.by ?? NOBODY }}</template>
        <template #item.restocked="{ item }">{{ stockOf(item) }}</template>
        <template #item.amount="{ item }">
          <span class="num font-weight-medium">{{ formatCurrencyCents(item.amount) }}</span>
          <div v-if="item.cash" class="refunds-card__under num">{{ item.cash === item.amount ? 'In cash' : `${formatCurrencyCents(item.cash)} in cash` }}</div>
        </template>
        <template #no-data>
          <MpEmptyState
            icon="undo-2"
            :title="search || activeFilters.length ? 'No refunds match your filters' : 'No refunds in this period'"
            :description="search || activeFilters.length ? 'Try a different search or clear filters.' : 'Try a wider date range.'"
          />
        </template>
      </v-data-table>
    </v-card>

    <RefundReasonsDrawer v-model="reasonsOpen" :reasons="store.reasons" @save="saveReasons" />
  </div>
</template>

<style scoped>
.refunds-report__place {
  width: var(--mp-component-toolbar-searchMinWidth);
}

.refunds-report__split {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-8);
}

/* Side by side only where both tables fit: each has a least width, and wraps under the other below it. */
.refunds-report__split > .refunds-card {
  flex: 5 1 var(--mp-layout-tableColumnsSm);
  min-width: 0;
}

.refunds-report__split > .refunds-card:last-child {
  flex: 7 1 calc(var(--mp-layout-tableColumnsSm) * 1.25);
}

.refunds-card__head {
  padding: var(--mp-component-card-padding) var(--mp-component-card-padding) 0;
}

/* A link that is a button: it opens the other view, it does not go anywhere. */
.refunds-card__name {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-weight: var(--mp-fontWeight-medium);
  text-align: start;
  cursor: pointer;
}

.refunds-card__under {
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}

.refunds-card__bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--mp-space-12);
}

.refunds-card__track {
  flex: 0 0 var(--mp-space-64);
  height: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
  background: var(--surface-secondary);
  overflow: hidden;
}

.refunds-card__fill {
  display: block;
  height: 100%;
  border-radius: var(--mp-radius-full);
  background: var(--accent-default);
}

/* One width each in every row, so the bars and the amounts line up. */
.refunds-card__amount {
  min-width: var(--mp-space-64);
}

.refunds-card__share {
  min-width: var(--mp-space-48);
  color: var(--on-surface-muted);
}

.refunds-report .num {
  white-space: nowrap;
}
</style>
