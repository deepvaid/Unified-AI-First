<script setup lang="ts">
// The Filters drawer (docs/current-app/specs/sales-by-order.md › Filter): four selects, Cancel and Apply.
import { ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'

const open = defineModel<boolean>({ required: true })
const FILTER_BY: string[] = ['Date Placed', 'Date Paid']
const PAID: string[] = ['Paid', 'Partially Paid', 'Unpaid']
const CHANNELS: string[] = ['Web Store', 'POS', 'Amazon', 'eBay']
const STATUSES: string[] = ['Processing', 'Completed', 'Cancelled', 'Refunded', 'On Hold']
const filterBy = ref<string | null>(null)
const paid = ref<string | null>(null)
const channel = ref<string | null>(null)
const status = ref<string | null>(null)
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Filters" size="sm">
    <MpFormGrid>
      <v-select v-model="filterBy" :items="FILTER_BY" label="Filter By" />
      <v-select v-model="paid" :items="PAID" label="Paid Status" />
      <v-select v-model="channel" :items="CHANNELS" label="Sales Channel" />
      <v-select v-model="status" :items="STATUSES" label="Order Status" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Apply</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
