<script setup lang="ts">
// What stores paid Maropost for apps in a month, the share Maropost keeps, and what each partner is paid: its part
// of its apps and its commission on referred customers. The sums are the partners' own statements added up.
import { computed, ref } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerFigures from '@/components/partners/PartnerFigures.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { monthsTo, payoutDay, sumOf } from '@/partners/earnings'
import { payoutGaps } from '@/partners/office'
import { RATES_NOTE } from '@/partners/rates'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrency, formatCurrencyCents } from '@/utils/formatCurrency'

const admin = usePartnerAdmin()
const network = usePartnerNetwork()

const months = monthsTo(network.now).reverse()
const month = ref(months[0]!.key)
const rows = computed(() => admin.accounts.map(({ company, statements }) => {
  const statement = statements.find((one) => one.month.key === month.value)!
  const why = [company.suspended && 'suspended', ...payoutGaps(network.recordOf(company.id).details).map((part) => `no ${part}`)].filter(Boolean).join(', ')
  const late = statement.paidOn !== payoutDay(statement.month) && `${statement.status === 'Sent to bank' ? 'Went' : 'Goes'} out on ${calendarDay(statement.paidOn)}`
  const held = statement.status === 'On hold'
  return { id: company.id, company, held, note: held ? `On hold: ${why}` : late || (network.ownIn(company.id, month.value) ? 'Own terms' : ''), late: !held && !!late, ...statement }
})
  .filter((row) => row.total > 0).sort((a, b) => b.total - a.total))
const sum = (part: Parameters<typeof sumOf>[1]) => sumOf(rows.value, part)
/** Whose payout tells when the month's go out: one that was never on hold. */
const first = computed(() => rows.value.find((row) => !row.held && !row.late) ?? rows.value[0])

const HEADERS = [
  { title: 'Partner', key: 'partner', sortable: false, minWidth: '200px' },
  { title: 'Stores paid', key: 'sales', align: 'end' as const, sortable: false, hideBelow: 'lg' as const },
  { title: 'Our share', key: 'maropostShare', align: 'end' as const, sortable: false, hideBelow: 'lg' as const },
  { title: 'App revenue', key: 'apps', align: 'end' as const, sortable: false, hideBelow: 'md' as const },
  { title: 'Commission', key: 'commission', align: 'end' as const, sortable: false, hideBelow: 'md' as const },
  { title: 'To pay out', key: 'total', align: 'end' as const, sortable: false },
]
const { visibleHeaders } = useResponsiveTableHeaders(HEADERS)
const MONEY = ['sales', 'maropostShare', 'apps', 'commission', 'total'] as const

function download() {
  downloadCsv(`maropost-partner-payouts-${month.value}`, rows.value, [
    { title: 'Partner', value: (row) => row.company.name },
    { title: 'Stores paid', value: (row) => row.sales.toFixed(2) },
    { title: 'Maropost share', value: (row) => row.maropostShare.toFixed(2) },
    { title: 'App revenue', value: (row) => row.apps.toFixed(2) },
    { title: 'Commission', value: (row) => row.commission.toFixed(2) },
    { title: 'To pay out', value: (row) => row.total.toFixed(2) },
    { title: 'Payout', value: 'status' },
    { title: 'Paid on', value: (row) => (row.held ? '' : row.paidOn) },
    { title: 'Why it waits', value: (row) => (row.held || row.late ? row.note : '') },
  ])
}
/** What does not go out on the day that is named: on hold, or later after it was. */
const later = computed(() => sumOf(rows.value.filter((row) => row.held || row.late), 'total'))
const figures = computed(() => [
  { label: 'Stores paid for apps', icon: 'receipt', value: formatCurrency(sum('sales')) },
  { label: 'Our share', icon: 'piggy-bank', value: formatCurrency(sum('maropostShare')) },
  { label: 'Commission', icon: 'handshake', value: formatCurrency(sum('commission')), subStat: 'On referred customers' },
  { label: 'To pay out', icon: 'landmark', value: formatCurrency(sum('total')), subStat: first.value && `On ${calendarDay(first.value.paidOn)}${later.value ? `, except ${formatCurrency(later.value)}` : ''}` },
])
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="App billing" subtitle="Stores pay us for apps on their Maropost bill. We keep our share and pay the partners">
      <template #actions>
        <v-select v-model="month" :items="months" item-title="label" item-value="key" aria-label="Month" hide-details class="billing-month" />
        <v-btn variant="outlined" prepend-icon="download" class="text-none" :disabled="!rows.length" @click="download">Download CSV</v-btn>
      </template>
    </MpPageHeader>

    <MpAlert live="off">{{ RATES_NOTE }}</MpAlert>

    <PartnerFigures :figures="figures" />

    <v-card flat border rounded="lg" class="overflow-hidden">
      <div class="mp-card-inset billing-head">
        <h2 class="mp-section-title">Payouts</h2>
        <span v-if="first" class="d-flex align-center gap-2">
          <MpStatusChip :status="first.status" type="payout" size="sm" />
          <span class="text-caption text-medium-emphasis">{{ calendarDay(first.paidOn) }}</span>
        </span>
      </div>
      <v-data-table :headers="visibleHeaders" :items="rows" item-value="id" density="comfortable" :items-per-page="-1" hide-default-footer>
        <template #item.partner="{ item }">
          <div class="d-flex align-center gap-3">
            <PartnerMark :look="item.company.look" size="sm" />
            <div>
              <RouterLink :to="{ name: 'PartnerAdminPartner', params: { companyId: item.id } }" class="mp-link">{{ item.company.name }}</RouterLink>
              <div v-if="item.note" class="text-caption" :class="item.held ? 'is-late' : 'text-medium-emphasis'">{{ item.note }}</div>
            </div>
          </div>
        </template>
        <template v-for="key in MONEY" :key="key" #[`item.${key}`]="{ item }">
          <span class="pp-number" :class="{ 'font-weight-medium': key === 'total' }">{{ item[key] ? formatCurrencyCents(item[key]) : '—' }}</span>
        </template>
        <template v-if="rows.length" #body.append="{ columns }">
          <tr class="billing-total">
            <td v-for="column in columns" :key="String(column.key)" :class="{ 'text-end': column.align === 'end' }">
              <template v-if="column.key === 'partner'">All partners</template>
              <span v-else class="pp-number">{{ formatCurrencyCents(sum(column.key as (typeof MONEY)[number])) }}</span>
            </td>
          </tr>
        </template>
        <template #no-data><MpEmptyState icon="receipt" title="Nothing to pay out" description="No partner earned anything in this month." /></template>
      </v-data-table>
    </v-card>
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

.billing-month {
  width: 190px;
}

.billing-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8);
}

.billing-total td {
  border-top: 1px solid var(--border-default);
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
