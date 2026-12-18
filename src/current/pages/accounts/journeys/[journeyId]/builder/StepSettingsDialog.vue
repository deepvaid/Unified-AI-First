<script setup lang="ts">
// A step's settings, opened by double-clicking the step (docs/current-app/specs/journey-builder.md,
// "What opens on this page"). Live's centred modal: Abandoned Cart, Send Email and End as captured;
// the steps not seen live with the September record's fields; any other step says its settings were
// not captured. The buttons are live's: Save · Detach · Remove (Send Email adds Send Test, and Report
// at the far right); End has Remove only. Save keeps the values on the step in memory.
import { computed, ref, watch } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { cur } from '../../../../../paths'
import { CONTENTS as templateContents } from '../../new/template/data'
import {
  CONTENTS, LANGUAGES, LISTS, NONE, SETTINGS, WEB_STORES,
  apiRequests, cloneValues, type JourneyStep, type StepValues,
} from './data'

const open = defineModel<boolean>({ required: true })

const props = defineProps<{
  step: JourneyStep | null
  accountId: string
  journeyId: string
}>()

const emit = defineEmits<{
  save: [values: StepValues]
  detach: []
  remove: []
}>()

const type = computed(() => props.step?.type ?? '')
const emailContents = [...new Set([...CONTENTS, ...templateContents])]
const form = computed(() => SETTINGS[type.value])
const tabs = computed(() => form.value?.tabs?.map((label) => ({ label, key: label })) ?? [])
const requests = computed(() => (props.step ? apiRequests(props.accountId, props.journeyId, props.step.id) : []))

const draft = ref<StepValues>({})
// A select types its value from its items; the draft holds every kind of value, so selects read it here.
const one = (key: string) => draft.value[key] as string | undefined
const choice = (key: string) => draft.value[key] as string | string[] | undefined
const tab = ref('')
// Send Test Email is not a setting: what is typed there is not saved with the step.
const testEmails = ref('')
const listQuery = ref('')
const testLists = ref<string[]>([])
const shownLists = computed(() => LISTS.filter((name) => name.toLowerCase().includes(listQuery.value.trim().toLowerCase())))

// Live greys Send Email's Save until a value changes.
let snapshot = ''
const changed = computed(() => JSON.stringify(draft.value) !== snapshot)

watch(open, (isOpen) => {
  if (!isOpen || !props.step) return
  draft.value = cloneValues(props.step.values)
  snapshot = JSON.stringify(draft.value)
  tab.value = tabs.value[0]?.key ?? ''
  testEmails.value = ''
  listQuery.value = ''
  testLists.value = []
})

function save() {
  emit('save', cloneValues(draft.value))
  open.value = false
}
</script>

