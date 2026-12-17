<script setup lang="ts">
// Dispatched Orders — live /commerce/:accountId/reports/dispatched-orders (docs/current-app/specs/dispatched-orders.md).
// Month range, download, Columns menu and Filter drawer, in the head of the card table ending in a Total row.
import { computed, ref } from 'vue'
import MpFilterButton from '@/components/MpFilterButton.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import FiltersDrawer from './FiltersDrawer.vue'
import MonthRangeMenu from './MonthRangeMenu.vue'
import { COLUMNS, MONEY_KEYS, ROWS, money } from './data'

const start = ref(new Date(2026, 5, 1))
const end = ref(new Date(2026, 11, 1))

const search = ref('')
const picked = ref<string[]>(COLUMNS.map((c) => c.key))
const allPicked = computed({
  get: () => picked.value.length === COLUMNS.length,
  set: (on: boolean) => (picked.value = on ? COLUMNS.map((c) => c.key) : []),
})
const shownOptions = computed(() => COLUMNS.filter((c) => c.title.toLowerCase().includes(search.value.toLowerCase())))
const columnsLabel = computed(() => (allPicked.value ? 'All' : `${picked.value.length} selected`))
const headers = computed(() => COLUMNS.filter((c) => picked.value.includes(c.key)).map((c) => ({ ...c, sortable: false })))
const drawerOpen = ref(false)
</script>

<template>
  <CurPage title="Dispatched Orders" eyebrow="Dispatched Orders">
    <CurTable :headers="headers" :items="ROWS" :items-per-page="-1" hide-default-footer>
      <template #actions>
        <MonthRangeMenu v-model:start="start" v-model:end="end" />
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
        <span class="text-no-wrap">{{ money(item[key]) }}</span>
      </template>
    </CurTable>

    <FiltersDrawer v-model="drawerOpen" />
  </CurPage>
</template>
