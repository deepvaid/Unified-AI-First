<script setup lang="ts">
// Log Inspector — live /accounts/:accountId/get_logs (docs/current-app/specs/log-inspector.md).
// A legacy page: no title, a search row, then a table that is empty on the account.
import { ref } from 'vue'
import CurTable from '../../../kit/CurTable.vue'

const headers = [
  { title: 'Log Type', key: 'logType' },
  { title: 'Log Subtype', key: 'logSubtype' },
  { title: 'Message', key: 'message' },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Remote IP', key: 'remoteIp', sortable: false },
  { title: 'Created At', key: 'createdAt' },
  { title: 'Payload', key: 'payload', sortable: false },
]
const FIELDS: string[] = ['All', 'Campaign Name', 'Created At', 'Email', 'Log Type', 'Log Subtype', 'Message', 'Remote IP']
const field = ref('All')
const text = ref('')
</script>

<template>
  <div class="cur-logs">
    <h1 class="d-sr-only">Log Inspector</h1>
    <div class="cur-logs__bar d-flex align-center justify-end ga-2">
      <!-- no label and no message line: it is a toolbar control, as live draws it -->
      <v-select v-model="field" :items="FIELDS" aria-label="Search field" hide-details class="cur-logs__field" />
      <v-text-field v-model="text" aria-label="Search text" hide-details class="cur-logs__text" />
      <v-btn color="primary" variant="flat">Search</v-btn>
    </div>
    <CurTable :headers="headers" :items="[]" empty-text="No data found" hide-default-footer />
  </div>
</template>

<style scoped>
.cur-logs {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.cur-logs__field {
  max-width: var(--mp-component-toolbar-searchMinWidth);
}

.cur-logs__text {
  max-width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
