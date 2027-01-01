<script setup lang="ts">
// Earnings: what the partner's apps and referrals brought in, month by month, and when each month is
// paid out. An app partner sees app revenue, an agency or Trusted Advisor its commission, and a company
// that is both sees both (MEI-581). Every figure comes from src/partners/earnings.ts.
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerFigures from '@/components/partners/PartnerFigures.vue'
import { useOpenRecord } from '@/composables/useOpenRecord'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import type { Statement, StatementLine } from '@/partners/earnings'
import { EARLIER } from '@/partners/earnings'
import { ratesNote } from '@/partners/rates'
import { refersCustomers, sellsApps } from '@/partners/model'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { usePayoutFigure } from './usePayoutFigure'
import { calendarDay } from '@/utils/displayDate'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrency, formatCurrencyCents } from '@/utils/formatCurrency'

const portal = usePartnerPortal()
const network = usePartnerNetwork()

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

/* ── One month: `?open=2026-12` ── */
const { shown, drawer, open } = useOpenRecord((key) => months.value.find((one) => one.month.key === key))
const parts = computed(() => [
  { title: 'Apps', kind: 'app' as const },
  { title: 'Referred customers', kind: 'referral' as const },
].map((part) => ({ ...part, lines: shown.value?.lines.filter((line) => line.kind === part.kind) ?? [] })).filter((part) => part.lines.length))

/** The app or the customer behind an amount. Customers from before the portal have no page here. */
const whereFrom = (line: StatementLine): RouteLocationRaw | null =>
  line.kind === 'app' ? { name: 'PartnerApp', params: { appId: line.id } } : line.id === EARLIER ? null : { name: 'PartnerReferrals', query: { open: line.id } }

/** How a month was worked out: at the tier, or by the terms, the partner had then. */
const noteOf = (one: Statement) => ratesNote({ ...portal.company, tier: network.tierIn(portal.company.id, one.month.key) }, network.ownIn(portal.company.id, one.month.key))
const onHold = computed(() => (portal.suspended ? 'On hold until you are active again' : portal.payoutHeld ? `On hold. ${portal.payoutHeld.title} first` : 'On hold'))
const payoutLine = (one: Statement) => ({ Upcoming: `To be paid out on ${calendarDay(one.paidOn)}`, 'On hold': onHold.value, 'In transit': `On its way since ${calendarDay(one.paidOn)}`, 'Sent to bank': `Sent to your bank on ${calendarDay(one.paidOn)}` })[one.status]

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
  { title: 'Payout', value: 'status' },
  { title: 'Payout day', value: (one) => (one.status === 'On hold' ? '' : one.paidOn) },
])
const payout = usePayoutFigure()
/** What comes next, and this month's part from each side. */
const figures = computed(() => [
  payout.value,
  ...(hasApps.value ? [{ label: 'App revenue', icon: 'blocks', period: now.value.month.label, value: formatCurrency(now.value.apps), subStat: `Stores paid ${formatCurrency(now.value.sales)}` }] : []),
  ...(refers.value ? [{ label: 'Commission', icon: 'handshake', period: now.value.month.label, value: formatCurrency(now.value.commission), subStat: `${portal.customers} active ${portal.customers === 1 ? 'customer' : 'customers'}` }] : []),
  { label: 'Earned this year', icon: 'wallet', period: now.value.month.key.slice(0, 4), value: formatCurrency(portal.thisYear) },
])
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Earnings" :subtitle="hasApps && refers ? 'What your apps and referrals bring in, and when it is paid out' : hasApps ? 'What your apps bring in, and when it is paid out' : 'What your referrals bring in, and when it is paid out'">
      <template v-if="months.length" #actions><v-btn variant="outlined" prepend-icon="download" class="text-none" @click="exportAll">Export</v-btn></template>
    </MpPageHeader>

    <v-card v-if="!months.length" flat border rounded="lg">
      <MpEmptyState icon="wallet" title="Nothing earned yet" :description="hasApps ? 'Your earnings start with the first store that pays for an app.' : 'Your earnings start with the first referral that becomes a customer.'" />
    </v-card>

    <template v-else>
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
          @click:row="(_: Event, { item }: { item: Statement }) => open(item.month.key)"
        >
          <template #[`item.month.label`]="{ item }"><button type="button" class="mp-link pp-open" @click.stop="open(item.month.key)">{{ item.month.label }}</button></template>
          <template #item.sales="{ item }"><span class="pp-number text-medium-emphasis">{{ formatCurrencyCents(item.sales) }}</span></template>
          <template #item.maropostShare="{ item }"><span class="pp-number text-medium-emphasis">−{{ formatCurrencyCents(item.maropostShare) }}</span></template>
          <template #item.apps="{ item }"><span class="pp-number">{{ formatCurrencyCents(item.apps) }}</span></template>
          <template #item.commission="{ item }"><span class="pp-number">{{ formatCurrencyCents(item.commission) }}</span></template>
          <template #item.total="{ item }"><span class="pp-number font-weight-medium">{{ formatCurrencyCents(item.total) }}</span></template>
          <template #item.status="{ item }">
            <div class="d-flex flex-wrap align-center gap-2 py-1">
              <MpStatusChip :status="item.status" type="payout" size="sm" />
              <span v-if="item.status !== 'On hold'" class="text-caption text-medium-emphasis text-no-wrap">{{ calendarDay(item.paidOn) }}</span>
            </div>
          </template>
        </v-data-table>
      </v-card>
      <p class="text-caption text-medium-emphasis mb-0">{{ ratesNote(portal.company, portal.ownTerms) }}</p>
    </template>

    <MpDrawerWrapper v-model="drawer" :title="shown?.month.label ?? ''" :subtitle="shown ? payoutLine(shown) : ''">
      <template v-if="shown">
        <section v-for="part in parts" :key="part.kind">
          <h3 class="mp-section-title">{{ part.title }}</h3>
          <ul class="pp-history">
            <li v-for="line in part.lines" :key="line.id">
              <span><RouterLink v-if="whereFrom(line)" class="mp-link" :to="whereFrom(line)!">{{ line.name }}</RouterLink><template v-else>{{ line.name }}</template><span class="text-caption text-medium-emphasis d-block">{{ line.detail }}<template v-if="line.sales !== null">, paid {{ formatCurrencyCents(line.sales) }}</template></span></span>
              <span class="pp-number">{{ formatCurrencyCents(line.earned) }}</span>
            </li>
          </ul>
        </section>
        <div class="pp-total">
          <span>You earned</span>
          <span class="pp-number">{{ formatCurrencyCents(shown.total) }}</span>
        </div>
        <p class="text-caption text-medium-emphasis mb-0">{{ noteOf(shown) }}</p>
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
