<script setup lang="ts">
// Background jobs (live's "Process Queue") — live /accounts/:accountId/process-queue (docs/current-app/specs/process-queue.md).
// The title with live's Back as its back link, its sentence, Refresh Page, and one table card. Empty on the account:
// live's "No data available". Refresh Page reloads the list, which here is the same empty list.
import { useRoute } from 'vue-router'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'

const accountId = String(useRoute().params.accountId)

// Live's Back goes one step back in history; the design system's back link does the same through the
// router's record of the previous page, or opens the dashboard when there is none in /current.
const previous = (window.history.state as { back?: unknown } | null)?.back
const backTo = typeof previous === 'string' && previous.startsWith(cur('/')) ? previous : cur(`/accounts/${accountId}/dashboard`)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Description', key: 'description', sortable: false },
  { title: 'Type', key: 'type', sortable: false },
  { title: 'Enqueued At', key: 'enqueuedAt', sortable: false },
  { title: 'Processing Time', key: 'processingTime', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
]
const items: Record<string, string>[] = []
</script>

<template>
  <CurPage
    title="Background jobs"
    :back-to="backTo"
    subtitle="Background jobs are on-going processes, such as scheduled campaigns that have not been sent and imports or exports within the system. They disappear once completed."
  >
    <template #actions>
      <v-btn variant="outlined">Refresh Page</v-btn>
    </template>

    <CurTable :headers="headers" :items="items" empty-text="No data available">
      <template #header.enqueuedAt="{ column }">
        <span class="d-inline-flex align-center ga-1">{{ column.title }}<v-icon size="14" aria-hidden="true">info</v-icon></span>
      </template>
      <template #header.processingTime="{ column }">
        <span class="d-inline-flex align-center ga-1">{{ column.title }}<v-icon size="14" aria-hidden="true">info</v-icon></span>
      </template>
    </CurTable>
  </CurPage>
</template>
