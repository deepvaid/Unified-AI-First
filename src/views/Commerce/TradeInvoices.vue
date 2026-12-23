<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useCommerceStore } from '@/stores/useCommerce'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { localDateKey } from '@/maropay/model'
import { formatMoney } from '@/maropay/money'
import { invoiceStatus, isUnpaid, type Invoice } from '@/b2b/invoices'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import TradePaymentDrawer from '@/components/b2b/TradePaymentDrawer.vue'

const route = useRoute()
const accountId = computed(() => route.params.accountId)
const trade = useTradeAccountsStore()
const commerce = useCommerceStore()
const channels = useSalesChannelsStore()
const selected = ref<Invoice>()
const active = ref('All')
const search = ref('')
const headers = [
  { title: 'Invoice', key: 'number' }, { title: 'Company', key: 'company' }, { title: 'Order', key: 'orderId' },
  { title: 'PO number', key: 'po' }, { title: 'Issued', key: 'issued' }, { title: 'Due', key: 'due' },
  { title: 'Amount', key: 'amount.amount' }, { title: 'Status', key: 'status' }, { title: '', key: 'actions', sortable: false },
]
const rows = computed(() => trade.invoices.map(i => ({
  ...i, id: i.channelId + ':' + i.orderId, company: trade.companyById(i.companyId)?.name,
  store: channels.channels.find(c => c.id === i.channelId)?.name, po: commerce.getOrderById(i.orderId)?.poNumber,
  status: invoiceStatus(i, localDateKey(Date.now())),
})).sort((a,b) => b.issued.localeCompare(a.issued) || b.orderId - a.orderId))
const tabs = computed(() => ['All', 'Open', 'Overdue', 'Paid', 'Voided'].map(key => ({
  key, label: key, count: rows.value.filter(i => key === 'All' || i.status === key).length,
})))
const filtered = computed(() => rows.value.filter(i => (active.value === 'All' || i.status === active.value)
  && [i.number, i.company, i.store, i.orderNumber ?? '#' + i.orderId, i.po].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())))
</script>

<template>
  <div class="d-flex flex-column h-100 ga-4">
    <MpPageHeader title="Invoices" subtitle="Trade orders placed on account across your stores.">
      <template #tabs><MpFilterTabs v-model="active" :tabs="tabs" aria-label="Invoice status" /></template>
    </MpPageHeader>
    <v-card flat border rounded="lg">
      <MpDataTableToolbar v-model:search="search" title="Invoices" :total-count="filtered.length"
        search-placeholder="Search invoice, company, order or PO" />
      <v-data-table :headers="headers" :items="filtered" density="comfortable" :items-per-page="15">
        <template #item.number="{ item }"><v-btn variant="text" color="primary" @click="selected = item">{{ item.number }}</v-btn></template>
        <template #item.company="{ item }">
          <RouterLink class="mp-link" :to="{ name: 'CompanyDetail', params: { accountId, id: item.companyId } }">{{ item.company }}</RouterLink>
          <span class="d-block text-caption">{{ item.store }}</span>
        </template>
        <template #item.orderId="{ item }">
          <RouterLink class="mp-link" :to="{ name: 'OrderDetail', params: { accountId, orderId: item.orderId } }">{{ item.orderNumber ?? '#' + item.orderId }}</RouterLink>
        </template>
        <template #item.po="{ item }">{{ item.po || '—' }}</template>
        <template #item.amount.amount="{ item }">{{ formatMoney(item.amount) }}</template>
        <template #item.status="{ item }"><MpStatusChip :status="item.status" type="invoice" /></template>
        <template #item.actions="{ item }">
          <v-btn variant="text" @click="selected = item">{{ item.receipt ? 'View payment' : isUnpaid(item) ? 'Record payment' : 'View invoice' }}</v-btn>
        </template>
        <template #no-data><MpEmptyState title="No invoices found" description="Try a different status or search." icon="receipt" /></template>
      </v-data-table>
    </v-card>
    <TradePaymentDrawer v-model="selected" />
  </div>
</template>
