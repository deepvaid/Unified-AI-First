<script setup lang="ts">
// The Filters drawer, as live (docs/current-app/specs/price-lists.md › Filter).
import { ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { CONTACT_LIST_ITEMS, SALES_CHANNEL_ITEMS, STATUS_ITEMS } from './data'

const open = defineModel<boolean>({ required: true })
const emit = defineEmits<{ apply: [count: number] }>()

const status = ref<string | null>(null)
const channel = ref<string | null>(null)
const contactList = ref<string | null>(null)
const start = ref('')
const end = ref('')

function apply() {
  emit('apply', [status, channel, contactList, start, end].filter((f) => f.value).length)
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Filters" size="sm">
    <MpFormGrid>
      <v-select v-model="status" :items="STATUS_ITEMS" label="Status" />
      <v-select v-model="channel" :items="SALES_CHANNEL_ITEMS" label="Sales Channel" />
      <v-select v-model="contactList" :items="CONTACT_LIST_ITEMS" label="Contact List" />
    </MpFormGrid>
    <MpFormGrid :cols="2">
      <v-text-field v-model="start" label="Start Date" type="date" prepend-inner-icon="calendar" />
      <v-text-field v-model="end" label="End Date" type="date" prepend-inner-icon="calendar" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="apply">Apply</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
