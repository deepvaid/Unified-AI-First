<script setup lang="ts">
// Create New Campaign, step 1 — live /accounts/:accountId/campaigns/new (docs/current-app/specs/new-campaign.md).
// The older layout inside the new shell: a text link back to the list at the top left, no title bar,
// and a centred block of heading, sub-line, the two campaign types and Cancel. The heading is
// MpPageHeader's title and subtitle (CurPage has no subtitle). "Email Campaign" opens the wizard
// (`new/email`); "A/B Email Campaign" opens the A/B wizard (`new_ab_test`).
import { useRoute } from 'vue-router'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const listPath = cur(`/accounts/${String(route.params.accountId)}/campaigns`)
</script>

<template>
  <div class="cur-new-campaign">
    <div>
      <router-link class="mp-link d-inline-flex align-center ga-1" :to="listPath">
        <v-icon icon="arrow-left" size="small" />Back To Campaign Index
      </router-link>
    </div>

    <div class="cur-new-campaign__body text-center">
      <MpPageHeader title="Create New Campaign" subtitle="Select your campaign type." />
      <div class="cur-new-campaign__types">
        <MpOptionCard title="Email Campaign" icon="mail-open" :heading-level="2" :to="`${listPath}/new/email`" />
        <MpOptionCard title="A/B Email Campaign" icon="split" :heading-level="2" :to="`${listPath}/new_ab_test`" />
      </div>
      <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
    </div>
  </div>
</template>

<style scoped>
.cur-new-campaign {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.cur-new-campaign__body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-32);
  padding-block: var(--mp-space-80);
}

.cur-new-campaign__types {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-20);
  width: 100%;
  max-width: var(--mp-component-state-measureWide);
}
</style>
