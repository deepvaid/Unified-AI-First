<script setup lang="ts">
// Sales Summary — live /commerce/:accountId/reports/sales-summary (docs/current-app/specs/sales-summary.md).
// Date range, download, Columns menu and Filter drawer, in the head of the card table of per-product sales.
import { computed, ref } from 'vue'
import MpFilterButton from '@/components/MpFilterButton.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { SAMPLE_TODAY } from '../../../../kit/seed'
import SalesFiltersDrawer from './SalesFiltersDrawer.vue'
import { COLUMNS, MONEY_KEYS, fmt, summaryRows } from './data'

const today = SAMPLE_TODAY
const range = ref<Date[]>([new Date(2026, 5, 15), today])
const rangeOpen = ref(false)
const monthShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const day = (d: Date) => `${String(d.getDate()).padStart(2, '0')} ${monthShort[d.getMonth()]}, ${d.getFullYear()}`
const sorted = computed(() => [...range.value].sort((a, b) => +a - +b))
const rangeLabel = computed(() =>
  sorted.value.length ? `${day(sorted.value[0]!)} - ${day(sorted.value[sorted.value.length - 1]!)}` : 'Select dates',
)

const search = ref('')
const picked = ref<string[]>(COLUMNS.map((c) => c.key))
const allPicked = computed({
  get: () => picked.value.length === COLUMNS.length,
  set: (on: boolean) => (picked.value = on ? COLUMNS.map((c) => c.key) : []),
})
const shownOptions = computed(() => COLUMNS.filter((c) => c.title.toLowerCase().includes(search.value.toLowerCase())))
const columnsLabel = computed(() => (allPicked.value ? 'All' : `${picked.value.length} selected`))
const headers = computed(() => COLUMNS.filter((c) => picked.value.includes(c.key)).map((c) => ({ ...c, sortable: false })))

// Both endpoints are inclusive, relative to the demo calendar.
const items = computed(() => {
  const first = sorted.value[0] ?? today
  const last = sorted.value[sorted.value.length - 1] ?? today
  const daysAgo = (date: Date) => Math.max(0, Math.round((+today - +date) / 86_400_000))
  return summaryRows(daysAgo(first), daysAgo(last))
})
const drawerOpen = ref(false)
</script>

<template>
  <CurPage title="Sales Summary" eyebrow="Sales Summary">
    <CurTable :headers="headers" :items="items" empty-text="No data available">
      <template #actions>
        <v-menu v-model="rangeOpen" :close-on-content-click="false">
          <template #activator="{ props }">
            <v-btn v-bind="props" variant="outlined" prepend-icon="calendar" append-icon="chevron-down">{{ rangeLabel }}</v-btn>
          </template>
          <v-date-picker v-model="range" multiple="range" :max="today" hide-header />
        </v-menu>
        <v-btn icon="download" variant="text" aria-label="Download" />
        <v-menu :close-on-content-click="false">
          <template #activator="{ props }">
            <v-btn v-bind="props" variant="text" append-icon="chevron-down">
              Columns: <span class="text-primary ml-1">{{ columnsLabel }}</span>
            </v-btn>
          </template>
          <v-card flat border rounded="lg" class="mp-card-inset">
            <v-text-field v-model="search" placeholder="Search" aria-label="Search columns" prepend-inner-icon="search" hide-details />
            <v-checkbox v-model="allPicked" label="All" hide-details />
            <v-checkbox v-for="c in shownOptions" :key="c.key" v-model="picked" :value="c.key" :label="c.title" hide-details />
          </v-card>
        </v-menu>
        <MpFilterButton @click="drawerOpen = true" />
      </template>
      <template v-for="key in MONEY_KEYS" :key="key" #[`item.${key}`]="{ item }">
        <span class="text-no-wrap">{{ fmt(item[key]) }}</span>
      </template>
    </CurTable>

    <SalesFiltersDrawer v-model="drawerOpen" />
  </CurPage>
</template>