<template>
  <!-- Send Email is wider than live so its five buttons share one row. -->
  <MpDialog v-model="open" :title="type" :size="type === 'Send Email' ? 'md' : 'sm'">
    <template v-if="type === 'Abandoned Cart'" #headerActions>
      <span class="text-body-2 text-medium-emphasis">0</span>
    </template>

    <template v-if="type === 'Abandoned Cart'">
      <p class="cur-settings__text">
        The Abandoned Cart trigger is initiated when a customer leaves items in their cart but does not purchase them.
        The dropdown lets you choose which web store will trigger this Journey.
      </p>
      <p class="cur-settings__text">
        Important: This trigger only works if you have connected your Marketing Cloud account with your website that sends
        Abandoned Cart triggers to Maropost.
      </p>
      <p class="cur-settings__text">
        Learn more about <a class="mp-link" href="#" @click.prevent>Abandoned Cart Triggers</a>
      </p>
      <!-- Live's select has no label and no message line. -->
      <v-select :model-value="one('store')" @update:model-value="draft.store = $event ?? ''" :items="WEB_STORES" aria-label="Web store" hide-details class="cur-settings__store" />
    </template>

    <template v-else-if="type === 'Send Email'">
      <p class="cur-settings__text">The Send Email action enables you to send an email campaign.</p>
      <MpAlert tone="error" live="off">
        You will not be able to send emails until DNS setup is verified.
        <router-link class="mp-link font-weight-bold" :to="cur(`/accounts/${accountId}/settings`)">Verify DNS</router-link>
      </MpAlert>
      <MpFormGrid>
        <v-text-field v-model="draft.name" label="Name" />
        <v-text-field v-model="draft.subject" label="Subject" />
        <v-text-field v-model="draft.preheader" label="Preheader" />
        <v-text-field v-model="draft.fromName" label="From name" />
        <v-text-field v-model="draft.fromEmail" label="From email" />
        <v-text-field v-model="draft.replyTo" label="Reply to" />
        <v-select :model-value="one('brand')" @update:model-value="draft.brand = $event ?? ''" :items="NONE" label="Brand" />
        <div class="mp-form-grid__trailing">
          <v-select :model-value="one('content')" @update:model-value="draft.content = $event ?? ''" :items="emailContents" label="Content" />
          <v-btn icon="eye" variant="text" aria-label="Preview content" />
        </div>
        <v-checkbox v-model="draft.previewLink" label="Preview link" />
        <v-textarea v-model="draft.address" label="Address" rows="4" />
        <v-select :model-value="one('language')" @update:model-value="draft.language = $event ?? ''" :items="LANGUAGES" label="Language" />
      </MpFormGrid>
      <v-divider />
      <MpFormSection
        title="Send Test Email"
        description="Select contacts to send test email. You can send test email to a maximum 10 emails and a total of 20 contacts in the list(s) added."
      />
      <MpFormGrid>
        <v-text-field v-model="testEmails" label="Email" placeholder="Comma Seperated Emails" />
        <v-text-field v-model="listQuery" label="Lists" placeholder="Search list" />
      </MpFormGrid>
      <v-card flat border rounded="lg" class="mp-card-inset mp-card-inset--compact">
        <v-checkbox
          v-for="name in shownLists"
          :key="name"
          v-model="testLists"
          :value="name"
          :label="name"
          density="compact"
          hide-details
          class="cur-settings__list"
        />
      </v-card>
    </template>

    <template v-else-if="type === 'End'">
      <p class="cur-settings__text text-center">
        This ends the Journey. Your customers will exit the Journey now. Having multiple end points helps you know which
        branch each contact finished the Journey.
      </p>
      <div class="d-flex justify-center">
        <v-btn variant="outlined" @click="emit('remove')">Remove</v-btn>
      </div>
    </template>

    <template v-else-if="form">
      <p v-if="form.intro" class="cur-settings__text">{{ form.intro }}</p>
      <MpFilterTabs v-if="tabs.length" v-model="tab" :tabs="tabs" :ariaLabel="`${type} settings`" />
      <template v-if="!tabs.length || tab === tabs[0]?.key">
        <template v-if="form.requests">
          <p class="cur-settings__text">Use any of the following POST requests to trigger journey</p>
          <code v-for="request in requests" :key="request" class="cur-settings__request">{{ request }}</code>
        </template>
        <MpFormGrid v-else :cols="form.cols ?? 1">
          <template v-for="field in form.fields" :key="field.key">
            <v-select
              v-if="field.kind === 'select'"
              :model-value="choice(field.key)"
              @update:model-value="draft[field.key] = $event"
              :items="field.items"
              :label="field.label"
              :multiple="field.multiple"
            />
            <v-text-field v-else-if="field.kind === 'number'" v-model.number="draft[field.key]" type="number" :label="field.label" />
            <v-text-field v-else-if="field.kind === 'text'" v-model="draft[field.key]" :label="field.label" :aria-label="field.ariaLabel" />
            <v-textarea v-else-if="field.kind === 'textarea'" v-model="draft[field.key]" :label="field.label" rows="3" />
            <v-checkbox v-else-if="field.kind === 'checkbox'" v-model="draft[field.key]" :label="field.label" />
            <!-- Live's SMS / MMS choice has no label of its own. -->
            <v-radio-group v-else v-model="draft[field.key]" inline :aria-label="field.label" hide-details>
              <v-radio v-for="item in field.items" :key="item" :label="item" :value="item" />
            </v-radio-group>
          </template>
        </MpFormGrid>
      </template>
      <p v-else class="cur-settings__text">This step's settings were not captured from the live app.</p>
    </template>

    <p v-else class="cur-settings__text">This step's settings were not captured from the live app.</p>

    <template v-if="type !== 'End'" #footer>
      <div class="d-flex flex-wrap ga-2 w-100">
        <v-btn color="primary" variant="flat" :disabled="type === 'Send Email' && !changed" @click="save">Save</v-btn>
        <v-btn variant="outlined" @click="emit('detach')">Detach</v-btn>
        <v-btn variant="outlined" @click="emit('remove')">Remove</v-btn>
        <template v-if="type === 'Send Email'">
          <v-btn variant="outlined" disabled>Send Test</v-btn>
          <v-btn variant="outlined" class="ms-auto" disabled>Report</v-btn>
        </template>
      </div>
    </template>
  </MpDialog>
</template>

<style scoped>
.cur-settings__text {
  margin: 0;
}

.cur-settings__store {
  max-width: var(--mp-component-toolbar-searchMinWidth);
}

/* Live lists them in small type. */
.cur-settings__list :deep(.v-label) {
  font-size: var(--mp-fontSize-12);
}

.cur-settings__request {
  font-size: var(--mp-fontSize-12);
  overflow-wrap: anywhere;
}
</style>
