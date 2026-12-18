<script setup lang="ts">
// Refund, as live (docs/current-app/specs/order-detail.md › Initiate Refund): the amount, prefilled
// with what was paid, the refund type, the reason and a note. Live opens it from Payment Details'
// "Initiate Refund", a page not rebuilt yet; nothing is submitted, Process Refund only closes it.
import { ref, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ refundable: number }>()

// Live showed only the default type, and the reason list was not opened.
const REFUND_TYPES = ['Payment Gateway']
const REASONS: string[] = []

const amount = ref('')
const type = ref('Payment Gateway')
const reason = ref<string | null>(null)
const note = ref('')

watch(open, (isOpen) => {
  if (!isOpen) return
  amount.value = props.refundable.toFixed(2)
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
