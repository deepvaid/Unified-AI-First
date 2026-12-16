<script setup lang="ts">
// Payment Details — live /commerce/:accountId/orders/:orderId/payment-details
// (docs/current-app/specs/payment-details.md). The order's payment facts, its progress, Payment
// History, Refund History with Initiate Refund, and Charge Back History. Nothing is refunded.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import { money } from '../../../../../kit/seed'
import { cur } from '../../../../../paths'
import { findOrder, orderDetail } from '../data'
import RefundDialog from './RefundDialog.vue'

const route = useRoute()
const accountId = String(route.params.accountId)
const order = computed(() => orderDetail(findOrder(String(route.params.orderId))))
const row = computed(() => order.value.row)
const refundOpen = ref(false)

const percent = computed(() => (order.value.total ? (order.value.paid / order.value.total) * 100 : 0))
const paidDate = computed(() =>
  new Date(row.value.added).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
)

const HISTORY_HEADERS = [
  { title: 'Cheque/Bank Ref Number', key: 'ref', sortable: false },
  { title: 'Payment Method', key: 'method', sortable: false },
  { title: 'Bank Account Name', key: 'bank', sortable: false },
  { title: 'Date', key: 'date', sortable: false },
  { title: 'Internal Note', key: 'note', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Amount', key: 'amount', sortable: false, align: 'end' as const },
]
const history = computed(() => [{
  id: 1,
  ref: order.value.transactionId,
  method: 'Stripe',
  bank: 'N/A',
  date: paidDate.value,
  note: 'N/A',
  status: row.value.payment,
  amount: money(order.value.paid),
}])

const REFUND_HEADERS = [
  { title: 'ID', key: 'id', sortable: false },
  { title: 'Refund Type', key: 'type', sortable: false },
  { title: 'Payment Method', key: 'method', sortable: false },
  { title: 'Amount Type', key: 'amountType', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Amount', key: 'amount', sortable: false },
  { title: 'Reason', key: 'reason', sortable: false },
  { title: 'Note', key: 'note', sortable: false },
  { title: 'Date', key: 'date', sortable: false },
]
const CHARGEBACK_HEADERS = [
  { title: 'ID', key: 'id', sortable: false },
  { title: 'Amount Type', key: 'amountType', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Amount', key: 'amount', sortable: false },
  { title: 'Reason', key: 'reason', sortable: false },
  { title: 'Date', key: 'date', sortable: false },
]
const NONE: Record<string, string>[] = []
</script>

<template>
  <CurPage :title="`Payment Details - #${row.number}`" :eyebrow="`Sales Orders · #${row.number} · Payment Details`">
    <template #title-append>
      <MpStatusChip :status="row.payment" type="payment" size="sm" variant="outlined" />
    </template>
    <template #actions>
      <v-btn color="primary" variant="flat" prepend-icon="refresh-cw">Refresh</v-btn>
      <v-btn variant="outlined" :to="cur(`/commerce/${accountId}/orders/${row.id}`)">Back</v-btn>
    </template>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <dl class="mp-label-value mp-label-value--inline pd-rows">
        <div><dt>Payment Provider:</dt><dd>Stripe</dd></div>
        <div><dt>Payment Method:</dt><dd>Card</dd></div>
        <div><dt>Payment Type:</dt><dd>Card</dd></div>
        <div><dt>Transaction ID:</dt><dd>{{ order.transactionId }}</dd></div>
      </dl>
    </v-card>

    <v-row>
      <v-col cols="12" md="6">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <div class="d-flex justify-space-between align-center">
            <span class="text-body-2">Total Amount:</span>
            <v-icon icon="credit-card" color="primary" />
          </div>
          <span class="text-primary font-weight-bold">{{ money(order.total) }}</span>
        </v-card>
      </v-col>
      <v-col cols="12" md="6">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <div class="d-flex justify-space-between align-center">
            <span class="text-body-2">Total Paid:</span>
            <v-icon icon="circle-check" color="success" />
          </div>
          <span class="text-primary font-weight-bold">{{ money(order.paid) }}</span>
        </v-card>
      </v-col>
    </v-row>

    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-3">
      <div class="d-flex justify-space-between">
        <h2 class="mp-section-title">Payment Progress</h2>
        <span class="text-body-2">{{ percent.toFixed(2) }}% Complete</span>
      </div>
      <v-progress-linear :model-value="percent" color="success" rounded height="8" aria-label="Payment progress" />
      <div class="d-flex justify-space-between text-body-2">
        <span>Paid:{{ money(order.paid) }}</span>
        <span>Total:{{ money(order.total) }}</span>
      </div>
    </v-card>

    <MpSectionHeader title="Payment History" />
    <CurTable :headers="HISTORY_HEADERS" :items="history">
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="payment" size="sm" variant="outlined" /></template>
    </CurTable>

    <MpSectionHeader title="Refund History">
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="hand-coins" @click="refundOpen = true">Initiate Refund</v-btn>
      </template>
    </MpSectionHeader>
    <CurTable :headers="REFUND_HEADERS" :items="NONE" empty-text="No Refunds Found" />

    <MpSectionHeader title="Charge Back History" />
    <CurTable :headers="CHARGEBACK_HEADERS" :items="NONE" empty-text="No Charge Backs Found" />

    <RefundDialog v-model="refundOpen" :refundable="money(order.paid)" />
  </CurPage>
</template>

<style scoped>
.pd-rows {
  grid-template-columns: minmax(0, 1fr) auto;
}

.pd-rows dd {
  text-align: end;
}
</style>
