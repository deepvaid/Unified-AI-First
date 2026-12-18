<script setup lang="ts">
// New Custom Report Type — live /accounts/:accountId/analytics/custom_reports/new (docs/current-app/specs/custom-reports.md).
// In the target app's way: the trail as the eyebrow with live's Back as the back link, the heading and
// sub-line, five report types and Cancel. The types lead to the report builder, which was not captured,
// so they are plain action cards.
import { useRoute } from 'vue-router'
import MpOptionCard from '@/components/MpOptionCard.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'

const listPath = cur(`/accounts/${String(useRoute().params.accountId)}/analytics/custom_reports`)

const types = [
  { title: 'Email Campaign', icon: 'mail', description: 'Create reports for all email campaigns, journeys and transactional emails.' },
  { title: 'SMS Campaign', icon: 'message-square', description: 'Create custom reports for all sms campaigns.' },
  { title: 'SMS Message', icon: 'message-circle', description: 'Create report to see individual outbound and inbound SMS messages.' },
  { title: 'Deliverability', icon: 'inbox', description: 'Create report to assess the success of your campaigns based on deliverability.' },
  { title: 'Growth & Attrition', icon: 'trending-up', description: 'Create report to see how your lists have changed over a period of time.' },
]
</script>

<template>
  <CurPage
    title="New Custom Report Type"
    subtitle="Select the type of report you would like to create."
    eyebrow="Custom Reports · New Custom Report Type"
    :back-to="listPath"
  >
    <div class="cur-new-report__types">
      <MpOptionCard v-for="type in types" :key="type.title" :title="type.title" :description="type.description" :icon="type.icon" :heading-level="2" />
    </div>
    <div><v-btn variant="outlined" :to="listPath">Cancel</v-btn></div>
  </CurPage>
</template>

<style scoped>
.cur-new-report__types {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--mp-space-16);
}
</style>
