<script setup lang="ts">
// SMS Keywords — live /accounts/:accountId/mobile_keywords (docs/current-app/specs/settings-sms-keywords.md).
// Newer layout: eyebrow, Invalid Response Message and New Keyword, an empty table card, two drawers.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import MessageField from './MessageField.vue'

const accountId = String(useRoute().params.accountId)

const headers = [
  { title: 'Keyword', key: 'keyword', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Used In Campaigns', key: 'used', sortable: false },
  { title: 'Replies', key: 'replies', sortable: false },
  { title: 'Clicks', key: 'clicks', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const items: Record<string, string>[] = []

const ACTIONS: string[] = ['Subscribe', 'Unsubscribe', 'Add To DNM', '-']
const LIST_ACTIONS = ['Subscribe', 'Unsubscribe']
const LISTS: string[] = ['Newsletter', 'VIP Customers', 'Store Offers']
const NUMBERS: string[] = ['+1 555 0142']

const newOpen = ref(false)
const keyword = ref('')
const action = ref<string | null>(null)
const lists = ref<string[]>([])
const message = ref('')
const tracking = ref(true)
const status = ref(true)

const invalidOpen = ref(false)
const invalidMessage = ref('')
const invalidTracking = ref(true)
const fromNumber = ref<string | null>(NUMBERS[0] ?? null)
const testPhone = ref('')

function saveNew() {
  newOpen.value = false
}
function saveInvalid() {
  invalidOpen.value = false
}
</script>

<template>
  <CurPage title="SMS Keywords" eyebrow="Settings · SMS Keywords" :back-to="cur(`/accounts/${accountId}/settings`)">
    <template #actions>
      <v-btn variant="outlined" @click="invalidOpen = true">Invalid Response Message</v-btn>
      <v-btn color="primary" variant="flat" @click="newOpen = true">New Keyword</v-btn>
    </template>

    <CurTable :headers="headers" :items="items" title="SMS Keywords" meta="0 records" empty-text="No SMS keywords found" />

    <MpDrawerWrapper v-model="newOpen" title="Add New Mobile Keyword" size="lg">
      <p class="text-medium-emphasis">Once you create a keyword you will not be able to change the name or actions associated with this keyword.</p>
      <MpFormGrid :cols="2">
        <v-text-field v-model="keyword" label="Keyword *" />
        <v-select v-model="action" :items="ACTIONS" label="Action *" />
        <v-autocomplete
          v-if="action && LIST_ACTIONS.includes(action)"
          v-model="lists"
          :items="LISTS"
          :label="`Select Contact Lists (${lists.length})`"
          multiple
          class="mp-form-grid__full"
        />
      </MpFormGrid>
      <MessageField v-model="message" v-model:tracking="tracking" />
      <div>
        <v-switch v-model="status" label="Keyword Status" hide-details />
        <p class="text-medium-emphasis">This toggle will enable this Keyword to be shown in the list of keywords during SMS campaign creation process.</p>
      </div>
      <template #footerStart>
        <v-btn color="primary" variant="flat" @click="saveNew">Save</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpDrawerWrapper v-model="invalidOpen" title="Invalid Response Message" size="lg">
      <p class="text-medium-emphasis">When customers respond with incorrect keyword or an error, this message will be shown to them. This will apply to all Keywords.</p>
      <MessageField v-model="invalidMessage" v-model:tracking="invalidTracking" />
      <v-divider />
      <MpFormSection title="Send Test Message" />
      <MpAlert tone="info" live="off">Please select which assigned number to use to send the Test message.</MpAlert>
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpFormGrid :cols="2">
          <v-select v-model="fromNumber" :items="NUMBERS" label="From Number" />
          <v-text-field v-model="testPhone" label="Test Phone Number" />
          <v-btn variant="text" disabled>Send Test</v-btn>
        </MpFormGrid>
      </v-card>
      <template #footerStart>
        <v-btn color="primary" variant="flat" @click="saveInvalid">Save</v-btn>
      </template>
    </MpDrawerWrapper>
  </CurPage>
</template>
