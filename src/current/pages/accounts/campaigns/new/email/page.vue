<script setup lang="ts">
// New Email Campaign — live /accounts/:accountId/campaigns/new/email
// (docs/current-app/specs/email-campaign-wizard.md), in the target app's wizard frame (MpWizardShell:
// the title and live's four steps in a band, the step's fields on a card, the buttons in a band that
// stays in view). Six screens, Spam Check sharing step 3 and Review step 4, as live; live's buttons,
// in live's words. Save, Send Now and Schedule add the campaign to Email Campaigns for the visit;
// nothing is sent.
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpWizardShell from '@/components/MpWizardShell.vue'
import MpWizardStepCard from '@/components/MpWizardStepCard.vue'
import { cur } from '../../../../../paths'
import { useCampaignDraft } from '../../useCampaignDraft'
import ContactsStep from './ContactsStep.vue'
import ContentStep from './ContentStep.vue'
import DetailsStep from './DetailsStep.vue'
import ReviewStep from './ReviewStep.vue'
import ScheduleStep from './ScheduleStep.vue'
import SpamCheckStep from './SpamCheckStep.vue'
import { STEPS, STEP_OF, audienceOf, contactsIn, isDated, newForm, type Screen } from './data'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const list = cur(`/accounts/${accountId}/campaigns`)
const chooser = cur(`/accounts/${accountId}/campaigns/new`)

const screen = ref<Screen>('details')
const form = reactive(newForm())

const HEADS: Record<Screen, { title: string; text: string }> = {
  details: { title: 'Campaign Details', text: 'Enter the details of your campaign.' },
  contacts: { title: 'Contacts', text: 'Select the contacts to which the campaign must be sent.' },
  content: { title: 'Content', text: 'Select the content for your campaign.' },
  spam: { title: 'Spam Check', text: 'Identify deliverability issues that could impact campaign performance.' },
  schedule: { title: 'Schedule', text: 'Select a method for scheduling your campaign.' },
  review: { title: 'Review', text: 'Final review for your campaign.' },
}
const ORDER: Screen[] = ['details', 'contacts', 'content', 'spam', 'schedule', 'review']
const next = computed(() => ORDER[ORDER.indexOf(screen.value) + 1])
const before = computed(() => ORDER[ORDER.indexOf(screen.value) - 1])
/** Live's words for the way on. */
const NEXT_LABEL: Partial<Record<Screen, string>> = { content: 'Spam Check', schedule: 'Review' }

/** Why the way on waits; live only greys the button. */
const waitingFor = computed(() => {
  if (screen.value === 'details' && !(form.name.trim() && form.subject.trim())) return 'Add a campaign name and a subject'
  if (screen.value === 'contacts' && !audienceOf(form)) return 'Select a list, segment or table'
  if (screen.value === 'content' && !form.content) return 'Choose a content'
  if (screen.value === 'schedule' && !form.method) return 'Choose how to schedule it'
  if (screen.value === 'schedule' && isDated(form.method) && !(form.date && form.time)) return 'Choose a date and time'
  if (screen.value === 'schedule' && form.method === 'Recurring' && !(form.recurrence === 'week' ? form.weekdays.length : form.repeatUnit)) return 'Choose when it repeats'
  return undefined
})

const { dirty, keep, save, savedNote, guard } = useCampaignDraft(form, () => ({
  kind: form.method === 'Recurring' ? 'recurring' : 'regular', contacts: contactsIn(form.lists, form.segments, form.tables),
}))
const sendNow = computed(() => form.method === 'Send Now')
function finish() {
  keep(sendNow.value ? 'Sent' : 'Scheduled')
  router.push(list)
}
</script>

<template>
  <MpWizardShell :key="screen" title="New Email Campaign" eyebrow="Email Campaigns" :steps="STEPS" :current="STEP_OF[screen]" :clickable="false" :back-to="list" :hint="waitingFor ?? savedNote">
    <MpWizardStepCard :title="HEADS[screen].title" :description="HEADS[screen].text">
      <DetailsStep v-if="screen === 'details'" :form="form" />
      <ContactsStep v-else-if="screen === 'contacts'" :form="form" />
      <ContentStep v-else-if="screen === 'content'" :form="form" />
      <SpamCheckStep v-else-if="screen === 'spam'" />
      <ScheduleStep v-else-if="screen === 'schedule'" :form="form" />
      <ReviewStep v-else :form="form" @go="screen = $event" />
    </MpWizardStepCard>

    <template #footerStart>
      <v-btn v-if="before" variant="text" prepend-icon="arrow-left" @click="screen = before">Back</v-btn>
      <v-btn v-else variant="text" prepend-icon="arrow-left" :to="chooser">Back</v-btn>
    </template>
    <template #footer>
      <v-btn v-if="['contacts', 'content', 'schedule'].includes(screen)" variant="outlined" prepend-icon="save" :disabled="!audienceOf(form) || !dirty" @click="save">Save</v-btn>
      <v-btn v-if="next" color="primary" variant="flat" :disabled="!!waitingFor" @click="screen = next">{{ NEXT_LABEL[screen] ?? 'Next' }}</v-btn>
      <v-btn v-else color="primary" variant="flat" @click="finish">{{ sendNow ? 'Send Now' : 'Schedule' }}</v-btn>
    </template>
  </MpWizardShell>
  <MpConfirmDialog v-model="guard.confirmLeave.value" danger :title="guard.leaveTitle" :message="guard.leaveMessage" :confirm-label="guard.leaveConfirmLabel" @confirm="guard.discardAndLeave" />
</template>
