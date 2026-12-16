<script setup lang="ts">
// Process Queue — live /accounts/:accountId/process-queue (docs/current-app/specs/process-queue.md).
// A Back link, the title and its sentence, Refresh Page, and one table card. Empty on the account:
// live's "No data available". Refresh Page reloads the list, which here is the same empty list.
import { useRouter } from 'vue-router'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'

const router = useRouter()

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
  <div class="d-flex flex-column ga-1">
    <div>
      <v-btn variant="text" prepend-icon="arrow-left" @click="router.back()">Back</v-btn>
    </div>
    <CurPage
      title="Process Queue"
      subtitle="The Process queue shows on-going processes, such as scheduled campaigns that have not been sent and imports or exports within the system. Processes will disappear once completed."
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
  </div>
</template>
