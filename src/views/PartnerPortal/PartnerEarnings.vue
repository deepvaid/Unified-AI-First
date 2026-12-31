<script setup lang="ts">
// Earnings: what the partner's apps and referrals brought in, month by month, and when each month is
// paid out. An app partner sees app revenue, an agency or Trusted Advisor its commission, and a company
// that is both sees both (MEI-581). Every figure comes from src/partners/earnings.ts.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerFigures from '@/components/partners/PartnerFigures.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import type { Statement } from '@/partners/earnings'
import { RATES_NOTE } from '@/partners/earnings'
import { refersCustomers, sellsApps } from '@/partners/model'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrency, formatCurrencyCents } from '@/utils/formatCurrency'

const route = useRoute()
const router = useRouter()
const portal = usePartnerPortal()

const hasApps = computed(() => sellsApps(portal.company))
const refers = computed(() => refersCustomers(portal.company))
const now = computed(() => portal.statements[portal.statements.length - 1]!)
/** Newest first, from the first month with earnings. */
const months = computed(() => portal.statements.filter((one) => one.total > 0).reverse())
const chart = computed(() => portal.statements.map((one) => ({ label: one.month.label, axis: one.month.short, value: one.total })))

const HEADERS = computed(() => [
  { title: 'Month', key: 'month.label', value: 'month.label', sortable: false },
  ...(hasApps.value ? [
    { title: 'Stores paid', key: 'sales', align: 'end' as const, sortable: false, hideBelow: 'lg' as const },
    { title: 'Maropost’s share', key: 'maropostShare', align: 'end' as const, sortable: false, hideBelow: 'lg' as const },
    { title: 'App revenue', key: 'apps', align: 'end' as const, sortable: false, hideBelow: 'md' as const },
  ] : []),
  ...(refers.value ? [{ title: 'Commission', key: 'commission', align: 'end' as const, sortable: false, hideBelow: 'md' as const }] : []),
  { title: 'You earned', key: 'total', align: 'end' as const, sortable: false },
  { title: 'Payout', key: 'status', sortable: false },
])
const { visibleHeaders } = useResponsiveTableHeaders(HEADERS)

/* ── One month: `?month=2026-12` ── */
const opened = computed(() => months.value.find((one) => one.month.key === route.query.month))
const shown = ref<Statement | undefined>(opened.value)
watch(opened, (statement) => { if (statement) shown.value = statement })
const drawer = computed({
  get: () => !!opened.value,
  set: (open) => { if (!open) void router.replace({ query: {} }) },
})
const open = (statement: Statement) => void router.replace({ query: { month: statement.month.key } })
const parts = computed(() => [
  { title: 'Apps', kind: 'app' as const },
  { title: 'Referred customers', kind: 'referral' as const },
].map((part) => ({ ...part, lines: shown.value?.lines.filter((line) => line.kind === part.kind) ?? [] })).filter((part) => part.lines.length))

const payoutLine = (one: Statement) => ({ Upcoming: `To be paid out on ${calendarDay(one.paidOn)}`, 'In transit': `On its way since ${calendarDay(one.paidOn)}`, 'Sent to bank': `Sent to your bank on ${calendarDay(one.paidOn)}` })[one.status]

