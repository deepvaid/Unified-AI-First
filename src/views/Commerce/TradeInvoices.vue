<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useCommerceStore } from '@/stores/useCommerce'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { localDateKey } from '@/maropay/model'
import { formatMoney } from '@/maropay/money'
import { invoiceDate, invoiceStatus, isUnpaid, owedOn, type Invoice } from '@/b2b/invoices'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import TradePaymentDrawer from '@/components/b2b/TradePaymentDrawer.vue'

const route = useRoute()
const router = useRouter()
const accountId = computed(() => route.params.accountId)
const { tradeInvoices } = useAccountRecords(() => String(accountId.value))
const trade = useTradeAccountsStore()
const commerce = useCommerceStore()
const channels = useSalesChannelsStore()
const selected = ref<Invoice>()
const active = ref('All')
const search = ref('')
// A link can open one status, a search or one invoice (?status=Overdue, ?q=Northside, ?invoice=<store>:<order>), as Da Vinci's does.
watch(() => route.query, async ({ status, q, invoice, ...query }) => {
  if (status === undefined && q === undefined && !invoice) return
  if (status !== undefined || q !== undefined) { active.value = ['Open', 'Overdue', 'Paid'].find((key) => key === status) ?? 'All'; search.value = String(q ?? '') }
  // A drawer closes when the address changes, so it opens after that. Once: a reload does not open it again.
  await router.replace({ query })
  if (invoice) selected.value = tradeInvoices.value.find((entry) => `${entry.channelId}:${entry.orderId}` === invoice)
}, { immediate: true })
const headers = [
  { title: 'Invoice', key: 'number' }, { title: 'Company', key: 'company' }, { title: 'Order', key: 'orderId', hideBelow: 'md' as const },
  { title: 'PO number', key: 'po', hideBelow: 'lg' as const }, { title: 'Issued', key: 'issued', hideBelow: 'lg' as const }, { title: 'Due', key: 'due', hideBelow: 'md' as const },
  { title: 'Amount', key: 'amount.amount', hideBelow: 'sm' as const }, { title: 'Status', key: 'status', hideBelow: 'md' as const }, { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, hideBelow: 'sm' as const },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
const rows = computed(() => tradeInvoices.value.map(i => ({
  ...i, id: i.channelId + ':' + i.orderId, company: trade.companyById(i.companyId)?.name,
  store: channels.channels.find(c => c.id === i.channelId)?.name, po: commerce.getOrderById(i.orderId)?.poNumber,
  status: invoiceStatus(i, localDateKey(Date.now()), commerce.getOrderById(i.orderId)?.paymentStatus === 'Refunded'),
})).sort((a,b) => b.issued.localeCompare(a.issued) || b.orderId - a.orderId))
const actionLabel = (invoice: Invoice) => (invoice.receipt ? 'View payment' : isUnpaid(invoice) ? 'Record payment' : 'View invoice')
// Nothing is owed on these, so they name no due date where it stands beside the status.
const hasDueDate = (status: string) => !['Refunded', 'Voided'].includes(status)
const tabs = computed(() => ['All', 'Open', 'Partly paid', 'Overdue', 'Paid', 'Refunded', 'Voided'].map(key => ({
  key, label: key, count: rows.value.filter(i => key === 'All' || i.status === key).length,
})))
const filtered = computed(() => rows.value.filter(i => (active.value === 'All' || i.status === active.value)
  && [i.number, i.company, i.store, i.orderNumber ?? '#' + i.orderId, i.po].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())))
</script>

<template>
  <div class="d-flex flex-column h-100 ga-4">
    <MpPageHeader title="Invoices" subtitle="Trade orders placed on account across your stores.">
      <template v-if="rows.length" #actions><v-btn variant="outlined" :to="{ name: 'Statements', params: { accountId } }">Who owes you</v-btn></template>
      <template v-if="rows.length" #tabs><MpFilterTabs v-model="active" :tabs="tabs" aria-label="Invoice status" /></template>
    </MpPageHeader>
    <v-card flat border rounded="lg">
      <MpDataTableToolbar v-if="rows.length" v-model:search="search" title="Invoices" :total-count="filtered.length"
        search-placeholder="Search invoice, company, order or PO" />
      <v-data-table :headers="visibleHeaders" :items="filtered" :hide-default-header="!rows.length" :hide-default-footer="!rows.length" density="comfortable" :items-per-page="15">
        <template #item.number="{ item }">
          <v-btn variant="text" color="primary" class="px-0" @click="selected = item">{{ item.number }}</v-btn>
          <div v-if="!isVisible('status')" class="pb-2">
            <span v-if="!isVisible('amount.amount')" class="d-block text-body-2">{{ formatMoney(item.amount) }}</span>
            <MpStatusChip :status="item.status" type="invoice" />
            <span v-if="hasDueDate(item.status)" class="d-block text-caption text-no-wrap">Due {{ invoiceDate(item.due) }}</span>
          </div>
        </template>
        <template #item.company="{ item }">
          <RouterLink class="mp-link" :to="{ name: 'CompanyDetail', params: { accountId, id: item.companyId } }">{{ item.company }}</RouterLink>
          <span class="d-block text-caption">{{ item.store }}</span>
          <!-- Dropped columns fold in here rather than disappearing. -->
          <span v-if="!isVisible('po')" class="d-block text-caption">{{ [isVisible('orderId') ? '' : item.orderNumber ?? '#' + item.orderId, item.po].filter(Boolean).join(' · ') }}</span>
          <v-btn v-if="!isVisible('actions')" variant="text" class="px-0" @click="selected = item">{{ actionLabel(item) }}</v-btn>
        </template>
        <template #item.orderId="{ item }">
          <RouterLink class="mp-link" :to="{ name: 'OrderDetail', params: { accountId, orderId: item.orderId } }">{{ item.orderNumber ?? '#' + item.orderId }}</RouterLink>
        </template>
        <template #item.po="{ item }">{{ item.po || '—' }}</template>
        <template #item.issued="{ item }"><span class="text-no-wrap">{{ invoiceDate(item.issued) }}</span></template>
        <template #item.due="{ item }"><span class="text-no-wrap">{{ invoiceDate(item.due) }}</span></template>
        <template #item.amount.amount="{ item }">{{ formatMoney(item.amount) }}<span v-if="isUnpaid(item) && item.payments?.length" class="d-block text-caption text-no-wrap">{{ formatMoney(owedOn(item)) }} left</span></template>
        <template #item.status="{ item }">
          <MpStatusChip :status="item.status" type="invoice" />
          <span v-if="!isVisible('due') && hasDueDate(item.status)" class="d-block text-caption text-no-wrap">Due {{ invoiceDate(item.due) }}</span>
        </template>
        <template #item.actions="{ item }">
          <v-btn variant="text" @click="selected = item">{{ actionLabel(item) }}</v-btn>
        </template>
        <template #no-data>
          <MpEmptyState v-if="rows.length" title="No invoices found" description="Try a different status or search." icon="receipt" />
          <MpEmptyState
            v-else
            emphasis="prominent"
            illustration="empty-payments"
            title="No invoices yet"
            description="When a business you approved orders on account, its invoice appears here."
            action-label="Review applications"
            @action="router.push({ name: 'WholesaleApplications', params: { accountId } })"
          />
        </template>
      </v-data-table>
    </v-card>
    <TradePaymentDrawer v-model="selected" />
  </div>
</template>
