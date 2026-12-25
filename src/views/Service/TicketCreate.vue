<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useServiceLinks } from '@/composables/useServiceLinks'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpTagChip from '@/components/MpTagChip.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import {
  useTicketsStore,
  TICKET_CHANNELS,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketChannel,
  type TicketPriority,
  type TicketStatus,
} from '@/stores/useTickets'
import { useServiceSettingsStore } from '@/stores/useServiceSettings'
import { useContactsStore } from '@/stores/useContacts'
import { contactChoice, contactChoices, type TicketContact } from '@/service/contacts'
import { isEmailAddress } from '@/service/model'
import { formatOrderDate, money, productsLabel } from '@/service/orderSummary'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useCustomerOrders } from '@/composables/useCustomerOrders'
import { useToast } from '@/composables/useToast'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'

const store = useTicketsStore()
const settings = useServiceSettingsStore()
const contacts = useContactsStore()
const inboxOptions = computed(() => settings.inboxes.map(inbox => ({ title: inbox.name, value: inbox.id })))
const route = useRoute()
const router = useRouter()
const toast = useToast()
const accountId = computed(() => route.params.accountId as string)
const links = useServiceLinks()
const records = useAccountRecords(accountId)
const ordersOf = useCustomerOrders(accountId)

const form = reactive({
  inboxId: '',
  contact: null as TicketContact | null,
  orderId: null as number | null,
  type: '',
  channel: null as TicketChannel | null,
  status: 'New' as TicketStatus,
  priority: 'Low' as TicketPriority,
  assignee: '',
  tags: [] as string[],
  subject: '',
  description: '',
})
const attachments = ref<string[]>([])
let attachSeq = 1
function attachFile() {
  attachments.value.push(`attachment-${attachSeq++}.pdf`)
}

// Everyone in Contacts, found by typing: the list shows the first matches. The field's text is the chosen
// contact's own while nothing else is typed, and that is not a search.
const contactSearch = ref('')
const contactOptions = computed(() =>
  contactChoices(contactSearch.value === form.contact?.title ? '' : contactSearch.value ?? '', store.tickets, records.contacts.value))

// The order the ticket is about: one of the chosen contact's Commerce orders.
// Optional, and only offered once there is a contact to look orders up for.
const contactEmail = computed(() => form.contact?.email ?? '')
const contactOrders = computed(() => (contactEmail.value ? ordersOf(contactEmail.value) : []))
const orderOptions = computed(() => contactOrders.value.map(order => ({
  value: order.id,
  title: `${order.orderNumber} · ${formatOrderDate(order.date)} · ${money(order.total, order.currency)}`,
  props: { subtitle: `${order.status} · ${productsLabel(order)}` },
})))
const orderHint = computed(() => {
  if (!form.contact) return 'Choose a contact first'
  return contactOrders.value.length ? 'Optional. The order this ticket is about.' : 'No orders for this contact'
})
watch(() => form.contact, () => { form.orderId = null })

const agentHint = computed(() =>
  !form.assignee && settings.findInbox(form.inboxId)?.assignment === 'round-robin' ? 'Left empty, it goes to the next agent in turn.' : '')

// Required: who it's for, where it lives (once there is an inbox), what it says.
const canCreate = computed(() =>
  (!!form.inboxId || !inboxOptions.value.length) && !!form.contact && !!form.subject.trim() && !!form.description.trim(),
)

const formState = () => JSON.stringify([form, attachments.value])
const blankForm = formState()
const { confirmLeave, allowNextLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } =
  useDirtyLeaveGuard(computed(() => formState() !== blankForm), {
    title: 'Discard this ticket?', message: 'The ticket has not been created. Leaving now discards what you entered.', beforeUnload: true,
  })

function cancel() {
  router.push(links.tickets(accountId.value))
}

function create() {
  if (!canCreate.value || !form.contact) return
  const id = store.createTicket({
    inboxId: form.inboxId,
    customer: form.contact.name,
    customerEmail: form.contact.email,
    customerPhone: form.contact.phone,
    type: form.type,
    channel: form.channel ?? '',
    status: form.status,
    priority: form.priority,
    assignee: form.assignee,
    tags: form.tags,
    subject: form.subject.trim(),
    description: form.description.trim(),
    attachments: attachments.value,
  })
  const order = contactOrders.value.find(o => o.id === form.orderId)
  if (order) store.linkOrder(id, order)
  const agent = store.find(id)?.assignee
  toast.success(agent && !form.assignee ? `Ticket #${id} created and assigned to ${agent}` : `Ticket #${id} created`)
  allowNextLeave()
  router.push(links.tickets(accountId.value, { selected: String(id) }))
}

