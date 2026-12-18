<script setup lang="ts">
// Journey Templates — live /accounts/:accountId/journeys/new/template (docs/current-app/specs/journey-selection.md;
// the September record docs/rebuild/new-journey/AUDIT.md §2). Reached only from a template dialog's
// Create on Journey Selection, which hands over the template in memory; loaded by address without
// it, the page goes back to Journey Selection, as live's does. Two steps under a numbers-only
// stepper: the journey's settings, then the template's setup with its flow on the right. Both stay
// mounted, so Back finds the first step as it was left.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import JourneySettingsForm from '../JourneySettingsForm.vue'
import TemplateFlow from '../TemplateFlow.vue'
import { blankSettings, templateNamed } from '../data'
import { FLOWS } from '../flows'
import { takeJourney } from '../picked'
import { journeysFor } from '../../visit'
import type { JourneyGraph } from '../../[journeyId]/builder/data'
import TemplateSetup from './TemplateSetup.vue'
import { TEMPLATE_SETUP } from './data'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/journeys`)
const selectionPath = `${listPath}/new`
const crumbs = [
  { title: 'My Journeys', to: listPath },
  { title: 'Journey Selection', to: selectionPath },
  { title: 'Journey Templates' },
]

const template = templateNamed(takeJourney(accountId))
if (!template) void router.replace(selectionPath)

/** Live's stepper shows the two numbers and no labels. */
const STEPS = ['', '']
const step = ref(1)
const settings = ref(blankSettings())
const settingsValid = ref<boolean | null>(null)

function finish(graph: JourneyGraph) {
  const id = journeysFor(accountId).create(settings.value, graph)
  void router.push(`${listPath}/${id}/builder`)
}

const title = computed(() => `${step.value === 1 ? 'Settings' : 'Setup'} for ${template?.title} Journey`)
const subtitle = computed(() => (step.value === 1 ? 'Enter the details of your Journey.' : TEMPLATE_SETUP[template?.slug ?? '']?.description))

// Each step opens at its top, as live's slide-in does.
watch(step, () => window.scrollTo({ top: 0 }))
</script>

<template>
  <CurPage v-if="template" :title="title" :subtitle="subtitle" :breadcrumb="crumbs">
    <template #above-title>
      <MpWizardSteps :steps="STEPS" :current="step" />
    </template>
    <template v-if="step === 2" #actions>
      <TemplateFlow :flow="FLOWS[template.slug]!" :title="template.title" class="cur-template-wizard__flow" />
    </template>

    <div v-show="step === 1" class="cur-template-wizard__column">
      <JourneySettingsForm v-model="settings" v-model:valid="settingsValid" />
      <div class="d-flex ga-2">
        <v-btn variant="outlined" :to="selectionPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!settingsValid" @click="step = 2">Next</v-btn>
      </div>
    </div>

    <div v-show="step === 2" class="cur-template-wizard__column">
      <TemplateSetup :slug="template.slug" @back="step = 1" @finish="finish" />
    </div>
  </CurPage>
</template>

<style scoped>
.cur-template-wizard__column {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
  max-width: var(--mp-component-dialog-width-lg);
}

/* Live's thumbnail of the flow, beside the title. */
.cur-template-wizard__flow {
  width: min(100%, calc(var(--mp-space-80) * 5));
}
</style>
