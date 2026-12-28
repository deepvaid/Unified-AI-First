<script setup lang="ts">
// Price Lists — live /commerce/:accountId/price-lists (docs/current-app/specs/price-lists.md).
// Newer layout: eyebrow, Filter and New Price List, one list card with its title and count. The account
// has none, so the table shows live's "No records found".
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFilterButton from '@/components/MpFilterButton.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import PriceListFiltersDrawer from './PriceListFiltersDrawer.vue'
import { priceListRows } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const drawerOpen = ref(false)
const applied = ref(0)

const headers = [
  { title: 'Title', key: 'title', sortable: false },
  { title: 'Sales Channels', key: 'channels', sortable: false },
  { title: 'Contact Lists', key: 'contactLists', sortable: false },
  { title: 'Start Date', key: 'startDate', sortable: false },
  { title: 'End Date', key: 'endDate', sortable: false },
  { title: 'Products', key: 'products', sortable: false, align: 'end' as const },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false },
]
</script>

<template>
  <CurPage title="Price Lists" eyebrow="Price Lists">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/commerce/${accountId}/price-lists/new`)">New Price List</v-btn>
    </template>

    <CurTable :headers="headers" :items="priceListRows" title="All price lists" meta="0 records" empty-text="No records found">
      <template #actions><MpFilterButton :count="applied" @click="drawerOpen = true" /></template>
    </CurTable>

    <PriceListFiltersDrawer v-model="drawerOpen" @apply="(count) => (applied = count)" />
  </CurPage>
</template>
