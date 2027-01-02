<script setup lang="ts">
// Apps, tab Sales: what stores paid for each app in a month, and the share Maropost keeps of it. Every sum is cut out of the
// statements App billing adds up (src/partners/reports.ts), so the last row is App billing's for the same month.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { storesText, storesWith } from '@/partners/apps'
import { monthsAfter, monthsTo, shareLine, sumOf } from '@/partners/earnings'
import { APP_SHARE, percent } from '@/partners/rates'
import { besideLast, changeText, payText, salesByApp } from '@/partners/reports'
import { shownStatus } from '@/partners/suspension'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrencyCents } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'

/** yyyy-mm. */
const props = defineProps<{ month: string }>()

const router = useRouter()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()

const accounts = computed(() => admin.accounts.map((account) => ({ ...account, apps: network.recordOf(account.company.id).apps })))
/** The month before, while the page knows it. */
const last = computed(() => { const months = monthsTo(network.now); return months[months.findIndex((one) => one.key === props.month) - 1] })
const running = computed(() => monthsAfter(props.month, network.today()) === 0)
const rows = computed(() => besideLast(salesByApp(accounts.value, props.month), last.value ? salesByApp(accounts.value, last.value.key) : []).map(({ app, company, ...sums }) => {
  const own = network.ownIn(company.id, props.month)?.share !== undefined
  const rate = shareLine(network.recordOf(company.id), monthsAfter(props.month, network.today()), network.termsIn(company.id)(props.month))
  return {
    id: app.id, app, name: app.name, partner: company.name, tier: network.tierIn(company.id, props.month), rate, own, ...sums,
    change: last.value && (sums.sales || sums.before) ? changeText(sums.sales, sums.before, last.value.short) : '',
    /** Who has it again once it is back, while that is now. */
    stopped: running.value && app.held ? storesWith(app) : 0, status: running.value && app.held ? shownStatus(app.status, !!company.suspended) : '',
  }
}))
type Row = (typeof rows.value)[number]
/** The month of every partner. */
const statements = computed(() => admin.accounts.map((account) => account.statements.find((one) => one.month.key === props.month)!))

const HEADERS = [
  { title: 'App', key: 'name', minWidth: '220px' },
  { title: 'Stores', key: 'stores', value: (row: Row) => row.stopped || row.stores, align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Stores paid', key: 'sales', align: 'end' as const },
  { title: 'Our share', key: 'share', align: 'end' as const, hideBelow: 'sm' as const },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(HEADERS)
const search = ref('')
const shown = computed(() => matchingRows(rows.value, [{ key: 'name' }, { key: 'partner' }, { key: 'tier' }], search.value))
const appRoute = (id: string) => ({ name: 'PartnerAdminApp', params: { appId: id } })

function download() {
  downloadCsv(`maropost-app-sales-${props.month}`, shown.value, [
    { title: 'App', value: 'name' },
    { title: 'App ID', value: 'id' },
    { title: 'Partner', value: 'partner' },
    { title: 'Tier', value: 'tier' },
    { title: 'Stores', value: (row) => row.stopped || row.stores },
    { title: 'Stopped by', value: (row) => row.status },
    { title: 'Stores that pay', value: 'paying' },
    { title: 'Stores paid', value: (row) => row.sales.toFixed(2) },
    { title: 'Share rate', value: 'rate' },
    { title: 'Our share', value: (row) => row.share.toFixed(2) },
  ])
}
/** The button for it is in the page's header. */
defineExpose({ download, count: computed(() => shown.value.length) })
</script>

<template>
  <v-card flat border rounded="lg" class="overflow-hidden">
    <MpDataTableToolbar v-model:search="search" search-placeholder="Search apps" :total-count="shown.length" />
    <v-data-table
      :headers="visibleHeaders"
      :items="shown"
      item-value="id"
      no-filter
      hover
      density="comfortable"
      :items-per-page="25"
      :hide-default-footer="shown.length <= 25"
      @click:row="(_: Event, { item }: { item: Row }) => router.push(appRoute(item.id))"
    >
      <template #item.name="{ item }">
        <div class="d-flex align-center gap-3">
          <PartnerMark :look="item.app.look" size="sm" />
          <div class="min-width-0">
            <RouterLink :to="appRoute(item.id)" class="mp-link" @click.stop>{{ item.name }}</RouterLink>
            <div class="text-caption text-medium-emphasis">{{ isVisible('share') ? `${item.partner} · ${item.tier}` : `${storesText(item.stopped || item.stores)}${item.stopped ? ' stopped' : ''}` }}</div>
            <div v-if="!isVisible('share') && item.share" class="text-caption text-medium-emphasis text-no-wrap">Our share {{ formatCurrencyCents(item.share) }}</div>
            <MpStatusChip v-if="item.status" :status="item.status" type="partner" size="sm" />
          </div>
        </div>
      </template>
      <template #item.stores="{ item }">
        <span class="pp-number">{{ (item.stopped || item.stores).toLocaleString('en-US') }}</span>
        <div v-if="item.stopped" class="text-caption text-medium-emphasis">stopped</div>
        <div v-else-if="item.paying < item.stores" class="text-caption text-medium-emphasis">{{ payText(item.paying) }}</div>
      </template>
      <template #item.sales="{ item }"><span class="pp-number">{{ formatCurrencyCents(item.sales) }}</span><div v-if="item.change" class="text-caption text-medium-emphasis text-no-wrap">{{ item.change }}</div></template>
      <template #item.share="{ item }">
        <span class="pp-number">{{ item.share ? formatCurrencyCents(item.share) : '—' }}</span>
        <div v-if="item.sales" class="text-caption text-medium-emphasis">{{ item.rate }}{{ item.own && item.share ? ', own terms' : '' }}</div>
      </template>
      <template v-if="rows.length && !search" #body.append="{ columns }">
        <tr class="sales-total">
          <td v-for="column in columns" :key="String(column.key)" :class="{ 'text-end': column.align === 'end' }">
            <template v-if="column.key === 'name'">All apps<div v-if="!isVisible('share')" class="text-caption text-medium-emphasis text-no-wrap">Our share {{ formatCurrencyCents(sumOf(statements, 'maropostShare')) }}</div></template>
            <span v-else-if="column.key === 'sales'" class="pp-number">{{ formatCurrencyCents(sumOf(statements, 'sales')) }}</span>
            <span v-else-if="column.key === 'share'" class="pp-number">{{ formatCurrencyCents(sumOf(statements, 'maropostShare')) }}</span>
          </td>
        </tr>
      </template>
      <template #no-data>
        <MpEmptyState v-if="rows.length" icon="search" title="No apps here" description="Try another search." />
        <MpEmptyState v-else icon="receipt" title="No sales in this month" description="Choose another month." />
      </template>
    </v-data-table>
    <p class="mp-card-inset text-caption text-medium-emphasis mb-0">We keep nothing until all apps of a partner have sold for $1 million together, then {{ percent(APP_SHARE.rate) }}, unless it has its own terms.</p>
  </v-card>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

.sales-total td {
  border-top: 1px solid var(--border-default);
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
