<script setup lang="ts">
// Recurring Campaign Reports — live /accounts/:accountId/reports/recurring_campaign_report
// (docs/current-app/specs/recurring-campaign-reports.md). Empty on the live account.
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'

const headers = [
  { title: '', key: 'expand', sortable: false },
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Sent', key: 'sent', sortable: false, align: 'end' as const },
  { title: 'Delivered', key: 'delivered', sortable: false, align: 'end' as const },
  { title: 'Opens', key: 'opens', sortable: false, align: 'end' as const },
  { title: 'Clicks', key: 'clicks', sortable: false, align: 'end' as const },
  { title: 'Bounces', key: 'bounces', sortable: false, align: 'end' as const },
  { title: 'Total Revenue', key: 'revenue', sortable: false, align: 'end' as const },
]
const items: Record<string, unknown>[] = []
</script>

<template>
  <CurPage title="Recurring Campaign Reports" eyebrow="My Recurring Campaign Reports">
    <CurTable :headers="headers" :items="items" title="Recurring Campaign Reports" meta="0 records" empty-text="No recurring campaign reports found." />
  </CurPage>
</template>
