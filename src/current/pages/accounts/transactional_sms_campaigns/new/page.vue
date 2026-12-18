<script setup lang="ts">
// New Transactional Campaign — live /accounts/:accountId/transactional_sms_campaigns/new
// (docs/current-app/specs/transactional-sms.md). Message and Settings tabs, the Keywords popover and
// its drawer. Save and Back return to the list; nothing is stored.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import KeywordDrawer from './KeywordDrawer.vue'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/transactional_sms_campaigns`)
const settingsPath = cur(`/accounts/${accountId}/settings`)

const tab = ref('message')
const TABS = [
  { label: 'Message', key: 'message' },
  { label: 'Settings', key: 'settings' },
]
const NUMBERS: string[] = ['+15550100']

const name = ref('')
const fromNumber = ref<string>('+15550100')
const message = ref('')
const clickTracking = ref(true)
const testPhone = ref('')
const segments = computed(() => Math.max(1, Math.ceil(message.value.length / 160)))
const canSave = computed(() => !!name.value.trim() && !!message.value.trim())

const keywordsOpen = ref(false)
const keywordSearch = ref('')
const drawerOpen = ref(false)
function addKeyword() {
  keywordsOpen.value = false
  drawerOpen.value = true
}

const orgNameOn = ref(true)
const linkOn = ref(true)
const optOutOn = ref(true)
const orgName = 'Sample Organization'
const companyLink = 'https://www.example.com'
const mediumValue = '{' + '{campaign.type}' + '}'
const campaignValue = '{' + '{campaign.name}' + '}'

function save() {
  router.push(listPath)
}
</script>

