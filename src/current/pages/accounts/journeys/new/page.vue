<script setup lang="ts">
// Journey Selection — live /accounts/:accountId/journeys/new (docs/current-app/specs/journeys.md, "NEW JOURNEY").
// The older layout: a two-level breadcrumb, the title, "Select your Journey Experience" with Build with AI,
// seven option cards in a grid and Cancel. The cards open what live opens on a click, which was not captured.
import { useRoute } from 'vue-router'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const listPath = cur(`/accounts/${String(route.params.accountId)}/journeys`)

const options = [
  { title: 'Create from scratch', icon: 'pencil', isNew: false, description: 'Build a journey from scratch in the Journey builder' },
  { title: 'Welcome', icon: 'users', isNew: true, description: 'Greet new subscribers with an email series that provides an introduction to your business. Tell your subscribers the story of your business and help them see the value in remaining subscribed.' },
  { title: 'Abandoned Cart', icon: 'shopping-cart', isNew: true, description: 'Send emails to customers who have left your products in their cart. Convince them to continue their transaction by reminding them of what they were trying to purchase.' },
  { title: 'Nurture', icon: 'lightbulb', isNew: true, description: 'Provide your contacts that are already interested in your products with additional incentives and benefits from continued subscription.' },
  { title: 'Advocacy', icon: 'refresh-cw', isNew: true, description: 'Send our relevant updates, promotions and discount codes to customers that have purchased products multiple times.' },
  { title: 'Email Re-Engagement', icon: 'gauge', isNew: true, description: 'Re-engage with customers who have been inactive for over 90 days. Provide them with promotions and updates relevant to your brand to help them get interested again.' },
  { title: 'Lapsed Buyer', icon: 'user', isNew: true, description: 'Connect with contacts that have purchased in the past, but have not purchased recently. Encourage them by showing new products or special coupons.' },
]
</script>

<template>
  <CurPage
    title="Journey Selection"
    :breadcrumb="[{ title: 'My Journeys', to: listPath }, { title: 'Journey Selection' }]"
  >
    <div class="d-flex align-center ga-4">
      <span>Select your Journey Experience</span>
      <v-btn color="success" variant="flat" prepend-icon="network">Build with AI</v-btn>
    </div>

    <div class="cur-journey-options">
      <MpOptionCard v-for="option in options" :key="option.title" :title="option.title" :description="option.description" :icon="option.icon" :heading-level="2">
        <template v-if="option.isNew" #title-append>
          <MpStatusChip status="New" type="general" size="sm" />
        </template>
      </MpOptionCard>
    </div>

    <div>
      <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
    </div>
  </CurPage>
</template>

<style scoped>
.cur-journey-options {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mp-space-16);
}
</style>
