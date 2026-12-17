<script setup lang="ts">
// Create inbox, step 1 of 2 — live /service/:accountId/settings/inboxes/create (docs/current-app/specs/settings-inboxes.md).
// Step 2 (Support email) was not captured, so Next does nothing.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const inboxesPath = cur(`/service/${accountId}/settings/inboxes`)

const name = ref('')
const description = ref('')
const crm = ref<string | null>(null)
const CRM_OPTIONS: string[] = ['Default', 'Scooter Village', 'Scooter Village Wholesale']
const handlingOpen = ref(false)
const tab = ref('inbox')
const assignment = ref('manual')
const acknowledgement = ref(false)
const slaTime = ref('')
const slaFrame = ref<string | null>(null)
const FRAMES: string[] = ['Days', 'Hours', 'Minutes']
const signature = ref('')
const TAG_GROUPS = [{ title: 'Agent', tags: [{ key: 'AGENT_NAME', label: 'Agent Name' }] }]
const TABS = [
  { key: 'inbox', label: 'Inbox settings' },
  { key: 'rules', label: 'Ticket workflow rules' },
]
</script>

<template>
  <CurPage
    title="Create inbox"
    subtitle="Step 1 of 2 — Basics"
    :breadcrumb="[
      { title: 'Settings', to: cur(`/accounts/${accountId}/settings`) },
      { title: 'Inboxes', to: inboxesPath },
      { title: 'Create inbox' },
    ]"
  >
    <MpWizardSteps :steps="['Basics', 'Support email']" :current="1" />

    <div class="inbox-card">
      <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
        <MpFormSection title="Basics" description="Name it after what customers write about, so agents can tell at a glance where a ticket came from." />
        <v-text-field v-model="name" label="Inbox Name" />
        <MpFormSection title="Description" :headingLevel="3" />
        <v-textarea v-model="description" placeholder="Description" aria-label="Description" rows="3" />
        <v-select v-model="crm" :items="CRM_OPTIONS" label="Select CRM" />

        <v-divider />
        <MpListRow
          clickable
          title="Ticket handling"
          subtitle="How tickets in this inbox are assigned, answered, and automated"
          :aria-expanded="handlingOpen"
          @click="handlingOpen = !handlingOpen"
        >
          <template #lead><v-icon>ticket</v-icon></template>
          <template #trailing><v-icon>{{ handlingOpen ? 'chevron-up' : 'chevron-down' }}</v-icon></template>
        </MpListRow>

        <template v-if="handlingOpen">
          <MpFilterTabs v-model="tab" :tabs="TABS" ariaLabel="Ticket handling" />
          <div v-if="tab === 'inbox'" class="d-flex flex-column ga-4">
            <MpFormField label="Assignment strategy">
              <v-radio-group v-model="assignment" inline hide-details>
                <v-radio label="Manual" value="manual" />
                <v-radio value="round-robin">
                  <template #label>Round Robin<v-icon size="16" class="ml-1" aria-label="About Round Robin">info</v-icon></template>
                </v-radio>
              </v-radio-group>
            </MpFormField>
            <v-divider />
            <div>
              <v-switch v-model="acknowledgement" label="Acknowledgement Settings" hide-details />
              <div class="text-body-2 text-medium-emphasis">You can enable this after support email verification.</div>
            </div>
            <v-divider />
            <MpFormSection title="SLA Settings" description="Agent will be notified roughly 1 hour before breach time." :headingLevel="3" />
            <div class="inbox-sla">
              <v-text-field v-model="slaTime" label="SLA Breach Time" />
              <v-select v-model="slaFrame" :items="FRAMES" label="SLA Timeframe" clearable />
              <span class="text-body-2 text-no-wrap">from ticket creation</span>
            </div>
            <v-divider />
            <MpFormSection title="Signature" description="The signature supports text formatting, HTML and images." :headingLevel="3" />
            <MpRichTextArea v-model="signature" ariaLabel="Signature" :tagGroups="TAG_GROUPS" />
          </div>
          <MpEmptyState
            v-else
            icon="git-branch"
            title="Ticket workflow rules"
            description="Save this inbox first. Rules are stored on the inbox, so they can be added from the edit screen after the inbox exists."
          />
        </template>
      </v-card>
      <div class="d-flex justify-space-between mt-4">
        <v-btn variant="outlined" :to="inboxesPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" append-icon="arrow-right" :disabled="!name.trim()">Next</v-btn>
      </div>
    </div>
  </CurPage>
</template>

<style scoped>
.inbox-card {
  max-width: var(--mp-component-dialog-width-lg);
}

/* The two fields and their trailing words share the fields' box line, under the labels. */
.inbox-sla {
  display: flex;
  align-items: flex-end;
  gap: var(--mp-space-12);
}

.inbox-sla > span {
  line-height: var(--mp-component-control-height);
}
</style>
