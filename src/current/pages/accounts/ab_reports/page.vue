<script setup lang="ts">
// A/B Campaign Reports — docs/current-app/specs/ab-campaign-reports.md. Empty on the live account: two date fields in the head of a table card.
import { ref } from 'vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { SAMPLE_TODAY, isoDate } from '../../../kit/seed'

const headers = [
  { title: '', key: 'expand', sortable: false },
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Contacts', key: 'contacts', sortable: false, align: 'end' as const },
  { title: 'Sent', key: 'sent', sortable: false, align: 'end' as const },
  { title: 'Delivered', key: 'delivered', sortable: false, align: 'end' as const },
  { title: 'Opens', key: 'opens', sortable: false, align: 'end' as const },
  { title: 'Clicks', key: 'clicks', sortable: false, align: 'end' as const },
  { title: 'Bounces', key: 'bounces', sortable: false, align: 'end' as const },
  { title: 'Total Revenue', key: 'revenue', sortable: false, align: 'end' as const },
  { title: 'Sent At', key: 'sentAt', sortable: false, align: 'end' as const },
  { title: 'Updated At', key: 'updatedAt', sortable: false, align: 'end' as const },
]
const items: Record<string, unknown>[] = []

const today = SAMPLE_TODAY
const start = ref<Date | null>(null)
const end = ref<Date | null>(null)
const startOpen = ref(false)
const endOpen = ref(false)
const show = (d: Date | null) => (d ? isoDate(d) : '')
</script>

<template>
  <CurPage title="A/B Campaign Reports" eyebrow="My A/B Campaign Reports">
    <CurTable :headers="headers" :items="items" title="A/B Campaign Reports" meta="0 records" empty-text="No A/B campaign reports found.">
      <template #actions>
        <!-- Live's date range, in the toolbar row: no label (placeholder + aria-label) and no message line, so it is the row's 40px. -->
        <v-menu v-model="startOpen" :close-on-content-click="false">
          <template #activator="{ props }">
            <v-text-field v-bind="props" :model-value="show(start)" placeholder="Start Date" aria-label="Start Date" append-inner-icon="calendar" readonly hide-details class="cur-date-field" />
          </template>
          <v-date-picker v-model="start" :max="today" hide-header @update:model-value="startOpen = false" />
        </v-menu>
        <v-menu v-model="endOpen" :close-on-content-click="false">
          <template #activator="{ props }">
            <v-text-field v-bind="props" :model-value="show(end)" placeholder="End Date" aria-label="End Date" append-inner-icon="calendar" readonly hide-details class="cur-date-field" />
          </template>
          <v-date-picker v-model="end" :max="today" hide-header @update:model-value="endOpen = false" />
        </v-menu>
      </template>
    </CurTable>
  </CurPage>
</template>

<style scoped>
.cur-date-field {
  width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
