<script setup lang="ts">
// Custom Reports — live /accounts/:accountId/analytics/custom_reports (docs/current-app/specs/custom-reports.md).
// Empty on the live account: New Report, and a table card with the type select in its head, saying "No records found".
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'

const accountId = String(useRoute().params.accountId)
const TYPES = ['All', 'Campaign Based', 'SMS Report', 'SMS Message', 'Deliverability', 'Growth & Attrition']
const type = ref('All')

const headers = [
  { title: 'Name', key: 'name' },
  { title: 'Type', key: 'type' },
  { title: 'Status', key: 'status' },
  { title: 'Updated At', key: 'updatedAt' },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Custom Reports" eyebrow="Custom Reports">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/analytics/custom_reports/new`)">New Report</v-btn>
    </template>

    <CurTable :headers="headers" :items="[]" title="Custom Reports" meta="0 records" empty-text="No records found">
      <template #actions>
        <!-- No label on live and no message line under it, so aria-label and hide-details. -->
        <v-select v-model="type" :items="TYPES" aria-label="Report type" hide-details class="cur-head-select" />
      </template>
    </CurTable>
  </CurPage>
</template>

<style scoped>
.cur-head-select {
  flex: 0 0 var(--mp-component-toolbar-searchMinWidth);
  width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
