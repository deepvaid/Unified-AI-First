<script setup lang="ts">
// New Email Campaign — live /accounts/:accountId/campaigns/new/email
// (docs/current-app/specs/email-campaign-wizard.md). The eyebrow, the four-step indicator and six
// screens, Spam Check sharing step 3 and Review step 4, as live. Live has no page title: each
// screen's heading is the h1. Everything stays in the browser; nothing is saved or sent.
import { reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import MpBreadcrumb from '@/components/transitional/MpBreadcrumb.vue'
import { cur } from '../../../../../paths'
import ContactsStep from './ContactsStep.vue'
import ContentStep from './ContentStep.vue'
import DetailsStep from './DetailsStep.vue'
import ReviewStep from './ReviewStep.vue'
import ScheduleStep from './ScheduleStep.vue'
import SpamCheckStep from './SpamCheckStep.vue'
import { STEP_OF, STEPS, newForm, type Screen } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const crumbs = [
  { title: 'Email Campaigns', to: cur(`/accounts/${accountId}/campaigns`) },
  { title: 'New Email Campaign' },
]
const chooserPath = cur(`/accounts/${accountId}/campaigns/new`)

const screen = ref<Screen>('details')
const form = reactive(newForm())
// Each screen opens at its top, as a new page would.
watch(screen, () => window.scrollTo({ top: 0 }))
</script>

<template>
  <div class="cur-email">
    <MpBreadcrumb :items="crumbs" />
    <div class="d-flex justify-center">
      <MpWizardSteps :steps="STEPS" :current="STEP_OF[screen]" />
    </div>

    <div class="cur-email__column">
      <DetailsStep v-if="screen === 'details'" :form="form" :back-to="chooserPath" @go="screen = $event" />
      <ContactsStep v-else-if="screen === 'contacts'" :form="form" @go="screen = $event" />
      <ContentStep v-else-if="screen === 'content'" :form="form" @go="screen = $event" />
      <SpamCheckStep v-else-if="screen === 'spam'" @go="screen = $event" />
      <ScheduleStep v-else-if="screen === 'schedule'" :form="form" @go="screen = $event" />
      <ReviewStep v-else :form="form" @go="screen = $event" />
    </div>
  </div>
</template>

<style scoped>
.cur-email {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
}

/* Live's one column, centred, with room on its right for the ⓘ that hang past it. */
.cur-email__column {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
  width: 100%;
  max-width: calc(var(--mp-space-80) * 10.5);
  margin-inline: auto;
  padding-block-start: var(--mp-space-16);
}

/* A field row with its ⓘ: the ⓘ hangs outside the column's right edge, as live's does, so every
   field's right edge stays on the column's. */
.cur-email__column :deep(.cur-email-hang) {
  margin-inline-end: calc(-1 * (var(--mp-component-control-height) + var(--mp-component-field-groupGap)));
}
</style>
