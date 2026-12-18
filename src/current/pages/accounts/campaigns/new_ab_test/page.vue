<script setup lang="ts">
// New A/B Campaign — live /accounts/:accountId/campaigns/new_ab_test
// (docs/current-app/specs/ab-campaign-wizard.md), in the target app's wizard frame, as New Email
// Campaign is. Save, Send now and Schedule campaign add the campaign to Email Campaigns for the visit;
// nothing is sent.
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpWizardShell from '@/components/MpWizardShell.vue'
import MpWizardStepCard from '@/components/MpWizardStepCard.vue'
import { cur } from '../../../../paths'
import { contactsIn } from '../new/email/data'
import { useCampaignDraft } from '../useCampaignDraft'
import InformationStep from './InformationStep.vue'
import SplitGroupsStep from './SplitGroupsStep.vue'
import { STEPS, newForm } from './data'

const router = useRouter()
const accountId = String(useRoute().params.accountId)
const list = cur(`/accounts/${accountId}/campaigns`)

const step = ref(1)
const form = reactive(newForm())
const { dirty, keep, save, savedNote, guard } = useCampaignDraft(form, () => ({ kind: 'ab', contacts: contactsIn(form.lists, form.segments) }))

/** Why the way on waits; live only greys the button. */
const waitingFor = computed(() => {
  if (step.value === 1) {
    if (![form.name, form.fromEmail, form.replyTo].every((value) => value.trim())) return 'Add a name, From Email and Reply To'
    return form.lists.length + form.segments.length ? undefined : 'Select a list or segment'
  }
  if (!form.criteria) return 'Choose the winning criteria'
  if (form.groups.length < 2) return 'Two or more groups are required'
  if (!form.groups.every((g) => g.name && g.content && g.subject && g.fromName && g.size && g.date && g.time)) return 'Fill in every split group'
  return form.groups.reduce((sum, g) => sum + Number(g.size), 0) > 100 ? 'Group sizes add up to more than 100%' : undefined
})
function finish(status: 'Sent' | 'Scheduled') {
  keep(status)
  router.push(list)
}
</script>

<template>
  <MpWizardShell :key="step" title="New A/B Campaign" eyebrow="Email Campaigns" :steps="STEPS" :current="step" :clickable="false" :back-to="list" :hint="waitingFor ?? savedNote">
    <MpWizardStepCard :title="STEPS[step - 1] ?? ''">
      <InformationStep v-if="step === 1" :form="form" />
      <SplitGroupsStep v-else :form="form" />
    </MpWizardStepCard>

    <template #footerStart>
      <v-btn v-if="step === 1" variant="text" prepend-icon="arrow-left" :to="`${list}/new`">Back</v-btn>
      <v-btn v-else variant="text" prepend-icon="arrow-left" @click="step = 1">Back</v-btn>
    </template>
    <template #footer>
      <v-btn v-if="step === 1" color="primary" variant="flat" :disabled="!!waitingFor" @click="step = 2">Next</v-btn>
      <template v-else>
        <v-btn variant="outlined" prepend-icon="save" :disabled="!dirty" @click="save">Save</v-btn>
        <v-btn variant="outlined" :disabled="!!waitingFor" @click="finish('Sent')">Send now</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!!waitingFor" @click="finish('Scheduled')">Schedule campaign</v-btn>
      </template>
    </template>
  </MpWizardShell>
  <MpConfirmDialog v-model="guard.confirmLeave.value" danger :title="guard.leaveTitle" :message="guard.leaveMessage" :confirm-label="guard.leaveConfirmLabel" @confirm="guard.discardAndLeave" />
</template>
