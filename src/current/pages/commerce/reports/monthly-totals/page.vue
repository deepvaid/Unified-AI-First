<script setup lang="ts">
// Monthly Totals — live /commerce/:accountId/reports/monthly-totals (docs/current-app/specs/monthly-totals.md).
// Month range, download, Columns menu and Filter drawer, in the head of the card table with a change line under each figure.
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
const headers = computed(() => [
  { title: '', key: 'month', sortable: false },
  // Live shows Total Shipping sorted ascending (arrow before the header); the other headers show no sort control.
  ...COLUMNS.filter((c) => picked.value.includes(c.key)).map((c) => ({ ...c, sortable: c.key === 'shipping' })),
])
const sortBy = [{ key: 'shipping', order: 'asc' as const }]
const items = computed(() => ROWS.filter(r => Number(r.id) >= +start.value && Number(r.id) <= +end.value).map((r) => ({ id: r.id, month: r.month, ...r.value, change: r.change })))
const drawerOpen = ref(false)
const ICON: Record<string, string> = { up: 'arrow-up', down: 'arrow-down', flat: '' }
</script>

<template>
  <CurPage title="Monthly Totals" eyebrow="Monthly Totals">
    <CurTable :headers="headers" :items="items" :sort-by="sortBy" hide-default-footer>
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
      <template #item.orders="{ item }">
        <div class="text-no-wrap">{{ item.orders }}</div>
        <div :class="['text-caption', 'text-no-wrap', item.change.orders.dir === 'up' ? 'text-success' : item.change.orders.dir === 'down' ? 'text-error' : 'text-medium-emphasis']">
          ({{ '' }}<v-icon v-if="ICON[item.change.orders.dir]" :icon="ICON[item.change.orders.dir]" size="x-small" />{{ item.change.orders.text }})
        </div>
      </template>
      <template v-for="key in MONEY_KEYS" :key="key" #[`item.${key}`]="{ item }">
        <div class="text-no-wrap">{{ money(item[key]) }}</div>
        <div :class="['text-caption', 'text-no-wrap', item.change[key].dir === 'up' ? 'text-success' : item.change[key].dir === 'down' ? 'text-error' : 'text-medium-emphasis']">
          ({{ '' }}<v-icon v-if="ICON[item.change[key].dir]" :icon="ICON[item.change[key].dir]" size="x-small" />{{ item.change[key].text }})
        </div>
      </template>
    </CurTable>

    <FiltersDrawer v-model="drawerOpen" />
  </CurPage>
</template>
