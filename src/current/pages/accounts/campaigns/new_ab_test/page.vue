<script setup lang="ts">
// New A/B Campaign — live /accounts/:accountId/campaigns/new_ab_test
// (docs/current-app/specs/ab-campaign-wizard.md). The older layout inside the new shell: a text
// breadcrumb, a two-number stepper without labels, one wide column, two steps. Live has no page
// title: each step's heading is the h1. Everything stays in the browser; nothing is saved or sent.
import { reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import MpBreadcrumb from '@/components/transitional/MpBreadcrumb.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import { cur } from '../../../../paths'
import InformationStep from './InformationStep.vue'
import SplitGroupsStep from './SplitGroupsStep.vue'
import { STEPS, newForm } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const crumbs = [
  { title: 'Email Campaigns', to: cur(`/accounts/${accountId}/campaigns`) },
  { title: 'New A/B Campaign' },
]
const chooserPath = cur(`/accounts/${accountId}/campaigns/new`)
setPageTitle('New A/B Campaign')

const step = ref(1)
const form = reactive(newForm())
// Each step opens at its top, as a new page would.
watch(step, () => window.scrollTo({ top: 0 }))
</script>

<template>
  <div class="cur-ab">
    <MpBreadcrumb :items="crumbs" />
    <div class="d-flex justify-center">
      <MpWizardSteps :steps="STEPS" :current="step" />
    </div>

    <div class="cur-ab__column">
      <InformationStep v-if="step === 1" :form="form" :back-to="chooserPath" @next="step = 2" />
      <SplitGroupsStep v-else :form="form" @back="step = 1" />
    </div>
  </div>
</template>

<style scoped>
.cur-ab {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
}

/* Live's one wide column (about 990 of the frame's 1280), centred. */
.cur-ab__column {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
  width: 100%;
  max-width: calc(var(--mp-space-80) * 12.5);
  margin-inline: auto;
}
</style>
