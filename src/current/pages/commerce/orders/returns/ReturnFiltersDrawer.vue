<script setup lang="ts">
// The Filters drawer, as live (docs/current-app/specs/returns.md › Filter). Only Return Status
// filters the sample rows; the other lists have no sample values behind them.
import { ref } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { DATE_TYPES, STATUS_ITEMS } from './data'

const open = defineModel<boolean>({ required: true })
const status = defineModel<string | null>('status', { default: null })

const NONE: string[] = []
const location = ref<string | null>(null)
const reason = ref<string | null>(null)
const channel = ref<string | null>(null)
const action = ref<string | null>(null)
const dateType = ref('Updated Date')
const from = ref('')
const to = ref('')
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Filters" size="sm">
    <MpFormGrid>
      <v-select v-model="status" :items="STATUS_ITEMS" label="Return Status" clearable />
      <v-select v-model="location" :items="NONE" label="Location" clearable />
      <v-select v-model="reason" :items="NONE" label="Return reason" clearable />
      <v-select v-model="channel" :items="NONE" label="Sales channel" clearable />
      <v-select v-model="action" :items="NONE" label="Next action" clearable />
      <v-select v-model="dateType" :items="DATE_TYPES" label="Date type" />
    </MpFormGrid>
    <MpFormGrid :cols="2">
      <v-text-field v-model="from" label="Updated from" type="date" prepend-inner-icon="calendar" />
      <v-text-field v-model="to" label="Updated to" type="date" prepend-inner-icon="calendar" />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Apply</v-btn>
      <v-btn color="primary" variant="flat" @click="open = false">Save Filter</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
