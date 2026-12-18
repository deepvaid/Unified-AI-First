<script setup lang="ts">
// Create New Campaign, step 1 — live /accounts/:accountId/campaigns/new (docs/current-app/specs/new-campaign.md).
// In the target app's way: the trail as the eyebrow with live's "Back To Campaign Index" as the back link,
// the heading and sub-line, the two campaign types and Cancel. "Email Campaign" opens the wizard
// (`new/email`); "A/B Email Campaign" opens the A/B wizard (`new_ab_test`).
import { useRoute } from 'vue-router'
import MpOptionCard from '@/components/MpOptionCard.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const listPath = cur(`/accounts/${String(route.params.accountId)}/campaigns`)
</script>

<template>
  <CurPage title="Create New Campaign" subtitle="Select your campaign type." eyebrow="Email Campaigns · Create New Campaign" :back-to="listPath">
    <div class="cur-new-campaign__types">
      <MpOptionCard title="Email Campaign" icon="mail-open" :heading-level="2" :to="`${listPath}/new/email`" />
      <MpOptionCard title="A/B Email Campaign" icon="split" :heading-level="2" :to="`${listPath}/new_ab_test`" />
    </div>
    <div><v-btn variant="outlined" :to="listPath">Cancel</v-btn></div>
  </CurPage>
</template>

<style scoped>
.cur-new-campaign__types {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-16);
  max-width: var(--mp-component-dialog-width-md);
}
</style>
