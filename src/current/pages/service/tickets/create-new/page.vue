<script setup lang="ts">
// New Ticket — live /service/:accountId/tickets/create-new (docs/current-app/specs/ticket-create.md).
// The trail as the eyebrow with a back link, Add New Contact, then the form in one card: selects in two
// columns, Order and Subject full width, the Description editor, Attach File, and Cancel / Create. Cancel asks first.
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import { PRIORITIES, TYPES } from '../data'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const ticketsPath = cur(`/service/${accountId}/tickets`)

const INBOXES: string[] = ['General']
const CHANNELS: string[] = ['Inbound Call', 'Walk In']
const STATUSES: string[] = ['New', 'Open', 'Pending', 'On Hold', 'Closed']
const PRIORITY_ITEMS: string[] = [...PRIORITIES]
const TYPE_ITEMS: string[] = [...TYPES]
const NONE: string[] = []

const inbox = ref<string | null>(null)
const contact = ref<string | null>(null)
const type = ref<string | null>(null)
const channel = ref('Inbound Call')
const status = ref('New')
const priority = ref('Low')
const agent = ref<string | null>(null)
const tags = ref<string[]>([])
const order = ref<string | null>(null)
const subject = ref('')
const description = ref('')
const cancelOpen = ref(false)
</script>

<template>
  <CurPage title="New Ticket" eyebrow="All Tickets · New Ticket" :back-to="ticketsPath">
    <template #actions>
      <v-btn variant="outlined" prepend-icon="plus">Add New Contact</v-btn>
    </template>

    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <MpFormGrid :cols="2">
        <v-select v-model="inbox" :items="INBOXES" label="Inbox *" />
        <v-select v-model="contact" :items="NONE" label="Contacts *" />
        <v-select v-model="type" :items="TYPE_ITEMS" label="Type" />
        <v-select v-model="channel" :items="CHANNELS" label="Channel *" />
        <v-select v-model="status" :items="STATUSES" label="Status *" />
        <v-select v-model="priority" :items="PRIORITY_ITEMS" label="Priority *" />
        <v-select v-model="agent" :items="NONE" label="Agent" />
        <v-select v-model="tags" :items="NONE" label="Tags" multiple />
        <v-select v-model="order" :items="NONE" label="Order" class="mp-form-grid__full" />
        <v-text-field v-model="subject" label="Subject *" class="mp-form-grid__full" />
        <MpRichTextArea v-model="description" label="Description" required class="mp-form-grid__full" />
      </MpFormGrid>

      <div><v-btn variant="outlined" prepend-icon="plus">Attach File</v-btn></div>

      <v-divider />
      <div class="d-flex ga-3">
        <v-btn variant="outlined" @click="cancelOpen = true">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="router.push(ticketsPath)">Create</v-btn>
      </div>
    </v-card>

    <MpConfirmDialog
      v-model="cancelOpen"
      title="Cancel Ticket"
      message="Are you sure you want to cancel the ticket ?"
      confirmLabel="Yes"
      cancelLabel="Cancel"
      danger
      @confirm="router.push(ticketsPath)"
    />
  </CurPage>
</template>
