<script setup lang="ts">
// Log Inspector — live /accounts/:accountId/get_logs (docs/current-app/specs/log-inspector.md).
// A legacy page: no title, then a table card, empty on the account, with live's search row in its head.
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
    <CurTable :headers="headers" :items="[]" empty-text="No data found" hide-default-footer>
      <template #actions>
        <!-- no label and no message line: it is a toolbar control, as live draws it -->
        <v-select v-model="field" :items="FIELDS" aria-label="Search field" hide-details class="cur-logs__field" />
        <v-text-field v-model="text" aria-label="Search text" hide-details class="cur-logs__text" />
        <v-btn color="primary" variant="flat">Search</v-btn>
      </template>
    </CurTable>
  </div>
</template>

<style scoped>
.cur-logs {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.cur-logs__field,
.cur-logs__text {
  flex: 0 0 var(--mp-component-toolbar-searchMinWidth);
  width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
