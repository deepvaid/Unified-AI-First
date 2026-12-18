<script setup lang="ts">
// Refund, as live (docs/current-app/specs/payment-details.md › Initiate Refund): the amount prefilled
// with the refundable total, the refund type, the reason and a note. Nothing is refunded; Process
// Refund only closes it.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ refundable: string }>()

const REFUND_TYPES: string[] = ['Manual', 'Payment Gateway']
const REASONS: string[] = [
  'Other',
  'Promotion/Discount Adjustment',
  'Order Cancelled Before Shipment',
  'Product Returned Successfully',
]

const amount = ref('')
const type = ref('Payment Gateway')
const reason = ref<string | null>(null)
const note = ref('')

watch(open, (isOpen) => {
  if (!isOpen) return
  amount.value = props.refundable
  type.value = 'Payment Gateway'
  reason.value = null
  note.value = ''
}, { immediate: true })
</script>

<template>
  <MpDialog v-model="open" title="Refund" size="sm">
    <v-text-field
      v-model="amount"
      label="Refund Amount *"
      :hint="`Refundable amount: ${refundable}`"
      persistent-hint
    />
    <v-select v-model="type" :items="REFUND_TYPES" label="Select Refund type *" />
    <v-select v-model="reason" :items="REASONS" label="Reason for Refund *" />
    <v-textarea v-model="note" label="Note" rows="3" />
    <template #footer>
      <v-btn variant="text" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Process Refund</v-btn>
    </template>
  </MpDialog>
</template>