function download(statement: Statement) {
  downloadCsv(`maropost-partner-statement-${statement.month.key}`, statement.lines, [
    { title: 'Type', value: (line) => (line.kind === 'app' ? 'App' : 'Referred customer') },
    { title: 'Name', value: 'name' },
    { title: 'Detail', value: 'detail' },
    { title: 'Stores paid', value: (line) => line.sales?.toFixed(2) },
    { title: 'You earned', value: (line) => line.earned.toFixed(2) },
  ])
}
const exportAll = () => downloadCsv('maropost-partner-earnings', months.value, [
  { title: 'Month', value: (one) => one.month.label },
  ...(hasApps.value ? [{ title: 'Stores paid', value: (one: Statement) => one.sales.toFixed(2) }, { title: 'Maropost share', value: (one: Statement) => one.maropostShare.toFixed(2) }, { title: 'App revenue', value: (one: Statement) => one.apps.toFixed(2) }] : []),
  ...(refers.value ? [{ title: 'Commission', value: (one: Statement) => one.commission.toFixed(2) }] : []),
  { title: 'You earned', value: (one) => one.total.toFixed(2) },
  { title: 'Paid out', value: 'paidOn' },
])
/** This month's part from each side, and what comes next. */
const figures = computed(() => [
  ...(hasApps.value ? [{ label: 'App revenue', icon: 'blocks', period: now.value.month.label, value: formatCurrency(now.value.apps), subStat: `Stores paid ${formatCurrency(now.value.sales)}` }] : []),
  ...(refers.value ? [{ label: 'Commission', icon: 'handshake', period: now.value.month.label, value: formatCurrency(now.value.commission), subStat: `From ${now.value.lines.filter((line) => line.kind === 'referral').length} customers` }] : []),
  { label: 'Next payout', icon: 'landmark', period: portal.payout ? calendarDay(portal.payout.paidOn) : undefined, value: formatCurrency(portal.payout?.total ?? 0), subStat: portal.payout ? `For ${portal.payout.month.label}` : 'Nothing to pay out yet' },
  { label: 'Earned this year', icon: 'wallet', period: now.value.month.key.slice(0, 4), value: formatCurrency(portal.thisYear) },
])
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Earnings" :subtitle="hasApps && refers ? 'What your apps and referrals bring in, and when it is paid out' : hasApps ? 'What your apps bring in, and when it is paid out' : 'What your referrals bring in, and when it is paid out'">
      <template v-if="months.length" #actions><v-btn variant="outlined" prepend-icon="download" class="text-none" @click="exportAll">Export</v-btn></template>
    </MpPageHeader>

    <v-card v-if="!months.length" flat border rounded="lg">
      <MpEmptyState icon="wallet" title="Nothing earned yet" :description="hasApps ? 'Your first live app with a paid plan starts your earnings.' : 'Your first referral that becomes a customer starts your earnings.'" />
    </v-card>

    <template v-else>
      <MpAlert live="off">{{ RATES_NOTE }}</MpAlert>

      <PartnerFigures :figures="figures" />

      <MpWidgetCard title="Earned each month" subtitle="Last 12 months">
        <MpColumnChart :columns="chart" :format="formatCurrency" series-label="Earned" ariaLabel="Earned each month, last 12 months" />
      </MpWidgetCard>

      <v-card flat border rounded="lg" class="overflow-hidden">
        <div class="mp-card-inset"><h2 class="mp-section-title">Statements</h2></div>
        <v-data-table
          :headers="visibleHeaders"
          :items="months"
          item-value="month.key"
          hover
          density="comfortable"
          :items-per-page="-1"
          hide-default-footer
          @click:row="(_: Event, { item }: { item: Statement }) => open(item)"
        >
          <template #[`item.month.label`]="{ item }"><button type="button" class="mp-link pp-open" @click.stop="open(item)">{{ item.month.label }}</button></template>
          <template #item.sales="{ item }"><span class="pp-number text-medium-emphasis">{{ formatCurrencyCents(item.sales) }}</span></template>
          <template #item.maropostShare="{ item }"><span class="pp-number text-medium-emphasis">−{{ formatCurrencyCents(item.maropostShare) }}</span></template>
          <template #item.apps="{ item }"><span class="pp-number">{{ formatCurrencyCents(item.apps) }}</span></template>
          <template #item.commission="{ item }"><span class="pp-number">{{ formatCurrencyCents(item.commission) }}</span></template>
          <template #item.total="{ item }"><span class="pp-number font-weight-medium">{{ formatCurrencyCents(item.total) }}</span></template>
          <template #item.status="{ item }">
            <div class="d-flex flex-wrap align-center gap-2 py-1">
              <MpStatusChip :status="item.status" type="payout" size="sm" />
              <span class="text-caption text-medium-emphasis text-no-wrap">{{ calendarDay(item.paidOn) }}</span>
            </div>
          </template>
        </v-data-table>
      </v-card>
    </template>

    <MpDrawerWrapper v-model="drawer" :title="shown?.month.label ?? ''" :subtitle="shown ? payoutLine(shown) : ''">
      <template v-if="shown">
        <section v-for="part in parts" :key="part.kind">
          <h3 class="mp-section-title">{{ part.title }}</h3>
          <ul class="pp-history">
            <li v-for="line in part.lines" :key="line.id">
              <span>{{ line.name }}<span class="text-caption text-medium-emphasis d-block">{{ line.detail }}<template v-if="line.sales !== null">, paid {{ formatCurrencyCents(line.sales) }}</template></span></span>
              <span class="pp-number">{{ formatCurrencyCents(line.earned) }}</span>
            </li>
          </ul>
        </section>
        <div class="pp-total">
          <span>You earned</span>
          <span class="pp-number">{{ formatCurrencyCents(shown.total) }}</span>
        </div>
        <p class="text-caption text-medium-emphasis mb-0">{{ RATES_NOTE }}</p>
      </template>
      <template #footer>
        <v-btn variant="outlined" prepend-icon="download" class="text-none" @click="shown && download(shown)">Download CSV</v-btn>
      </template>
    </MpDrawerWrapper>
  </div>
</template>

<style scoped lang="scss">
@use './portal';

.pp-total {
  display: flex;
  justify-content: space-between;
  padding-top: var(--mp-space-12);
  border-top: 1px solid var(--border-default);
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