// Add new contact, without leaving the ticket: what is filled in stays, and the new contact is chosen.
const contactDialog = ref(false)
const contactForm = reactive({ name: '', email: '', phone: '' })
const contactTried = ref(false)
const contactError = computed(() => {
  const email = contactForm.email.trim()
  if (!contactTried.value) return ''
  if (!email && !contactForm.phone.trim()) return 'Enter an email address or a phone number.'
  return email && !isEmailAddress(email) ? 'Enter an email address like name@example.com.' : ''
})
function addNewContact() {
  Object.assign(contactForm, { name: '', email: '', phone: '' })
  contactTried.value = false
  contactDialog.value = true
}
function saveContact() {
  contactTried.value = true
  if (contactError.value) return
  const [firstName = '', ...rest] = contactForm.name.trim().split(/\s+/)
  form.contact = contactChoice(contacts.addContact({
    firstName, lastName: rest.join(' '), email: contactForm.email.trim(), phone: contactForm.phone.trim(),
  }))
  contactDialog.value = false
  toast.success('Contact created')
}
</script>

<template>
  <div>
    <MpPageHeader
      :backTo="links.tickets(accountId)"
      eyebrow="All Tickets"
      title="New Ticket"
    >
      <template #actions>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="user-plus" @click="addNewContact">
          Add new contact
        </v-btn>
      </template>
    </MpPageHeader>
    <MpConfirmDialog
      v-model="confirmLeave"
      danger
      :title="leaveTitle"
      :message="leaveMessage"
      :confirm-label="leaveConfirmLabel"
      @confirm="discardAndLeave"
    />

    <v-card flat border rounded="lg" class="mt-4 mp-card-inset" style="max-width: 960px;">
      <MpFormGrid :cols="2">
        <MpAlert v-if="!inboxOptions.length" live="off" class="mp-form-grid__full">
          You have no inbox yet. You can still create this ticket: it goes into the first inbox you make.
          <RouterLink :to="links.inboxCreate(accountId)" class="mp-link">Create an inbox</RouterLink>
        </MpAlert>
        <v-select v-else v-model="form.inboxId" :items="inboxOptions" label="Inbox *"></v-select>
        <v-autocomplete
          v-model="form.contact"
          v-model:search="contactSearch"
          :items="contactOptions"
          item-value="title"
          return-object
          no-filter
          clearable
          label="Contacts *"
          placeholder="Search by name, email or phone"
          :no-data-text="records.contacts.value.length ? undefined : 'No contacts yet. Use Add new contact above.'"
        ></v-autocomplete>
        <!-- Keyed by the contact: Vuetify's autocomplete keeps its typed text when
             the model is cleared from outside, so a new contact gets a fresh field. -->
        <v-autocomplete
          :key="form.contact?.title"
          v-model="form.orderId"
          :items="orderOptions"
          label="Order"
          clearable
          :disabled="!contactOrders.length"
          :hint="orderHint"
          persistent-hint
        ></v-autocomplete>
        <v-select v-model="form.type" :items="settings.typeNames" label="Type" :clearable="!!form.type"></v-select>
        <v-select v-model="form.channel" :items="TICKET_CHANNELS" label="Channel" :clearable="!!form.channel"></v-select>
        <v-select v-model="form.status" :items="TICKET_STATUSES" label="Status"></v-select>
        <v-select v-model="form.priority" :items="TICKET_PRIORITIES" label="Priority"></v-select>
        <v-select v-model="form.assignee" :items="settings.agentNames" label="Agent" :clearable="!!form.assignee" :hint="agentHint" persistent-hint></v-select>
        <v-select v-model="form.tags" :items="settings.tagNames" label="Tags" multiple chips no-data-text="No tags yet. Create them in Settings › Tags.">
          <template #chip="{ item }">
            <span class="d-inline-flex" @mousedown.stop @click.stop>
              <MpTagChip :name="item.title" :color="settings.tagColor(item.title)" size="md" removable
                @remove="form.tags = form.tags.filter(tag => tag !== item.title)" />
            </span>
          </template>
        </v-select>
        <v-text-field v-model="form.subject" label="Subject *" class="mp-form-grid__full"></v-text-field>
        <v-textarea
          v-model="form.description"
          label="Description *"
          rows="5"
          hint="Plain text only"
          class="mp-form-grid__full"
        ></v-textarea>
        <div class="mp-form-grid__full">
          <v-btn variant="outlined" class="text-none" prepend-icon="paperclip" @click="attachFile">
            Attach file
          </v-btn>
          <div v-if="attachments.length" class="d-flex flex-wrap ga-2 mt-2">
            <v-chip v-for="(file, i) in attachments" :key="file" size="small" closable
              prepend-icon="paperclip" @click:close="attachments.splice(i, 1)">{{ file }}</v-chip>
          </div>
        </div>
      </MpFormGrid>

      <v-divider class="my-6" />

      <div class="d-flex align-center ga-2">
        <v-btn variant="outlined" class="text-none" @click="cancel">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!canCreate" @click="create">Create</v-btn>
      </div>
    </v-card>

    <MpDialog v-model="contactDialog" title="New contact" subtitle="Saved in Contacts and chosen for this ticket." size="sm">
      <MpFormGrid>
        <v-text-field v-model="contactForm.name" label="Name"></v-text-field>
        <v-text-field v-model="contactForm.email" label="Email" type="email" hint="Email or phone number is required"
          persistent-hint :error-messages="contactError"></v-text-field>
        <v-text-field v-model="contactForm.phone" label="Phone number" type="tel" hint="Include the country code"></v-text-field>
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="contactDialog = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="saveContact">Save contact</v-btn>
      </template>
    </MpDialog>
  </div>
</template>
