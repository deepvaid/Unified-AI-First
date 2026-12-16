<script setup lang="ts">
// A/B Campaign Reports — docs/current-app/specs/ab-campaign-reports.md. Empty on the live account: two date fields above a table card.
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
    <template #actions>
      <v-menu v-model="startOpen" :close-on-content-click="false">
        <template #activator="{ props }">
          <v-text-field v-bind="props" :model-value="show(start)" label="Start Date" append-inner-icon="calendar" readonly class="cur-date-field" />
        </template>
        <v-date-picker v-model="start" :max="today" hide-header @update:model-value="startOpen = false" />
      </v-menu>
      <v-menu v-model="endOpen" :close-on-content-click="false">
        <template #activator="{ props }">
          <v-text-field v-bind="props" :model-value="show(end)" label="End Date" append-inner-icon="calendar" readonly class="cur-date-field" />
        </template>
        <v-date-picker v-model="end" :max="today" hide-header @update:model-value="endOpen = false" />
      </v-menu>
    </template>

    <CurTable :headers="headers" :items="items" title="A/B Campaign Reports" meta="0 records" empty-text="No A/B campaign reports found." />
  </CurPage>
</template>

<style scoped>
.cur-date-field {
  width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
