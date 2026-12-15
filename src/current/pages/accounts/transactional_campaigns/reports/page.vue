<script setup lang="ts">
// Transactional Campaign Reports — live /accounts/:accountId/transactional_campaigns/reports
// (docs/current-app/specs/transactional-email-reports.md): two date fields over a card of 31 records.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import { SAMPLE_TODAY, isoDate } from '../../../../kit/seed'
import { reportRows } from './data'

const route = useRoute()
const here = cur(`/accounts/${String(route.params.accountId ?? '2002172')}/transactional_campaigns/reports`)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Contacts', key: 'contacts', sortable: false, align: 'end' as const },
  { title: 'Sent', key: 'sent', sortable: false, align: 'end' as const },
  { title: 'Delivered', key: 'delivered', sortable: false, align: 'end' as const },
  { title: 'Opens', key: 'opens', sortable: false, align: 'end' as const },
  { title: 'Clicks', key: 'clicks', sortable: false, align: 'end' as const },
  { title: 'Bounces', key: 'bounces', sortable: false, align: 'end' as const },
  { title: 'Total Revenue', key: 'revenue', sortable: false, align: 'end' as const },
  { title: 'Sent At', key: 'sentAt', sortable: false },
]

const today = SAMPLE_TODAY
const start = ref<Date | null>(null)
const end = ref<Date | null>(null)
const startOpen = ref(false)
const endOpen = ref(false)
const show = (d: Date | null) => (d ? isoDate(d) : '')
</script>

<template>
  <CurPage title="Transactional Campaign Reports" eyebrow="My Transactional Campaign Reports">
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

    <CurTable :headers="headers" :items="reportRows" title="Transactional Campaign Reports" :meta="`${reportRows.length} records`">
      <template #item.name="{ item }">
        <router-link class="text-high-emphasis" :to="here" :title="item.name">{{ item.name }}</router-link>
      </template>
      <template #item.delivered="{ item }"><router-link class="mp-link" :to="here">{{ item.delivered }}</router-link></template>
      <template #item.opens="{ item }"><router-link class="mp-link" :to="here">{{ item.opens }}</router-link></template>
      <template #item.clicks="{ item }"><router-link class="mp-link" :to="here">{{ item.clicks }}</router-link></template>
      <template #item.bounces="{ item }"><router-link class="mp-link" :to="here">{{ item.bounces }}</router-link></template>
    </CurTable>
  </CurPage>
</template>

<style scoped>
.cur-date-field {
  width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
