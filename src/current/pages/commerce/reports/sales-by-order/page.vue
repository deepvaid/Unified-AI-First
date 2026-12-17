<script setup lang="ts">
// Sales By Order — live /commerce/:accountId/reports/sales-by-order (docs/current-app/specs/sales-by-order.md).
// Date range, download, Columns menu and Filter drawer, in the head of wide the card table of orders.
import { computed, ref } from 'vue'
import MpFilterButton from '@/components/MpFilterButton.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { SAMPLE_TODAY } from '../../../../kit/seed'
import FiltersDrawer from './FiltersDrawer.vue'
import { COLUMNS, MONEY_KEYS, ROWS, date, money } from './data'

const today = SAMPLE_TODAY
const range = ref<Date[]>([new Date(2026, 5, 16), new Date(2026, 11, 16)])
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
const headers = computed(() => COLUMNS.filter((c) => picked.value.includes(c.key)).map((c) => ({ ...c, sortable: c.key === 'dated' })))
const sortBy = [{ key: 'dated', order: 'desc' as const }]
const drawerOpen = ref(false)
</script>

<template>
  <CurPage title="Sales By Order" eyebrow="Sales By Order">
    <CurTable :headers="headers" :items="ROWS" :sort-by="sortBy">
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
      <template #item.dated="{ item }"><span class="text-no-wrap">{{ date(item.dated) }}</span></template>
      <template #item.lastOrder="{ item }"><span class="text-no-wrap">{{ date(item.lastOrder) }}</span></template>
      <template v-for="key in MONEY_KEYS" :key="key" #[`item.${key}`]="{ item }">
        <span class="text-no-wrap">{{ money(item[key]) }}</span>
      </template>
    </CurTable>

    <FiltersDrawer v-model="drawerOpen" />
  </CurPage>
</template>
