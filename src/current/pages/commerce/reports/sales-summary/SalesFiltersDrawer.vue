<script setup lang="ts">
// The Filters drawer (docs/current-app/specs/sales-summary.md › Filter): four selects, Cancel and Apply.
// The spec did not capture the options, so the selects open empty and Apply only closes the drawer.
import { ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'

const open = defineModel<boolean>({ required: true })
const none: string[] = []
const filterBy = ref<string | null>(null)
const status = ref<string | null>(null)
const sku = ref<string | null>(null)
const channel = ref<string | null>(null)
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Filters" size="sm">
    <MpFormGrid>
      <v-select v-model="filterBy" :items="none" label="Filter By" />
      <v-select v-model="status" :items="none" label="Order Status" />
      <v-select v-model="sku" :items="none" label="Product SKU" />
      <v-select v-model="channel" :items="none" label="Sales Channel" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Apply</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
