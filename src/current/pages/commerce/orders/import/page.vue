<script setup lang="ts">
// Import Logs — live /commerce/:accountId/orders/import (docs/current-app/specs/order-import-logs.md).
// Eyebrow and the back link to Sales Orders, + New Import, and the "All imports" card: the account has
// no imports, so the table is empty ("No records found").
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)

const headers = [
  { title: '#ID', key: 'id', sortable: false },
  { title: 'File Reference', key: 'file', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Total Jobs', key: 'total', sortable: false },
  { title: 'Completed Jobs', key: 'completed', sortable: false },
  { title: 'Created At', key: 'createdAt' },
  { title: 'Error Report', key: 'error', sortable: false, align: 'end' as const },
]
const rows = ref<Record<string, unknown>[]>([])
const sortBy = ref([{ key: 'createdAt', order: 'desc' as const }])
</script>

<template>
  <CurPage title="Import Logs" eyebrow="Sales Orders · Import Logs" :back-to="cur(`/commerce/${accountId}/orders`)">
    <template #actions>
      <v-btn variant="outlined" prepend-icon="plus" :to="cur(`/commerce/${accountId}/orders/import/new/csv`)">New Import</v-btn>
    </template>

    <CurTable
      v-model:sort-by="sortBy"
      :headers="headers"
      :items="rows"
      title="All imports"
      empty-text="No records found"
    />
  </CurPage>
</template>
