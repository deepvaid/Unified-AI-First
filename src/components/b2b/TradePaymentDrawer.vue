<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useCommerceStore } from '@/stores/useCommerce'
import { useMaropayStore } from '@/stores/useMaropay'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { localDateKey } from '@/maropay/model'
import { formatMoney } from '@/maropay/money'
import { invoiceDate, isUnpaid, paymentMethods, validReceipt, termsLabels, type Invoice, type Receipt } from '@/b2b/invoices'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpAlert from '@/components/MpAlert.vue'

const selected = defineModel<Invoice | undefined>()
const trade = useTradeAccountsStore()
const maropay = useMaropayStore()
const invoice = computed(() => selected.value && trade.invoiceFor(selected.value.channelId, selected.value.orderId))
const refunded = computed(() => !!invoice.value && useCommerceStore().getOrderById(invoice.value.orderId)?.paymentStatus === 'Refunded')
const today = () => localDateKey(Date.now())
const receipt = ref<Receipt>({ date: today(), method: 'Bank transfer' })
const error = ref('')
const closeButton = ref<{ $el: HTMLElement }>()
watch(selected, () => {
  receipt.value = { date: today(), method: 'Bank transfer' }
  error.value = ''
})
async function save() {
  const bill = invoice.value
  if (!bill || !validReceipt(bill, receipt.value, today())) {
    error.value = 'Choose a payment date between the issue date and today.'
    return
  }
  if (!await maropay.recordInvoicePayment(bill, { ...receipt.value })) {
    error.value = 'The payment could not be saved. Check the invoice and try again.'
    return
  }
  // Record payment goes once it is paid, and would take the focus with it.
  await nextTick()
  closeButton.value?.$el.focus()
}
</script>

<template>
  <MpDrawerWrapper :model-value="!!invoice" :title="invoice?.receipt ? 'Payment details' : invoice?.voidedOn ? 'Invoice details' : 'Record payment'"
    :subtitle="invoice?.number" @update:model-value="!$event && (selected = undefined)">
    <MpFormGrid v-if="invoice">
      <dl class="mp-label-value mp-label-value--inline">
        <div><dt>Company</dt><dd>{{ trade.companyById(invoice.companyId)?.name }}</dd></div>
        <div><dt>Order</dt><dd>{{ invoice.orderNumber ?? '#' + invoice.orderId }}</dd></div>
        <div><dt>Amount</dt><dd>{{ formatMoney(invoice.amount) }}</dd></div>
        <div v-if="!refunded && !invoice.voidedOn"><dt>Due</dt><dd>{{ invoiceDate(invoice.due) }} · {{ termsLabels[invoice.terms] }}</dd></div>
      </dl>
      <MpAlert v-if="invoice.receipt && refunded" tone="info" title="Refunded">
        Paid by {{ invoice.receipt.method.toLowerCase() }} on {{ invoiceDate(invoice.receipt.date) }}. The whole amount was refunded since.
      </MpAlert>
      <MpAlert v-else-if="invoice.receipt" tone="success" title="Paid">
        {{ invoice.receipt.method }} · {{ invoiceDate(invoice.receipt.date) }}
      </MpAlert>
      <MpAlert v-else-if="invoice.voidedOn" tone="info" title="Voided">
        The order was cancelled on {{ invoiceDate(invoice.voidedOn) }}, so nothing is owed.
      </MpAlert>
      <template v-else>
        <v-select v-model="receipt.method" label="Payment method *" :items="paymentMethods" />
        <v-text-field v-model="receipt.date" type="date" label="Payment date *" :min="invoice.issued" :max="today()" />
        <MpAlert v-if="error" tone="error">{{ error }}</MpAlert>
      </template>
    </MpFormGrid>
    <template #footer>
      <v-btn ref="closeButton" variant="text" @click="selected = undefined">{{ invoice && isUnpaid(invoice) ? 'Cancel' : 'Close' }}</v-btn>
      <v-btn v-if="invoice && isUnpaid(invoice)" color="primary" variant="flat" @click="save">Record payment</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
