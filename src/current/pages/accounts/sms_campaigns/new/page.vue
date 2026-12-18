<script setup lang="ts">
// New Text Campaign: Compose — live /accounts/:accountId/sms_campaigns/new (docs/current-app/specs/sms-compose.md).
// The "Text Campaign · New Campaign" trail as the eyebrow with a back link and its last level as the
// title, the Compose / Send stepper, the Message and Settings tabs, then Back and Next. The Message tab's From number, Contact
// Tags and Keywords open as live; Keywords' "Add New Keyword" opens the keyword drawer. The phone
// preview beside the form has no design-system part and is left out (docs/current-app/gaps.md).
// Back returns to Text Campaigns; nothing sends.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import { ANALYTICS_PARAMETERS, CONTACT_TAGS, FROM_NUMBERS } from './data'
import KeywordDrawer from './KeywordDrawer.vue'

const route = useRoute()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/sms_campaigns`)
const crumbs = [{ title: 'Text Campaign', to: listPath }, { title: 'New Campaign' }]
const compliancePath = cur(`/accounts/${accountId}/settings/sms-compliance-settings`)

const STEPS = ['Compose', 'Send']
const tab = ref('message')
const TABS = [
  { label: 'Message', key: 'message' },
  { label: 'Settings', key: 'settings' },
]

const name = ref('')
// Live keeps SMS selected when MMS or RCS is clicked on this account, so the choice never moves.
const CHANNEL = 'SMS'
const CHANNELS = [
  { value: 'SMS', label: 'SMS' },
  { value: 'MMS', label: 'MMS' },
  { value: 'RCS', label: 'RCS' },
]
const fromNumber = ref<string | null>(FROM_NUMBERS[0] ?? null)
const message = ref('')
const clickTracking = ref(false)
const segments = computed(() => Math.max(1, Math.ceil(message.value.length / 160)))
const testPhone = ref('')
const canNext = computed(() => !!name.value.trim() && !!message.value.trim())

const tagsOpen = ref(false)
const tagSearch = ref('')
const visibleTags = computed(() => {
  const query = tagSearch.value.trim().toLowerCase()
  return CONTACT_TAGS.filter((tag) => tag.toLowerCase().includes(query))
})
function insertTag(tag: string) {
  message.value += tag
  tagsOpen.value = false
}

const keywordsOpen = ref(false)
const keywordSearch = ref('')
const drawerOpen = ref(false)
function addKeyword() {
  keywordsOpen.value = false
  drawerOpen.value = true
}

const orgNameOn = ref(false)
const orgName = ref('')
const linkOn = ref(false)
const companyLink = ref('')
const optOutOn = ref(false)
</script>

<template>
  <CurPage title="New Campaign" :breadcrumb="crumbs">
    <div class="cur-sms">
      <div class="d-flex justify-center">
        <MpWizardSteps :steps="STEPS" :current="1" />
      </div>

      <MpFilterTabs v-model="tab" :tabs="TABS" ariaLabel="Campaign sections" grow />

      <div v-if="tab === 'message'" class="cur-sms__stack">
        <v-text-field v-model="name" label="Text Campaign Name *" />

        <MpFormField label="Channel Type" required>
          <MpSegmentedControl :model-value="CHANNEL" :items="CHANNELS" ariaLabel="Channel Type" />
        </MpFormField>

        <v-combobox v-model="fromNumber" :items="FROM_NUMBERS" label="From Number" class="cur-sms__from" />

        <div class="cur-sms__composer">
          <v-textarea v-model="message" label="Message *" rows="8" />
          <div class="d-flex align-center ga-2">
            <v-icon icon="crosshair" size="small" aria-hidden="true" />
            <v-switch v-model="clickTracking" label="Click Tracking" hide-details class="flex-grow-0" />
            <v-divider vertical class="cur-sms__divider" />
            <v-spacer />
            <v-btn icon="smile" variant="text" aria-label="Emoji" />
            <v-menu v-model="tagsOpen" :close-on-content-click="false" location="top">
              <template #activator="{ props }">
                <v-btn v-bind="props" variant="text" prepend-icon="tag">Contact Tags</v-btn>
              </template>
              <v-card flat border rounded="lg" class="mp-card-inset--compact cur-sms__popover">
                <!-- A search inside a popover: no label and no message line, as live. -->
                <v-text-field v-model="tagSearch" placeholder="Search contact tags" aria-label="Search contact tags" hide-details />
                <MpListRow v-for="tag in visibleTags" :key="tag" :title="tag" density="compact" clickable @click="insertTag(tag)" />
                <div v-if="!visibleTags.length" class="text-body-2 text-medium-emphasis">No record found</div>
              </v-card>
            </v-menu>
            <v-menu v-model="keywordsOpen" :close-on-content-click="false" location="top end">
              <template #activator="{ props }">
                <v-btn v-bind="props" variant="text" prepend-icon="briefcase">Keywords</v-btn>
              </template>
              <v-card flat border rounded="lg" class="mp-card-inset--compact cur-sms__popover">
                <!-- A search inside a popover: no label and no message line, as live. -->
                <v-text-field v-model="keywordSearch" placeholder="Search keywords…" aria-label="Search keywords" hide-details />
                <div class="text-body-2 text-medium-emphasis">No record found</div>
                <v-btn variant="text" prepend-icon="plus" class="align-self-start" @click="addKeyword">Add New Keyword</v-btn>
              </v-card>
            </v-menu>
          </div>
          <div class="d-flex align-center justify-end ga-1 text-body-2">
            <span>{{ segments }} SMS</span>
            <v-icon icon="info" size="small" aria-hidden="true" />
            <span>{{ message.length }}/160</span>
          </div>
        </div>

        <div class="d-flex align-start ga-3">
          <v-text-field
            v-model="testPhone"
            label="Test Phone Number"
            hint="e.g. For US/Canada, 1-xxx-xxx-xxxx"
            persistent-hint
            class="flex-grow-1"
          />
          <v-btn variant="text" :disabled="!testPhone.trim() || !message.trim()" class="cur-sms__send-test">Send Test</v-btn>
        </div>
      </div>

      <div v-else class="cur-sms__stack">
        <MpAlert tone="info" live="off">
          Some information on this page comes from
          <router-link class="mp-link" :to="compliancePath">Settings &gt; SMS Campaign Compliance Settings.</router-link>
          Any change from here will be only campaign specific and won't change the values under Account Settings.
        </MpAlert>

        <div class="cur-setting">
          <v-icon icon="grip-vertical" aria-hidden="true" />
          <v-switch v-model="orgNameOn" aria-label="Organization Name" hide-details />
          <div class="font-weight-bold">Organization Name</div>
          <div class="cur-setting__body">
            <div class="text-body-2 text-medium-emphasis">
              Include your organization name at the start of every message. Recommended by carriers and required in certain
              international jurisdictions.
            </div>
            <div class="d-flex align-center ga-2">
              <v-text-field v-model="orgName" placeholder="Organization Name" aria-label="Organization Name" />
              <v-btn icon="pencil" variant="text" aria-label="Edit Organization Name" />
            </div>
          </div>
        </div>

        <div class="cur-setting">
          <v-icon icon="grip-vertical" aria-hidden="true" />
          <v-icon icon="message-square" aria-hidden="true" class="cur-setting__mark" />
          <div class="font-weight-bold">Message Campaign</div>
          <div class="cur-setting__body">
            <div class="text-body-2 text-medium-emphasis">You may move the campaign of the message around other campaign settings.</div>
          </div>
        </div>

        <div class="cur-setting">
          <v-icon icon="grip-vertical" aria-hidden="true" />
          <v-switch v-model="linkOn" aria-label="Company Information Link" hide-details />
          <div class="font-weight-bold">Company Information Link</div>
          <div class="cur-setting__body">
            <div class="text-body-2 text-medium-emphasis">Includes a link with sender information after message campaign.</div>
            <div class="d-flex align-center ga-2">
              <v-text-field v-model="companyLink" placeholder="Company Information Link" aria-label="Company Information Link" />
              <v-btn icon="pencil" variant="text" aria-label="Edit Company Information Link" />
            </div>
          </div>
        </div>

        <!-- Live draws no grip on this row. -->
        <div class="cur-setting">
          <span class="cur-setting__no-grip" />
          <v-switch v-model="optOutOn" aria-label="Opt-Out Text" hide-details />
          <div class="font-weight-bold">Opt-Out Text</div>
          <div class="cur-setting__body">
            <div class="text-body-2 text-medium-emphasis">
              Adds instructions on how users can opt-out of receiving messaging from this phone number.
            </div>
          </div>
        </div>

        <v-card flat border rounded="lg" class="mp-card-inset cur-sms__analytics">
          <h2 class="text-subtitle-2 font-weight-bold">Web Analytics Query Parameters</h2>
          <p class="text-body-2">
            Each provided name and value pair will be appended as a query string parameter on the end of all website link
            URLs in the content.
            <a class="mp-link" href="#" @click.prevent>Click here to read more about Web Analytics Query Parameters.</a>
          </p>
          <MpAlert tone="info" :icon="false" live="off">
            <p>
              Note: In order to see conversion events captured in Google Analytics to be attributed to Maropost, please
              ensure the following query parameters are present with the values indicated:
            </p>
            <div v-for="line in ANALYTICS_PARAMETERS" :key="line">{{ line }}</div>
          </MpAlert>
          <div class="d-flex align-center justify-space-between ga-3">
            <span class="font-weight-bold">Default Parameters</span>
            <v-btn variant="outlined">Edit For This Campaign</v-btn>
          </div>
          <v-divider />
          <div class="d-flex align-center justify-space-between ga-3">
            <span class="font-weight-bold">Custom Parameters</span>
            <v-btn variant="outlined" prepend-icon="plus">Add Parameter</v-btn>
          </div>
        </v-card>
      </div>

      <div class="d-flex ga-3">
        <v-btn variant="outlined" :to="listPath">Back</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!canNext">Next</v-btn>
      </div>

      <KeywordDrawer v-model="drawerOpen" />
    </div>
  </CurPage>
</template>

<style scoped>
.cur-sms {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  max-width: var(--mp-component-dialog-width-md);
}

.cur-sms__stack {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
}

.cur-sms__composer {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
}

/* The global divider rule colours only a horizontal line's top edge; a vertical one needs its own. */
.cur-sms__divider {
  border-color: var(--mp-border-subtle);
}

.cur-sms__popover {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  width: var(--mp-component-menu-formWidth);
}

/* Beside the field's box, below its top label. */
.cur-sms__send-test {
  margin-top: calc(var(--mp-component-field-labelHeight) + var(--mp-component-field-labelGap));
}

/* Grip, switch (or mark) and title on one line; the description and field under the title. */
.cur-setting {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr);
  align-items: center;
  column-gap: var(--mp-space-12);
}

.cur-setting__no-grip {
  width: var(--mp-space-24);
}

/* The chat mark stands where the other rows have a switch. */
.cur-setting__mark {
  justify-self: center;
}

.cur-setting__body {
  grid-column: 3;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
}

.cur-sms__analytics {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}
</style>
