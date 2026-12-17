<script setup lang="ts">
// The Filters drawer, as live (docs/current-app/specs/fulfillment.md › Filter): four selects and a
// created date; Cancel and Apply (no Save Filter here).
import { ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { CHANNEL_ITEMS, FULFILLMENT_ITEMS, ORDER_STATUS_ITEMS, PAYMENT_ITEMS, type FulfillmentFilters } from './data'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ applied: FulfillmentFilters }>()
const emit = defineEmits<{ apply: [filters: FulfillmentFilters] }>()

const status = ref<string | null>(null)
const payment = ref<string | null>(null)
const fulfillment = ref<string | null>(null)
const channel = ref<string | null>(null)
const created = ref('')

// Opening shows what is applied.
watch(open, (isOpen) => {
  if (!isOpen) return
  status.value = props.applied.status ?? null
  payment.value = props.applied.payment ?? null
  fulfillment.value = props.applied.fulfillment ?? null
  channel.value = props.applied.channel ?? null
  created.value = props.applied.created ?? ''
})

function apply() {
  const filters: FulfillmentFilters = {}
  if (status.value) filters.status = status.value
  if (payment.value) filters.payment = payment.value
  if (fulfillment.value) filters.fulfillment = fulfillment.value
  if (channel.value) filters.channel = channel.value
  if (created.value) filters.created = created.value
  emit('apply', filters)
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Filters" size="sm">
    <MpFormGrid>
      <v-select v-model="status" :items="ORDER_STATUS_ITEMS" label="Order Status" clearable />
      <v-select v-model="payment" :items="PAYMENT_ITEMS" label="Payment Status" clearable />
      <v-select v-model="fulfillment" :items="FULFILLMENT_ITEMS" label="Fulfillment Status" clearable />
      <v-select v-model="channel" :items="CHANNEL_ITEMS" label="Sales Channel" clearable />
      <v-text-field v-model="created" label="Created Date" type="date" append-inner-icon="calendar" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="apply">Apply</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
