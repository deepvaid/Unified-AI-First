<script setup lang="ts">
// Product Import Logs — live /commerce/:accountId/products/import (docs/current-app/specs/product-import-logs.md).
// Eyebrow, title, New Import with its menu (Import FTP, Upload File: both do nothing), and a table of
// import jobs: status is plain text, only a Partial row has an error report to download.
import MpSplitButton from '@/components/MpSplitButton.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { liveDateTime } from '../../../../kit/seed'
import { importLogRows } from './data'

const headers = [
  { title: '#ID', key: 'id', sortable: false },
  { title: 'File Reference', key: 'file', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Total Jobs', key: 'totalJobs', sortable: false, align: 'center' as const },
  { title: 'Completed Jobs', key: 'completedJobs', sortable: false, align: 'center' as const },
  { title: 'Created At', key: 'created', sortable: true },
  { title: 'Error Report', key: 'report', sortable: false, align: 'center' as const },
]
const sortBy = [{ key: 'created', order: 'desc' as const }]
</script>

<template>
  <CurPage title="Import Logs" eyebrow="Products · Import Logs">
    <template #actions>
      <MpSplitButton label="New Import" icon="plus" :items="[{ key: 'ftp', title: 'Import FTP' }, { key: 'upload', title: 'Upload File' }]" />
    </template>

    <CurTable :headers="headers" :items="importLogRows" title="Import Logs" :meta="`${importLogRows.length} records`" :sort-by="sortBy">
      <template #item.created="{ item }"><span class="text-no-wrap">{{ liveDateTime(new Date(item.created)) }}</span></template>
      <template #item.report="{ item }">
        <v-btn v-if="item.hasReport" icon="download" variant="text" size="small" :aria-label="`Download error report for import ${item.id}`" />
      </template>
    </CurTable>
  </CurPage>
</template>
