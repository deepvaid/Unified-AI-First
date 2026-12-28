<script setup lang="ts">
// Create New Campaign, step 1 — live /accounts/:accountId/campaigns/new (docs/current-app/specs/new-campaign.md).
// In the target app's way: the trail as the eyebrow with live's "Back To Campaign Index" as the back link,
// the heading and sub-line, the two campaign types and Cancel. The types are live's large cards, its own
// drawing over the name (product owner, 28 Dec 2026). "Email Campaign" opens the wizard (`new/email`);
// "A/B Email Campaign" opens the A/B wizard (`new_ab_test`).
import { useRoute } from 'vue-router'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import CampaignArt from './CampaignArt.vue'

const route = useRoute()
const listPath = cur(`/accounts/${String(route.params.accountId)}/campaigns`)

const TYPES = [
  { art: 'email', title: 'Email Campaign', to: `${listPath}/new/email` },
  { art: 'ab', title: 'A/B Email Campaign', to: `${listPath}/new_ab_test` },
] as const
</script>

<template>
  <CurPage title="Create New Campaign" subtitle="Select your campaign type." eyebrow="Email Campaigns · Create New Campaign" :back-to="listPath">
    <div class="cur-new-campaign__types">
      <v-card v-for="type in TYPES" :key="type.art" flat border rounded="lg" :to="type.to" class="cur-new-campaign__type">
        <CampaignArt :type="type.art" />
        <h2 class="cur-new-campaign__name">{{ type.title }}</h2>
      </v-card>
    </div>
    <div><v-btn variant="outlined" :to="listPath">Cancel</v-btn></div>
  </CurPage>
</template>

<style scoped>
.cur-new-campaign__types {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-16);
  max-width: var(--mp-component-dialog-width-sm);
}

/* Square, the drawing over the name; hover and focus are the option card's. */
.cur-new-campaign__type {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--mp-component-card-gap);
  aspect-ratio: 1;
  padding: var(--mp-component-card-paddingCompact);
  text-align: center;
  transition: border-color 0.15s;
}

.cur-new-campaign__type:hover {
  border-color: var(--border-hover);
}

.cur-new-campaign__type:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.cur-new-campaign__name {
  margin: 0;
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
