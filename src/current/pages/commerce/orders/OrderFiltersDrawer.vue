<script setup lang="ts">
// The Filters drawer, as live (docs/current-app/specs/sales-orders.md › Filter): three status
// selects, region, sales channel, tags and a date range; Cancel, Apply and Save Filter.
import { ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { CHANNEL_ITEMS, FULFILLMENT_ITEMS, PAYMENT_ITEMS, REGION_ITEMS, STATUS_ITEMS, type FilterField } from './data'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ applied: Partial<Record<FilterField, string>> }>()
const emit = defineEmits<{ apply: [filters: Partial<Record<FilterField, string>>] }>()

const status = ref<string | null>(null)
const payment = ref<string | null>(null)
const fulfillment = ref<string | null>(null)
const region = ref<string | null>(null)
const channels = ref<string[]>([])
const tags = ref<string[]>([])
const start = ref('')
const end = ref('')
// The account has no tags yet; live says so in the list.
const NO_TAGS: string[] = []

// Opening shows what is applied; the list's words become the select's words.
watch(open, (isOpen) => {
  if (!isOpen) return
  const words = (value?: string) => value?.replace(/_/g, ' ') ?? null
  status.value = words(props.applied.status)
  payment.value = words(props.applied.payment)
  fulfillment.value = words(props.applied.fulfillment)
})

function apply() {
  const raw = (value: string | null) => value?.replace(/ /g, '_')
  const filters: Partial<Record<FilterField, string>> = {}
  if (status.value) filters.status = raw(status.value)
  if (payment.value) filters.payment = raw(payment.value)
  if (fulfillment.value) filters.fulfillment = raw(fulfillment.value)
  emit('apply', filters)
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Filters" size="sm">
    <MpFormGrid>
      <v-select v-model="status" :items="STATUS_ITEMS" label="Status" clearable />
      <v-select v-model="payment" :items="PAYMENT_ITEMS" label="Payment Status" clearable />
      <v-select v-model="fulfillment" :items="FULFILLMENT_ITEMS" label="Fulfillment Status" clearable class="cur-capitalised" />
      <v-select v-model="region" :items="REGION_ITEMS" label="Region" clearable />
      <v-select v-model="channels" :items="CHANNEL_ITEMS" label="Select Sales Channel" multiple chips closable-chips />
      <v-select v-model="tags" :items="NO_TAGS" label="Select Tags" multiple no-data-text="No Records Found" />
    </MpFormGrid>
    <MpFormGrid :cols="2">
      <v-text-field v-model="start" label="Start Date" type="date" prepend-inner-icon="calendar" />
      <v-text-field v-model="end" label="End Date" type="date" prepend-inner-icon="calendar" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="apply">Apply</v-btn>
      <v-btn color="primary" variant="flat" @click="apply">Save Filter</v-btn>
    </template>
  </MpDrawerWrapper>
</template>

<style scoped>
/* Live shows the fulfillment list capitalised ("Ready For Fulfillment"); the others stay lowercase. */
.cur-capitalised :deep(.v-select__selection-text) {
  text-transform: capitalize;
}
</style>