<template>
  <CurPage title="New Transactional Campaign" eyebrow="Transaction SMS Campaign" :back-to="listPath">
    <MpFilterTabs v-model="tab" :tabs="TABS" ariaLabel="Campaign sections" />

    <div v-if="tab === 'message'" class="cur-sms-form">
      <MpFormGrid :cols="1">
        <v-text-field v-model="name" label="Text Campaign Name *" />
        <v-select v-model="fromNumber" :items="NUMBERS" label="From Number" />
        <div class="cur-sms-composer">
          <v-textarea v-model="message" label="Message *" rows="5" hide-details />
          <div class="cur-sms-toolbar">
            <v-switch v-model="clickTracking" label="Click Tracking" hide-details />
            <v-spacer />
            <v-btn variant="text" prepend-icon="image">Image</v-btn>
            <v-btn variant="text" icon="smile" aria-label="Emoji" />
            <v-btn variant="text" prepend-icon="tag">Contact Tags</v-btn>
            <v-menu v-model="keywordsOpen" :close-on-content-click="false" location="top end">
              <template #activator="{ props }">
                <v-btn v-bind="props" variant="text" prepend-icon="briefcase">Keywords</v-btn>
              </template>
              <v-card flat border rounded="lg" class="mp-card-inset cur-keywords">
                <!-- Search inside a popover: no label, no message line, as live. -->
                <v-text-field v-model="keywordSearch" placeholder="Search keywords..." aria-label="Search keywords" prepend-inner-icon="search" hide-details />
                <div class="text-body-2 text-medium-emphasis">No data available</div>
                <v-btn variant="text" prepend-icon="plus" @click="addKeyword">Add New Keyword</v-btn>
              </v-card>
            </v-menu>
          </div>
          <div class="d-flex justify-end align-center ga-2 text-body-2">
            <span class="text-primary">{{ segments }} SMS</span>
            <v-icon icon="info" size="small" aria-hidden="true" />
            <span>{{ message.length }}/160</span>
          </div>
        </div>
        <div class="d-flex align-start ga-3">
          <v-text-field v-model="testPhone" label="Test Phone Number" hint="e.g. For US/Canada, 1-xxx-xxx-xxxx" persistent-hint />
          <v-btn variant="text" disabled>Send Test</v-btn>
        </div>
      </MpFormGrid>
    </div>

    <div v-else class="cur-sms-form">
      <MpAlert tone="info" live="off">
        Some information on this page comes from
        <router-link class="mp-link" :to="settingsPath">Settings</router-link> &gt;
        <router-link class="mp-link" :to="settingsPath">SMS Campaign Compliance Settings</router-link>.
        Any change from here will be only campaign specific and won't change the values under Account Settings.
      </MpAlert>

      <div class="cur-setting">
        <v-icon icon="grip-vertical" aria-hidden="true" />
        <div class="cur-setting__body">
          <v-switch v-model="orgNameOn" label="Organization Name" hide-details />
          <div class="text-body-2 text-medium-emphasis">
            Include your organization name at the start of every message. Recommended by carriers and required in certain international jurisdictions.
          </div>
          <v-text-field :model-value="orgName" aria-label="Organization Name" readonly append-inner-icon="pencil" hide-details />
        </div>
      </div>

      <div class="cur-setting">
        <v-icon icon="grip-vertical" aria-hidden="true" />
        <div class="cur-setting__body">
          <div class="d-flex align-center ga-2 font-weight-medium"><v-icon icon="message-square" aria-hidden="true" />Message Campaign</div>
          <div class="text-body-2 text-medium-emphasis">You may move the campaign of the message around other campaign settings.</div>
        </div>
      </div>

      <div class="cur-setting">
        <v-icon icon="grip-vertical" aria-hidden="true" />
        <div class="cur-setting__body">
          <v-switch v-model="linkOn" label="Company Information Link" hide-details />
          <div class="text-body-2 text-medium-emphasis">Includes a link with sender information after message campaign.</div>
          <v-text-field :model-value="companyLink" aria-label="Company Information Link" readonly append-inner-icon="pencil" hide-details />
        </div>
      </div>

      <div class="cur-setting">
        <v-icon icon="grip-vertical" aria-hidden="true" />
        <div class="cur-setting__body">
          <v-switch v-model="optOutOn" label="Opt-Out Text" hide-details />
          <div class="text-body-2 text-medium-emphasis">Adds instructions on how users can opt-out of receiving messaging from this phone number.</div>
        </div>
      </div>

      <v-card flat border rounded="lg" class="mp-card-inset cur-analytics">
        <h2 class="text-subtitle-1 font-weight-medium">Web Analytics Query Parameters</h2>
        <p class="text-body-2">
          Each provided name and value pair will be appended as a query string parameter on the end of all website link URLs in the content.
          <a class="mp-link" href="#" @click.prevent>Click here to read more about Web Analytics Query Parameters.</a>
        </p>
        <MpAlert tone="info" live="off">
          Note: In order to see conversion events captured in Google Analytics to be attributed to Maropost, please ensure the following query parameters are present with the values indicated:
          <ul class="ps-4">
            <li>utm_source: maropost</li>
            <li>utm_medium: {{ mediumValue }}</li>
            <li>utm_campaign: {{ campaignValue }}</li>
          </ul>
        </MpAlert>
        <div class="d-flex align-center ga-3 justify-space-between">
          <span class="font-weight-medium">Default Parameters</span>
          <v-btn variant="outlined">Edit For This Campaign</v-btn>
        </div>
        <div class="d-flex align-center ga-3 justify-space-between">
          <span class="font-weight-medium">Custom Parameters</span>
          <v-btn variant="outlined" prepend-icon="plus">Add Parameter</v-btn>
        </div>
      </v-card>
    </div>

    <div class="d-flex ga-3">
      <v-btn variant="outlined" :to="listPath">Back</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!canSave" @click="save">Save</v-btn>
    </div>

    <KeywordDrawer v-model="drawerOpen" />
  </CurPage>
</template>

<style scoped>
.cur-sms-form {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  max-width: var(--mp-component-dialog-width-lg);
}

.cur-sms-composer {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
}

.cur-sms-toolbar {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
}

.cur-keywords {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  min-width: var(--mp-component-dialog-width-sm);
}

.cur-setting {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-8);
}

.cur-setting__body {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  flex: 1 1 auto;
}

.cur-analytics {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}
</style>
