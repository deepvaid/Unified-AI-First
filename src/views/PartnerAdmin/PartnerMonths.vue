<script setup lang="ts">
// What a partner earned each month, as App billing has it, with what becomes of each payout. A component of its own, so
// that the table chooses its columns by this card and not by the window.
import { computed, ref } from 'vue'
import { useDisplay } from 'vuetify'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import type { Statement } from '@/partners/earnings'
import type { PartnerCompany } from '@/partners/model'
import { refersCustomers, sellsApps } from '@/partners/model'
import { payoutGaps } from '@/partners/office'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrency, formatCurrencyCents } from '@/utils/formatCurrency'

const props = defineProps<{ company: PartnerCompany; statements: Statement[] }>()

const network = usePartnerNetwork()
const { xs } = useDisplay()
const makes = computed(() => sellsApps(props.company))
const refers = computed(() => refersCustomers(props.company))

const chart = computed(() => props.statements.map((one) => ({ label: one.month.label, axis: one.month.short, value: one.total })))
const every = ref(false)
const months = computed(() => [...props.statements].reverse().slice(0, every.value ? undefined : 3))
/** Why a payout waits. */
const held = computed(() => {
  const missing = payoutGaps(network.recordOf(props.company.id).details).join(', ')
  return [props.company.suspended && 'Suspended', missing && `No ${missing}`].filter(Boolean).join(', ')
})
const columns = computed(() => [
  { title: 'Month', key: 'month.label', sortable: false },
  ...(makes.value ? [
    { title: 'Stores paid', key: 'sales', sortable: false, align: 'end' as const, hideBelow: 'md' as const },
    { title: 'Our share', key: 'maropostShare', sortable: false, align: 'end' as const, hideBelow: 'md' as const },
  ] : []),
  ...(makes.value && refers.value ? [{ title: 'Commission', key: 'commission', sortable: false, align: 'end' as const, hideBelow: 'md' as const }] : []),
  { title: 'To pay out', key: 'total', sortable: false, align: 'end' as const },
  { title: 'Payout', key: 'status', sortable: false, hideBelow: 'sm' as const },
])
const { visibleHeaders } = useResponsiveTableHeaders(columns)
const MONEY = ['sales', 'maropostShare', 'commission', 'total'] as const

const download = () => downloadCsv(`maropost-partner-${props.company.id}`, [...props.statements].reverse(), [
  { title: 'Month', value: (one) => one.month.label },
  ...(makes.value ? [{ title: 'Stores paid', value: (one: Statement) => one.sales.toFixed(2) }, { title: 'Our share', value: (one: Statement) => one.maropostShare.toFixed(2) }] : []),
  ...(refers.value ? [{ title: 'Commission', value: (one: Statement) => one.commission.toFixed(2) }] : []),
  { title: 'To pay out', value: (one) => one.total.toFixed(2) },
  { title: 'Payout', value: (one) => (one.total ? one.status : '') },
  { title: 'Paid on', value: (one) => (!one.total || one.status === 'On hold' ? '' : one.paidOn) },
])
</script>

<template>
  <MpWidgetCard title="Last 12 months" subtitle="What it earned each month">
    <template #actions><v-btn variant="text" color="primary" class="text-none" @click="download">Download CSV</v-btn></template>
    <MpColumnChart :columns="chart" :format="formatCurrency" series-label="Earned" :ariaLabel="`What ${company.name} earned each month, last 12 months`" />
    <v-data-table :headers="visibleHeaders" :items="months" item-value="month.key" density="comfortable" :items-per-page="-1" hide-default-footer class="pp-flush-table mt-4">
      <template #[`item.month.label`]="{ item }">
        {{ item.month.label }}
        <div v-if="xs && item.total" class="text-caption text-medium-emphasis">{{ item.status === 'On hold' ? 'On hold' : calendarDay(item.paidOn) }}</div>
      </template>
      <template v-for="key in MONEY" :key="key" #[`item.${key}`]="{ item }"><span class="pp-number" :class="{ 'font-weight-medium': key === 'total' }">{{ item[key] ? formatCurrencyCents(item[key]) : '—' }}</span></template>
      <template #item.status="{ item }">
        <template v-if="item.total">
          <MpStatusChip v-if="item.status !== 'Sent to bank'" :status="item.status" type="payout" size="sm" />
          <div class="text-caption text-medium-emphasis">{{ item.status === 'On hold' ? held : calendarDay(item.paidOn) }}</div>
        </template>
        <span v-else class="text-medium-emphasis">—</span>
      </template>
    </v-data-table>
    <v-btn v-if="!every" variant="text" color="primary" size="small" class="text-none align-self-start mt-2 ms-n2" @click="every = true">Show all 12 months</v-btn>
  </MpWidgetCard>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';
</style>
